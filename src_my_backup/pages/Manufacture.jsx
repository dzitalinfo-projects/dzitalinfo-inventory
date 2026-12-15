import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";
export default function Manufacture() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState(""); // will store 1 or 0
  const [tableData, setTableData] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
const res = await axios.get(`${API_BASE}/manufacture.php?action=get`);      setTableData(res.data.data || []);
    } catch (err) {
      console.error("Fetch error", err);
    }
  };

  const resetForm = () => {
    setName("");
    setStatus("");
    setEditId(null);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "Status"];
    const rows = tableData.map(item => [
      item.name,
      item.status == 1 ? "Active" : "Inactive"
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach(row => {
      csv += row.map(cell => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "manufacture.csv";
    a.click();
  };

  const exportToExcel = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "Status"];
    let html = "<table><tr>";
    columns.forEach(col => html += `<th>${col}</th>`);
    html += "</tr>";

    tableData.forEach(item => {
      html += "<tr>";
      html += `<td>${item.name}</td>`;
      html += `<td>${item.status == 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "manufacture.xls";
    a.click();
  };

  const exportToPDF = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "Status"];
    let html = "<h2>Manufacture Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    tableData.forEach(item => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.status == 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const copyToClipboard = () => {
    if (tableData.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = ["Name", "Status"];
    let text = columns.join("\t") + "\n";
    tableData.forEach(item => {
      text += `${item.name}\t${item.status == 1 ? "Active" : "Inactive"}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (tableData.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = ["Name", "Status"];
    let html = "<h2>Manufacture Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    tableData.forEach(item => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.status == 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name || status === "") {
      alert("Please fill all fields");
      return;
    }

    try {
      if (editId) {
await axios.post(`${API_BASE}/manufacture.php?action=update`, {
            id: editId,
          name,
          status, // sending 1 or 0
        });
      } else {
        await axios.post(`${API_BASE}/manufacture.php?action=add`, {
          name,
          status, // sending 1 or 0
        });
      }

      fetchData();
      resetForm();

    } catch (err) {
      console.error("Save error", err);
      alert("Error saving");
    }
  };

  const handleEdit = (row) => {
    setEditId(row.id);
    setName(row.name);
    setStatus(row.status.toString()); // convert 1/0 to string for dropdown
    window.scrollTo(0, 0);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this record?")) return;

    try {
await axios.get(`${API_BASE}/manufacture.php?action=delete&id=${id}`);
      fetchData();
    } catch (err) {
      console.error("Delete error", err);
    }
  };

  const filteredData = tableData.filter(
    (row) =>
      (row.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (row.status == 1 ? "active" : "inactive").includes(search.toLowerCase())
  );

  return (
    <div className="space-y-10 p-6">

      {/* FORM SECTION */}
      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-xl max-w-5xl mx-auto">
        <div className="text-slate-300 font-semibold text-xl mb-5">Manufacture</div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">

          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white"
            >
              <option value="">--Select--</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          <div className="flex items-end gap-3">
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded w-full">
              {editId ? "Update" : "Submit"}
            </button>

            {editId && (
              <button
                type="button"
                className="bg-gray-600 text-white py-2 px-4 rounded"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* TABLE SECTION */}
      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-xl max-w-5xl mx-auto">

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-slate-300 font-semibold text-lg">Stored Records</h2>
        </div>

        <div className="flex gap-3 mb-4">
          <button
            onClick={copyToClipboard}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
          >
            Copy
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
          >
            CSV
          </button>
          <button
            onClick={exportToExcel}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
          >
            Excel
          </button>
          <button
            onClick={exportToPDF}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
          >
            PDF
          </button>
          <button
            onClick={printTable}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
          >
            Print
          </button>

          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#0a0f14] text-white border border-slate-700 px-3 py-2 rounded w-64 ml-auto"
          />
        </div>

        <div className="border border-slate-800 rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800 text-slate-300 text-sm">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan="3" className="text-center text-slate-500 py-5">
                    No data available
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.id} className="border-t border-slate-700 text-slate-200">
                    <td className="px-4 py-3">{row.name}</td>
                    <td className="px-4 py-3">
                      {row.status == 1 ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleEdit(row)} className="text-yellow-400 mr-3">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(row.id)} className="text-red-400">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>
      </div>
    </div>
  );
}