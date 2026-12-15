import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";
export default function Routes() {
  const [routeName, setRouteName] = useState("");
  const [status, setStatus] = useState("");
  const [tableData, setTableData] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
const res = await axios.get(`${API_BASE}/routes.php?action=get`);
      setTableData(res.data.data || []);
    } catch (err) {
      console.error("Fetch error", err);
    }
  };

  const resetForm = () => {
    setRouteName("");
    setStatus("");
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!routeName || status === "") {
      alert("Please fill all fields");
      return;
    }

    try {
      if (editId) {
await axios.post(`${API_BASE}/routes.php?action=update`, {          id: editId,
          name: routeName,
          status: parseInt(status)
        });
      } else {
        await axios.post(`${API_BASE}/routes.php?action=add`, {
          name: routeName,
          status: parseInt(status)
        });
      }
      fetchData();
      resetForm();
    } catch (err) {
      console.error("Save error:", err);
      alert("Error saving data!");
    }
  };

  const handleEdit = (row) => {
    setEditId(row.id);
    setRouteName(row.name);
    setStatus(row.status.toString());
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this route?")) return;

    try {
        await axios.post(`${API_BASE}/routes.php`, {
        id: id
      }, {
        headers: { 'X-HTTP-Method-Override': 'DELETE' }
      });
      // Alternative: use DELETE method
      await axios.delete(`${API_BASE}/routes.php`, {
        data: { id: id }
      });
      fetchData();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Route Name", "Status"];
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
    a.download = "routes.csv";
    a.click();
  };

  const exportToExcel = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Route Name", "Status"];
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
    a.download = "routes.xls";
    a.click();
  };

  const exportToPDF = () => {
    if (tableData.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Route Name", "Status"];
    let html = "<h2>Routes Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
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

    const columns = ["Route Name", "Status"];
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

    const columns = ["Route Name", "Status"];
    let html = "<h2>Routes Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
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

  const filteredData = tableData.filter((r) =>
    (r.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.status == 1 ? "active" : "inactive").includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      
      {/* ROUTE INPUT FORM CARD */}
      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-xl max-w-5xl mx-auto">

        <div className="text-slate-300 font-semibold text-xl mb-5">
          Routes
        </div>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >

          {/* ROUTE NAME */}
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Route Name</label>
            <input
              type="text"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="Enter route name"
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white outline-none"
            />
          </div>

          {/* STATUS */}
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white outline-none"
            >
              <option value="">--Select Status--</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="flex items-end gap-3">
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded">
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

        {/* EXPORT BUTTONS & SEARCH */}
        <div className="mt-6 flex gap-3">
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

        {/* TABLE */}
        <div className="mt-6 border border-slate-800 rounded-lg overflow-hidden">
          <table className="w-full text-left">

            <thead>
              <tr className="bg-slate-800 text-slate-300 text-sm">
                <th className="px-4 py-3">Route Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan="3"
                    className="text-center text-slate-500 py-5"
                  >
                    No data available
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-700 text-slate-200"
                  >
                    <td className="px-4 py-3">{row.name}</td>
                    <td className="px-4 py-3">{row.status == 1 ? "Active" : "Inactive"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleEdit(row)}
                        className="text-yellow-400 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="text-red-400"
                      >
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