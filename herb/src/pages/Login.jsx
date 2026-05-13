import { useNavigate, Link } from "react-router-dom"
import { useState } from "react"

const API_BASE = "http://localhost:8000"

function Login() {
  const navigate = useNavigate()
  const [email, setEmail]       = useState("")
  const [password, setPassword] = useState("")
  const [error, setError]       = useState(null)
  const [loading, setLoading]   = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.detail || "Login failed")
      }

      // ── Save token + user info to localStorage ────────────────────────────
      localStorage.setItem("token", data.token)
      localStorage.setItem("user",  JSON.stringify(data.user))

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
        <h2>🌿 Login</h2>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p style={{ color: "#b91c1c", fontSize: "13px", margin: "6px 0" }}>
              ❌ {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p>New user? <Link to="/register">Register</Link></p>
      </div>
    </div>
  )
}

export default Login
