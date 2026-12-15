import React, { useEffect, useState } from "react";
import { FaEdit, FaTrash, FaPrint } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../config";

export default function PaymentsReport() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);

  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(weekAgo);
  const [toDate, setToDate] = useState(today);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [paymentType, setPaymentType] = useState("Debit");
  const [editForm, setEditForm] = useState({
    invoice_date: "", rec_no: "", account_name: "",
    payment_type: "Debit", payment_mode: "", amount: "", remark: "",
  });

  useEffect(() => {
    fetchReport();
    fetchAccounts();
    fetchPaymentModes();
  }, []);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `${API_BASE}/payments_receipts.php?key=pharmacy_key&pswd=phar@123&transac=get_paymentsreport&from=${fromDate}&to=${toDate}`
      );
      if (response.data.status === "success") {
        setRecords(response.data.data || []);
      } else {
        setError(response.data.message || "Failed to fetch report");
        setRecords([]);
      }
    } catch (err) {
      setError("Error fetching report: " + err.message);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/accounts.php?action=get`);
      if (response.data.status === "success") setAccounts(response.data.data || []);
    } catch (err) { console.error("Error fetching accounts:", err.message); }
  };

  const fetchPaymentModes = async () => {
    try {
      const response = await axios.get(`${API_BASE}/payment_modes.php?action=get`);
      if (response.data.status === "success") setPaymentModes(response.data.data || []);
    } catch (err) { console.error("Error fetching payment modes:", err.message); }
  };

  // ── Edit ────────────────────────────────────────────────────
  const handleEdit = (record) => {
    setEditForm({
      invoice_date: record.invoice_date || "",
      rec_no: record.rec_no || "",
      account_name: record.customer_id || record.account_name || "",
      payment_type: record.payment_type || "Debit",
      payment_mode: record.payment_mode || "",
      amount: record.amount || "",
      remark: record.remark || "",
    });
    setPaymentType(record.payment_type || "Debit");
    setEditingId(record.id);
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API_BASE}/payments_receipts.php?action=update&id=${editingId}`,
        editForm
      );
      fetchReport();
      setShowEditModal(false);
      setEditingId(null);
    } catch (err) {
      setError("Error updating record: " + err.message);
    }
  };

  // ── Delete ──────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await axios.delete(`${API_BASE}/payments_receipts.php?action=delete`, { data: { id } });
      fetchReport();
    } catch (err) {
      setError("Error deleting record: " + err.message);
    }
  };

  // ── Navigate to A4 print page ───────────────────────────────
  const handlePrintA4 = (record) => {
    navigate(`/payments-invoice/${record.id}`);
  };

  // ── Navigate to Thermal print page ─────────────────────────
  const handlePrintThermal = (record) => {
    navigate(`/payments-thermal/${record.id}`);
  };

  // ── Bulk Print A4 (all filtered records inline) ─────────────
  const handleBulkPrintA4 = () => {
    if (filteredRecords.length === 0) { alert("No data to print"); return; }
    const rows = filteredRecords.map((r, i) => `
      <tr>
        <td>${i + 1}</td><td>${r.invoice_date || "-"}</td>
        <td>${r.rec_no || "-"}</td><td>${r.account_name || "-"}</td>
        <td>${r.payment_type || "-"}</td><td>${r.payment_mode || "-"}</td>
        <td>₹${r.amount || "0"}</td><td>${r.remark || "-"}</td>
      </tr>`).join("");
    const totalDebit  = filteredRecords.filter(r => r.payment_type === "Debit").reduce((s, r) => s + parseFloat(r.amount || 0), 0);
    const totalCredit = filteredRecords.filter(r => r.payment_type === "Credit").reduce((s, r) => s + parseFloat(r.amount || 0), 0);
    const html = `
      <html><head><title>Payments Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 30px; }
        h2 { text-align: center; }
        .period { text-align: center; color: #555; margin-bottom: 20px; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #999; padding: 6px 8px; }
        th { background: #f0f0f0; text-align: left; }
        .summary { margin-top: 16px; display: flex; gap: 40px; justify-content: flex-end; font-size: 13px; }
        .summary span { font-weight: bold; }
        @media print { body { margin: 10px; } }
      </style></head><body>
      <h2>Payments &amp; Receipts Report</h2>
      <div class="period">From: ${fromDate} &nbsp;&nbsp; To: ${toDate}</div>
      <table>
        <thead><tr>
          <th>#</th><th>Date</th><th>Rec No</th><th>Account Name</th>
          <th>Payment Type</th><th>Payment Mode</th><th>Amount</th><th>Remark</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="summary">
        <div>Total Debit: <span>₹${totalDebit.toFixed(2)}</span></div>
        <div>Total Credit: <span>₹${totalCredit.toFixed(2)}</span></div>
        <div>Net: <span>₹${(totalDebit - totalCredit).toFixed(2)}</span></div>
      </div>
      </body></html>`;
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  // ── Export CSV ──────────────────────────────────────────────
  const exportToCSV = () => {
    if (filteredRecords.length === 0) { alert("No data to export"); return; }
    const cols = ["Sl.no","Date","Rec No","Account Name","Payment Type","Payment Mode","Amount","Remark"];
    let csv = cols.join(",") + "\n";
    filteredRecords.forEach((r, i) => {
      csv += [i+1, r.invoice_date, r.rec_no, r.account_name||"", r.payment_type||"", r.payment_mode||"", r.amount||"", r.remark||""]
        .map(c => `"${c}"`).join(",") + "\n";
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `payments_report_${fromDate}_${toDate}.csv`; a.click();
  };

  const copyToClipboard = () => {
    if (filteredRecords.length === 0) { alert("No data to copy"); return; }
    const cols = ["Sl.no","Date","Rec No","Account Name","Payment Type","Payment Mode","Amount","Remark"];
    let text = cols.join("\t") + "\n";
    filteredRecords.forEach((r, i) => {
      text += `${i+1}\t${r.invoice_date}\t${r.rec_no}\t${r.account_name||""}\t${r.payment_type||""}\t${r.payment_mode||""}\t${r.amount||""}\t${r.remark||""}\n`;
    });
    navigator.clipboard.writeText(text).then(() => alert("Copied to clipboard!"));
  };

  const filteredRecords = records.filter(r =>
    (r.rec_no||"").toLowerCase().includes(search.toLowerCase()) ||
    (r.account_name||"").toLowerCase().includes(search.toLowerCase()) ||
    (r.remark||"").toLowerCase().includes(search.toLowerCase()) ||
    (r.payment_type||"").toLowerCase().includes(search.toLowerCase())
  );

  const totalDebit  = filteredRecords.filter(r => r.payment_type === "Debit").reduce((s,r) => s + parseFloat(r.amount||0), 0);
  const totalCredit = filteredRecords.filter(r => r.payment_type === "Credit").reduce((s,r) => s + parseFloat(r.amount||0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">

        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Payments &amp; Receipts Report</h1>
          <p className="text-slate-400">View and manage payment records by date range</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">{error}</div>
        )}

        {/* Date Filter */}
        <div className="mb-6 p-5 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
          <h2 className="text-lg font-semibold mb-4 text-slate-300">Filter by Date Range</h2>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-400">From Date</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
                className="bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                style={{ colorScheme: "dark" }} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-400">To Date</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
                className="bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                style={{ colorScheme: "dark" }} />
            </div>
            <button onClick={fetchReport}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition">
              Get Report
            </button>
            <button onClick={handleBulkPrintA4}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-purple-500/50 transition flex items-center gap-2">
              <FaPrint size={14} /> Print Report
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        {records.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-gradient-to-br from-green-900/40 to-green-800/20 border border-green-700/40 rounded-lg">
              <p className="text-sm text-slate-400 mb-1">Total Debit</p>
              <p className="text-2xl font-bold text-green-400">₹{totalDebit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-red-900/40 to-red-800/20 border border-red-700/40 rounded-lg">
              <p className="text-sm text-slate-400 mb-1">Total Credit</p>
              <p className="text-2xl font-bold text-red-400">₹{totalCredit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-blue-900/40 to-blue-800/20 border border-blue-700/40 rounded-lg">
              <p className="text-sm text-slate-400 mb-1">Net Amount</p>
              <p className="text-2xl font-bold text-blue-400">₹{(totalDebit - totalCredit).toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading records...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No records found for the selected date range</p>
            <p className="text-slate-500 text-sm mt-1">Select dates and click "Get Report"</p>
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden">
            <div className="p-4 border-b border-[#2d3e5f] flex flex-wrap gap-3 items-center">
              <button onClick={copyToClipboard} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition">Copy</button>
              <button onClick={exportToCSV} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition">CSV</button>
              <button onClick={handleBulkPrintA4} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition">Print</button>
              <div className="ml-auto">
                <input type="text" placeholder="Search..." value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="px-4 py-2 bg-[#0a0f14] border border-[#2d3e5f] rounded text-white text-sm" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-300">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">#</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Date</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Rec No</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Account Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Payment Type</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Payment Mode</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Amount</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Remark</th>
                    <th className="px-4 py-3 text-center font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record, index) => (
                    <tr key={record.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"}`}>
                      <td className="px-4 py-3 text-white font-medium">{index + 1}</td>
                      <td className="px-4 py-3 text-white">{record.invoice_date || "-"}</td>
                      <td className="px-4 py-3 text-white font-medium">{record.rec_no || "-"}</td>
                      <td className="px-4 py-3">{record.account_name || "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          record.payment_type === "Debit" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                        }`}>
                          {record.payment_type || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">{record.payment_mode || "-"}</td>
                      <td className="px-4 py-3 font-medium">₹{record.amount || "0"}</td>
                      <td className="px-4 py-3">{record.remark || "-"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {/* Edit */}
                        <button
  onClick={() => navigate("/payments-receipts", { state: { editRecord: record } })}
  className="p-1.5 rounded bg-blue-500/20 hover:bg-blue-500/40 text-blue-400 hover:text-blue-300 transition"
  title="Edit"
>
  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/>
  </svg>
</button>

                          {/* Print A4 → navigates to Payments_invoice */}
                          <button onClick={() => handlePrintA4(record)}
                            className="p-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-400 hover:text-cyan-300 transition" title="Print A4">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a1 1 0 001 1h8a1 1 0 001-1v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a1 1 0 00-1-1H6a1 1 0 00-1 1zm2 0h6v3H7V4zm-1 9v-1h8v1H6zm0 2h8v-1H6v1zm8-5H6V9h8v1z" clipRule="evenodd"/>
                            </svg>
                          </button>
                          {/* Print Thermal → navigates to Payments_thermal */}
                          <button onClick={() => handlePrintThermal(record)}
                            className="p-1.5 rounded bg-orange-500/20 hover:bg-orange-500/40 text-orange-400 hover:text-orange-300 transition" title="Print Thermal">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm4 1a1 1 0 000 2h6a1 1 0 100-2H7zm0 4a1 1 0 100 2h4a1 1 0 100-2H7z" clipRule="evenodd"/>
                            </svg>
                          </button>
                          {/* Delete */}
                          <button onClick={() => handleDelete(record.id)}
                            className="p-1.5 rounded bg-red-500/20 hover:bg-red-500/40 text-red-400 hover:text-red-300 transition" title="Delete">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] text-xs text-slate-400 flex justify-between">
              <span>Showing {filteredRecords.length} of {records.length} entries</span>
              <span>Period: {fromDate} to {toDate}</span>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg p-6 w-full max-w-2xl">
            <h2 className="text-2xl font-bold mb-6">Edit Payment / Receipt</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Invoice Date</label>
                  <input type="date" value={editForm.invoice_date}
                    onChange={(e) => setEditForm(p => ({ ...p, invoice_date: e.target.value }))}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ colorScheme: "dark" }} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Rec No</label>
                  <input type="text" value={editForm.rec_no}
                    onChange={(e) => setEditForm(p => ({ ...p, rec_no: e.target.value }))}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Account Name</label>
                  <select value={editForm.account_name}
                    onChange={(e) => setEditForm(p => ({ ...p, account_name: e.target.value }))}
                    className="w-full bg-[#0a0f14] text-white border border-[#2d3e5f] rounded-lg px-4 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ colorScheme: "dark" }} required>
                    <option value="">--Account Name--</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.account_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Payment Type</label>
                  <div className="flex gap-2 bg-[#0a0f14] border border-[#2d3e5f] rounded-lg p-1">
                    {["Debit","Credit"].map(t => (
                      <button key={t} type="button"
                        onClick={() => { setPaymentType(t); setEditForm(p => ({ ...p, payment_type: t })); }}
                        className={`flex-1 py-1 px-3 rounded font-medium transition ${paymentType === t ? "bg-green-600 text-white" : "bg-transparent text-slate-400 hover:text-white"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Payment Mode</label>
                  <select value={editForm.payment_mode}
                    onChange={(e) => setEditForm(p => ({ ...p, payment_mode: e.target.value }))}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value="">--Payment Mode--</option>
                    {paymentModes.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Amount</label>
                  <input type="number" value={editForm.amount}
                    onChange={(e) => setEditForm(p => ({ ...p, amount: e.target.value }))}
                    step="0.01"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2">Remark</label>
                  <input type="text" value={editForm.remark}
                    onChange={(e) => setEditForm(p => ({ ...p, remark: e.target.value }))}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex gap-4">
                <button type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition">
                  Update
                </button>
                <button type="button"
                  onClick={() => { setShowEditModal(false); setEditingId(null); }}
                  className="px-6 py-2 bg-slate-700 rounded-lg text-white font-medium hover:bg-slate-600 transition">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}