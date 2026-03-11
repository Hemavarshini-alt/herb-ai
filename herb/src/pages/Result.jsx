import { useNavigate } from "react-router-dom"

function Result(){

const navigate = useNavigate()

return(

<div className="page-center">
<div className="page-card"></div>

<div className="card">

<h2>Analysis Result</h2>

<h3>Plant Name: Tulsi</h3>

<p>
Tulsi is used for cough relief, immunity boosting and respiratory health.
</p>

<p className="disclaimer">
Disclaimer: This information is for educational reference only.
Consult a medical professional before using herbal medicines.
</p>

<button onClick={()=>navigate("/report")}>
Generate Report
</button>

</div>

</div>

)

}

export default Result