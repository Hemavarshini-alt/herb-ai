"""
Indian Medicinal Plant Recognition API
FastAPI + TensorFlow MobileNetV2 + MongoDB Authentication & History
"""

from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from pydantic import BaseModel, EmailStr
from pymongo import MongoClient
from datetime import datetime, timedelta
import uvicorn, os, io, json, base64, shutil, time, threading, hashlib, secrets
from pathlib import Path
from typing import Optional, List
import numpy as np
from PIL import Image

# ─── MongoDB Connection ───────────────────────────────────────────────────────
# MONGO_URI = "mongodb+srv://Hemavarshini:Hemavarshini@cluster0.m86owho.mongodb.net/herbai?appName=Cluster0"#mongoose   # ← change to your MongoDB URI if using Atlas



#MONGO_URI = "mongodb+srv://Hemavarshini:Hemavarshini@cluster0.m86owho.mongodb.net/herbai?appName=Cluster0"
MONGO_URI = "mongodb://localhost:27017" 
DB_NAME   = "herbai"

mongo_client = MongoClient(MONGO_URI)
db           = mongo_client[DB_NAME]

users_col   = db["users"]       # stores user accounts
history_col = db["history"]     # stores prediction history
tokens_col  = db["tokens"]      # stores auth tokens

# ─── Auth helpers ─────────────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return secrets.token_hex(32)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False))):
    """Dependency: validates Bearer token, returns user dict or None."""
    if not credentials:
        return None
    token_doc = tokens_col.find_one({"token": credentials.credentials})
    if not token_doc:
        return None
    user = users_col.find_one({"_id": token_doc["user_id"]})
    return user

# ─── Request models ───────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    name:     str
    email:    str
    password: str

class LoginRequest(BaseModel):
    email:    str
    password: str

class SaveHistoryRequest(BaseModel):
    plant_name:  str
    confidence:  float
    scientific:  str  = ""
    uses:        list = []
    description: str  = ""
    color:       str  = "#4a7c59"

# ─── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    training_log["status"]   = "idle"
    training_log["progress"] = 0
    training_log["logs"]     = []
    training_log["result"]   = None
    load_model_and_labels()
    # Create indexes for fast lookups
    users_col.create_index("email", unique=True)
    tokens_col.create_index("token")
    history_col.create_index("user_id")
    yield

