import { useNavigate } from "react-router-dom"
import { useState } from "react"

function Upload(){

const navigate = useNavigate()

const [image,setImage] = useState(null)

const handleUpload=(e)=>{

setImage(URL.createObjectURL(e.target.files[0]))

setTimeout(()=>{
navigate("/result")
},2000)

}

return(

<div className="page-center">
    <div className="page-card"></div>

<div className="card">

<h2>Upload Plant Image</h2>

<input type="file" onChange={handleUpload}/>

{image && <img src={image}/>}

</div>

</div>

)

}

export default Upload