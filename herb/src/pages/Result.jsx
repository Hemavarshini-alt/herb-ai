import { useLocation, useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"

const API_BASE = "http://localhost:8000"

// ── Full Plant Database (frontend fallback for missing backend fields) ────────
const PLANT_DB = {
  "Aloevera": {
    scientific: "Aloe barbadensis miller", family: "Asphodelaceae",
    hindi: "Ghritkumari / Gwarpatha", tamil: "Katrazhai",
    uses: ["Skin Healing", "Burns Relief", "Digestive Aid", "Immune Boost", "Anti-inflammatory"],
    parts_used: "Leaf gel, Leaf latex",
    habitat: "Dry tropical and subtropical regions; widely cultivated worldwide",
    description: "One of the most widely used medicinal plants globally. The thick succulent leaves contain a clear gel that soothes burns, wounds, and skin irritations. Aloe vera juice aids digestion and boosts immunity. The plant has been used medicinally for over 6000 years.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Madhura (sweet) | Guna: Guru (heavy), Snigdha (oily) | Veerya: Sheet (cold) | Balances all three doshas",
    caution: "Oral latex consumption may cause diarrhea and electrolyte imbalance. Avoid during pregnancy.",
    color: "#107a08",
  },
  "Amla": {
    scientific: "Phyllanthus emblica", family: "Phyllanthaceae",
    hindi: "Amla / Aonla", tamil: "Nelli",
    uses: ["Vitamin C Source", "Hair Growth", "Antioxidant", "Digestive Aid", "Immunity Boost"],
    parts_used: "Fruit, Seeds, Leaves, Bark, Root",
    habitat: "Tropical and subtropical regions of South Asia; deciduous forests",
    description: "Indian Gooseberry — one of the richest natural sources of Vitamin C. A cornerstone of Ayurveda used in Chyawanprash and Triphala. Strengthens hair, improves digestion, and boosts immunity.",
    ayurvedic_properties: "Contains all 5 tastes except salty | Vipaka: Madhura (sweet) | Balances all three doshas especially Pitta",
    caution: "May interact with blood thinners. High doses may cause loose stools.",
    color: "#067541",
  },
  "Tulasi": {
    scientific: "Ocimum tenuiflorum", family: "Lamiaceae",
    hindi: "Tulsi", tamil: "Thulasi",
    uses: ["Adaptogen", "Antibacterial", "Antiviral", "Immunomodulator", "Stress Relief", "Respiratory Health"],
    parts_used: "Leaves, Seeds, Root, Whole plant",
    habitat: "Indian subcontinent; tropical Asia",
    description: "Holy Basil — the most sacred plant in Ayurveda. Used for over 3000 years for stress, respiratory disorders, and immunity. Clinical studies confirm antiviral, antibacterial, and adaptogenic properties.",
    ayurvedic_properties: "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Queen of herbs | Tridoshahara",
    caution: "May thin blood — stop 2 weeks before surgery. Avoid excess during pregnancy.",
    color: "#2d6a4f",
  },
  "Neem": {
    scientific: "Azadirachta indica", family: "Meliaceae",
    hindi: "Neem", tamil: "Veppam",
    uses: ["Antibacterial", "Antifungal", "Blood Purifier", "Pesticide", "Dental Care", "Antiviral"],
    parts_used: "Leaves, Bark, Seeds, Oil, Flowers, Root",
    habitat: "Indian subcontinent; thrives in tropical and subtropical dry regions",
    description: "Village pharmacy of India. Every part has medicinal value — skin diseases, infections, oral health, and as a natural pesticide. WHO recognizes neem as a source of 21st century medicines.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold) | Sarva Roga Nivarini",
    caution: "Neem oil is toxic internally — external use only. Avoid giving to children.",
    color: "#2d6a4f",
  },
  "Ashwagandha": {
    scientific: "Withania somnifera", family: "Solanaceae",
    hindi: "Ashwagandha", tamil: "Amukkuram",
    uses: ["Stress Relief", "Adaptogen", "Energy Booster", "Anti-inflammatory", "Sleep Aid"],
    parts_used: "Root, Leaves, Berries",
    habitat: "Dry regions of India, North Africa, Mediterranean",
    description: "Indian Ginseng. Clinical studies confirm it reduces cortisol levels by up to 30%, improves strength and stamina, enhances sleep quality. Used medicinally for over 3000 years.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Ushna (hot) | Balances Vata and Kapha",
    caution: "Avoid during pregnancy. May cause drowsiness. Interacts with thyroid medications.",
    color: "#04651a",
  },
  "Brahmi": {
    scientific: "Bacopa monnieri", family: "Plantaginaceae",
    hindi: "Brahmi", tamil: "Brahmi / Neer Brahmi",
    uses: ["Memory Boost", "Anxiety Relief", "Neuroprotective", "Anti-epileptic", "Antioxidant"],
    parts_used: "Whole plant (aerial parts)",
    habitat: "Wetlands, marshes in tropical and subtropical regions",
    description: "The brain tonic of Ayurveda. Clinical trials confirm bacosides improve memory formation, reduce anxiety, and protect neurons. Modern research supports its role in managing ADHD and Alzheimer's.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold) | Best Medhya Rasayana (brain tonic)",
    caution: "May cause nausea at high doses — take with food. Consult doctor if on sedatives.",
    color: "#01592d",
  },
  "Hibiscus": {
    scientific: "Hibiscus rosa-sinensis", family: "Malvaceae",
    hindi: "Gurhal / Jasund", tamil: "Chemparuthi",
    uses: ["Hair Care", "Antihypertensive", "Menstrual Disorders", "Skin Care", "Antioxidant"],
    parts_used: "Flowers, Leaves, Root",
    habitat: "Tropical and subtropical regions; widely cultivated",
    description: "Flowers are rich in anthocyanins. Clinical studies show significant blood pressure reduction. Used extensively for hair growth and preventing premature graying.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold) | Balances Pitta",
    caution: "May lower blood pressure — monitor if on antihypertensives.",
    color: "#045e12",
  },
  "Jasmine": {
    scientific: "Jasminum officinale", family: "Oleaceae",
    hindi: "Chameli / Juhi", tamil: "Mullai / Malligai",
    uses: ["Aromatherapy", "Antiseptic", "Uterine Tonic", "Antidepressant", "Skin Care"],
    parts_used: "Flowers, Leaves, Root",
    habitat: "Tropical and warm temperate regions",
    description: "Sacred flower in Indian culture. Jasmine essential oil is one of the most expensive natural perfume ingredients. Used medicinally as antiseptic, antidepressant, and for uterine disorders.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold)",
    caution: "Avoid concentrated forms during pregnancy.",
    color: "#066513",
  },
  "Mango": {
    scientific: "Mangifera indica", family: "Anacardiaceae",
    hindi: "Aam", tamil: "Maambalam / Maa",
    uses: ["Antidiabetic", "Antioxidant", "Digestive", "Antimicrobial", "Immune Boost", "Eye Health"],
    parts_used: "Fruit, Leaves, Bark, Seed kernel, Flowers",
    habitat: "South Asia; national fruit of India",
    description: "National fruit of India. Mango leaves used for diabetes management. Bark for diarrhea. Fruit is rich in beta-carotene, Vitamin C, and potassium.",
    ayurvedic_properties: "Ripe fruit: Rasa: Madhura (sweet) | Veerya: Ushna (hot) | Madhura Vipaka",
    caution: "Mango sap causes contact dermatitis in sensitive individuals.",
    color: "#075723",
  },
  "Pomegranate": {
    scientific: "Punica granatum", family: "Lythraceae",
    hindi: "Anar", tamil: "Mathulai",
    uses: ["Antioxidant", "Anti-inflammatory", "Antidiabetic", "Heart Health", "Anti-cancer"],
    parts_used: "Fruit, Rind, Seeds, Bark, Leaves, Flowers",
    habitat: "Iran and Northern India; cultivated throughout Mediterranean",
    description: "Pomegranate juice has 3× more antioxidants than red wine. Clinical studies confirm reduced blood pressure, cholesterol improvement, and potential anticancer effects.",
    ayurvedic_properties: "Rasa: Madhura (sweet), Amla (sour), Kashaya (astringent) | Tridoshahara | Hridya (cardiac tonic)",
    caution: "May interact with blood pressure medications and statins.",
    color: "#055123",
  },
  "Curry_Leaf": {
    scientific: "Murraya koenigii", family: "Rutaceae",
    hindi: "Kadi Patta / Meetha Neem", tamil: "Karuveppilai",
    uses: ["Antidiabetic", "Antioxidant", "Hair Growth", "Digestive Aid", "Cholesterol Reduction"],
    parts_used: "Leaves, Bark, Roots, Seeds",
    habitat: "Tropical and subtropical regions of South Asia",
    description: "Curry leaves are staple in South Indian cooking and Ayurveda. Rich in carbazole alkaloids with potent antioxidant effects. Clinical studies show significant antidiabetic effects.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Balances Kapha and Vata",
    caution: "May lower blood sugar — monitor if diabetic.",
    color: "#588157",
  },
  "Amruta_Balli": {
    scientific: "Tinospora cordifolia", family: "Menispermaceae",
    hindi: "Giloy / Guduchi", tamil: "Seenthil",
    uses: ["Immunity Boost", "Antidiabetic", "Anti-inflammatory", "Antioxidant", "Fever Relief"],
    parts_used: "Stem, Root, Leaves",
    habitat: "Tropical regions of India, Sri Lanka, Myanmar",
    description: "Giloy — widely used in Ayurveda as an immunity booster and adaptogen. Approved by India's Ministry of AYUSH for COVID-19 management.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Ushna (hot) | Tridoshic",
    caution: "May lower blood sugar. Avoid during pregnancy.",
    color: "#046321",
  },
  "Gauva": {
    scientific: "Psidium guajava", family: "Myrtaceae",
    hindi: "Amrood", tamil: "Koiyaa / Goyyaa",
    uses: ["Antidiarrheal", "Antioxidant", "Antidiabetic", "Antimicrobial", "Vitamin C Source"],
    parts_used: "Leaves, Fruit, Bark, Roots",
    habitat: "Tropical Americas; widely cultivated throughout tropical Asia",
    description: "Guava leaves widely used for diarrhea, stomach pain, and diabetes management. Fruit has 4× more Vitamin C than oranges.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold) | Balances Kapha and Pitta",
    caution: "Excessive leaf tea may cause constipation.",
    color: "#024f17",
  },
  "Doddapatre": {
    scientific: "Plectranthus amboinicus", family: "Lamiaceae",
    hindi: "Patharchur / Ajwain Patta", tamil: "Karpooravalli",
    uses: ["Respiratory Relief", "Antibacterial", "Antifungal", "Antipyretic", "Cough Relief"],
    parts_used: "Leaves",
    habitat: "Tropical Africa and Asia; widely cultivated as kitchen herb",
    description: "Indian Borage — popular home remedy for respiratory infections, fever, and headaches. Leaves boiled in water for steam inhalation during colds.",
    ayurvedic_properties: "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Pacifies Kapha and Vata",
    caution: "Avoid during pregnancy.",
    color: "#045b2f",
  },
  "Nooni": {
    scientific: "Morinda citrifolia", family: "Rubiaceae",
    hindi: "Aal / Indian Mulberry", tamil: "Noni",
    uses: ["Anticancer", "Analgesic", "Immunostimulant", "Antiviral", "Anti-inflammatory"],
    parts_used: "Fruit, Leaves, Bark, Root",
    habitat: "Southeast Asia and Pacific Islands",
    description: "Noni fruit used for over 2000 years for pain relief, immune support, and anti-inflammatory purposes.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot)",
    caution: "High potassium — dangerous for kidney patients.",
    color: "#045e2c",
  },
  "Pappaya": {
    scientific: "Carica papaya", family: "Caricaceae",
    hindi: "Papita", tamil: "Pappaali",
    uses: ["Digestive Aid", "Platelet Boost", "Wound Healing", "Anthelmintic", "Antidiabetic"],
    parts_used: "Fruit, Leaves, Seeds, Latex, Root",
    habitat: "Tropical Americas; now cultivated throughout tropics",
    description: "Papaya leaves boost platelet count in dengue fever. Enzyme papain aids digestion and wound healing. Seeds expel intestinal worms.",
    ayurvedic_properties: "Ripe fruit: Madhura (sweet), Snigdha (oily), Pachana (digestive)",
    caution: "Unripe papaya causes uterine contractions — strictly avoid during pregnancy.",
    color: "#026217",
  },
  "Mint": {
    scientific: "Mentha spicata", family: "Lamiaceae",
    hindi: "Pudina", tamil: "Pudhina",
    uses: ["Digestive Aid", "Headache Relief", "Antibacterial", "Cooling Effect", "Oral Health"],
    parts_used: "Leaves, Essential oil",
    habitat: "Europe and Southwest Asia; widely cultivated globally",
    description: "Used for digestive problems, nausea, and headaches. Menthol provides cooling sensation. Mint tea reduces IBS symptoms.",
    ayurvedic_properties: "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Sheet (cold) | Tridoshahara",
    caution: "Peppermint oil should not be applied to infants' faces.",
    color: "#045a25",
  },
  "Lemon": {
    scientific: "Citrus limon", family: "Rutaceae",
    hindi: "Nimbu", tamil: "Elumichai",
    uses: ["Vitamin C Source", "Digestive Aid", "Antibacterial", "Skin Care", "Immunity Boost"],
    parts_used: "Fruit, Juice, Peel, Leaves",
    habitat: "Subtropical and tropical regions; widely cultivated globally",
    description: "Rich in Vitamin C and citric acid. Lemon peel contains limonene with anticancer properties. Used across all traditional medicine systems.",
    ayurvedic_properties: "Rasa: Amla (sour) | Veerya: Ushna (hot) | Excellent digestive and appetizer herb",
    caution: "Excessive lemon juice erodes tooth enamel. May worsen acid reflux.",
    color: "#056216",
  },
  "Rose": {
    scientific: "Rosa damascena", family: "Rosaceae",
    hindi: "Gulab", tamil: "Roja",
    uses: ["Aromatherapy", "Skin Care", "Anti-inflammatory", "Antidepressant", "Digestive Aid"],
    parts_used: "Petals, Rose water, Rose hip, Leaves",
    habitat: "Bulgaria, Turkey, Iran; cultivated worldwide",
    description: "Rose petals and rose water used for skin care, cooling, and uplifting mood. Gulkand (rose jam) is a famous Ayurvedic summer tonic.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Sheet (cold) | Hridya (cardiac tonic)",
    caution: "Rose essential oil must be diluted before skin application.",
    color: "#0a833e",
  },
  "Henna": {
    scientific: "Lawsonia inermis", family: "Lythraceae",
    hindi: "Mehndi", tamil: "Marudhaani",
    uses: ["Skin Cooling", "Antibacterial", "Hair Dye", "Wound Healing", "Antifungal"],
    parts_used: "Leaves, Seeds, Bark, Flowers",
    habitat: "Arid regions of North Africa, South Asia, and Middle East",
    description: "Henna contains lawsone responsible for its orange-red dye and medicinal properties. One of the oldest cosmetic plants — used for over 9000 years.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Tikta (bitter) | Veerya: Sheet (cold) | Excellent for skin diseases",
    caution: "Black henna with PPD causes severe allergic reactions. Avoid in G6PD deficiency.",
    color: "#0a6d2b",
  },
  "Pepper": {
    scientific: "Piper nigrum", family: "Piperaceae",
    hindi: "Kali Mirch", tamil: "Milagu",
    uses: ["Digestive Aid", "Antibacterial", "Antioxidant", "Respiratory Relief", "Bioenhancer"],
    parts_used: "Fruit (berries), Root",
    habitat: "Tropical South India (Kerala, Karnataka)",
    description: "King of Spices — piperine enhances bioavailability of curcumin by 2000%. One of the world's oldest traded spices.",
    ayurvedic_properties: "Rasa: Katu (pungent) | Veerya: Ushna (hot) | Part of Trikatu formula | Excellent Kapha pacifier",
    caution: "High doses may irritate gastric mucosa. Avoid in peptic ulcer.",
    color: "#085e14",
  },
  "Castor": {
    scientific: "Ricinus communis", family: "Euphorbiaceae",
    hindi: "Arandi", tamil: "Amanakku",
    uses: ["Laxative", "Anti-inflammatory", "Skin Care", "Joint Pain Relief", "Hair Growth"],
    parts_used: "Seed oil, Leaves, Roots, Bark",
    habitat: "Tropical and subtropical regions worldwide",
    description: "Castor oil is a powerful osmotic laxative and anti-inflammatory. Applied topically for joint pain, skin conditions, and hair growth.",
    ayurvedic_properties: "Rasa: Madhura (sweet), Katu (pungent) | Veerya: Ushna (hot) | Best Vata pacifying herb",
    caution: "Seeds are EXTREMELY TOXIC — contain ricin. Only refined oil is safe.",
    color: "#15840f",
  },
  "Lemon_grass": {
    scientific: "Cymbopogon citratus", family: "Poaceae",
    hindi: "Lemon Ghas / Hari Chai", tamil: "Vasanai Pillu",
    uses: ["Antibacterial", "Antifungal", "Anxiety Relief", "Digestive Aid", "Fever Reduction"],
    parts_used: "Leaves, Stem, Essential oil",
    habitat: "Tropical and subtropical regions of Asia and Africa",
    description: "Lemongrass tea reduces anxiety, fever, and digestive problems. One of the most consumed herbal teas globally.",
    ayurvedic_properties: "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Kapha-Vata pacifier",
    caution: "Avoid high doses during pregnancy.",
    color: "#056925",
  },
  "Ashoka": {
    scientific: "Saraca asoca", family: "Fabaceae",
    hindi: "Ashoka", tamil: "Asogam",
    uses: ["Uterine Health", "Anti-inflammatory", "Antioxidant", "Skin Care", "Menstrual Disorders"],
    parts_used: "Bark, Flowers, Seeds, Leaves",
    habitat: "Evergreen forests of Indian subcontinent",
    description: "Sacred tree in Ayurveda and Buddhism. Primarily used for uterine disorders and menstrual irregularities. One of the 'Ashta Varga' — eight most important herbs in Ayurveda.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Tikta (bitter) | Veerya: Sheet (cold) | Balances Kapha and Pitta",
    caution: "Prolonged use may affect hormone levels.",
    color: "#097e09",
  },
  "Bamboo": {
    scientific: "Bambusa vulgaris", family: "Poaceae",
    hindi: "Baans", tamil: "Mungil",
    uses: ["Wound Healing", "Antibacterial", "Digestive Aid", "Anti-inflammatory", "Bone Health"],
    parts_used: "Shoots, Leaves, Stem internodes (tabasheer)",
    habitat: "Tropical and subtropical Asia; riverbanks and forests",
    description: "Young bamboo shoots contain bioactive compounds. Bamboo silica (tabasheer) used in Ayurveda for respiratory and bone health.",
    ayurvedic_properties: "Vanshalochan: Rasa: Madhura, Tikta | Veerya: Sheet (cold) | Used for cough and asthma",
    caution: "Raw young shoots contain cyanogenic glycosides — must be cooked.",
    color: "#065115",
  },
  "Arali": {
    scientific: "Nerium oleander", family: "Apocynaceae",
    hindi: "Kaner", tamil: "Arali",
    uses: ["Cardiac Research", "Anticancer Research", "Antimicrobial"],
    parts_used: "Leaves, Bark, Roots (research only)",
    habitat: "Mediterranean region, South Asia",
    description: "Extremely toxic shrub under research for cardiac glycosides and anticancer compounds (oleandrin, neriine).",
    ayurvedic_properties: "Classified as a toxic plant (Upavisha) in Ayurveda | Used only in highly processed form",
    caution: "⚠️ EXTREMELY TOXIC — all parts are poisonous. Never ingest. Keep away from children.",
    color: "#054805",
  },
  "Betel": {
    scientific: "Piper betle", family: "Piperaceae",
    hindi: "Paan", tamil: "Vettrilai",
    uses: ["Antiseptic", "Digestive", "Analgesic", "Oral Health", "Wound Healing"],
    parts_used: "Leaves",
    habitat: "Tropical Asia; cultivated as a climbing herb",
    description: "Betel leaves contain essential oils with strong antimicrobial properties. Used as mouth freshener and in Ayurvedic preparations.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Balances Kapha",
    caution: "Chewing with tobacco and areca nut significantly increases oral cancer risk.",
    color: "#52b788",
  },
  "Honge": {
    scientific: "Pongamia pinnata", family: "Fabaceae",
    hindi: "Karanj", tamil: "Pungam",
    uses: ["Skin Diseases", "Wound Healing", "Antiparasitic", "Anti-inflammatory", "Dental Care"],
    parts_used: "Seed oil, Leaves, Bark, Roots, Flowers",
    habitat: "Tropical and subtropical Asia; river banks",
    description: "Karanja oil used for scabies, psoriasis, and herpes. Bark extract for bleeding gums and dental hygiene.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Excellent for skin diseases",
    caution: "Seed oil is non-edible and toxic internally. External use only.",
    color: "#026c22",
  },
  "Insulin": {
    scientific: "Costus igneus", family: "Costaceae",
    hindi: "Insulin Plant / Keukand", tamil: "Insulin Koovai",
    uses: ["Antidiabetic", "Blood Sugar Control", "Kidney Health", "Antioxidant", "Diuretic"],
    parts_used: "Leaves",
    habitat: "Tropical regions; cultivated widely in India",
    description: "Insulin plant leaves chewed to help control blood sugar levels. Contains corosolic acid and triterpenoids that improve insulin sensitivity.",
    ayurvedic_properties: "Considered Tikta (bitter), Kashaya (astringent) | Balances Kapha",
    caution: "Not a substitute for prescribed diabetes medication. Risk of hypoglycemia.",
    color: "#037427",
  },
  "Geranium": {
    scientific: "Pelargonium graveolens", family: "Geraniaceae",
    hindi: "Geranium", tamil: "Geranium",
    uses: ["Aromatherapy", "Antibacterial", "Antifungal", "Skin Care", "Anxiety Relief"],
    parts_used: "Leaves, Flowers, Essential oil",
    habitat: "South Africa; widely cultivated in subtropical regions",
    description: "Rose geranium widely used in aromatherapy for stress, anxiety, and hormonal balance. Strong antibacterial and antifungal properties.",
    ayurvedic_properties: "Cooling in nature | Balances Pitta dosha | Supports emotional balance",
    caution: "Always dilute essential oil before skin application. Avoid during pregnancy.",
    color: "#0c4e07",
  },
  "Ekka": {
    scientific: "Calotropis gigantea", family: "Apocynaceae",
    hindi: "Aak / Madar", tamil: "Erukku",
    uses: ["Analgesic", "Anti-inflammatory", "Wound Healing", "Antimicrobial", "Anthelmintic"],
    parts_used: "Leaves, Root bark, Latex, Flowers",
    habitat: "Wasteland, sandy soils, and roadsides in tropical regions",
    description: "Crown flower used in traditional medicine for pain, inflammation, and skin conditions.",
    ayurvedic_properties: "Rasa: Katu (pungent), Tikta (bitter) | Veerya: Ushna (hot) | Important Upavisha plant",
    caution: "⚠️ TOXIC — latex is corrosive. Use only under expert guidance.",
    color: "#077322",
  },
  "Ganike": {
    scientific: "Solanum nigrum", family: "Solanaceae",
    hindi: "Makoi", tamil: "Manathakkali",
    uses: ["Liver Protection", "Anti-inflammatory", "Antioxidant", "Fever Relief", "Diuretic", "Ulcer Healing"],
    parts_used: "Whole plant, Berries, Leaves",
    habitat: "Tropical and temperate regions worldwide; common weed",
    description: "Black nightshade used in Ayurveda for liver disorders, fever, and skin diseases. Ripe black berries are edible and nutritious.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Sheet (cold) | Best liver protective herb",
    caution: "Unripe green berries are toxic due to high solanine.",
    color: "#0e4f05",
  },
  "Nagadali": {
    scientific: "Artemisia nilagirica", family: "Asteraceae",
    hindi: "Jangli Tulsi", tamil: "Masipatri",
    uses: ["Antimicrobial", "Anti-inflammatory", "Fever Relief", "Wound Healing", "Anthelmintic"],
    parts_used: "Leaves, Whole plant",
    habitat: "Nilgiri hills and Western Ghats of India",
    description: "Indian mugwort of the Nilgiris — aromatic herb used in tribal and folk medicine for fever, wounds, and infections.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Katu (pungent) | Veerya: Ushna (hot) | Pacifies Kapha and Vata",
    caution: "Avoid during pregnancy — may stimulate uterine contractions.",
    color: "#06582f",
  },
  "Nithyapushpa": {
    scientific: "Catharanthus roseus", family: "Apocynaceae",
    hindi: "Sadabahar", tamil: "Nithyakalyani",
    uses: ["Anticancer", "Antidiabetic", "Antihypertensive", "Antimicrobial", "Wound Healing"],
    parts_used: "Leaves, Roots, Whole plant",
    habitat: "Madagascar; now naturalized throughout tropical regions",
    description: "Periwinkle contains vincristine and vinblastine — two of the most important anticancer drugs used in leukemia treatment.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Classified as Upavisha (semi-toxic)",
    caution: "⚠️ TOXIC — contains potent alkaloids. Use only under medical supervision.",
    color: "#0b692c",
  },
  "Raktachandini": {
    scientific: "Bixa orellana", family: "Bixaceae",
    hindi: "Sinduri / Latkan", tamil: "Jabara Kismis",
    uses: ["Antimicrobial", "Anti-inflammatory", "Antioxidant", "Skin Care", "Fever Relief"],
    parts_used: "Seeds, Leaves, Root bark",
    habitat: "Tropical Americas; naturalized in tropical Asia and Africa",
    description: "Annatto plant — source of natural red food colorant. Seeds contain bixin with antioxidant properties. Leaves used for fever and antimicrobial purposes.",
    ayurvedic_properties: "Rasa: Tikta (bitter), Kashaya (astringent) | Veerya: Sheet (cold)",
    caution: "Generally safe. High doses may lower blood sugar and pressure.",
    color: "#0ceb2d",
  },
  "Sapota": {
    scientific: "Manilkara zapota", family: "Sapotaceae",
    hindi: "Chiku / Sapota", tamil: "Sapotaa / Chikku",
    uses: ["Energy Boost", "Digestive Aid", "Antidiarrheal", "Anti-inflammatory", "Antioxidant"],
    parts_used: "Fruit, Bark, Seeds, Leaves",
    habitat: "Central America; widely cultivated in tropical Asia",
    description: "Sapota fruit is rich in natural sugars, dietary fiber, vitamins, and minerals. Bark decoction for fever and diarrhea.",
    ayurvedic_properties: "Rasa: Madhura (sweet) | Veerya: Sheet (cold) | Balances Vata and Pitta | Brihana (nourishing)",
    caution: "High glycemic index — diabetics should consume in moderation.",
    color: "#1acc2c",
  },
  "Avacado": {
    scientific: "Persea americana", family: "Lauraceae",
    hindi: "Makhanphal", tamil: "Vennai Pazham",
    uses: ["Heart Health", "Antioxidant", "Skin Moisturizer", "Anti-inflammatory", "Digestive Aid"],
    parts_used: "Fruit pulp, Oil, Leaves, Seeds",
    habitat: "Originally from Mexico and Central America; now cultivated in tropical regions",
    description: "Rich in monounsaturated fats, potassium, and vitamins. Regular consumption improves cholesterol profiles and reduces cardiovascular disease risk.",
    ayurvedic_properties: "Snigdha (oily), Madhura (sweet) | Balances Vata dosha | Supports Ojas (vital energy)",
    caution: "High caloric content — moderate consumption advised.",
    color: "#588157",
  },
  "Betel_Nut": {
    scientific: "Areca catechu", family: "Arecaceae",
    hindi: "Supari", tamil: "Pakku",
    uses: ["Digestive Aid", "Anthelmintic", "Mouth Freshener"],
    parts_used: "Seed (nut), Husk, Roots",
    habitat: "Tropical Asia; cultivated in coconut plantation regions",
    description: "Areca nut used as a digestive aid and anthelmintic traditionally. Modern research links habitual use to serious health risks.",
    ayurvedic_properties: "Rasa: Kashaya (astringent), Madhura (sweet) | Veerya: Ushna (hot)",
    caution: "⚠️ IARC Group 1 carcinogen when chewed regularly. Linked to oral cancer. WHO advises against habitual use.",
    color: "#0e9238",
  },
  "Wood_sorel": {
    scientific: "Oxalis corniculata", family: "Oxalidaceae",
    hindi: "Amrul / Tinpatia", tamil: "Puliyaarai",
    uses: ["Digestive Aid", "Antiscurvy", "Wound Healing", "Fever Relief", "Antibacterial"],
    parts_used: "Whole plant, Leaves",
    habitat: "Worldwide weed; found in gardens and disturbed soils",
    description: "Wood sorrel — rich in Vitamin C and oxalic acid. Used in traditional medicine for digestive problems and fever.",
    ayurvedic_properties: "Rasa: Amla (sour) | Veerya: Sheet (cold) | Used as urine normalizer",
    caution: "High oxalate content — avoid in kidney stone patients.",
    color: "#80b918",
  },
}

// ── Helper components ─────────────────────────────────────────────────────────
function InfoRow({ label, value }) {
  if (!value) return null
  return (
    <div style={{ display: "flex", gap: "10px", padding: "7px 0", borderBottom: "1px solid #f0f0f0", fontSize: "13.5px" }}>
      <span style={{ minWidth: "130px", color: "#777", fontWeight: 500, flexShrink: 0 }}>{label}</span>
      <span style={{ color: "#2a2a2a", lineHeight: 1.5 }}>{value}</span>
    </div>
  )
}

function Section({ icon, title, children, bg = "#f9fafb", border = "#e5e7eb" }) {
  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: "12px", padding: "16px", marginBottom: "14px" }}>
      <strong style={{ fontSize: "14px", color: "#333", display: "block", marginBottom: "10px" }}>
        {icon} {title}
      </strong>
      {children}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