app = FastAPI(title="🌿 Indian Medicinal Plant API", version="3.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR    = Path(__file__).parent
DATASET_DIR = BASE_DIR / "dataset"
MODEL_DIR   = BASE_DIR / "model"
MODEL_PATH  = MODEL_DIR / "plant_model.keras"
LABELS_PATH = MODEL_DIR / "labels.json"
IMG_SIZE    = (224, 224)

# ─── Global state ─────────────────────────────────────────────────────────────
model        = None
labels: list = []
training_log = {"status": "idle", "progress": 0, "logs": [], "result": None}

# ─── Plant Database ───────────────────────────────────────────────────────────
PLANT_DB = {
    "Aloevera": {
        "scientific": "Aloe barbadensis miller", "family": "Asphodelaceae",
        "hindi": "Ghritkumari / Gwarpatha", "tamil": "Katrazhai",
        "uses": ["Skin Healing", "Burns Relief", "Digestive Aid", "Immune Boost", "Anti-inflammatory"],
        "parts_used": "Leaf gel, Leaf latex",
        "habitat": "Dry tropical and subtropical regions; widely cultivated worldwide",
        "description": "One of the most widely used medicinal plants globally. The thick succulent leaves contain a clear gel that soothes burns, wounds, and skin irritations. Aloe vera juice aids digestion and boosts immunity.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Madhura (sweet) | Veerya: Sheet (cold) | Balances all three doshas",
        "caution": "Oral latex consumption may cause diarrhea. Avoid during pregnancy.",
        "color": "#52b788",
    },
    "Amla": {
        "scientific": "Phyllanthus emblica", "family": "Phyllanthaceae",
        "hindi": "Amla / Aonla", "tamil": "Nelli",
        "uses": ["Vitamin C Source", "Hair Growth", "Antioxidant", "Digestive Aid", "Immunity Boost"],
        "parts_used": "Fruit, Seeds, Leaves, Bark, Root",
        "habitat": "Tropical and subtropical regions of South Asia",
        "description": "Indian Gooseberry — one of the richest natural sources of Vitamin C. A cornerstone of Ayurveda used in Chyawanprash and Triphala.",
        "ayurvedic_properties": "Contains all 5 tastes except salty | Balances all three doshas especially Pitta",
        "caution": "May interact with blood thinners. Avoid on empty stomach.",
        "color": "#80b918",
    },
    "Amruta_Balli": {
        "scientific": "Tinospora cordifolia", "family": "Menispermaceae",
        "hindi": "Giloy / Guduchi", "tamil": "Seenthil",
        "uses": ["Immunity Boost", "Antidiabetic", "Anti-inflammatory", "Antioxidant", "Fever Relief"],
        "parts_used": "Stem, Root, Leaves",
        "habitat": "Tropical regions of India, Sri Lanka, Myanmar",
        "description": "Giloy — widely used in Ayurveda as immunity booster and adaptogen. Approved by India AYUSH for COVID-19 management.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Ushna (hot) | Tridoshic",
        "caution": "May lower blood sugar. Avoid during pregnancy.",
        "color": "#4a7c59",
    },
    "Arali": {
        "scientific": "Nerium oleander", "family": "Apocynaceae",
        "hindi": "Kaner", "tamil": "Arali",
        "uses": ["Cardiac Research", "Anticancer Research", "Antimicrobial"],
        "parts_used": "Leaves, Bark, Roots (research only)",
        "habitat": "Mediterranean region, South Asia",
        "description": "Extremely toxic shrub under research for cardiac glycosides and anticancer compounds (oleandrin, neriine).",
        "ayurvedic_properties": "Classified as Upavisha (toxic) in Ayurveda | Used only in highly processed form",
        "caution": "⚠️ EXTREMELY TOXIC — all parts are poisonous. Never ingest.",
        "color": "#e9c46a",
    },
    "Ashoka": {
        "scientific": "Saraca asoca", "family": "Fabaceae",
        "hindi": "Ashoka", "tamil": "Asogam",
        "uses": ["Uterine Health", "Anti-inflammatory", "Antioxidant", "Skin Care", "Menstrual Disorders"],
        "parts_used": "Bark, Flowers, Seeds, Leaves",
        "habitat": "Evergreen forests of Indian subcontinent",
        "description": "Sacred tree in Ayurveda and Buddhism. Primarily used for uterine disorders and menstrual irregularities.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Tikta (bitter) | Veerya: Sheet (cold) | Balances Kapha and Pitta",
        "caution": "Prolonged use may affect hormone levels.",
        "color": "#f4a261",
    },
    "Ashwagandha": {
        "scientific": "Withania somnifera", "family": "Solanaceae",
        "hindi": "Ashwagandha", "tamil": "Amukkuram",
        "uses": ["Stress Relief", "Adaptogen", "Energy Booster", "Anti-inflammatory", "Sleep Aid"],
        "parts_used": "Root, Leaves, Berries",
        "habitat": "Dry regions of India, North Africa, Mediterranean",
        "description": "Indian Ginseng. Reduces cortisol by up to 30%, improves strength and sleep quality. Used medicinally for over 3000 years.",
        "ayurvedic_properties": "Rasa: Tikta (bitter) | Veerya: Ushna (hot) | Balances Vata and Kapha",
        "caution": "Avoid during pregnancy. May cause drowsiness.",
        "color": "#d4a373",
    },
    "Avacado": {
        "scientific": "Persea americana", "family": "Lauraceae",
        "hindi": "Makhanphal", "tamil": "Vennai Pazham",
        "uses": ["Heart Health", "Antioxidant", "Skin Moisturizer", "Anti-inflammatory", "Digestive Aid"],
        "parts_used": "Fruit pulp, Oil, Leaves, Seeds",
        "habitat": "Mexico and Central America; now cultivated in tropical regions",
        "description": "Rich in monounsaturated fats, potassium, and vitamins. Improves cholesterol profiles and reduces cardiovascular disease risk.",
        "ayurvedic_properties": "Snigdha (oily), Madhura (sweet) | Balances Vata dosha | Supports Ojas",
        "caution": "High caloric content — moderate consumption advised.",
        "color": "#588157",
    },
    "Bamboo": {
        "scientific": "Bambusa vulgaris", "family": "Poaceae",
        "hindi": "Baans", "tamil": "Mungil",
        "uses": ["Wound Healing", "Antibacterial", "Digestive Aid", "Anti-inflammatory", "Bone Health"],
        "parts_used": "Shoots, Leaves, Stem internodes (tabasheer)",
        "habitat": "Tropical and subtropical Asia; riverbanks and forests",
        "description": "Young bamboo shoots contain bioactive compounds. Bamboo silica (tabasheer) used in Ayurveda for respiratory and bone health.",
        "ayurvedic_properties": "Vanshalochan: Rasa: Madhura, Tikta | Veerya: Sheet (cold) | Used for cough and asthma",
        "caution": "Raw young shoots contain cyanogenic glycosides — must be cooked.",
        "color": "#a7c957",
    },
    "Basale": {
        "scientific": "Basella alba", "family": "Basellaceae",
        "hindi": "Poi Saag", "tamil": "Kodip Pasalai",
        "uses": ["Diuretic", "Anti-inflammatory", "Laxative", "Skin Health", "Iron Source"],
        "parts_used": "Leaves, Stem, Roots",
        "habitat": "Tropical Asia and Africa; cultivated in home gardens",
        "description": "Malabar spinach — nutritious leafy vegetable. High in vitamin A, C, iron, and calcium.",
        "ayurvedic_properties": "Rasa: Madhura (sweet) | Veerya: Sheet (cold) | Balances Pitta and Vata",
        "caution": "High oxalate content — avoid in kidney stone patients.",
        "color": "#40916c",
    },
    "Betel": {
        "scientific": "Piper betle", "family": "Piperaceae",
        "hindi": "Paan", "tamil": "Vettrilai",
        "uses": ["Antiseptic", "Digestive", "Analgesic", "Oral Health", "Wound Healing"],
        "parts_used": "Leaves",
        "habitat": "Tropical Asia; cultivated as a climbing herb",
        "description": "Betel leaves contain essential oils with strong antimicrobial properties. Used as mouth freshener and in Ayurvedic preparations.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Balances Kapha",
        "caution": "Chewing with tobacco significantly increases oral cancer risk.",
        "color": "#52b788",
    },
    "Betel_Nut": {
        "scientific": "Areca catechu", "family": "Arecaceae",
        "hindi": "Supari", "tamil": "Pakku",
        "uses": ["Digestive Aid", "Anthelmintic", "Mouth Freshener"],
        "parts_used": "Seed (nut), Husk, Roots",
        "habitat": "Tropical Asia; coconut plantation regions",
        "description": "Areca nut used as a digestive aid and anthelmintic traditionally.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Ushna (hot)",
        "caution": "⚠️ IARC Group 1 carcinogen when chewed regularly. WHO advises against habitual use.",
        "color": "#92400e",
    },
    "Brahmi": {
        "scientific": "Bacopa monnieri", "family": "Plantaginaceae",
        "hindi": "Brahmi", "tamil": "Brahmi / Neer Brahmi",
        "uses": ["Memory Boost", "Anxiety Relief", "Neuroprotective", "Anti-epileptic", "Antioxidant"],
        "parts_used": "Whole plant (aerial parts)",
        "habitat": "Wetlands and marshes across tropical and subtropical regions",
        "description": "Brain tonic of Ayurveda. Clinical trials confirm bacosides improve memory, reduce anxiety. Modern research supports ADHD and Alzheimer's management.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold) | Best Medhya Rasayana",
        "caution": "May cause nausea at high doses — take with food.",
        "color": "#74c69d",
    },
    "Castor": {
        "scientific": "Ricinus communis", "family": "Euphorbiaceae",
        "hindi": "Arandi", "tamil": "Amanakku",
        "uses": ["Laxative", "Anti-inflammatory", "Skin Care", "Joint Pain Relief", "Hair Growth"],
        "parts_used": "Seed oil, Leaves, Roots, Bark",
        "habitat": "Tropical and subtropical regions worldwide",
        "description": "Castor oil is a powerful laxative and anti-inflammatory. Applied topically for joint pain, skin conditions, and hair growth.",
        "ayurvedic_properties": "Rasa: Madhura (sweet), Katu (pungent) | Veerya: Ushna (hot) | Best Vata pacifying herb",
        "caution": "Seeds are EXTREMELY TOXIC — contain ricin. Only refined oil is safe.",
        "color": "#a07850",
    },
    "Curry_Leaf": {
        "scientific": "Murraya koenigii", "family": "Rutaceae",
        "hindi": "Kadi Patta / Meetha Neem", "tamil": "Karuveppilai",
        "uses": ["Antidiabetic", "Antioxidant", "Hair Growth", "Digestive Aid", "Cholesterol Reduction"],
        "parts_used": "Leaves, Bark, Roots, Seeds",
        "habitat": "Tropical and subtropical regions of South Asia",
        "description": "Curry leaves — staple in South Indian cooking. Rich in carbazole alkaloids with potent antioxidant effects.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Balances Kapha and Vata",
        "caution": "May lower blood sugar — monitor if diabetic.",
        "color": "#588157",
    },
    "Doddapatre": {
        "scientific": "Plectranthus amboinicus", "family": "Lamiaceae",
        "hindi": "Patharchur / Ajwain Patta", "tamil": "Karpooravalli",
        "uses": ["Respiratory Relief", "Antibacterial", "Antifungal", "Antipyretic", "Cough Relief"],
        "parts_used": "Leaves",
        "habitat": "Tropical Africa and Asia; widely cultivated as kitchen herb",
        "description": "Indian Borage — popular home remedy for respiratory infections, fever, and headaches.",
        "ayurvedic_properties": "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Pacifies Kapha and Vata",
        "caution": "Avoid during pregnancy.",
        "color": "#74c69d",
    },
    "Ekka": {
        "scientific": "Calotropis gigantea", "family": "Apocynaceae",
        "hindi": "Aak / Madar", "tamil": "Erukku",
        "uses": ["Analgesic", "Anti-inflammatory", "Wound Healing", "Antimicrobial", "Anthelmintic"],
        "parts_used": "Leaves, Root bark, Latex, Flowers",
        "habitat": "Wasteland and roadsides in tropical regions",
        "description": "Crown flower used in traditional medicine for pain, inflammation, and skin conditions.",
        "ayurvedic_properties": "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Important Upavisha plant",
        "caution": "⚠️ TOXIC — latex is corrosive. Use only under expert guidance.",
        "color": "#9b5de5",
    },
    "Ganike": {
        "scientific": "Solanum nigrum", "family": "Solanaceae",
        "hindi": "Makoi", "tamil": "Manathakkali",
        "uses": ["Liver Protection", "Anti-inflammatory", "Antioxidant", "Fever Relief", "Diuretic"],
        "parts_used": "Whole plant, Berries, Leaves",
        "habitat": "Tropical and temperate regions worldwide",
        "description": "Black nightshade used in Ayurveda for liver disorders, fever, and skin diseases. Ripe berries are edible.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Sheet (cold) | Best liver protective herb",
        "caution": "Unripe green berries are toxic due to high solanine.",
        "color": "#555555",
    },
    "Gauva": {
        "scientific": "Psidium guajava", "family": "Myrtaceae",
        "hindi": "Amrood", "tamil": "Koiyaa / Goyyaa",
        "uses": ["Antidiarrheal", "Antioxidant", "Antidiabetic", "Antimicrobial", "Vitamin C Source"],
        "parts_used": "Leaves, Fruit, Bark, Roots",
        "habitat": "Tropical Americas; widely cultivated in tropical Asia",
        "description": "Guava leaves widely used for diarrhea, stomach pain, and diabetes. Fruit has 4× more Vitamin C than oranges.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold)",
        "caution": "Excessive leaf tea may cause constipation.",
        "color": "#80b918",
    },
    "Geranium": {
        "scientific": "Pelargonium graveolens", "family": "Geraniaceae",
        "hindi": "Geranium", "tamil": "Geranium",
        "uses": ["Aromatherapy", "Antibacterial", "Antifungal", "Skin Care", "Anxiety Relief"],
        "parts_used": "Leaves, Flowers, Essential oil",
        "habitat": "South Africa; widely cultivated in subtropical regions",
        "description": "Rose geranium widely used in aromatherapy for stress, anxiety, and hormonal balance.",
        "ayurvedic_properties": "Cooling in nature | Balances Pitta dosha",
        "caution": "Always dilute essential oil before skin application. Avoid during pregnancy.",
        "color": "#f48c9e",
    },
    "Henna": {
        "scientific": "Lawsonia inermis", "family": "Lythraceae",
        "hindi": "Mehndi", "tamil": "Marudhaani",
        "uses": ["Skin Cooling", "Antibacterial", "Hair Dye", "Wound Healing", "Antifungal"],
        "parts_used": "Leaves, Seeds, Bark, Flowers",
        "habitat": "Arid and semi-arid regions of North Africa, South Asia, and Middle East",
        "description": "Henna contains lawsone responsible for its dye and medicinal properties. Used for over 9000 years.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Tikta (bitter) | Veerya: Sheet (cold)",
        "caution": "Black henna with PPD causes severe allergic reactions.",
        "color": "#c17f3a",
    },
    "Hibiscus": {
        "scientific": "Hibiscus rosa-sinensis", "family": "Malvaceae",
        "hindi": "Gurhal / Jasund", "tamil": "Chemparuthi",
        "uses": ["Hair Care", "Antihypertensive", "Menstrual Disorders", "Skin Care", "Antioxidant"],
        "parts_used": "Flowers, Leaves, Root",
        "habitat": "Tropical and subtropical regions; widely cultivated",
        "description": "Flowers rich in anthocyanins. Clinical studies show significant blood pressure reduction.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold) | Balances Pitta",
        "caution": "May lower blood pressure — monitor if on antihypertensives.",
        "color": "#c9184a",
    },
    "Honge": {
        "scientific": "Pongamia pinnata", "family": "Fabaceae",
        "hindi": "Karanj", "tamil": "Pungam",
        "uses": ["Skin Diseases", "Wound Healing", "Antiparasitic", "Anti-inflammatory", "Dental Care"],
        "parts_used": "Seed oil, Leaves, Bark, Roots, Flowers",
        "habitat": "Tropical and subtropical Asia; river banks",
        "description": "Karanja oil used for scabies, psoriasis, and herpes. Bark extract for bleeding gums and dental hygiene.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Excellent for skin diseases",
        "caution": "Seed oil is non-edible and toxic internally. External use only.",
        "color": "#a7c957",
    },
    "Insulin": {
        "scientific": "Costus igneus", "family": "Costaceae",
        "hindi": "Insulin Plant", "tamil": "Insulin Koovai",
        "uses": ["Antidiabetic", "Blood Sugar Control", "Kidney Health", "Antioxidant", "Diuretic"],
        "parts_used": "Leaves",
        "habitat": "Tropical regions; widely cultivated in India",
        "description": "Insulin plant leaves chewed to help control blood sugar levels. Contains corosolic acid that improves insulin sensitivity.",
        "ayurvedic_properties": "Considered Tikta (bitter), Kashaya (astringent) | Balances Kapha",
        "caution": "Not a substitute for prescribed diabetes medication. Risk of hypoglycemia.",
        "color": "#f4a261",
    },
    "Jasmine": {
        "scientific": "Jasminum officinale", "family": "Oleaceae",
        "hindi": "Chameli / Juhi", "tamil": "Mullai / Malligai",
        "uses": ["Aromatherapy", "Antiseptic", "Uterine Tonic", "Antidepressant", "Skin Care"],
        "parts_used": "Flowers, Leaves, Root",
        "habitat": "Tropical and warm temperate regions",
        "description": "Sacred flower in Indian culture. Jasmine essential oil is one of the most expensive natural perfume ingredients.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold)",
        "caution": "Avoid concentrated forms during pregnancy.",
        "color": "#f8c8dc",
    },
    "Lemon": {
        "scientific": "Citrus limon", "family": "Rutaceae",
        "hindi": "Nimbu", "tamil": "Elumichai",
        "uses": ["Vitamin C Source", "Digestive Aid", "Antibacterial", "Skin Care", "Immunity Boost"],
        "parts_used": "Fruit, Juice, Peel, Leaves",
        "habitat": "Subtropical and tropical regions; widely cultivated globally",
        "description": "Rich in Vitamin C and flavonoids. Peel contains limonene with anticancer properties.",
        "ayurvedic_properties": "Rasa: Amla (sour) | Veerya: Ushna (hot) | Excellent digestive herb",
        "caution": "Excessive lemon juice erodes tooth enamel.",
        "color": "#f4d03f",
    },
    "Lemon_grass": {
        "scientific": "Cymbopogon citratus", "family": "Poaceae",
        "hindi": "Lemon Ghas / Hari Chai", "tamil": "Vasanai Pillu",
        "uses": ["Antibacterial", "Antifungal", "Anxiety Relief", "Digestive Aid", "Fever Reduction"],
        "parts_used": "Leaves, Stem, Essential oil",
        "habitat": "Tropical and subtropical regions of Asia and Africa",
        "description": "Lemongrass tea reduces anxiety, fever, and digestive problems. Strong antibacterial properties from citral.",
        "ayurvedic_properties": "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Kapha-Vata pacifier",
        "caution": "Avoid high doses during pregnancy.",
        "color": "#a7c957",
    },
    "Mango": {
        "scientific": "Mangifera indica", "family": "Anacardiaceae",
        "hindi": "Aam", "tamil": "Maambalam / Maa",
        "uses": ["Antidiabetic", "Antioxidant", "Digestive", "Antimicrobial", "Immune Boost", "Eye Health"],
        "parts_used": "Fruit, Leaves, Bark, Seed kernel, Flowers",
        "habitat": "South Asia; national fruit of India",
        "description": "National fruit of India. Mango leaves used for diabetes management. Rich in beta-carotene, Vitamin C, and potassium.",
        "ayurvedic_properties": "Ripe fruit: Rasa: Madhura (sweet) | Veerya: Ushna (hot) | Madhura Vipaka",
        "caution": "Mango sap causes contact dermatitis in sensitive individuals.",
        "color": "#f4a261",
    },
    "Mint": {
        "scientific": "Mentha spicata", "family": "Lamiaceae",
        "hindi": "Pudina", "tamil": "Pudhina",
        "uses": ["Digestive Aid", "Headache Relief", "Antibacterial", "Cooling Effect", "Oral Health"],
        "parts_used": "Leaves, Essential oil",
        "habitat": "Europe and Southwest Asia; widely cultivated globally",
        "description": "Used for digestive problems, nausea, and headaches. Mint tea reduces IBS symptoms.",
        "ayurvedic_properties": "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Sheet (cold) | Tridoshahara",
        "caution": "Peppermint oil should not be applied to infants.",
        "color": "#52b788",
    },
    "Nagadali": {
        "scientific": "Artemisia nilagirica", "family": "Asteraceae",
        "hindi": "Jangli Tulsi", "tamil": "Masipatri",
        "uses": ["Antimicrobial", "Anti-inflammatory", "Fever Relief", "Wound Healing", "Anthelmintic"],
        "parts_used": "Leaves, Whole plant",
        "habitat": "Nilgiri hills and Western Ghats of India",
        "description": "Indian mugwort of the Nilgiris — aromatic herb used in tribal medicine for fever and infections.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot)",
        "caution": "Avoid during pregnancy.",
        "color": "#74c69d",
    },
    "Neem": {
        "scientific": "Azadirachta indica", "family": "Meliaceae",
        "hindi": "Neem", "tamil": "Veppam",
        "uses": ["Antibacterial", "Antifungal", "Blood Purifier", "Pesticide", "Dental Care", "Antiviral"],
        "parts_used": "Leaves, Bark, Seeds, Oil, Flowers, Root",
        "habitat": "Indian subcontinent; tropical and subtropical dry regions",
        "description": "Village pharmacy of India. Every part has medicinal value — skin diseases, oral health, natural pesticide. WHO recognizes neem as a source of 21st century medicines.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold) | Sarva Roga Nivarini",
        "caution": "Neem oil is toxic internally — external use only.",
        "color": "#2d6a4f",
    },
    "Nithyapushpa": {
        "scientific": "Catharanthus roseus", "family": "Apocynaceae",
        "hindi": "Sadabahar", "tamil": "Nithyakalyani",
        "uses": ["Anticancer", "Antidiabetic", "Antihypertensive", "Antimicrobial", "Wound Healing"],
        "parts_used": "Leaves, Roots, Whole plant",
        "habitat": "Madagascar; naturalized in tropical regions",
        "description": "Periwinkle contains vincristine and vinblastine — used in leukemia and Hodgkin's lymphoma treatment.",
        "ayurvedic_properties": "Rasa: Tikta (bitter) | Classified as Upavisha (semi-toxic)",
        "caution": "⚠️ TOXIC — potent alkaloids. Use only under medical supervision.",
        "color": "#e040fb",
    },
    "Nooni": {
        "scientific": "Morinda citrifolia", "family": "Rubiaceae",
        "hindi": "Aal / Indian Mulberry", "tamil": "Noni",
        "uses": ["Anticancer", "Analgesic", "Immunostimulant", "Antiviral", "Anti-inflammatory"],
        "parts_used": "Fruit, Leaves, Bark, Root",
        "habitat": "Southeast Asia and Pacific Islands",
        "description": "Noni fruit used for over 2000 years for pain relief, immune support, and anti-inflammatory purposes.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot)",
        "caution": "High potassium — dangerous for kidney patients.",
        "color": "#95d5b2",
    },
    "Pappaya": {
        "scientific": "Carica papaya", "family": "Caricaceae",
        "hindi": "Papita", "tamil": "Pappaali",
        "uses": ["Digestive Aid", "Platelet Boost", "Wound Healing", "Anthelmintic", "Antidiabetic"],
        "parts_used": "Fruit, Leaves, Seeds, Latex, Root",
        "habitat": "Tropical Americas; now cultivated throughout tropics",
        "description": "Papaya leaves boost platelet count in dengue fever. Enzyme papain aids digestion and wound healing.",
        "ayurvedic_properties": "Ripe fruit: Madhura (sweet), Snigdha (oily), Pachana (digestive)",
        "caution": "Unripe papaya causes uterine contractions — strictly avoid during pregnancy.",
        "color": "#f4a261",
    },
    "Pepper": {
        "scientific": "Piper nigrum", "family": "Piperaceae",
        "hindi": "Kali Mirch", "tamil": "Milagu",
        "uses": ["Digestive Aid", "Antibacterial", "Antioxidant", "Respiratory Relief", "Bioenhancer"],
        "parts_used": "Fruit (berries), Root",
        "habitat": "Tropical South India; now throughout tropical Asia",
        "description": "King of Spices — piperine enhances bioavailability of curcumin by 2000%.",
        "ayurvedic_properties": "Rasa: Katu (pungent) | Veerya: Ushna (hot) | Part of Trikatu formula",
        "caution": "High doses may irritate gastric mucosa. Avoid in peptic ulcer.",
        "color": "#555555",
    },
    "Pomegranate": {
        "scientific": "Punica granatum", "family": "Lythraceae",
        "hindi": "Anar", "tamil": "Mathulai",
        "uses": ["Antioxidant", "Anti-inflammatory", "Antidiabetic", "Heart Health", "Anti-cancer"],
        "parts_used": "Fruit, Rind, Seeds, Bark, Leaves, Flowers",
        "habitat": "Iran and Northern India; cultivated throughout Mediterranean",
        "description": "Pomegranate juice has 3× more antioxidants than red wine. Clinical studies confirm reduced blood pressure and cholesterol.",
        "ayurvedic_properties": "Rasa: Madhura (sweet), Amla (sour), Kashaya (astringent) | Tridoshahara | Hridya (cardiac tonic)",
        "caution": "May interact with blood pressure medications and statins.",
        "color": "#9d0208",
    },
    "Raktachandini": {
        "scientific": "Bixa orellana", "family": "Bixaceae",
        "hindi": "Sinduri / Latkan", "tamil": "Jabara Kismis",
        "uses": ["Antimicrobial", "Anti-inflammatory", "Antioxidant", "Skin Care", "Fever Relief"],
        "parts_used": "Seeds, Leaves, Root bark",
        "habitat": "Tropical Americas; naturalized in tropical Asia and Africa",
        "description": "Annatto plant — source of natural red food colorant. Seeds contain bixin with antioxidant properties.",
        "ayurvedic_properties": "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold)",
        "caution": "Generally safe. High doses may lower blood sugar and pressure.",
        "color": "#e63946",
    },
    "Rose": {
        "scientific": "Rosa damascena", "family": "Rosaceae",
        "hindi": "Gulab", "tamil": "Roja",
        "uses": ["Aromatherapy", "Skin Care", "Anti-inflammatory", "Antidepressant", "Digestive Aid"],
        "parts_used": "Petals, Rose water, Rose hip, Leaves",
        "habitat": "Bulgaria, Turkey, Iran; cultivated worldwide",
        "description": "Rose petals and rose water used for skin care, cooling, and uplifting mood. Gulkand (rose jam) is a famous Ayurvedic summer tonic.",
        "ayurvedic_properties": "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold) | Hridya (cardiac tonic)",
        "caution": "Rose essential oil must be diluted before skin application.",
        "color": "#e63946",
    },
    "Sapota": {
        "scientific": "Manilkara zapota", "family": "Sapotaceae",
        "hindi": "Chiku / Sapota", "tamil": "Sapotaa / Chikku",
        "uses": ["Energy Boost", "Digestive Aid", "Antidiarrheal", "Anti-inflammatory", "Antioxidant"],
        "parts_used": "Fruit, Bark, Seeds, Leaves",
        "habitat": "Central America; widely cultivated in tropical Asia",
        "description": "Sapota fruit is rich in natural sugars, dietary fiber, vitamins, and minerals. Bark decoction for fever and diarrhea.",
        "ayurvedic_properties": "Rasa: Madhura (sweet) | Veerya: Sheet (cold) | Balances Vata and Pitta | Brihana (nourishing)",
        "caution": "High glycemic index — diabetics should consume in moderation.",
        "color": "#92400e",
    },
    "Tulasi": {
        "scientific": "Ocimum tenuiflorum", "family": "Lamiaceae",
        "hindi": "Tulsi", "tamil": "Thulasi",
        "uses": ["Adaptogen", "Antibacterial", "Antiviral", "Immunomodulator", "Stress Relief", "Respiratory Health"],
        "parts_used": "Leaves, Seeds, Root, Whole plant",
        "habitat": "Indian subcontinent; tropical Asia",
        "description": "Holy Basil — most sacred plant in Ayurveda. Used for over 3000 years for stress, respiratory disorders, and immunity.",
        "ayurvedic_properties": "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Queen of herbs | Tridoshahara",
        "caution": "May thin blood — stop 2 weeks before surgery. Avoid excess during pregnancy.",
        "color": "#2d6a4f",
    },
    "Wood_sorel": {
        "scientific": "Oxalis corniculata", "family": "Oxalidaceae",
        "hindi": "Amrul / Tinpatia", "tamil": "Puliyaarai",
        "uses": ["Digestive Aid", "Antiscurvy", "Wound Healing", "Fever Relief", "Antibacterial"],
        "parts_used": "Whole plant, Leaves",
        "habitat": "Worldwide weed; found in gardens and disturbed soils",
        "description": "Wood sorrel — rich in Vitamin C and oxalic acid. Used in traditional medicine for digestive problems and fever.",
        "ayurvedic_properties": "Rasa: Amla (sour) | Veerya: Sheet (cold) | Used as urine normalizer",
        "caution": "High oxalate content — avoid in kidney stone patients.",
        "color": "#80b918",
    },
}


def load_model_and_labels():
    global model, labels
    try:
        import tensorflow as tf
        if MODEL_PATH.exists():
            model = tf.keras.models.load_model(str(MODEL_PATH))
            print(f"✅ Model loaded from {MODEL_PATH}")
        else:
            print("⚠️  No trained model found — run POST /api/train first.")
        if LABELS_PATH.exists():
            with open(LABELS_PATH) as f:
                labels = json.load(f)
            print(f"✅ Labels loaded: {len(labels)} classes")
        else:
            print("⚠️  No labels file found.")
    except Exception as e:
        print(f"⚠️  Model load failed: {e}")


def enrich_class(name: str, count: int) -> dict:
    info = PLANT_DB.get(name, {})
    cid  = name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
    return {
        "id": cid, "name": name, "image_count": count,
        "scientific":           info.get("scientific", ""),
        "family":               info.get("family", ""),
        "hindi":                info.get("hindi", ""),
        "tamil":                info.get("tamil", ""),
        "uses":                 info.get("uses", []),
        "parts_used":           info.get("parts_used", ""),
        "habitat":              info.get("habitat", ""),
        "description":          info.get("description", ""),
        "ayurvedic_properties": info.get("ayurvedic_properties", ""),
        "caution":              info.get("caution"),
        "color":                info.get("color", "#4a7c59"),
    }


# ─── Training ─────────────────────────────────────────────────────────────────
def run_training(epochs: int, batch_size: int):
    global model, labels, training_log
    try:
        import tensorflow as tf
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        class_dirs  = [d for d in DATASET_DIR.iterdir() if d.is_dir()]
        class_names = [d.name for d in sorted(class_dirs)]

        training_log["logs"].append(f"Found {len(class_names)} classes, building pipeline...")
        training_log["progress"] = 5

        train_ds = tf.keras.utils.image_dataset_from_directory(
            str(DATASET_DIR), image_size=IMG_SIZE, batch_size=batch_size,
            validation_split=0.2, subset="training", seed=42, label_mode="int",
        )
        val_ds = tf.keras.utils.image_dataset_from_directory(
            str(DATASET_DIR), image_size=IMG_SIZE, batch_size=batch_size,
            validation_split=0.2, subset="validation", seed=42, label_mode="int",
        )

        AUTOTUNE  = tf.data.AUTOTUNE
        data_aug  = tf.keras.Sequential([
            tf.keras.layers.RandomFlip("horizontal"),
            tf.keras.layers.RandomRotation(0.1),
            tf.keras.layers.RandomZoom(0.1),
        ])
        train_ds = train_ds.map(lambda x, y: (data_aug(x, training=True), y)).cache().shuffle(500).prefetch(AUTOTUNE)
        val_ds   = val_ds.cache().prefetch(AUTOTUNE)

        training_log["progress"] = 10
        base = tf.keras.applications.MobileNetV2(input_shape=(*IMG_SIZE, 3), include_top=False, weights="imagenet")
        base.trainable = False

        inputs  = tf.keras.Input(shape=(*IMG_SIZE, 3))
        x       = tf.keras.applications.mobilenet_v2.preprocess_input(inputs)
        x       = base(x, training=False)
        x       = tf.keras.layers.GlobalAveragePooling2D()(x)
        x       = tf.keras.layers.Dropout(0.2)(x)
        x       = tf.keras.layers.Dense(128, activation="relu")(x)
        x       = tf.keras.layers.Dropout(0.1)(x)
        outputs = tf.keras.layers.Dense(len(class_names), activation="softmax")(x)
        mdl     = tf.keras.Model(inputs, outputs)

        mdl.compile(optimizer=tf.keras.optimizers.Adam(1e-3), loss="sparse_categorical_crossentropy", metrics=["accuracy"])

        callbacks = [
            tf.keras.callbacks.ModelCheckpoint(str(MODEL_PATH), save_best_only=True, verbose=0),
            tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True),
            tf.keras.callbacks.ReduceLROnPlateau(patience=3, verbose=0),
        ]

        training_log["logs"].append("Phase 1: Training top layers...")
        training_log["progress"] = 20
        history = mdl.fit(train_ds, validation_data=val_ds, epochs=epochs, callbacks=callbacks, verbose=1)
        training_log["progress"] = 70

        base.trainable = True
        for layer in base.layers[:-30]:
            layer.trainable = False
        mdl.compile(optimizer=tf.keras.optimizers.Adam(1e-5), loss="sparse_categorical_crossentropy", metrics=["accuracy"])

        training_log["logs"].append("Phase 2: Fine-tuning top 30 layers...")
        history2 = mdl.fit(train_ds, validation_data=val_ds, epochs=10, callbacks=callbacks, verbose=1)
        training_log["progress"] = 95

        mdl.save(str(MODEL_PATH))
        with open(LABELS_PATH, "w") as f:
            json.dump(class_names, f)

        model  = mdl
        labels = class_names

        best_acc = max(history2.history.get("val_accuracy", [0]) + history.history.get("val_accuracy", [0]))
        result = {
            "message": "Training complete ✅",
            "best_val_accuracy": round(best_acc * 100, 2),
            "total_epochs": len(history.history["loss"]) + len(history2.history.get("loss", [])),
            "classes": len(class_names),
            "model_path": str(MODEL_PATH),
        }
        training_log["status"]   = "done"
        training_log["progress"] = 100
        training_log["result"]   = result

    except Exception as e:
        training_log["status"] = "error"
        training_log["logs"].append(f"Error: {str(e)}")
        print(f"❌ Training failed: {e}")


