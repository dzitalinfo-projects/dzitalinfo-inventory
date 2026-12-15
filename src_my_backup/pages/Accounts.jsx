import React, { useState, useEffect } from "react";
import { API_BASE } from "../config";
import { FaEdit, FaTrash } from "react-icons/fa";

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    account_name: "",
    other_reg_number: "",
    mobile_number: "",
    gstin: "",
    state: "",
    address: "",
    city: "",
    debit_amount: "",
    credit_amount: "",
    bank_name: "",
    acc_number: "",
    ifsc_code: "",
    status: "Active",
    routes: "",
    drug_license: "",
  });

  // Fetch accounts
  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/accounts.php?action=list`);
      const result = await response.json();
      
      if (result.status === "success") {
        setAccounts(result.data || []);
        setError("");
      } else {
        setError(result.message || "Failed to fetch accounts");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const method = editingId ? "PUT" : "POST";
      const url = `${API_BASE}/accounts.php`;
      const data = editingId ? { ...formData, id: editingId } : formData;
      
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      const result = await response.json();
      
      if (result.status === "success") {
        fetchAccounts();
        resetForm();
        setError("");
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Error saving account: " + err.message);
    }
  };

  const handleEdit = (account) => {
    setFormData(account);
    setEditingId(account.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this account?")) return;
    
    try {
      const response = await fetch(`${API_BASE}/accounts.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      
      const result = await response.json();
      
      if (result.status === "success") {
        fetchAccounts();
        setError("");
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Error deleting account: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      account_name: "",
      other_reg_number: "",
      mobile_number: "",
      gstin: "",
      state: "",
      address: "",
      city: "",
      debit_amount: "",
      credit_amount: "",
      bank_name: "",
      acc_number: "",
      ifsc_code: "",
      status: "",
      routes: "",
      drug_license: "",
    });
    setEditingId(null);
    setShowForm(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (accounts.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Account name", "Mobile", "GSTIN", "Debite amount", "Credit amount", "Drug License", "Status"];
    const rows = accounts.map(acc => [
      acc.account_name,
      acc.mobile_number,
      acc.gstin,
      acc.debit_amount,
      acc.credit_amount,
      acc.drug_license,
      acc.status
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach(row => {
      csv += row.map(cell => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "accounts.csv";
    a.click();
  };

  const exportToExcel = () => {
    if (accounts.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Account name", "Mobile", "GSTIN", "Debite amount", "Credit amount", "Drug License", "Status"];
    let html = "<table><tr>";
    columns.forEach(col => html += `<th>${col}</th>`);
    html += "</tr>";

    accounts.forEach(acc => {
      html += "<tr>";
      html += `<td>${acc.account_name}</td>`;
      html += `<td>${acc.mobile_number}</td>`;
      html += `<td>${acc.gstin}</td>`;
      html += `<td>${acc.debit_amount}</td>`;
      html += `<td>${acc.credit_amount}</td>`;
      html += `<td>${acc.drug_license}</td>`;
      html += `<td>${acc.status}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "accounts.xls";
    a.click();
  };

  const exportToPDF = () => {
    if (accounts.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = ["Account name", "Mobile", "GSTIN", "Debite amount", "Credit amount", "Drug License", "Status"];
    let html = "<h2>Accounts Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    accounts.forEach(acc => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.account_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.mobile_number}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.gstin}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.debit_amount}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.credit_amount}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.drug_license}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.status}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const copyToClipboard = () => {
    if (accounts.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = ["Account name", "Mobile", "GSTIN", "Debite amount", "Credit amount", "Drug License", "Status"];
    let text = columns.join("\t") + "\n";
    accounts.forEach(acc => {
      text += `${acc.account_name}\t${acc.mobile_number}\t${acc.gstin}\t${acc.debit_amount}\t${acc.credit_amount}\t${acc.drug_license}\t${acc.status}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (accounts.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = ["Account name", "Mobile", "GSTIN", "Debite amount", "Credit amount", "Drug License", "Status"];
    let html = "<h2>Accounts Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(col => html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`);
    html += "</tr>";

    accounts.forEach(acc => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.account_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.mobile_number}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.gstin}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.debit_amount}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.credit_amount}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.drug_license}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${acc.status}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Accounts Management</h1>
          <p className="text-slate-400">Manage all account information and details</p>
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
            + Add Account
          </button>
        </div>

        {/* Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">{editingId ? "Edit Account" : "Add New Account"}</h2>
            
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Account Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Account Name</label>
                <input
                  type="text"
                  name="account_name"
                  value={formData.account_name}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Other Reg Number */}
              <div>
                <label className="block text-sm font-medium mb-2">Other Reg Number</label>
                <input
                  type="text"
                  name="other_reg_number"
                  value={formData.other_reg_number}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Mobile Number */}
              <div>
                <label className="block text-sm font-medium mb-2">Mobile Number</label>
                <input
                  type="tel"
                  name="mobile_number"
                  value={formData.mobile_number}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* GSTIN */}
              <div>
                <label className="block text-sm font-medium mb-2">GSTIN</label>
                <input
                  type="text"
                  name="gstin"
                  value={formData.gstin}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-medium mb-2">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Address */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium mb-2">Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-medium mb-2">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Debit Amount */}
              {/* <div>
                <label className="block text-sm font-medium mb-2">Debit Amount</label>
                <input
                  type="number"
                  name="debit_amount"
                  value={formData.debit_amount}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div> */}

              {/* Credit Amount */}
              {/* <div>
                <label className="block text-sm font-medium mb-2">Credit Amount</label>
                <input
                  type="number"
                  name="credit_amount"
                  value={formData.credit_amount}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div> */}

              {/* Bank Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Bank Name</label>
                <input
                  type="text"
                  name="bank_name"
                  value={formData.bank_name}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Account Number */}
              {/* <div>
                <label className="block text-sm font-medium mb-2">Account Number</label>
                <input
                  type="text"
                  name="acc_number"
                  value={formData.acc_number}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div> */}

              {/* IFSC Code */}
              {/* <div>
                <label className="block text-sm font-medium mb-2">IFSC Code</label>
                <input
                  type="text"
                  name="ifsc_code"
                  value={formData.ifsc_code}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div> */}

             

              {/* Routes */}
              {/* <div>
                <label className="block text-sm font-medium mb-2">Routes</label>
                <input
                  type="text"
                  name="routes"
                  value={formData.routes}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div> */}

              {/* Drug License */}
              <div>
                <label className="block text-sm font-medium mb-2">Drug License</label>
                <input
                  type="text"
                  name="drug_license"
                  value={formData.drug_license}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

               {/* Status */}
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Buttons */}
              <div className="lg:col-span-4 flex gap-4 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                >
                  {editingId ? "Update Account" : "Add Account"}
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

        {/* Accounts List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading accounts...</p>
          </div>
        ) : accounts.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No accounts found</p>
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
                  className="px-4 py-2 bg-[#0a0f14] border border-[#2d3e5f] rounded text-white text-sm"
                  onChange={(e) => {
                    // Search functionality can be added here
                  }}
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-300">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">Account name</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Mobile</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">GSTIN</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Address</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">City</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Drug License</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Status</th>
                    <th className="px-4 py-3 text-center font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account, index) => (
                    <tr
                      key={account.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">{account.account_name}</td>
                      <td className="px-4 py-3">{account.mobile_number}</td>
                      <td className="px-4 py-3">{account.gstin}</td>
                      <td className="px-4 py-3">{account.adress}</td>
                      <td className="px-4 py-3">{account.city}</td>
                      <td className="px-4 py-3">{account.drug_license}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${
                            account.status === "Active" || account.status === "1"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {account.status === "1" || account.status === "Active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleEdit(account)}
                            className="px-3 py-1 bg-blue-600 rounded text-white text-xs font-medium hover:bg-blue-700 transition"
                          >
                             <FaEdit className="text-sm" />
                          
                          </button>
                          <button
                            onClick={() => handleDelete(account.id)}
                            className="px-3 py-1 bg-red-600 rounded text-white text-xs font-medium hover:bg-red-700 transition"
                          >
                              <FaTrash className="text-sm" />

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
              Showing {accounts.length} account{accounts.length !== 1 ? "s" : ""}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
