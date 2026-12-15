import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiSearch,
  FiBarChart2,
  FiAlertCircle,
  FiCheckCircle,
  FiPhone,
  FiUser,
  FiMapPin,
} from "react-icons/fi";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

function fmtNum(v) {
  return parseFloat(v || 0).toFixed(2);
}

const PAGE_SIZES = [15, 25, 50, 100];
const TAB_COLOR = "#10b981";

// ─── ALERT MODAL ──────────────────────────────────────────────────────────────
function AlertModal({ isOpen, type, title, message, onClose, theme }) {
  const isLight = theme === "light";
  if (!isOpen) return null;

  const isError = type === "error";
  const isSuccess = type === "success";
  const bgColor = isError ? "#fee2e2" : isSuccess ? "#dcfce7" : "#fef3c7";
  const borderColor = isError ? "#fecaca" : isSuccess ? "#bbf7d0" : "#fcd34d";
  const textColor = isError ? "#dc2626" : isSuccess ? "#16a34a" : "#d97706";
  const IconComponent = isError ? FiAlertCircle : FiCheckCircle;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div
        className={`${isLight ? "bg-white" : "bg-[#1a1f26]"} rounded-2xl shadow-2xl border-2 w-full max-w-sm p-6`}
        style={{ borderColor }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 rounded-full" style={{ background: bgColor }}>
            <IconComponent size={24} style={{ color: textColor }} />
          </div>
          <h2
            className="text-lg font-bold"
            style={{ color: isLight ? "#1e293b" : "#f1f5f9" }}
          >
            {title}
          </h2>
        </div>
        <p
          className="mb-6 text-sm leading-relaxed"
          style={{ color: isLight ? "#475569" : "#cbd5e1" }}
        >
          {message}
        </p>
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition"
            style={{ background: textColor }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function AccountReportByCustomer() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState(new Set());
  const [modeTotals, setModeTotals] = useState([]);

  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    type: "error",
    title: "",
    message: "",
  });

  const showAlert = ({ type, title, message }) =>
    setAlertModal({ isOpen: true, type, title, message });
  const closeAlert = () =>
    setAlertModal((prev) => ({ ...prev, isOpen: false }));

  const p = {
    pageBg: isLight
      ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
      : "linear-gradient(to bottom, #0b1116, #0f1419, #0b1116)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "#ffffff" : "#0f1419",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #1e2d3d",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-700" : "text-slate-300",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#111820]",
    tableRowHover: isLight ? "hover:bg-emerald-50" : "hover:bg-[#161b22]",
    borderDivider: isLight ? "border-slate-200" : "border-slate-800",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
      : "bg-[#0a0f14] border-slate-700 text-white placeholder-slate-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    filterBar: isLight
      ? "bg-white border-slate-200"
      : "bg-[#0f1419] border-slate-800",
    paginationBg: isLight ? "rgba(248,250,252,0.8)" : "rgba(13,18,24,0.8)",
    paginationBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    selectionBanner: isLight
      ? "bg-emerald-50 border-emerald-200"
      : "bg-emerald-900/20 border-emerald-500/30",
    selectionText: isLight ? "text-emerald-700" : "text-emerald-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
  };

  // ── Load data — calls account_report_by_customer.php with NO filters
  //    PHP will return the outstanding summary list for all accounts
  const loadData = useCallback(async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    setSelected(new Set());
    try {
      const res = await axios.get(`${API_BASE}/account_report_by_customer.php`);
      // PHP returns { customers, data, transactions } when no filters given
      // We use the customers list as the account rows, balances come from the summary
      const rows = Array.isArray(res.data?.outstanding)
        ? res.data.outstanding
        : Array.isArray(res.data?.customers)
          ? res.data.customers
          : [];
      setData(rows);
      setFiltered(rows);
      setModeTotals(Object.entries(res.data?.mode_totals || {}));
    } catch (err) {
      console.error("Error loading account outstanding:", err);
      showAlert({
        type: "error",
        title: "Load Failed",
        message: "Could not load account outstanding data.",
      });
      setData([]);
      setFiltered([]);
      setModeTotals([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    setSelected(new Set());
    if (!q.trim()) {
      setFiltered(data);
      return;
    }
    const s = q.toLowerCase();
    setFiltered(
      data.filter((r) =>
        [r.name, r.account_name, r.address, r.mobile, r.phone]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(s)),
      ),
    );
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);
  const goTo = (pg) => setCurrentPage(Math.min(Math.max(1, pg), totalPages));

  const pageNumbers = () => {
    const delta = 2;
    const range = [];
    for (
      let i = Math.max(1, currentPage - delta);
      i <= Math.min(totalPages, currentPage + delta);
      i++
    )
      range.push(i);
    return range;
  };

  useEffect(() => {
    setCurrentPage(1);
    setSelected(new Set());
  }, [pageSize, searchQuery]);

  const isPageFullySelected =
    pageRows.length > 0 &&
    pageRows.every((_, idx) => selected.has(startIdx + idx));
  const isAllSelected =
    filtered.length > 0 && selected.size === filtered.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleOne = (globalIdx) => {
    const next = new Set(selected);
    next.has(globalIdx) ? next.delete(globalIdx) : next.add(globalIdx);
    setSelected(next);
  };

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      pageRows.forEach((_, i) => next.delete(startIdx + i));
    } else {
      pageRows.forEach((_, i) => next.add(startIdx + i));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) setSelected(new Set());
    else setSelected(new Set(filtered.map((_, i) => i)));
  };

  const selectedRows = filtered.filter((_, i) => selected.has(i));
  const exportSource = selected.size > 0 ? selectedRows : filtered;

  // Helper: get display name from row (handles both field name shapes)
  const getAccountName = (r) => r.account_name || r.name || "";
  const getMobile = (r) => r.mobile || r.phone || "";
  const getAddress = (r) => r.address || "";
  const getCredit = (r) => parseFloat(r.credit || 0);
  const getDebit = (r) => parseFloat(r.debit || 0);
  const getBalance = (r) => parseFloat(r.balance || r.closing || 0);

  const COLS = [
    { key: "sno", label: "S.No" },
    { key: "account_name", label: "Account" },
    { key: "address", label: "Address" },
    { key: "mobile", label: "Mobile" },
    { key: "credit", label: "Credit" },
    { key: "debit", label: "Debit" },
    { key: "balance", label: "Balance" },
  ];

  const exportCSV = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Nothing to export.",
      });
      return;
    }
    const headers = COLS.map((c) => c.label);
    const rows = exportSource.map((r, i) => [
      i + 1,
      getAccountName(r),
      getAddress(r),
      getMobile(r),
      fmtNum(getCredit(r)),
      fmtNum(getDebit(r)),
      fmtNum(getBalance(r)),
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = "account_outstanding.csv";
    a.click();
  };

  const exportExcel = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Nothing to export.",
      });
      return;
    }
    const wsData = exportSource.map((r, i) => ({
      "S.No": i + 1,
      Account: getAccountName(r),
      Address: getAddress(r),
      Mobile: getMobile(r),
      Credit: parseFloat(fmtNum(getCredit(r))),
      Debit: parseFloat(fmtNum(getDebit(r))),
      Balance: parseFloat(fmtNum(getBalance(r))),
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Account Outstanding");
    XLSX.writeFile(wb, "account_outstanding.xlsx");
  };

  const exportPDF = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Nothing to export.",
      });
      return;
    }
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pw = doc.internal.pageSize.getWidth();
      doc.setFontSize(14);
      doc.text("Account Outstanding Report", pw / 2, 14, { align: "center" });

      const pdfHead = COLS.map((c) => c.label);
      const pdfBody = exportSource.map((r, i) => [
        i + 1,
        getAccountName(r),
        getAddress(r),
        getMobile(r),
        fmtNum(getCredit(r)),
        fmtNum(getDebit(r)),
        fmtNum(getBalance(r)),
      ]);

      // FIX: Invoke autoTable as an explicit module functional call passing the direct `doc` context parameter
      autoTable(doc, {
        head: [pdfHead],
        body: pdfBody,
        startY: 22,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 8, right: 4, bottom: 4, left: 4 },
      });

      doc.save("account_outstanding.pdf");
    } catch (error) {
      console.error("PDF Export Failure:", error);
      showAlert({
        type: "error",
        title: "Export Failure",
        message: "Failed to render landscape document layouts.",
      });
    }
  };

  const balanceColor = (val) => {
    const n = parseFloat(val || 0);
    if (n > 0) return "#10b981";
    if (n < 0) return "#ef4444";
    return isLight ? "#64748b" : "#94a3b8";
  };

  const totals = filtered.reduce(
    (acc, r) => ({
      credit: acc.credit + getCredit(r),
      debit: acc.debit + getDebit(r),
      balance: acc.balance + getBalance(r),
    }),
    { credit: 0, debit: 0, balance: 0 },
  );

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <AlertModal
        isOpen={alertModal.isOpen}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        onClose={closeAlert}
        theme={theme}
      />

      {/* ── PAGE HEADER ── */}
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2.5 rounded-lg"
            style={{ background: `${TAB_COLOR}22` }}
          >
            <FiBarChart2 className="text-xl" style={{ color: TAB_COLOR }} />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Account Outstanding
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              {filtered.length} accounts
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: TAB_COLOR }}
                >
                  · {selected.size} selected
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* ── SUMMARY CARDS ── */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: "Total Credit", value: totals.credit, color: "#10b981" },
            { label: "Total Debit", value: totals.debit, color: "#ef4444" },
            {
              label: "Net Balance",
              value: totals.balance,
              color: balanceColor(totals.balance),
            },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-xl px-4 py-3 border"
              style={{ background: p.cardBg, border: p.cardBorder }}
            >
              <p
                className={`text-[10px] uppercase font-semibold tracking-wider mb-1 ${p.textMuted}`}
              >
                {label}
              </p>
              <p className="text-lg font-bold" style={{ color }}>
                ₹{fmtNum(value)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* ── PAYMENTS BY MODE ── */}
      {!loading && modeTotals.length > 0 && (
        <div className="mb-4">
          <p
            className={`text-[10px] uppercase font-semibold tracking-wider mb-2 ${p.textMuted}`}
          >
            Payments by Mode
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {modeTotals.map(([mode, amt]) => (
              <div
                key={mode}
                className="rounded-xl px-4 py-3 border"
                style={{ background: p.cardBg, border: p.cardBorder }}
              >
                <p
                  className={`text-[10px] uppercase font-semibold tracking-wider mb-1 ${p.textMuted}`}
                >
                  {mode}
                </p>
                <p className="text-lg font-bold" style={{ color: TAB_COLOR }}>
                  ₹{fmtNum(amt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── FILTER BAR ── */}
      <div
        className={`border rounded-lg p-3 mb-4 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        <div
          className={`flex items-center gap-2 border rounded-lg px-3 py-2 flex-1 min-w-[200px] ${p.inputBg}`}
        >
          <FiSearch className={p.textMuted} size={14} />
          <input
            type="text"
            placeholder="Search by name, address, mobile…"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-green-500/30"
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
          >
            <FaFileCsv size={12} /> CSV
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportExcel}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-emerald-500/30"
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
          >
            <FaFileExcel size={12} /> Excel
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportPDF}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-red-500/30"
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
          >
            <FaFilePdf size={12} /> PDF
            {selected.size > 0 && ` (${selected.size})`}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs whitespace-nowrap ${p.textMuted}`}>
            Rows:
          </span>
          <select
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none transition ${p.inputBg}`}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            style={{ colorScheme: isLight ? "light" : "dark" }}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition disabled:opacity-50"
          style={{ background: TAB_COLOR }}
        >
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      {/* ── SELECTION BANNER ── */}
      {selected.size > 0 && (
        <div
          className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${p.selectionBanner}`}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`flex items-center gap-2 text-sm font-semibold ${p.selectionText}`}
            >
              <FaCheckSquare />
              {selected.size} selected
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                isAllSelected
                  ? isLight
                    ? "bg-green-100 text-green-700"
                    : "bg-green-900/40 text-green-300"
                  : isLight
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-emerald-800/50 text-emerald-300"
              }`}
            >
              {isAllSelected
                ? `All ${filtered.length} records`
                : `${selected.size} of ${filtered.length}`}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!isAllSelected && (
              <button
                onClick={toggleSelectAll}
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${
                  isLight
                    ? "border-green-300 text-green-700 hover:bg-green-50"
                    : "border-green-500/40 text-green-400 hover:bg-green-900/30"
                }`}
              >
                Select all {filtered.length}
              </button>
            )}
            <button
              onClick={() => setSelected(new Set())}
              className={`text-xs px-3 py-2 rounded-lg font-medium transition whitespace-nowrap ${p.cancelBtnBg}`}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* ── TABLE ── */}
      <div
        className="rounded-xl overflow-hidden flex flex-col"
        style={{ background: p.cardBg, border: p.cardBorder }}
      >
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 800 }}>
            <thead
              style={{ background: p.tableHeaderBg }}
              className={`${p.tableHeaderText} uppercase text-xs font-semibold sticky top-0 z-10`}
            >
              <tr>
                <th
                  className={`py-3 px-3 text-left w-10 border-b ${p.borderDivider}`}
                >
                  <input
                    type="checkbox"
                    checked={isPageFullySelected}
                    ref={(el) => {
                      if (el)
                        el.indeterminate =
                          isIndeterminate &&
                          pageRows.some((_, i) => selected.has(startIdx + i));
                    }}
                    onChange={toggleSelectPage}
                    className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                  />
                </th>
                <th
                  className={`py-3 px-3 text-left w-12 border-b ${p.borderDivider}`}
                >
                  S.No
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Account
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Address
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Mobile
                </th>
                <th
                  className={`py-3 px-3 text-right border-b ${p.borderDivider}`}
                >
                  Credit
                </th>
                <th
                  className={`py-3 px-3 text-right border-b ${p.borderDivider}`}
                >
                  Debit
                </th>
                <th
                  className={`py-3 px-3 text-right border-b ${p.borderDivider}`}
                >
                  Balance
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <div className="flex justify-center">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-b-2"
                        style={{ borderColor: TAB_COLOR }}
                      />
                    </div>
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className={`text-center py-16 text-sm ${p.textMuted}`}
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => {
                  const globalIdx = startIdx + idx;
                  const isSelected = selected.has(globalIdx);
                  const isEven = idx % 2 === 0;
                  const bal = getBalance(row);

                  return (
                    <tr
                      key={row.id ?? globalIdx}
                      className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${
                        isSelected
                          ? isLight
                            ? "bg-emerald-50"
                            : "bg-emerald-900/20"
                          : isEven
                            ? p.tableRowEven
                            : p.tableRowOdd
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(globalIdx)}
                          className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                        />
                      </td>
                      <td className={`py-2.5 px-3 text-xs ${p.textMuted}`}>
                        {startIdx + idx + 1}
                      </td>
                      {/* Account Name */}
                      <td
                        className={`py-2.5 px-3 text-xs font-medium ${p.textPrimary}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <FiUser
                            size={11}
                            style={{ color: TAB_COLOR, flexShrink: 0 }}
                          />
                          {getAccountName(row) || "-"}
                        </div>
                      </td>
                      {/* Address */}
                      <td
                        className={`py-2.5 px-3 text-xs ${p.textSecondary} max-w-[200px]`}
                      >
                        {getAddress(row) ? (
                          <div className="flex items-start gap-1.5">
                            <FiMapPin
                              size={11}
                              className="mt-0.5 shrink-0"
                              style={{ color: TAB_COLOR }}
                            />
                            <span className="line-clamp-2">
                              {getAddress(row)}
                            </span>
                          </div>
                        ) : (
                          <span className={p.textMuted}>—</span>
                        )}
                      </td>
                      {/* Mobile — tap to call */}
                      <td className="py-2.5 px-3 text-xs">
                        {getMobile(row) ? (
                          <a
                            href={`tel:${getMobile(row)}`}
                            className="flex items-center gap-1.5 font-medium transition hover:underline"
                            style={{ color: TAB_COLOR }}
                            title={`Call ${getMobile(row)}`}
                          >
                            <FiPhone size={11} />
                            {getMobile(row)}
                          </a>
                        ) : (
                          <span className={p.textMuted}>—</span>
                        )}
                      </td>
                      {/* Credit */}
                      <td className="py-2.5 px-3 text-xs text-right font-medium">
                        {getCredit(row) > 0 ? (
                          <span style={{ color: "#10b981" }}>
                            ₹{fmtNum(getCredit(row))}
                          </span>
                        ) : (
                          <span className={p.textMuted}>—</span>
                        )}
                      </td>
                      {/* Debit */}
                      <td className="py-2.5 px-3 text-xs text-right font-medium">
                        {getDebit(row) > 0 ? (
                          <span style={{ color: "#ef4444" }}>
                            ₹{fmtNum(getDebit(row))}
                          </span>
                        ) : (
                          <span className={p.textMuted}>—</span>
                        )}
                      </td>
                      {/* Balance */}
                      <td className="py-2.5 px-3 text-xs text-right font-bold">
                        <span style={{ color: balanceColor(bal) }}>
                          ₹{fmtNum(bal)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {/* ── TOTALS FOOTER ── */}
            {!loading && filtered.length > 0 && (
              <tfoot>
                <tr
                  className={`border-t-2 ${p.borderDivider} font-bold text-xs`}
                  style={{ background: p.tableHeaderBg }}
                >
                  <td colSpan={5} className={`py-3 px-3 ${p.textMuted}`}>
                    Totals ({filtered.length} accounts)
                  </td>
                  <td
                    className="py-3 px-3 text-right"
                    style={{ color: "#10b981" }}
                  >
                    ₹{fmtNum(totals.credit)}
                  </td>
                  <td
                    className="py-3 px-3 text-right"
                    style={{ color: "#ef4444" }}
                  >
                    ₹{fmtNum(totals.debit)}
                  </td>
                  <td
                    className="py-3 px-3 text-right"
                    style={{ color: balanceColor(totals.balance) }}
                  >
                    ₹{fmtNum(totals.balance)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* ── PAGINATION ── */}
        {!loading && filtered.length > 0 && (
          <div
            className={`flex flex-col gap-3 px-4 py-4 border-t ${p.borderDivider}`}
            style={{ background: p.paginationBg }}
          >
            <p className={`text-xs ${p.textMuted}`}>
              Showing{" "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {startIdx + 1}
              </span>
              {" – "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {Math.min(startIdx + pageSize, filtered.length)}
              </span>
              {" of "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {filtered.length}
              </span>{" "}
              records
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: TAB_COLOR }}
                >
                  · {selected.size} selected
                </span>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                onClick={() => goTo(1)}
                disabled={currentPage === 1}
                className={`px-2 py-2 rounded text-xs font-medium transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                «
              </button>
              <button
                onClick={() => goTo(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                <FaChevronLeft size={9} />
              </button>
              {pageNumbers().map((pg) => (
                <button
                  key={pg}
                  onClick={() => goTo(pg)}
                  className={`w-7 h-7 rounded text-xs font-semibold transition ${pg === currentPage ? "text-white" : p.paginationBtn}`}
                  style={pg === currentPage ? { background: TAB_COLOR } : {}}
                >
                  {pg}
                </button>
              ))}
              <button
                onClick={() => goTo(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                <FaChevronRight size={9} />
              </button>
              <button
                onClick={() => goTo(totalPages)}
                disabled={currentPage === totalPages}
                className={`px-2 py-2 rounded text-xs font-medium transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}