@app.get("/")
def root():
    return {"status": "ok", "message": "Indian Medicinal Plant API v3.0 🌿"}


@app.get("/api/health")
def health():
    return {
        "api": "ok",
        "model_loaded": model is not None,
        "labels_count": len(labels),
        "dataset_exists": DATASET_DIR.exists(),
        "training_status": training_log["status"],
        "mongodb": "connected",
    }


# ─── Auth Routes ──────────────────────────────────────────────────────────────

@app.post("/api/auth/register")
def register(req: RegisterRequest):
    """Register a new user — saves to MongoDB."""
    if users_col.find_one({"email": req.email}):
        raise HTTPException(status_code=400, detail="Email already registered.")

    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    user_doc = {
        "name":       req.name,
        "email":      req.email,
        "password":   hash_password(req.password),
        "created_at": datetime.utcnow(),
    }
    result = users_col.insert_one(user_doc)
    user_id = result.inserted_id

    token = generate_token()
    tokens_col.insert_one({"token": token, "user_id": user_id, "created_at": datetime.utcnow()})

    return {
        "message": "Registered successfully",
        "token": token,
        "user": {"id": str(user_id), "name": req.name, "email": req.email},
    }


@app.post("/api/auth/login")
def login(req: LoginRequest):
    """Login — validates credentials against MongoDB."""
    user = users_col.find_one({"email": req.email})

    if not user or user["password"] != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = generate_token()
    tokens_col.insert_one({"token": token, "user_id": user["_id"], "created_at": datetime.utcnow()})

    return {
        "message": "Login successful",
        "token": token,
        "user": {"id": str(user["_id"]), "name": user["name"], "email": user["email"]},
    }


