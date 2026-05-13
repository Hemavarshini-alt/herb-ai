import { useState } from "react";

function Report() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const downloadReport = async () => {
    setLoading(true);
    setError("");

    try {
      // 1. Fetch history from your API
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:8000/api/history", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to fetch history");
      const data = await res.json();
      const history = data.history || [];

      if (history.length === 0) {
        setError("No history found to generate report.");
        setLoading(false);
        return;
      }

      // 2. Build PDF using jsPDF (loaded from CDN via script tag)
      // We'll generate HTML string and use window.print approach
      // since jsPDF may not be available — using pure HTML-to-PDF via iframe
      generatePDF(history);
    } catch (err) {
      setError("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = (history) => {
    const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const rows = history
      .map(
        (item, i) => `
        <tr style="background:${i % 2 === 0 ? "#f9fafb" : "#ffffff"}">
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;">${i + 1}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;">
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${item.color || "#4a7c59"};margin-right:8px;vertical-align:middle;"></span>
            <strong>${item.plant_name}</strong>
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-style:italic;color:#6b7280;">${item.scientific || "-"}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;">${item.confidence != null ? item.confidence + "%" : "-"}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;">
            ${(item.uses || []).slice(0, 3).join(", ") || "-"}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
            ${item.saved_at ? new Date(item.saved_at).toLocaleDateString("en-IN") : "-"}
          </td>
        </tr>
      `
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8"/>
        <title>HerbAI Plant Report</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap');
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Source Sans 3', sans-serif; color: #1f2937; background: #fff; padding: 40px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 3px solid #2d6a4f; }
          .brand { font-family: 'Playfair Display', serif; font-size: 28px; color: #2d6a4f; }
          .brand span { color: #52b788; }
          .meta { text-align: right; font-size: 13px; color: #6b7280; line-height: 1.6; }
          .title { font-family: 'Playfair Display', serif; font-size: 20px; color: #1f2937; margin-bottom: 6px; }
          .subtitle { font-size: 13px; color: #6b7280; margin-bottom: 28px; }
          .stats { display: flex; gap: 16px; margin-bottom: 28px; }
          .stat-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 14px 20px; flex: 1; text-align: center; }
          .stat-num { font-size: 26px; font-weight: 700; color: #2d6a4f; }
          .stat-label { font-size: 12px; color: #6b7280; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          thead tr { background: #2d6a4f; color: white; }
          thead td { padding: 12px 14px; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
          .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; text-align: center; }
          @media print {
            body { padding: 20px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">🌿 Herb<span>AI</span></div>
          <div class="meta">
            <div>Generated: ${now}</div>
            <div>Indian Medicinal Plant Recognition</div>
          </div>
        </div>

        <div class="title">Plant Scan History Report</div>
        <div class="subtitle">All scanned and saved plants from your HerbAI account</div>

        <div class="stats">
          <div class="stat-box">
            <div class="stat-num">${history.length}</div>
            <div class="stat-label">Total Scans</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${new Set(history.map((h) => h.plant_name)).size}</div>
            <div class="stat-label">Unique Plants</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${
              history.length > 0
                ? (history.reduce((s, h) => s + (h.confidence || 0), 0) / history.length).toFixed(1)
                : 0
            }%</div>
            <div class="stat-label">Avg Confidence</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <td>#</td>
              <td>Plant Name</td>
              <td>Scientific Name</td>
              <td>Confidence</td>
              <td>Uses</td>
              <td>Date</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="footer">
          HerbAI — Indian Medicinal Plant Recognition System &nbsp;|&nbsp; This report is generated for reference purposes only.
        </div>
      </body>
      </html>
    `;

    // Open in new window and trigger print-to-PDF
    const win = window.open("", "_blank");
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print(); // Browser's "Save as PDF" option
    }, 500);
  };

  return (
    <div className="page-center">
      <div className="card">
        <h2>Generate Report</h2>
        <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "16px" }}>
          Download your complete plant scan history as a PDF
        </p>

        {error && (
          <p style={{ color: "#dc2626", fontSize: "13px", marginBottom: "12px" }}>
            {error}
          </p>
        )}

        <button onClick={downloadReport} disabled={loading}>
          {loading ? "Generating..." : "📄 Download PDF Report"}
        </button>
      </div>
    </div>
  );
}

export default Report;
