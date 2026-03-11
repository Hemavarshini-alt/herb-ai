import { useNavigate, Link } from "react-router-dom"
import { useState } from "react"

function Login(){

const navigate = useNavigate()

const [email,setEmail] = useState("")
const [password,setPassword] = useState("")

const handleLogin = (e)=>{
e.preventDefault()

// later connect MongoDB
navigate("/dashboard")
}

return(

<div className="page-center">

<div className="card">

<h2>Herb AI Login</h2>

<form onSubmit={handleLogin}>

<input
type="email"
placeholder="Email"
value={email}
onChange={(e)=>setEmail(e.target.value)}
/>

<input
type="password"
placeholder="Password"
value={password}
onChange={(e)=>setPassword(e.target.value)}
/>

<button type="submit">Login</button>

</form>

<p>New user? <Link to="/register">Register</Link></p>

</div>

</div>

)

}

export default Login