@app.post("/api/auth/logout")
def logout(credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False))):
    """Logout — deletes token from MongoDB."""
    if credentials:
        tokens_col.delete_one({"token": credentials.credentials})
    return {"message": "Logged out successfully"}




@app.post("/api/history/save")
def save_history(req: SaveHistoryRequest, user=Depends(get_current_user)):
    """Save a prediction result to MongoDB for the logged-in user."""
    if not user:
        raise HTTPException(status_code=401, detail="Login required to save history.")

    # Atomic upsert — inserts only if no matching record exists within 10 seconds.
    # Uses MongoDB's findOneAndUpdate to prevent simultaneous duplicate inserts.
    ten_seconds_ago = datetime.utcnow() - timedelta(seconds=10)
    result = history_col.find_one_and_update(
        {
            "user_id":    user["_id"],
            "plant_name": req.plant_name,
            "saved_at":   {"$gte": ten_seconds_ago},
        },
        {
            "$setOnInsert": {
                "user_id":     user["_id"],
                "plant_name":  req.plant_name,
                "confidence":  req.confidence,
                "scientific":  req.scientific,
                "uses":        req.uses,
                "description": req.description,
                "color":       req.color,
                "saved_at":    datetime.utcnow(),
            }
        },
        upsert=True,
        return_document=False,
    )

    if result is not None:
        return {"message": "Already saved"}

    return {"message": "Saved to history"}
