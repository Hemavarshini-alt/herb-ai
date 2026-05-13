import { useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"

function Dashboard() {
  const navigate = useNavigate()

  // Dynamic slogans
  const slogans = [
    "Nature itself is the best physician.",
    "Herbs are the friends of the physician and the pride of cooks.",
    "Let food be thy medicine and medicine be thy food.",
    "Healing plants teach us patience and balance.",
    "The earth has music for those who listen to nature.",
    "Small herbs can cure great illnesses."
  ]

  const [currentSlogan, setCurrentSlogan] = useState(0)

  // History state: array of { name, count }
  const [history, setHistory] = useState([])

  // Load history from localStorage on mount
  useEffect(() => {
    const savedHistory = JSON.parse(localStorage.getItem("uploadHistory")) || []
    setHistory(savedHistory)
  }, [])

  // Change slogan every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlogan((prev) => (prev + 1) % slogans.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  // Add upload record (simulate upload)
  const addUpload = (name) => {
    setHistory((prev) => {
      const existing = prev.find((item) => item.name === name)
      let updated
      if (existing) {
        updated = prev.map((item) =>
          item.name === name ? { ...item, count: item.count + 1 } : item
        )
      } else {
        updated = [...prev, { name, count: 1 }]
      }
      localStorage.setItem("uploadHistory", JSON.stringify(updated))
      return updated
    })
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        {/* Left menu */}
        <div className="dashboard-menu">
          <h1>🌿 Herb AI</h1>
          <p className="slogan">{slogans[currentSlogan]}</p>
          <button onClick={() => { navigate("/upload"); addUpload("Example Plant") }}>Upload Image</button>
          <button onClick={() => navigate("/plants")}>Plant Reference</button>
          <button onClick={() => navigate("/report")}>Generate Report</button>
        </div>

        {/* Right content */}
        <div className="dashboard-content">
          <h2>Welcome to your Herbal Assistant</h2>
          <p className="suggestion">
            Upload a plant image to identify its medicinal benefits instantly.
          </p>

          {/* <div className="history">
            <h3>Upload History</h3>
            {history.length === 0 ? (
              <p>No uploads yet.</p>
            ) : (
              <ul>
                {history.map((item, index) => (
                  <li key={index}>
                    {item.name} — Uploaded {item.count} {item.count > 1 ? "times" : "time"}
                  </li>
                ))}
              </ul>
            )}
          </div> */}
        </div>
      </div>
    </div>
  )
}

export default Dashboard