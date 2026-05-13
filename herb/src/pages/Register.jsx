import { useNavigate, Link } from "react-router-dom"
import { useState } from "react"

const API_BASE = "http://localhost:8000"

function Register() {
  const navigate = useNavigate()
  const [name, setName]         = useState("")
  const [email, setEmail]       = useState("")
  const [password, setPassword] = useState("")
  const [error, setError]       = useState(null)
  const [loading, setLoading]   = useState(false)

  const handleRegister = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.detail || "Registration failed")
      }

      // ── Save token + user info ────────────────────────────────────────────
      localStorage.setItem("token", data.token)
      localStorage.setItem("user",  JSON.stringify(data.user))

      alert("✅ Registered Successfully!")
      navigate("/dashboard")
    } catch (err) {
      setError(err.message || "Cannot connect to server")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-center">
      <div className="card">
        <h2>🌿 Register</h2>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          {error && (
            <p style={{ color: "#b91c1c", fontSize: "13px", margin: "6px 0" }}>
              ❌ {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p>Already have account? <Link to="/">Login</Link></p>
      </div>
    </div>
  )
}

export default Register