function Result() {
  const location = useLocation()
  const navigate  = useNavigate()
  const data      = location.state
  const [saved, setSaved]   = useState(false)
  const [saveErr, setSaveErr] = useState(null)

  // ── Auto-save prediction to MongoDB on mount ──────────────────────────────
  useEffect(() => {
    if (!data?.top) return

    const saveHistory = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) return  // not logged in — skip save

        await fetch(`${API_BASE}/api/history/save`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({
            plant_name:  data.top.name,
            confidence:  data.top.confidence,
            scientific:  data.top.scientific  || "",
            uses:        data.top.uses        || [],
            description: data.top.description || "",
            color:       data.top.color       || "#4a7c59",
          }),
        })
        setSaved(true)
      } catch {
        setSaveErr("Could not save to history")
      }
    }

    saveHistory()
  }, [data])

  if (!data || !data.top) {
    return (
      <div className="page-center">
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>🌿</div>
          <h2>No Result Found</h2>
          <p style={{ color: "#666", marginBottom: "20px" }}>Please upload a plant image first.</p>
          <button
            onClick={() => navigate("/upload")}
            style={{ padding: "10px 24px", background: "#4a7c59", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "15px" }}
          >
            Upload Image
          </button>
        </div>
      </div>
    )
  }

  const raw     = data.top
  const preview = data.preview

  // Merge backend data with frontend PLANT_DB for complete info
  const db  = PLANT_DB[raw.name] || {}
  const top = {
    ...raw,
    scientific:           raw.scientific           || db.scientific           || "—",
    family:               raw.family               || db.family               || "",
    hindi:                raw.hindi                || db.hindi                || "",
    tamil:                raw.tamil                || db.tamil                || "",
    uses:                 (raw.uses?.length > 0)   ? raw.uses : (db.uses     || []),
    parts_used:           raw.parts_used           || db.parts_used           || "",
    habitat:              raw.habitat              || db.habitat              || "",
    description:          raw.description          || db.description          || "",
    ayurvedic_properties: raw.ayurvedic_properties || db.ayurvedic_properties || "",
    caution:              raw.caution              || db.caution              || null,
    color:                raw.color               || db.color                || "#4a7c59",
  }

  const confidenceColor =
    top.confidence >= 80 ? "#166534" :
    top.confidence >= 50 ? "#92400e" : "#991b1b"

  return (
    <div className="page-center">
      <div className="card" style={{ maxWidth: "660px", width: "100%" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "4px" }}>
          <h2 style={{ margin: 0 }}>🌿 Analysis Result</h2>
          {saved && (
            <span style={{ fontSize: "12px", color: "#166534", background: "#f0fdf4", border: "1px solid #86efac", borderRadius: "6px", padding: "3px 8px" }}>
              ✅ Saved to history
            </span>
          )}
        </div>
        <p style={{ color: "#666", fontSize: "13px", marginBottom: "20px" }}>
          AI-powered medicinal plant identification
        </p>

        {/* Image + Identity */}
        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "20px" }}>
          {preview && (
            <img
              src={preview}
              alt="Uploaded plant"
              style={{ width: "180px", height: "180px", objectFit: "cover", borderRadius: "12px", border: "3px solid", borderColor: top.color, flexShrink: 0 }}
            />
          )}

          <div style={{ flex: 1, minWidth: "180px" }}>
            <div style={{ display: "inline-block", background: top.color, color: "white", fontSize: "11px", fontWeight: 600, padding: "3px 10px", borderRadius: "999px", marginBottom: "8px", letterSpacing: "0.5px" }}>
              IDENTIFIED PLANT
            </div>

            <h3 style={{ margin: "0 0 2px", fontSize: "22px", color: "#1a1a1a" }}>{top.name}</h3>
            <p style={{ margin: "0 0 4px", color: "#666", fontStyle: "italic", fontSize: "14px" }}>{top.scientific}</p>

            {top.family && (
              <p style={{ margin: "0 0 10px", color: "#888", fontSize: "12px" }}>
                Family: <strong>{top.family}</strong>
              </p>
            )}

            {/* Language badges */}
            {(top.hindi || top.tamil) && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
                {top.hindi && (
                  <span style={{ background: "#fff3e0", border: "1px solid #ffe0b2", borderRadius: "6px", padding: "2px 8px", fontSize: "12px", color: "#e65100" }}>
                    🇮🇳 {top.hindi}
                  </span>
                )}
                {top.tamil && (
                  <span style={{ background: "#e8f5e9", border: "1px solid #c8e6c9", borderRadius: "6px", padding: "2px 8px", fontSize: "12px", color: "#2e7d32" }}>
                    🌴 {top.tamil}
                  </span>
                )}
              </div>
            )}

            {/* Confidence */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                <span style={{ color: "#555" }}>Confidence</span>
                <span style={{ fontWeight: 700, color: confidenceColor }}>{top.confidence}%</span>
              </div>
              <div style={{ background: "#e0e0e0", borderRadius: "999px", height: "8px", overflow: "hidden" }}>
                <div style={{ width: `${top.confidence}%`, height: "100%", background: top.color, borderRadius: "999px" }} />
              </div>
            </div>
          </div>
        </div>

        {/* About */}
        {top.description && (
          <Section icon="📋" title="About this Plant">
            <p style={{ margin: 0, fontSize: "14px", color: "#444", lineHeight: 1.65 }}>{top.description}</p>
          </Section>
        )}

        {/* Medical Benefits */}
        {top.uses.length > 0 && (
          <Section icon="💊" title="Medical Benefits" bg="#f0f7f4" border="#a7f3d0">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {top.uses.map((use, i) => (
                <span key={i} style={{
                  background: "white",
                  border: `1.5px solid ${top.color}44`,
                  borderLeft: `3px solid ${top.color}`,
                  borderRadius: "6px",
                  padding: "5px 12px",
                  fontSize: "13px",
                  color: "#333",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}>
                  <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: top.color, flexShrink: 0 }} />
                  {use}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Plant Details */}
        <Section icon="🔬" title="Plant Details">
          <InfoRow label="Parts Used" value={top.parts_used} />
          <InfoRow label="Habitat"    value={top.habitat} />
          <InfoRow label="Family"     value={top.family} />
          <InfoRow label="Hindi Name" value={top.hindi} />
          <InfoRow label="Tamil Name" value={top.tamil} />
        </Section>

        {/* Ayurvedic Properties */}
        {top.ayurvedic_properties && (
          <Section icon="🕉️" title="Ayurvedic Properties" bg="#fdf6e3" border="#f5deb3">
            <p style={{ margin: 0, fontSize: "13.5px", color: "#5c4827", lineHeight: 1.65 }}>
              {top.ayurvedic_properties}
            </p>
          </Section>
        )}

        {/* Caution */}
        {top.caution && (
          <div style={{
            background: top.caution.startsWith("⚠️") ? "#fff5f5" : "#fffbeb",
            border: `1px solid ${top.caution.startsWith("⚠️") ? "#fca5a5" : "#fde68a"}`,
            borderRadius: "10px",
            padding: "12px 16px",
            marginBottom: "14px",
            fontSize: "13.5px",
            color: top.caution.startsWith("⚠️") ? "#991b1b" : "#92400e",
            lineHeight: 1.6,
          }}>
            <strong>⚠️ Caution:</strong> {top.caution.replace(/^⚠️\s?/, "")}
          </div>
        )}

        {/* Disclaimer */}
        {/* <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px", padding: "10px 14px", fontSize: "12px", color: "#92400e", marginBottom: "20px" }}>
          ⚠️ <strong>Disclaimer:</strong> This is an AI-based prediction. Always consult a qualified medical professional before using any medicinal plant.
        </div> */}

        {/* Buttons */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            onClick={() => navigate("/upload")}
            style={{ padding: "10px 22px", background: "#4a7c59", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}
          >
            Upload Another
          </button>
          <button
            onClick={() => navigate("/report", { state: data })}
            style={{ padding: "10px 22px", background: "white", color: "#4a7c59", border: "2px solid #4a7c59", borderRadius: "8px", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}
          >
            Generate Report
          </button>
        </div>

      </div>
    </div>
  )
}

export default Result