@app.get("/api/history")
def get_history(user=Depends(get_current_user)):
    """Get prediction history for the logged-in user."""
    if not user:
        raise HTTPException(status_code=401, detail="Login required.")

    records = list(history_col.find(
        {"user_id": user["_id"]},
        {"_id": 0, "user_id": 0}          # exclude internal fields
    ).sort("saved_at", -1).limit(50))

    # Convert datetime to ISO string for JSON
    for r in records:
        if "saved_at" in r:
            r["saved_at"] = r["saved_at"].isoformat()

    return {"history": records, "total": len(records)}


@app.delete("/api/history")
def clear_history(user=Depends(get_current_user)):
    """Clear all history for the logged-in user."""
    if not user:
        raise HTTPException(status_code=401, detail="Login required.")
    result = history_col.delete_many({"user_id": user["_id"]})
    return {"message": f"Deleted {result.deleted_count} records"}
@app.get("/api/plants")
def list_plants(search: str = "", family: str = "", use: str = ""):
    result = []
    for d in sorted(DATASET_DIR.iterdir()) if DATASET_DIR.exists() else []:
        if not d.is_dir(): continue
        name = d.name
        imgs = list(d.glob("*.jpg")) + list(d.glob("*.jpeg")) + list(d.glob("*.png"))
        item = enrich_class(name, len(imgs))
        if search and search.lower() not in name.lower() and search.lower() not in item["scientific"].lower(): continue
        if family and family.lower() not in item["family"].lower(): continue
        if use and not any(use.lower() in u.lower() for u in item["uses"]): continue
        result.append(item)

    if not DATASET_DIR.exists() or not result:
        for name, info in PLANT_DB.items():
            cid  = name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
            item = {**info, "id": cid, "name": name, "image_count": 0}
            if search and search.lower() not in name.lower(): continue
            result.append(item)

    return {"plants": result, "total": len(result)}


