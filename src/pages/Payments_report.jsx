import React, { useEffect, useState, useRef, useMemo } from "react";
import { FaEdit, FaTrash, FaPrint, FaFilter } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

function usePalette() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return {
    isLight,
    pageBg: isLight
      ? "linear-gradient(135deg, #f0f4f8 0%, #e8edf5 50%, #dde4ef 100%)"
      : "linear-gradient(to bottom, #0a0f14, #0f1419, #1a1f2e)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSub: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "#ffffff" : "linear-gradient(to bottom, #1a2332, #0f1419)",
    cardBorder: isLight ? "1px solid #dde4ef" : "1px solid #2d3e5f",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0a0f14",
    tableHeaderText: isLight ? "text-slate-700" : "text-white",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    textMuted: isLight ? "text-slate-400" : "text-slate-500",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-blue-500"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-600 focus:border-blue-500",
    rowEven: isLight ? "#ffffff" : "#0f1419",
    rowOdd: isLight ? "#f8fafc" : "#1a2332",
    rowHover: isLight ? "hover:bg-slate-100" : "hover:bg-[#0a0f14]",
    divider: isLight ? "#e2e8f0" : "#2d3e5f",
  };
}

// Searchable Select Component for Account Filtering
function FilterSearchableSelect({ accounts, value, onChange, placeholder, inputBg, isLight, divider }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);

  const allOption = { id: "ALL", account_name: placeholder };
  const combinedAccounts = [allOption, ...accounts];
  const selected = combinedAccounts.find((a) => String(a.id) === String(value)) || allOption;
  
  const filtered = combinedAccounts.filter((a) =>
    a.account_name.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    setHighlighted(-1);
  }, [query]);

  useEffect(() => {
    if (highlighted >= 0 && listRef.current) {
      const item = listRef.current.children[highlighted];
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [highlighted]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
        setHighlighted(-1);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const openDropdown = () => {
    setOpen(true);
    setQuery("");
    setHighlighted(-1);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const closeDropdown = () => {
    setOpen(false);
    setQuery("");
    setHighlighted(-1);
    triggerRef.current?.focus();
  };

  const handleSelect = (account) => {
    onChange(String(account.id));
    closeDropdown();
  };

  return (
    <div ref={wrapperRef} className="relative w-full sm:w-56">
      <div
        ref={triggerRef}
        tabIndex={0}
        onClick={openDropdown}
        className={`w-full px-3 py-2 border rounded-lg text-xs cursor-pointer flex items-center justify-between transition focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${inputBg}`}
        style={{ userSelect: "none" }}
      >
        <span className={selected.id !== "ALL" ? (isLight ? "text-slate-800 font-medium" : "text-white font-medium") : (isLight ? "text-slate-400" : "text-slate-500")}>
          {selected.account_name}
        </span>
        <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-slate-500"}`}>▼</span>
      </div>

      {open && (
        <div
          className="absolute z-50 w-full mt-1 rounded-lg shadow-2xl overflow-hidden"
          style={{ background: isLight ? "#ffffff" : "#111823", border: `1px solid ${divider}` }}
        >
          <div className="p-2" style={{ borderBottom: `1px solid ${divider}` }}>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search account filter…"
              className={`w-full px-3 py-2 text-xs rounded-md border focus:outline-none ${inputBg}`}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div ref={listRef} className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className={`px-4 py-2.5 text-xs text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                No accounts found
              </div>
            ) : (
              filtered.map((a, idx) => {
                const isSelected = String(a.id) === String(value);
                const isActive = idx === highlighted;
                return (
                  <div
                    key={a.id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(a);
                    }}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`px-3 py-2 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : isSelected
                          ? isLight ? "bg-blue-50 text-blue-700 font-medium" : "bg-blue-900/30 text-blue-300 font-medium"
                          : isLight ? "text-slate-700 hover:bg-slate-50" : "text-slate-300 hover:bg-[#1a2535]"
                    }`}
                  >
                    <span>{a.account_name}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentsReport() {
  const navigate = useNavigate();
  const p = usePalette();
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedPaymentMode, setSelectedPaymentMode] = useState("ALL");
  const [selectedAccountFilter, setSelectedAccountFilter] = useState("ALL");
  const [accounts, setAccounts] = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);

  const clientCode = localStorage.getItem("client_code") || "";

  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(weekAgo);
  const [toDate, setToDate] = useState(today);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [paymentType, setPaymentType] = useState("Debit");
  const [editForm, setEditForm] = useState({
    invoice_date: "", rec_no: "", account_name: "",
    payment_type: "Debit", payment_mode: "", amount: "", online_amount: "", remark: "",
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
      const params = clientCode ? `&client_code=${clientCode}` : "";
      const response = await axios.get(
        `${API_BASE}/payments_receipts.php?key=pharmacy_key&pswd=phar@123&transac=get_paymentsreport&from=${fromDate}&to=${toDate}${params}`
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
      const params = clientCode ? `?action=get&client_code=${clientCode}` : `?action=get`;
      const response = await axios.get(`${API_BASE}/accounts.php${params}`);
      if (response.data.status === "success") setAccounts(response.data.data || []);
    } catch (err) { console.error("Error fetching accounts:", err.message); }
  };

  const fetchPaymentModes = async () => {
    try {
      const params = clientCode ? `?action=get&client_code=${clientCode}` : `?action=get`;
      const response = await axios.get(`${API_BASE}/payment_modes.php${params}`);
      if (response.data.status === "success") setPaymentModes(response.data.data || []);
    } catch (err) { console.error("Error fetching payment modes:", err.message); }
  };

  const handleEdit = (record) => {
    setEditForm({
      invoice_date: record.invoice_date || "",
      rec_no: record.rec_no || "",
      account_name: record.customer_id || record.account_name || "",
      payment_type: record.payment_type || "Debit",
      payment_mode: record.payment_mode || "",
      amount: record.paid_amount || record.amount || "",
      online_amount: record.online_amount || "",
      remark: record.remark || "",
    });
    setPaymentType(record.payment_type || "Debit");
    setEditingId(record.id);
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const queryParams = clientCode ? `?action=update&id=${editingId}&client_code=${clientCode}` : `?action=update&id=${editingId}`;
      await axios.post(
        `${API_BASE}/payments_receipts.php${queryParams}`,
        editForm
      );
      fetchReport();
      setShowEditModal(false);
      setEditingId(null);
    } catch (err) {
      setError("Error updating record: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      const queryParams = clientCode ? `?action=delete&client_code=${clientCode}` : `?action=delete`;
      await axios.delete(`${API_BASE}/payments_receipts.php${queryParams}`, { data: { id } });
      fetchReport();
    } catch (err) {
      setError("Error deleting record: " + err.message);
    }
  };

  // ── Navigation helpers attaching client_code query param ──
  const handlePrintA4 = (record) => {
    const query = clientCode ? `?client_code=${clientCode}` : "";
    navigate(`/payments-invoice/${record.id}${query}`);
  };

  const handlePrintThermal = (record) => {
    const query = clientCode ? `?client_code=${clientCode}` : "";
    navigate(`/payments-thermal/${record.id}${query}`);
  };

  const handleBulkPrintA4 = () => {
    if (filteredRecords.length === 0) { alert("No data to print"); return; }
    const rows = filteredRecords.map((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const totalAmt = cashAmt + onlineAmt;
      return `
        <tr>
          <td>${i + 1}</td><td>${r.invoice_date || "-"}</td>
          <td>${r.rec_no || "-"}</td><td>${r.account_name || "-"}</td>
          <td>${r.payment_type || "-"}</td><td>${r.payment_mode || "-"}</td>
          <td>₹${cashAmt.toFixed(2)}</td><td>₹${onlineAmt.toFixed(2)}</td><td>₹${totalAmt.toFixed(2)}</td><td>${r.remark || "-"}</td>
        </tr>`;
    }).join("");

    const totalCashSum = filteredRecords.reduce((s, r) => s + parseFloat(r.paid_amount || r.amount || 0), 0);
    const totalOnlineSum = filteredRecords.reduce((s, r) => s + parseFloat(r.online_amount || 0), 0);
    const grandTotalSum = totalCashSum + totalOnlineSum;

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
          <th>Payment Type</th><th>Payment Mode</th><th>Cash</th><th>Online</th><th>Total</th><th>Remark</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="summary">
        <div>Total Cash: <span>₹${totalCashSum.toFixed(2)}</span></div>
        <div>Total Online: <span>₹${totalOnlineSum.toFixed(2)}</span></div>
        <div>Grand Total: <span>₹${grandTotalSum.toFixed(2)}</span></div>
      </div>
      </body></html>`;
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  const exportToCSV = () => {
    if (filteredRecords.length === 0) { alert("No data to export"); return; }
    const cols = ["Sl.no","Date","Rec No","Account Name","Payment Type","Payment Mode","Cash Amount","Online Amount","Total Amount","Remark"];
    let csv = cols.join(",") + "\n";
    filteredRecords.forEach((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const totalAmt = cashAmt + onlineAmt;
      csv += [i+1, r.invoice_date, r.rec_no, r.account_name||"", r.payment_type||"", r.payment_mode||"", cashAmt, onlineAmt, totalAmt, r.remark||""]
        .map(c => `"${c}"`).join(",") + "\n";
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `payments_report_${fromDate}_${toDate}.csv`; a.click();
  };

  const exportToExcel = () => {
    if (filteredRecords.length === 0) {
      alert("No data to export");
      return;
    }
    const data = filteredRecords.map((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      return {
        "Sl.No": i + 1,
        "Date": r.invoice_date || "",
        "Rec No": r.rec_no || "",
        "Account Name": r.account_name || "",
        "Payment Type": r.payment_type || "",
        "Payment Mode": r.payment_mode || "",
        "Cash Amount": cashAmt,
        "Online Amount": onlineAmt,
        "Total Amount": cashAmt + onlineAmt,
        "Remark": r.remark || "",
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments Report");
    XLSX.writeFile(wb, `payments_report_${fromDate}_${toDate}.xlsx`);
  };

  const exportPDF = () => {
    if (filteredRecords.length === 0) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF("l", "mm", "a4");
    doc.setFontSize(16);
    doc.text("Payments & Receipts Report", 148, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(`From: ${fromDate}    To: ${toDate}`, 148, 22, { align: "center" });

    autoTable(doc, {
      startY: 28,
      head: [["Sl.No", "Date", "Rec No", "Account Name", "Payment Type", "Payment Mode", "Cash", "Online", "Total", "Remark"]],
      body: filteredRecords.map((r, i) => {
        const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
        const onlineAmt = parseFloat(r.online_amount || 0);
        return [
          i + 1, r.invoice_date || "", r.rec_no || "", r.account_name || "",
          r.payment_type || "", r.payment_mode || "", cashAmt.toFixed(2), onlineAmt.toFixed(2), (cashAmt + onlineAmt).toFixed(2), r.remark || "",
        ];
      }),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`payments_report_${fromDate}_${toDate}.pdf`);
  };

  const copyToClipboard = () => {
    if (filteredRecords.length === 0) { alert("No data to copy"); return; }
    const cols = ["Sl.no","Date","Rec No","Account Name","Payment Type","Payment Mode","Cash","Online","Total","Remark"];
    let text = cols.join("\t") + "\n";
    filteredRecords.forEach((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const totalAmt = cashAmt + onlineAmt;
      text += `${i+1}\t${r.invoice_date}\t${r.rec_no}\t${r.account_name||""}\t${r.payment_type||""}\t${r.payment_mode||""}\t${cashAmt}\t${onlineAmt}\t${totalAmt}\t${r.remark||""}\n`;
    });
    navigator.clipboard.writeText(text).then(() => alert("Copied to clipboard!"));
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchesSearch =
        (r.rec_no || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.account_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.remark || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.payment_type || "").toLowerCase().includes(search.toLowerCase());

      const matchesMode =
        selectedPaymentMode === "ALL" ||
        (r.payment_mode || "").toLowerCase() === selectedPaymentMode.toLowerCase();

      const matchesAccount =
        selectedAccountFilter === "ALL" ||
        String(r.customer_id) === String(selectedAccountFilter) ||
        (r.account_name || "").toLowerCase() === (accounts.find(a => String(a.id) === String(selectedAccountFilter))?.account_name || "").toLowerCase();

      return matchesSearch && matchesMode && matchesAccount;
    });
  }, [records, search, selectedPaymentMode, selectedAccountFilter, accounts]);

  const totalDebit  = filteredRecords.filter(r => r.payment_type === "Debit").reduce((s,r) => s + parseFloat(r.amount||0), 0);
  const totalCredit = filteredRecords.filter(r => r.payment_type === "Credit").reduce((s,r) => s + parseFloat(r.amount||0), 0);

  const totalCashSum = useMemo(() => {
    return filteredRecords.reduce((s, r) => s + parseFloat(r.paid_amount || r.amount || 0), 0);
  }, [filteredRecords]);

  const totalOnlineSum = useMemo(() => {
    return filteredRecords.reduce((s, r) => s + parseFloat(r.online_amount || 0), 0);
  }, [filteredRecords]);

  const grandTotalSum = useMemo(() => {
    return totalCashSum + totalOnlineSum;
  }, [totalCashSum, totalOnlineSum]);

  const modeBreakdown = useMemo(() => {
    const breakdown = {};
    filteredRecords.forEach(r => {
      const mode = r.payment_mode ? r.payment_mode.trim() : "Unspecified";
      if (!breakdown[mode]) {
        breakdown[mode] = { debit: 0, credit: 0, total: 0 };
      }
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const amt = cashAmt + onlineAmt;

      if (r.payment_type === "Debit") {
        breakdown[mode].debit += amt;
      } else {
        breakdown[mode].credit += amt;
      }
      breakdown[mode].total += amt;
    });
    return breakdown;
  }, [filteredRecords]);

  return (
    <div className="min-h-screen transition-colors duration-300 p-6" style={{ background: p.pageBg }}>
      <div className="max-w-7xl mx-auto">

        <div className="mb-8">
          <h1 className={`text-4xl font-bold mb-1 tracking-tight ${p.headerText}`}>Payments &amp; Receipts Report</h1>
          <p className={`text-sm font-medium ${p.headerSub}`}>View and manage payment records by date range and payment mode</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">{error}</div>
        )}

        {/* Date, Account & Mode Filter Card */}
        <div className="mb-6 p-5 rounded-2xl shadow-lg" style={{ background: p.cardBg, border: p.cardBorder }}>
          <h2 className={`text-lg font-semibold mb-4 ${p.textPrimary}`}>Filter Options</h2>
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${p.textMuted}`}>From Date</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
                className={`text-sm px-3 py-2 rounded-lg border ${p.inputBg}`}
                style={{ colorScheme: isLight ? "light" : "dark" }} />
            </div>
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${p.textMuted}`}>To Date</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
                className={`text-sm px-3 py-2 rounded-lg border ${p.inputBg}`}
                style={{ colorScheme: isLight ? "light" : "dark" }} />
            </div>

            {/* Account Searchable Filter Dropdown */}
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${p.textMuted}`}>Account Name</label>
              <FilterSearchableSelect
                accounts={accounts}
                value={selectedAccountFilter}
                onChange={setSelectedAccountFilter}
                placeholder="All Accounts"
                inputBg={p.inputBg}
                isLight={isLight}
                divider={p.divider}
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${p.textMuted}`}>Payment Mode</label>
              <select
                value={selectedPaymentMode}
                onChange={(e) => setSelectedPaymentMode(e.target.value)}
                className={`text-sm px-3 py-2 rounded-lg border ${p.inputBg}`}
                style={{ colorScheme: isLight ? "light" : "dark" }}
              >
                <option value="ALL">All Modes</option>
                <option value="Cash">Cash</option>
                {paymentModes.map(m => (
                  <option key={m.id} value={m.name}>{m.name}</option>
                ))}
              </select>
            </div>

            <button onClick={fetchReport} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition">
              Get Report
            </button>
            <button onClick={exportToCSV} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition">
              CSV
            </button>
            <button onClick={exportToExcel} className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition">
              Excel
            </button>
            <button onClick={exportPDF} className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition">
              PDF
            </button>
            <button onClick={handleBulkPrintA4} className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold transition flex items-center gap-2">
              <FaPrint size={14} /> Print Report
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        {records.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Total Debit</p>
              <p className="text-2xl font-bold text-green-500">₹{totalDebit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Total Credit</p>
              <p className="text-2xl font-bold text-red-500">₹{totalCredit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Net Amount</p>
              <p className="text-2xl font-bold text-blue-500">₹{(totalDebit - totalCredit).toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
            <p className={`mt-3 text-sm ${p.textMuted}`}>Loading records...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 rounded-2xl shadow-lg" style={{ background: p.cardBg, border: p.cardBorder }}>
            <p className={`text-base font-semibold ${p.textPrimary}`}>No records found for the selected date range</p>
            <p className={`text-xs mt-1 ${p.textMuted}`}>Select dates and click "Get Report"</p>
          </div>
        ) : (
          <div className="rounded-2xl shadow-xl overflow-hidden mb-6" style={{ background: p.cardBg, border: p.cardBorder }}>
            <div className="p-4 border-b flex flex-wrap gap-3 items-center" style={{ borderColor: p.divider }}>
              <button
                onClick={copyToClipboard}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${isLight ? "bg-slate-200 text-slate-800 hover:bg-slate-300" : "bg-slate-800 text-white hover:bg-slate-700"}`}
              >
                Copy
              </button>

              <div className="ml-auto">
                <input type="text" placeholder="Search records..." value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs border ${p.inputBg}`} />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: p.tableHeaderBg, borderBottom: `1px solid ${p.divider}` }}>
                  <tr>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>#</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Date</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Rec No</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Account Name</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Payment Type</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Payment Mode</th>
                    <th className={`px-4 py-3 text-right font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Cash</th>
                    <th className={`px-4 py-3 text-right font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Online</th>
                    <th className={`px-4 py-3 text-right font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Total</th>
                    <th className={`px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Remark</th>
                    <th className={`px-4 py-3 text-center font-semibold text-xs uppercase tracking-wider ${p.tableHeaderText}`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record, index) => {
                    const cashAmt = parseFloat(record.paid_amount || record.amount || 0);
                    const onlineAmt = parseFloat(record.online_amount || 0);
                    const rowTotal = cashAmt + onlineAmt;

                    return (
                      <tr key={record.id}
                        className="transition"
                        style={{
                          background: index % 2 === 0 ? p.rowEven : p.rowOdd,
                          borderBottom: `1px solid ${p.divider}`
                        }}>
                        <td className={`px-4 py-3 font-medium ${p.textPrimary}`}>{index + 1}</td>
                        <td className={`px-4 py-3 ${p.textSecondary}`}>{record.invoice_date || "-"}</td>
                        <td className={`px-4 py-3 font-semibold ${p.textPrimary}`}>{record.rec_no || "-"}</td>
                        <td className={`px-4 py-3 ${p.textSecondary}`}>{record.account_name || "-"}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            record.payment_type === "Debit" ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                          }`}>
                            {record.payment_type || "-"}
                          </span>
                        </td>
                        <td className={`px-4 py-3 ${p.textSecondary}`}>{record.payment_mode || "-"}</td>
                        <td className={`px-4 py-3 text-right font-medium ${p.textPrimary}`}>₹{cashAmt.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right font-medium text-indigo-500">₹{onlineAmt.toFixed(2)}</td>
                        <td className={`px-4 py-3 text-right font-bold ${p.textPrimary}`}>₹{rowTotal.toFixed(2)}</td>
                        <td className={`px-4 py-3 ${p.textSecondary}`}>{record.remark || "-"}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Edit */}
                            <button
                              onClick={() => navigate("/payments-receipts", { state: { editRecord: record } })}
                              className="p-1.5 rounded bg-blue-500/20 hover:bg-blue-500/30 text-blue-500 transition"
                              title="Edit"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/>
                              </svg>
                            </button>

                            {/* Print A4 */}
                            <button onClick={() => handlePrintA4(record)}
                              className="p-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-500 transition" title="Print A4">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a1 1 0 001 1h8a1 1 0 001-1v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a1 1 0 00-1-1H6a1 1 0 00-1 1zm2 0h6v3H7V4zm-1 9v-1h8v1H6zm0 2h8v-1H6v1zm8-5H6V9h8v1z" clipRule="evenodd"/>
                              </svg>
                            </button>

                            {/* Print Thermal */}
                            <button onClick={() => handlePrintThermal(record)}
                              className="p-1.5 rounded bg-orange-500/20 hover:bg-orange-500/30 text-orange-500 transition" title="Print Thermal">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm4 1a1 1 0 000 2h6a1 1 0 100-2H7zm0 4a1 1 0 100 2h4a1 1 0 100-2H7z" clipRule="evenodd"/>
                              </svg>
                            </button>

                            {/* Delete */}
                            <button onClick={() => handleDelete(record.id)}
                              className="p-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-500 transition" title="Delete">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {/* Table Footer Totals Row */}
                <tfoot style={{ background: p.tableHeaderBg, borderTop: `2px solid ${p.divider}` }}>
                  <tr>
                    <td colSpan={6} className={`px-4 py-3 text-right text-xs font-bold uppercase tracking-wider ${p.textPrimary}`}>
                      Total ({filteredRecords.length} records):
                    </td>
                    <td className={`px-4 py-3 text-right text-sm font-bold ${p.textPrimary}`}>
                      ₹{totalCashSum.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-indigo-500">
                      ₹{totalOnlineSum.toFixed(2)}
                    </td>
                    <td className={`px-4 py-3 text-right text-sm font-bold ${p.textPrimary}`}>
                      ₹{grandTotalSum.toFixed(2)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="px-4 py-3 border-t text-xs flex justify-between" style={{ borderColor: p.divider, color: isLight ? "#64748b" : "#94a3b8" }}>
              <span>Showing {filteredRecords.length} of {records.length} entries</span>
              <span>Period: {fromDate} to {toDate}</span>
            </div>
          </div>
        )}

        {/* Separated Payment Modes Breakdown Section at the Bottom */}
        {Object.keys(modeBreakdown).length > 0 && (
          <div className="mt-8 p-5 rounded-2xl shadow-xl" style={{ background: p.cardBg, border: p.cardBorder }}>
            <h3 className={`text-base font-bold mb-4 ${p.textPrimary}`}>Payment Modes Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(modeBreakdown).map(([modeName, stats]) => (
                <div key={modeName} className="p-4 rounded-xl border" style={{ borderColor: p.divider, background: isLight ? "#f8fafc" : "#0d1520" }}>
                  <p className="text-xs uppercase font-semibold text-blue-500 tracking-wider mb-1">{modeName}</p>
                  <p className={`text-lg font-bold ${p.textPrimary}`}>₹{stats.total.toFixed(2)}</p>
                  <div className={`flex justify-between mt-2 pt-2 border-t text-xs ${p.textMuted}`} style={{ borderColor: p.divider }}>
                    <span>Debit: ₹{stats.debit.toFixed(2)}</span>
                    <span>Credit: ₹{stats.credit.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="rounded-2xl shadow-2xl p-6 w-full max-w-2xl border" style={{ background: p.cardBg, borderColor: p.cardBorder }}>
            <h2 className={`text-xl font-bold mb-5 ${p.textPrimary}`}>Edit Payment / Receipt</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Invoice Date</label>
                  <input type="date" value={editForm.invoice_date}
                    onChange={(e) => setEditForm(p => ({ ...p, invoice_date: e.target.value }))}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`}
                    style={{ colorScheme: isLight ? "light" : "dark" }} required />
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Rec No</label>
                  <input type="text" value={editForm.rec_no}
                    onChange={(e) => setEditForm(p => ({ ...p, rec_no: e.target.value }))}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`}
                    required />
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Account Name</label>
                  <select value={editForm.account_name}
                    onChange={(e) => setEditForm(p => ({ ...p, account_name: e.target.value }))}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`}
                    style={{ colorScheme: isLight ? "light" : "dark" }} required>
                    <option value="">--Account Name--</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.account_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Payment Type</label>
                  <div className={`flex gap-2 rounded-lg p-1 border ${p.inputBg}`}>
                    {["Debit","Credit"].map(t => (
                      <button key={t} type="button"
                        onClick={() => { setPaymentType(t); setEditForm(p => ({ ...p, payment_type: t })); }}
                        className={`flex-1 py-1.5 px-3 rounded text-xs font-semibold transition ${paymentType === t ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Payment Mode</label>
                  <select value={editForm.payment_mode}
                    onChange={(e) => setEditForm(p => ({ ...p, payment_mode: e.target.value }))}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`}
                    style={{ colorScheme: isLight ? "light" : "dark" }}>
                    <option value="">--Payment Mode--</option>
                    {paymentModes.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Cash Amount</label>
                  <input type="number" value={editForm.amount}
                    onChange={(e) => setEditForm(p => ({ ...p, amount: e.target.value }))}
                    step="0.01"
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Online Amount</label>
                  <input type="number" value={editForm.online_amount}
                    onChange={(e) => setEditForm(p => ({ ...p, online_amount: e.target.value }))}
                    step="0.01"
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`} />
                </div>
                <div className="md:col-span-2">
                  <label className={`block text-xs font-semibold uppercase mb-1.5 ${p.textMuted}`}>Remark</label>
                  <input type="text" value={editForm.remark}
                    onChange={(e) => setEditForm(p => ({ ...p, remark: e.target.value }))}
                    className={`w-full rounded-lg px-3 py-2 text-sm border ${p.inputBg}`} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition">
                  Update
                </button>
                <button type="button"
                  onClick={() => { setShowEditModal(false); setEditingId(null); }}
                  className={`px-5 py-2 text-sm font-semibold rounded-lg transition ${isLight ? "bg-slate-200 text-slate-700 hover:bg-slate-300" : "bg-slate-800 text-white hover:bg-slate-700"}`}>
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