import { Link } from "react-router-dom"

function Navbar(){

 return(

  <div className="navbar">

   <h2>Herb AI 🌿</h2>

   <div>

    <Link to="/dashboard">Dashboard</Link>

    <Link to="/upload">Upload</Link>

    <Link to="/plants">Plants</Link>

    <Link to="/report">Report</Link>

   </div>

  </div>

 )

}

export default Navbar