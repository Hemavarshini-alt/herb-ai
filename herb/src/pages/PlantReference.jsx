import React from "react";
import tulsiImg from "../assets/tulsi.png";
import neemImg from "../assets/neem.png";
import aloeVeraImg from "../assets/aloevera.png";
import mintImg from "../assets/mint.png";
import turmericImg from "../assets/turmeric.png";
import hibiscusImg from "../assets/hibiscus.png"; // Added Hibiscus
// import "./PlantReference.css"

function PlantReference() {
  const plants = [
    { 
      name: "Tulsi🌿", 
      img: tulsiImg, 
      benefits: [
        "Relieves cough and cold",
        "Boosts immunity",
        "Reduces stress",
        "Promotes respiratory health"
      ]
    },
    { 
      name: "Neem🌿", 
      img: neemImg, 
      benefits: [
        "Antibacterial properties",
        "Improves skin health",
        "Detoxifies blood",
        "Supports oral hygiene"
      ]
    },
    { 
      name: "Aloe Vera🌿", 
      img: aloeVeraImg, 
      benefits: [
        "Treats skin burns and wounds",
        "Moisturizes skin",
        "Promotes hair health",
        "Aids digestion"
      ]
    },
    { 
      name: "Mint🌿", 
      img: mintImg, 
      benefits: [
        "Improves digestion",
        "Freshens breath",
        "Reduces nausea",
        "Relieves headaches"
      ]
    },
    { 
      name: "Turmeric🌿", 
      img: turmericImg, 
      benefits: [
        "Anti-inflammatory",
        "Pain relief",
        "Rich in antioxidants",
        "Supports liver health"
      ]
    },
    {
      name: "Hibiscus🌿",
      img: hibiscusImg,
      benefits: [
        "Boosts hair growth",
        "Improves skin health",
        "Rich in antioxidants",
        "Helps in digestion"
      ]
    }
  ];

  return (
    <div className="plant-page-center">
      <h2>Medicinal Plant Reference🌿</h2>
      <div 
        className="plant-grid" 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(3, 1fr)", 
          gap: "25px", 
          marginTop: "20px" 
        }}
      >
        {plants.map((plant, index) => (
          <div 
            className="plant-card" 
            key={index} 
            style={{ 
              display: "flex", 
              alignItems: "flex-start", 
              gap: "20px", 
              padding: "25px", 
              borderRadius: "15px",
              background: "rgba(192, 194, 169, 0.9)",
              boxShadow: "0 8px 25px rgba(0,0,0,0.3)"
            }}
          >
            {/* Left: Name + Benefits */}
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: "20px", marginBottom: "15px" }}>{plant.name}</h3>
              <ul style={{ listStyleType: "none", paddingLeft: "0", fontSize: "16px", lineHeight: "1.6" }}>
                {plant.benefits.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>
            

            {/* Right: Image */}
            <img 
              src={plant.img} 
              alt={plant.name} 
              style={{ width: "120px", height: "160px", objectFit: "cover", borderRadius: "10px" }} 
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default PlantReference;