@app.get("/api/plants/{plant_id}")
def get_plant(plant_id: str):
    if DATASET_DIR.exists():
        for d in DATASET_DIR.iterdir():
            if not d.is_dir(): continue
            cid = d.name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
            if cid == plant_id:
                imgs    = list(d.glob("*.jpg")) + list(d.glob("*.jpeg")) + list(d.glob("*.png"))
                item    = enrich_class(d.name, len(imgs))
                samples = []
                for p in imgs[:10]:
                    with open(p, "rb") as f:
                        b64 = base64.b64encode(f.read()).decode()
                    samples.append(f"data:image/{p.suffix.lstrip('.')};base64,{b64}")
                item["samples"] = samples
                return item

    for name, info in PLANT_DB.items():
        cid = name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
        if cid == plant_id:
            return {**info, "id": cid, "name": name, "image_count": 0, "samples": []}

    raise HTTPException(status_code=404, detail="Plant not found")


@app.get("/api/dataset/stats")
def dataset_stats():
    if not DATASET_DIR.exists():
        return {"total_images": 0, "total_classes": 0, "per_class": [], "dataset_ready": False}
    per_class, total = [], 0
    for d in sorted(DATASET_DIR.iterdir()):
        if not d.is_dir(): continue
        imgs = list(d.glob("*.jpg")) + list(d.glob("*.jpeg")) + list(d.glob("*.png"))
        total += len(imgs)
        per_class.append({"name": d.name, "count": len(imgs)})
    return {"total_images": total, "total_classes": len(per_class), "per_class": per_class, "dataset_ready": total > 0, "model_trained": MODEL_PATH.exists()}


