import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FaPrint } from "react-icons/fa";

export default function ServiceChargeReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const navigate = useNavigate();
  const filteredData = data.filter((row) =>
  (row.customer_name || "").toLowerCase().includes(search.toLowerCase()) ||
  (row.customer_mobile || "").toLowerCase().includes(search.toLowerCase()) ||
  (row.specie_name || "").toLowerCase().includes(search.toLowerCase()) ||
  (row.service || "").toLowerCase().includes(search.toLowerCase())
);

  /* 🔹 Fetch report with date filter */
  const fetchData = async () => {
    if (!fromDate || !toDate) {
      setError("Please select From Date and To Date");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.get(
      `${API_BASE}/ServiceCharges.php?from_date=${fromDate}&to_date=${toDate}`
      );

      setData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError("Failed to load report");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (id) => {
    navigate(`/service-charges?id=${id}`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    setDeletingId(id);
    try {
      await axios.delete(`${API_BASE}/ServiceCharges.php?id=${id}`);
      fetchData(); // reload after delete
    } catch {
      alert("Delete failed");
    } finally {
      setDeletingId(null);
    }
  };


  const copyToClipboard = () => {
  if (filteredData.length === 0) return alert("No data");

  let text =
    "Sl.No\tDate\tCustomer\tMobile\tSpecies\tService\tAmount\n";

  filteredData.forEach((r, i) => {
    text += `${i + 1}\t${r.date}\t${r.customer_name}\t${r.customer_mobile}\t${r.specie_name}\t${r.service}\t${r.amount}\n`;
  });

  navigator.clipboard.writeText(text);
  alert("Copied Successfully");
};

const exportCSV = () => {
  if (filteredData.length === 0) return alert("No data");

  let csv =
    "Sl.No,Date,Customer,Mobile,Species,Service,Amount\n";

  filteredData.forEach((r, i) => {
    csv += `"${i + 1}","${r.date}","${r.customer_name}","${r.customer_mobile}","${r.specie_name}","${r.service}","${r.amount}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Service_Charges_Report.csv";
  a.click();
};

const exportExcel = () => {
  if (filteredData.length === 0) return alert("No data");

  const ws = XLSX.utils.json_to_sheet(
    filteredData.map((r, i) => ({
      "Sl.No": i + 1,
      Date: r.date,
      Customer: r.customer_name,
      Mobile: r.customer_mobile,
      Species: r.specie_name,
      Service: r.service,
      Amount: r.amount,
    }))
  );

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Service Charges");
  XLSX.writeFile(wb, "Service_Charges_Report.xlsx");
};

const exportPDF = () => {
  if (filteredData.length === 0) return alert("No data");

  const doc = new jsPDF("l");

  doc.setFontSize(18);
  doc.text("Service Charges Report", 148, 15, { align: "center" });

  autoTable(doc, {
    startY: 25,
    head: [[
      "Sl.No",
      "Date",
      "Customer",
      "Mobile",
      "Species",
      "Service",
      "Amount"
    ]],
    body: filteredData.map((r, i) => [
      i + 1,
      r.date,
      r.customer_name,
      r.customer_mobile,
      r.specie_name,
      r.service,
      r.amount
    ]),
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255
    },
    alternateRowStyles: {
      fillColor: [245,245,245]
    },
    styles: {
      fontSize: 9
    }
  });

  doc.save("Service_Charges_Report.pdf");
};

const printReport = () => {
  if (filteredData.length === 0) return alert("No data");

  const rows = filteredData.map((r,i)=>`
<tr>
<td>${i+1}</td>
<td>${r.date}</td>
<td>${r.customer_name}</td>
<td>${r.customer_mobile}</td>
<td>${r.specie_name}</td>
<td>${r.service}</td>
<td>${r.amount}</td>
</tr>
`).join("");

  const win = window.open("");

  win.document.write(`
<html>
<head>
<title>Service Charges Report</title>
<style>
body{font-family:Arial;padding:20px;}
table{width:100%;border-collapse:collapse;}
th{background:#2563eb;color:#fff;}
th,td{border:1px solid #000;padding:8px;text-align:left;}
h2{text-align:center;}
</style>
</head>
<body>
<h2>Service Charges Report</h2>
<table>
<thead>
<tr>
<th>Sl.No</th>
<th>Date</th>
<th>Customer</th>
<th>Mobile</th>
<th>Species</th>
<th>Service</th>
<th>Amount</th>
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>
</body>
</html>
`);

  win.document.close();
  win.print();
};


  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-8">
      <div className="max-w-6xl mx-auto bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] shadow-2xl p-8">

        <h2 className="text-2xl font-bold text-blue-400 mb-6">
          Service Charges Report
        </h2>

        {/* 🔹 Date Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded"
            />
          </div>

          <div>
            <label className="block mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchData}
              className="w-full px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded font-semibold"
            >
              Submit
            </button>
          </div>
        </div>

        {loading && <div>Loading...</div>}

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 rounded">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-x-auto">
            <div className="p-4 border-b border-slate-700 flex flex-wrap gap-3 items-center">

  <button onClick={copyToClipboard} className="px-4 py-2 bg-slate-700 rounded">
    Copy
  </button>

  <button onClick={exportCSV} className="px-4 py-2 bg-slate-700 rounded">
    CSV
  </button>

  <button onClick={exportExcel} className="px-4 py-2 bg-slate-700 rounded">
    Excel
  </button>

  <button onClick={exportPDF} className="px-4 py-2 bg-slate-700 rounded">
    PDF
  </button>

  <button
    onClick={printReport}
    className="px-4 py-2 bg-slate-700 rounded flex items-center gap-2"
  >
    <FaPrint />
    Print
  </button>

  <div className="ml-auto">
    <input
      type="text"
      placeholder="Search..."
      value={search}
      onChange={(e)=>setSearch(e.target.value)}
      className="px-4 py-2 rounded bg-[#0a0f14] border border-slate-700"
    />
  </div>

</div>

            <table className="min-w-full border border-slate-700 rounded-lg">
              <thead>
                <tr className="bg-[#22304a] text-blue-300">
                  <th className="px-4 py-2 border">Date</th>
                  <th className="px-4 py-2 border">Customer Name</th>
                  <th className="px-4 py-2 border">Mobile</th>
                  <th className="px-4 py-2 border">Species</th>
                  <th className="px-4 py-2 border">Service</th>
                  <th className="px-4 py-2 border">Amount</th>
                  <th className="px-4 py-2 border">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-4">
                      No records found
                    </td>
                  </tr>
                )}

                {filteredData.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-slate-700 hover:bg-[#22304a]/30"
                  >
                    <td className="px-4 py-2 border">{row.date}</td>
                    <td className="px-4 py-2 border">{row.customer_name}</td>
                    <td className="px-4 py-2 border">{row.customer_mobile}</td>
                    <td className="px-4 py-2 border">{row.specie_name}</td>
                    <td className="px-4 py-2 border">{row.service}</td>
                    <td className="px-4 py-2 border">{row.amount}</td>
                    <td className="px-4 py-2 border text-center">
                      <button
                        className="text-blue-400 hover:underline mr-3"
                        onClick={() => handleEdit(row.id)}
                        disabled={deletingId === row.id}
                      >
                        Edit
                      </button>
                      <button
                        className="text-red-400 hover:underline"
                        onClick={() => handleDelete(row.id)}
                        disabled={deletingId === row.id}
                      >
                        {deletingId === row.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}