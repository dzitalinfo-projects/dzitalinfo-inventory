import React, { useEffect, useState } from "react";

import axios from "axios";
import { API_BASE } from "../config";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loginTypes, setLoginTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    login_name: "",
    login_password: "1234",
    login_type: "",
    login_status: "",
  });

  // Fetch users and login types
  useEffect(() => {
    fetchUsers();
    fetchLoginTypes();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
const response = await axios.get(`${API_BASE}/users.php?action=get`);      if (response.data.status === "success") {
        setUsers(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch users");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchLoginTypes = async () => {
    try {
const response = await axios.get(`${API_BASE}/login_types.php`);      if (response.data.status === "success") {
        setLoginTypes(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching login types: " + err.message);
      setLoginTypes([]);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.login_name || !formData.login_password || !formData.login_type || formData.login_status === "") {
      alert("Please fill all required fields");
      return;
    }

    try {
      const method = editingId ? "POST" : "POST";
      const action = editingId ? "update" : "add";
const url = `${API_BASE}/users.php?action=${action}`;      
      // Find the selected login type ID
      const selectedType = loginTypes.find(type => type.name === formData.login_type);
      const dataToSend = {
        ...formData,
        login_type: selectedType ? selectedType.id : formData.login_type,
        id: editingId
      };

      await axios.post(url, dataToSend);

      fetchUsers();
      resetForm();
      setError("");
      alert(`User ${editingId ? "updated" : "added"} successfully!`);
    } catch (err) {
      setError("Error saving user: " + err.message);
    }
  };

  const handleEdit = (user) => {
    // Set the form data, but use the login_type_name for the dropdown
    setFormData({
      ...user,
      login_type: user.login_type_name || user.login_type
    });
    setEditingId(user.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    try {
     await axios.delete(`${API_BASE}/users.php`, {
  data: { id }
});
      fetchUsers();
      setError("");
    } catch (err) {
      setError("Error deleting user: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      login_name: "",
      login_password: "1234",
      login_type: "",
      login_status: "",
    });
    setEditingId(null);
    setShowForm(false);
    setShowPassword(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (users.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "User type", "Password", "Status", "Permissions"];
    const rows = users.map(user => [
      user.login_name,
      user.login_type,
      user.login_password,
      user.login_status == 0 ? "Active" : "Inactive",
      ""
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach(row => {
      csv += row.map(cell => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "users.csv";
    a.click();
  };

  const exportToExcel = () => {
    if (users.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "User type", "Password", "Status", "Permissions"];
    let html = "<table><tr>";
    columns.forEach(col => html += `<th>${col}</th>`);
    html += "</tr>";

    users.forEach(user => {
      html += "<tr>";
      html += `<td>${user.login_name}</td>`;
      html += `<td>${user.login_type}</td>`;
      html += `<td>${user.login_password}</td>`;
      html += `<td>${user.login_status == 0 ? "Active" : "Inactive"}</td>`;
      html += `<td></td>`;
      html += "</tr>";
    });
    html += "</table>";

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "users.xls";
    a.click();
  };

  const exportToPDF = () => {
    if (users.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Name", "User type", "Password", "Status", "Permissions"];
    let html = "<h2>Users Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    users.forEach(user => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_type}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_password}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_status == 0 ? "Active" : "Inactive"}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'></td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const copyToClipboard = () => {
    if (users.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = ["Name", "User type", "Password", "Status", "Permissions"];
    let text = columns.join("\t") + "\n";
    users.forEach(user => {
      text += `${user.login_name}\t${user.login_type}\t${user.login_password}\t${user.login_status == 0 ? "Active" : "Inactive"}\t\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (users.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = ["Name", "User type", "Password", "Status", "Permissions"];
    let html = "<h2>Users Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    users.forEach(user => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_type}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_password}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${user.login_status == 0 ? "Active" : "Inactive"}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'></td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredUsers = users.filter(user =>
    (user.login_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (user.login_type || "").toLowerCase().includes(search.toLowerCase()) ||
    (user.login_status == 0 ? "active" : "inactive").includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Users Management</h1>
          <p className="text-slate-400">Manage all user accounts and permissions</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
            {error}
          </div>
        )}

        {/* Add Button */}
        <div className="mb-6">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
          >
            + Add User
          </button>
        </div>

        {/* Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">{editingId ? "Edit User" : "Add New User"}</h2>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  name="login_name"
                  value={formData.login_name}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="login_password"
                    value={formData.login_password}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-300 transition"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-14-14zM19.542 10c-1.274-4.057-5.064-7-9.542-7-1.677 0-3.237.37-4.648.951l1.556 1.556c1.021-.547 2.198-.842 3.456-.842 5.523 0 10 4.477 10 10a9.96 9.96 0 01-.087.89l1.527 1.527c.9-1.35 1.5-2.929 1.5-4.627 0-4.057-2.67-7.532-6.312-8.655zM9.88 10c0 .06.003.12.008.179l2.08 2.08c.474-.444.771-1.059.771-1.744 0-1.381-1.119-2.5-2.5-2.5-.685 0-1.3.297-1.744.771l2.08 2.08c.059.005.119.008.179.008z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* User Type */}
              <div>
                <label className="block text-sm font-medium mb-2">User Type</label>
                <select
                  name="login_type"
                  value={formData.login_type}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select User Type</option>
                  {loginTypes.map(type => (
                    <option key={type.id} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  name="login_status"
                  value={formData.login_status}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Status</option>
                  <option value="0">Inactive</option>
                  <option value="1">Active</option>
                </select>
              </div>

              {/* Buttons */}
              <div className="md:col-span-2 lg:col-span-3 flex gap-4 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                >
                  {editingId ? "Update User" : "Add User"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-slate-700 rounded-lg text-white font-medium hover:bg-slate-600 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Users List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No users found</p>
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden">
            {/* Export Buttons */}
            <div className="p-4 border-b border-[#2d3e5f] flex flex-wrap gap-3">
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
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="px-4 py-2 bg-[#0a0f14] border border-[#2d3e5f] rounded text-white text-sm"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-300">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">User Type</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Password</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Status</th>
                    <th className="px-4 py-3 text-center font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => (
                    <tr
                      key={user.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">{user.login_name}</td>
                      <td className="px-4 py-3">{user.login_type_name || "-"}</td>
                      <td className="px-4 py-3">{"•".repeat(user.login_password?.length || 0)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${
                            user.login_status === 0 || user.login_status === "0"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {user.login_status === 0 || user.login_status === "0" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleEdit(user)}
                            className="px-3 py-1 bg-blue-600 rounded text-white text-xs font-medium hover:bg-blue-700 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(user.id)}
                            className="px-3 py-1 bg-red-600 rounded text-white text-xs font-medium hover:bg-red-700 transition"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] text-xs text-slate-400">
              Showing {filteredUsers.length} user{filteredUsers.length !== 1 ? "s" : ""}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