@app.get("/api/search")
def search(q: str = ""):
    q = q.lower().strip()
    if len(q) < 2: return {"results": [], "query": q}
    results = []
    for name, info in PLANT_DB.items():
        score = 0
        if q in name.lower():                                  score += 4
        if q in info.get("scientific", "").lower():            score += 3
        if q in info.get("hindi", "").lower():                 score += 2
        if q in info.get("tamil", "").lower():                 score += 2
        if any(q in u.lower() for u in info.get("uses", [])): score += 2
        if q in info.get("description", "").lower():           score += 1
        if score:
            cid = name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
            results.append({**info, "id": cid, "name": name, "score": score})
    results.sort(key=lambda x: x["score"], reverse=True)
    return {"results": results[:8], "query": q}


@app.get("/api/families")
def list_families():
    families = sorted(set(v["family"] for v in PLANT_DB.values() if v.get("family")))
    return {"families": families}


# ─── Predict Route ────────────────────────────────────────────────────────────
@app.post("/api/predict")
async def predict(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(503, "Model not trained yet. Call POST /api/train first.")
    if not labels:
        raise HTTPException(503, "Labels file missing. Re-train the model.")
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(400, f"Upload must be an image file (received: {file.content_type}).")

    try:
        import tensorflow as tf
        contents = await file.read()
        if len(contents) == 0:
            raise HTTPException(400, "Uploaded file is empty.")
        try:
            img = Image.open(io.BytesIO(contents)).convert("RGB").resize(IMG_SIZE)
        except Exception:
            raise HTTPException(400, "Could not decode image. Please upload a valid JPG or PNG.")

        arr   = np.expand_dims(np.array(img, dtype=np.float32), 0)
        preds = model.predict(arr, verbose=0)
        if preds is None or len(preds) == 0:
            raise HTTPException(500, "Model returned empty predictions.")
        preds = preds[0]

        top_n = min(5, len(labels))
        top5  = np.argsort(preds)[::-1][:top_n]

        predictions = []
        for rank, idx in enumerate(top5):
            idx = int(idx)
            if idx >= len(labels): continue
            name = labels[idx]
            info = PLANT_DB.get(name, {})
            cid  = name.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("--", "-")
            predictions.append({
                "rank":                 rank + 1,
                "id":                   cid,
                "name":                 name,
                "confidence":           round(float(preds[idx]) * 100, 2),
                "scientific":           info.get("scientific", ""),
                "family":               info.get("family", ""),
                "hindi":                info.get("hindi", ""),
                "tamil":                info.get("tamil", ""),
                "uses":                 info.get("uses", []),
                "parts_used":           info.get("parts_used", ""),
                "habitat":              info.get("habitat", ""),
                "description":          info.get("description", ""),
                "ayurvedic_properties": info.get("ayurvedic_properties", ""),
                "caution":              info.get("caution"),
                "color":                info.get("color", "#4a7c59"),
            })

        if not predictions:
            raise HTTPException(500, "No valid predictions generated.")

        b64  = base64.b64encode(contents).decode()
        mime = file.content_type or "image/jpeg"
        return {"predictions": predictions, "top": predictions[0], "preview": f"data:{mime};base64,{b64}"}

    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Predict error: {e}")
        raise HTTPException(500, f"Prediction failed: {str(e)}")


# ─── Training Routes ──────────────────────────────────────────────────────────
@app.post("/api/train")
def train_model(epochs: int = 20, batch_size: int = 32):
    global training_log
    if training_log["status"] == "running":
        raise HTTPException(409, "Training already in progress.")
    if not DATASET_DIR.exists():
        raise HTTPException(400, "Dataset not found.")
    class_dirs = [d for d in DATASET_DIR.iterdir() if d.is_dir()]
    if not class_dirs:
        raise HTTPException(400, "Dataset directory is empty.")
    training_log = {"status": "running", "progress": 0, "logs": ["Training started..."], "result": None}
    threading.Thread(target=run_training, args=(epochs, batch_size), daemon=True).start()
    return {"message": "Training started in background. Poll GET /api/train/status for progress."}


@app.get("/api/train/status")
def training_status():
    return training_log
@app.post("/api/train/reset")
def reset_training():
    global training_log
    training_log = {"status": "idle", "progress": 0, "logs": [], "result": None}
    return {"message": "Training state reset to idle."}
if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
