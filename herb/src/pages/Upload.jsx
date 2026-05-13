import { useNavigate } from "react-router-dom"
import { useState, useRef, useCallback } from "react"

const API_BASE = "http://localhost:8000"

function Upload() {
  const navigate = useNavigate()
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef(null)

  const processFile = useCallback(async (file) => {
    if (!file) return

    // ── Validate file type ──────────────────────────────────────────────────
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (JPG, PNG, WEBP, etc.)")
      return
    }

    // ── Validate file size (max 10 MB) ──────────────────────────────────────
    if (file.size > 10 * 1024 * 1024) {
      setError("File is too large. Please upload an image under 10 MB.")
      return
    }

    setPreview(URL.createObjectURL(file))
    setError(null)
    setLoading(true)

    const formData = new FormData()
    formData.append("file", file) // ✅ key must be "file" — matches FastAPI: File(...)

    try {
      const res = await fetch(`${API_BASE}/api/predict`, {
        method: "POST",
        body: formData,
        // ✅ Do NOT set Content-Type header — browser sets it automatically with boundary
      })

      // ── Handle non-200 responses ──────────────────────────────────────────
      if (!res.ok) {
        let detail = `Server error (${res.status})`
        try {
          const errData = await res.json()
          detail = errData.detail || detail
        } catch {
          // response body wasn't JSON — use status text
          detail = res.statusText || detail
        }

        // Friendly messages for known status codes
        if (res.status === 503) {
          throw new Error("Model not trained yet. Please train the model first via POST /api/train.")
        } else if (res.status === 400) {
          throw new Error("Invalid file. Please upload a valid plant image.")
        } else {
          throw new Error(detail)
        }
      }

      const data = await res.json()

      // ── Validate response shape ───────────────────────────────────────────
      if (!data.predictions || data.predictions.length === 0) {
        throw new Error("No predictions returned. The model may not recognize this image.")
      }

      console.log("📦 Prediction result:", data)

      // ── Navigate to result page ───────────────────────────────────────────
      navigate("/result", { state: data })

    } catch (err) {
      console.error("❌ Upload Error:", err)

      if (err.name === "TypeError" && err.message === "Failed to fetch") {
        setError(
          "Cannot connect to the backend. Make sure the FastAPI server is running on port 8000.\n" +
          "Run: uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
        )
      } else {
        setError(err.message || "Upload failed. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }, [navigate])

  // ── File input change handler ─────────────────────────────────────────────
  const handleFileInput = (e) => {
    const file = e.target.files[0]
    if (file) processFile(file)
  }

  // ── Drag-and-drop handlers ────────────────────────────────────────────────
  const handleDragOver = (e) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = () => setDragOver(false)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  const handleReset = () => {
    setPreview(null)
    setError(null)
    setLoading(false)
    if (inputRef.current) inputRef.current.value = ""
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="page-center">
      <div className="card">
        <h2>🌿 Upload Plant Image</h2>
        <p style={{ color: "#666", marginBottom: "16px", fontSize: "14px" }}>
          Upload a clear photo of a medicinal plant leaf or flower for identification.
        </p>

        {/* ── Drop Zone ──────────────────────────────────────────────────── */}
        {!preview && (
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? "#4a7c59" : "#ccc"}`,
              borderRadius: "12px",
              padding: "40px 24px",
              textAlign: "center",
              cursor: "pointer",
              background: dragOver ? "#f0f7f4" : "#fafafa",
              transition: "all 0.2s ease",
              marginBottom: "12px",
            }}
          >
            <div style={{ fontSize: "40px", marginBottom: "8px" }}>📷</div>
            <p style={{ margin: 0, color: "#555" }}>
              {dragOver
                ? "Drop the image here..."
                : "Click to select or drag & drop an image"}
            </p>
            <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#999" }}>
              Supports JPG, PNG, WEBP — max 10 MB
            </p>
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          disabled={loading}
          style={{ display: "none" }}
        />

        {/* ── Image Preview ───────────────────────────────────────────────── */}
        {preview && (
          <div style={{ textAlign: "center", marginTop: "12px" }}>
            <img
              src={preview}
              alt="Plant preview"
              style={{
                width: "220px",
                height: "220px",
                objectFit: "cover",
                borderRadius: "12px",
                border: "2px solid #e0e0e0",
              }}
            />
            {!loading && (
              <div style={{ marginTop: "10px" }}>
                <button
                  onClick={() => inputRef.current?.click()}
                  style={{
                    marginRight: "8px",
                    padding: "6px 14px",
                    borderRadius: "6px",
                    border: "1px solid #4a7c59",
                    background: "white",
                    color: "#4a7c59",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  Change Image
                </button>
                <button
                  onClick={handleReset}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "6px",
                    border: "1px solid #ccc",
                    background: "white",
                    color: "#666",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Loading State ───────────────────────────────────────────────── */}
        {loading && (
          <div style={{ textAlign: "center", marginTop: "16px" }}>
            <div
              style={{
                display: "inline-block",
                width: "24px",
                height: "24px",
                border: "3px solid #e0e0e0",
                borderTop: "3px solid #4a7c59",
                borderRadius: "50%",
                animation: "spin 0.8s linear infinite",
                marginBottom: "8px",
              }}
            />
            <p style={{ color: "#4a7c59", margin: 0, fontSize: "14px" }}>
              🔍 Analyzing plant image... please wait
            </p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* ── Error Message ───────────────────────────────────────────────── */}
        {error && (
          <div
            style={{
              marginTop: "14px",
              padding: "12px 16px",
              background: "#fff5f5",
              border: "1px solid #fca5a5",
              borderRadius: "8px",
              color: "#b91c1c",
              fontSize: "13px",
              whiteSpace: "pre-line",  // preserves newlines in multi-line errors
            }}
          >
            ❌ {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default Upload
