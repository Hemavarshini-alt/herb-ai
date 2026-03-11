function Report(){

const downloadReport = ()=>{

const data = "Plant: Tulsi\nBenefit: Cough relief"

const blob = new Blob([data],{type:"text/plain"})

const link = document.createElement("a")

link.href = URL.createObjectURL(blob)

link.download = "plant_report.txt"

link.click()

}

return(

<div className="page-center">

<div className="card">

<h2>Generate Report</h2>

<button onClick={downloadReport}>
Download Report
</button>

</div>

</div>

)

}

export default Report