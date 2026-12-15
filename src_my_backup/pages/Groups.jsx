import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";
export default function Groups() {
  const [groupName, setGroupName] = useState("");
  const [status, setStatus] = useState("");
  const [groups, setGroups] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
const res = await axios.get(`${API_BASE}/groups.php?action=get`);      setGroups(res.data.data || []);
    } catch (err) {
      console.error("Fetch groups error", err);
    }
  };

  const resetForm = () => {
    setGroupName("");
    setStatus("");
    setEditId(null);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (groups.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Group Name", "Status"];
    const rows = groups.map(group => [group.name, group.status]);

    let csv = columns.join(",") + "\n";
    rows.forEach(row => {
      csv += row.map(cell => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "groups.csv";
    a.click();
  };

  const exportToExcel = () => {
    if (groups.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Group Name", "Status"];
    let html = "<table><tr>";
    columns.forEach(col => html += `<th>${col}</th>`);
    html += "</tr>";

    groups.forEach(group => {
      html += "<tr>";
      html += `<td>${group.name}</td>`;
      html += `<td>${group.status}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "groups.xls";
    a.click();
  };

  const exportToPDF = () => {
    if (groups.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Group Name", "Status"];
    let html = "<h2>Groups Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    groups.forEach(group => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${group.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${group.status}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const copyToClipboard = () => {
    if (groups.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = ["Group Name", "Status"];
    let text = columns.join("\t") + "\n";
    groups.forEach(group => {
      text += `${group.name}\t${group.status}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (groups.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = ["Group Name", "Status"];
    let html = "<h2>Groups Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    groups.forEach(group => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${group.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${group.status}</td>`;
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

    if (!groupName || !status) {
      alert("Please fill all fields");
      return;
    }

    try {
      if (editId) {
        await axios.post(`${API_BASE}/groups.php?action=update`, {
          id: editId,
          name: groupName,
          status: status
        });
      } else {
 await axios.post(`${API_BASE}/groups.php?action=add`, {
          name: groupName,
          status: status
        });
      }

      fetchGroups();
      resetForm();

    } catch (err) {
      console.error("Save error:", err);
      alert("Error saving data!");
    }
  };

  const handleEdit = (row) => {
    setEditId(row.id);
    setGroupName(row.name);
    setStatus(row.status);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this group?")) return;

    try {
await axios.get(`${API_BASE}/groups.php?action=delete&id=${id}`);
      fetchGroups();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  const filtered = groups.filter((r) =>
    (r.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.status || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">

      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-xl max-w-4xl mx-auto">
        
        <div className="text-slate-300 font-semibold text-xl mb-5">Groups</div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Group Name</label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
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
              <option value="">-- Select Status --</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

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

        <div className="mt-6 flex justify-between items-center">
          <div className="flex gap-3">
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
          </div>

          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#0a0f14] border border-slate-700 text-white px-3 py-2 rounded w-64"
          />
        </div>

        <div className="mt-8 border border-slate-800 rounded-lg overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800 text-slate-300 text-sm">
                <th className="px-4 py-3">Group Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="3" className="text-center text-slate-500 py-5">
                    No data available
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="border-t border-slate-700 text-slate-200">
                    <td className="px-4 py-3">{row.name}</td>
                    <td className="px-4 py-3">{row.status}</td>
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