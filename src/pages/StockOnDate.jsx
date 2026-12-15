import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FiPrinter,
  FiSearch,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
} from "react-icons/fa";
import { AiOutlineBarChart } from "react-icons/ai";
import { useTheme } from "../context/ThemeContext";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const todayStr = () => new Date().toISOString().slice(0, 10);
const TAB_COLOR = "#f59e0b";
const PAGE_SIZES = [15, 25, 50, 100];

function fmtNum(v) {
  return parseFloat(v || 0).toFixed(2);
}

// ─── QUICK DATE PRESETS ───────────────────────────────────────────────────────
const getPresetDates = (preset) => {
  const today = new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  switch (preset) {
    case "today":
      return { from: fmt(today), to: fmt(today) };
    case "yesterday": {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      return { from: fmt(y), to: fmt(y) };
    }
    case "this_week": {
      const start = new Date(today);
      start.setDate(today.getDate() - today.getDay());
      return { from: fmt(start), to: fmt(today) };
    }
    case "this_month": {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: fmt(start), to: fmt(today) };
    }
    case "last_month": {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { from: fmt(start), to: fmt(end) };
    }
    case "this_year": {
      const start = new Date(today.getFullYear(), 0, 1);
      return { from: fmt(start), to: fmt(today) };
    }
    default:
      return { from: fmt(today), to: fmt(today) };
  }
};

// ─── ALERT MODAL ──────────────────────────────────────────────────────────────
function AlertModal({ isOpen, type, title, message, onClose, theme }) {
  const isLight = theme === "light";
  if (!isOpen) return null;
  const isError = type === "error";
  const isSuccess = type === "success";
  const bgColor = isError ? "#fee2e2" : isSuccess ? "#dcfce7" : "#fef3c7";
  const borderColor = isError ? "#fecaca" : isSuccess ? "#bbf7d0" : "#fcd34d";
  const textColor = isError ? "#dc2626" : isSuccess ? "#16a34a" : "#d97706";
  const IconComponent = isSuccess ? FiCheckCircle : FiAlertCircle;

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

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function StockOnDate() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchParams] = useSearchParams();

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Selection
  const [selected, setSelected] = useState(new Set());

  // Alert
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

  // ── THEME PALETTE ──────────────────────────────────────────────────────────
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
    tableRowHover: isLight ? "hover:bg-amber-50" : "hover:bg-[#161b22]",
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
      ? "bg-amber-50 border-amber-200"
      : "bg-amber-900/20 border-amber-500/30",
    selectionText: isLight ? "text-amber-700" : "text-amber-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    datePresetBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200"
      : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700",
    totalRowBg: isLight ? "bg-amber-50" : "bg-[#0d1520]",
    totalRowBorder: isLight ? "border-amber-300" : "border-amber-600/50",
  };

  // ── INIT ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const supplierParam = searchParams.get("supplier");
    if (fromParam) setFrom(fromParam);
    if (toParam) setTo(toParam);
    if (supplierParam) setSupplier(supplierParam);

    const loadSuppliers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/stock_on_date.php`);
        setSuppliers(res.data.suppliers || []);
      } catch (error) {
        console.error("Error loading suppliers:", error);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (from && to) loadData();
  }, [supplier]);

  // ── LOAD DATA ──────────────────────────────────────────────────────────────
  const loadData = async (overrideFrom, overrideTo) => {
    const f = overrideFrom ?? from;
    const t = overrideTo ?? to;
    try {
      setLoading(true);
      setCurrentPage(1);
      setSelected(new Set());
      setSearchQuery("");
      const res = await axios.get(`${API_BASE}/stock_on_date.php`, {
        params: { from: f, to: t, supplier },
      });
      setSuppliers(res.data.suppliers || []);
      const data = res.data.data || [];
      setRows(data);
      setFiltered(data);
      setTotals(res.data.totals || null);
    } catch (error) {
      console.error("Error loading data:", error);
      showAlert({
        type: "error",
        title: "Error",
        message: "Error loading stock data",
      });
      setRows([]);
      setFiltered([]);
      setTotals(null);
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset) => {
    const { from: f, to: t } = getPresetDates(preset);
    setFrom(f);
    setTo(t);
    loadData(f, t);
  };

  // ── SEARCH ─────────────────────────────────────────────────────────────────
  const handleSearch = (q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    setSelected(new Set());
    if (!q.trim()) {
      setFiltered(rows);
      return;
    }
    const s = q.toLowerCase();
    setFiltered(
      rows.filter((r) =>
        String(r.product || "")
          .toLowerCase()
          .includes(s),
      ),
    );
  };

  // ── PAGINATION ─────────────────────────────────────────────────────────────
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

  // ── SELECTION ──────────────────────────────────────────────────────────────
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
    if (isAllSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((_, i) => i)));
    }
  };

  const selectedRows = Array.from(selected)
    .map((i) => filtered[i])
    .filter(Boolean);
  const exportSource = selected.size > 0 ? selectedRows : filtered;

  // ── EXPORTS ────────────────────────────────────────────────────────────────
  const exportCols = [
    { key: "product", label: "Product" },
    { key: "open_stock", label: "Opening Stock" },
    { key: "open_value", label: "Opening Value", fmt: fmtNum },
    { key: "received_stock", label: "Received Stock" },
    { key: "received_value", label: "Received Value", fmt: fmtNum },
    { key: "issued_stock", label: "Issued Stock" },
    { key: "issued_value", label: "Issued Value", fmt: fmtNum },
    { key: "close_stock", label: "Closing Stock" },
    { key: "close_value", label: "Closing Value", fmt: fmtNum },
  ];

  const exportToExcel = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export.",
      });
      return;
    }
    const wsData = exportSource.map((r, idx) =>
      Object.fromEntries([
        ["#", idx + 1],
        ...exportCols.map((c) => [c.label, c.fmt ? c.fmt(r[c.key]) : r[c.key]]),
      ]),
    );
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Stock On Date");
    XLSX.writeFile(wb, `StockOnDate_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export.",
      });
      return;
    }
    const wsData = exportSource.map((r, idx) =>
      Object.fromEntries([
        ["#", idx + 1],
        ...exportCols.map((c) => [c.label, c.fmt ? c.fmt(r[c.key]) : r[c.key]]),
      ]),
    );
    const ws = XLSX.utils.json_to_sheet(wsData);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `StockOnDate_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export.",
      });
      return;
    }
    try {
      const doc = new jsPDF({ orientation: "landscape" });
      const pw = doc.internal.pageSize.getWidth();
      doc.setFontSize(14);
      doc.text("STOCK POSITION REPORT", pw / 2, 12, { align: "center" });
      doc.setFontSize(9);
      doc.text(`From: ${from}   To: ${to}`, pw / 2, 19, { align: "center" });

      const pdfHead = ["#", ...exportCols.map((c) => c.label)];
      const pdfBody = [
        ...exportSource.map((r, idx) => [
          idx + 1,
          ...exportCols.map((c) => (c.fmt ? c.fmt(r[c.key]) : r[c.key])),
        ]),
        ...(totals
          ? [
              [
                "",
                "TOTAL",
                totals.open_stock,
                fmtNum(totals.open_value),
                totals.received_stock,
                fmtNum(totals.received_value),
                totals.issued_stock,
                fmtNum(totals.issued_value),
                totals.close_stock,
                fmtNum(totals.close_value),
              ],
            ]
          : []),
      ];

      autoTable(doc, {
        head: [pdfHead],
        body: pdfBody,
        startY: 25,
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles: { fillColor: [180, 120, 20], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        didParseCell: (data) => {
          if (totals && data.row.index === exportSource.length) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.fillColor = [20, 30, 48];
            data.cell.styles.textColor = [251, 191, 36];
          }
        },
        margin: { top: 8, right: 4, bottom: 4, left: 4 },
      });

      doc.save(`StockOnDate_${from}_to_${to}.pdf`);
    } catch (error) {
      console.error("PDF Export Crash:", error);
      showAlert({
        type: "error",
        title: "Export Error",
        message: "Failed to compile the report context fields cleanly.",
      });
    }
  };

  // ── RENDER ─────────────────────────────────────────────────────────────────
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
            <AiOutlineBarChart
              className="text-xl"
              style={{ color: TAB_COLOR }}
            />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Stock Position
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              {filtered.length} products found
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

      {/* ── DATE FILTER BAR ── */}
      <div
        className={`border rounded-lg p-3 mb-3 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
          >
            From:
          </span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
          >
            To:
          </span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
          >
            Supplier:
          </span>
          <select
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition min-w-[140px] ${p.inputBg}`}
            style={{ colorScheme: isLight ? "light" : "dark" }}
          >
            <option value="">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => loadData()}
          disabled={loading}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-white transition hover:opacity-90 active:scale-95 disabled:opacity-50"
          style={{ background: TAB_COLOR }}
        >
          {loading ? "Loading…" : "Apply"}
        </button>

        <div
          className={`h-6 w-px ${isLight ? "bg-slate-200" : "bg-slate-700"}`}
        />

        {/* Quick Presets */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "today", label: "Today" },
            { key: "yesterday", label: "Yesterday" },
            { key: "this_week", label: "This Week" },
            { key: "this_month", label: "This Month" },
            { key: "last_month", label: "Last Month" },
            { key: "this_year", label: "This Year" },
          ].map((preset) => (
            <button
              key={preset.key}
              onClick={() => applyPreset(preset.key)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition hover:opacity-80 active:scale-95 ${p.datePresetBtn}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── SEARCH + EXPORTS + PAGE SIZE BAR ── */}
      <div
        className={`border rounded-lg p-3 mb-4 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        <div
          className={`flex items-center gap-2 border rounded-lg px-3 py-2 flex-1 min-w-[180px] ${p.inputBg}`}
        >
          <FiSearch className={p.textMuted} size={14} />
          <input
            type="text"
            placeholder="Search products…"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-green-500/30"
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
          >
            <FiPrinter size={12} /> Print
          </button>
          <button
            onClick={exportToExcel}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-emerald-500/30"
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
          >
            <FaFileExcel size={12} /> Excel
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportToCSV}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-orange-500/30"
            style={{ background: "rgba(251,146,60,0.1)", color: "#fb923c" }}
          >
            <FaFileCsv size={12} /> CSV
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportToPDF}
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
                    ? "bg-amber-100 text-amber-700"
                    : "bg-amber-900/40 text-amber-300"
                  : isLight
                    ? "bg-amber-100 text-amber-700"
                    : "bg-amber-800/50 text-amber-300"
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
                    ? "border-purple-300 text-purple-700 hover:bg-purple-50"
                    : "border-purple-500/40 text-purple-400 hover:bg-purple-900/30"
                }`}
              >
                Select all {filtered.length}
              </button>
            )}
            {isAllSelected && (
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${
                  isLight
                    ? "border-slate-300 text-slate-600 hover:bg-slate-100"
                    : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"
                }`}
              >
                Deselect all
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
          <table className="w-full text-sm" style={{ minWidth: 1300 }}>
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
                    className="w-4 h-4 rounded accent-purple-600 cursor-pointer"
                  />
                </th>
                <th
                  className={`py-3 px-3 text-left w-10 border-b ${p.borderDivider}`}
                >
                  #
                </th>
                {[
                  ["Product", "left"],
                  ["Opening Stock", "right"],
                  ["Opening Value", "right"],
                  ["Received Stock", "right"],
                  ["Received Value", "right"],
                  ["Issued Stock", "right"],
                  ["Issued Value", "right"],
                  ["Closing Stock", "right"],
                  ["Closing Value", "right"],
                ].map(([label, align]) => (
                  <th
                    key={label}
                    className={`py-3 px-3 text-xs font-semibold uppercase whitespace-nowrap border-b ${p.borderDivider} text-${align}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center py-16">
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
                    colSpan={11}
                    className={`text-center py-16 text-sm ${p.textMuted}`}
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                pageRows.map((r, idx) => {
                  const globalIdx = startIdx + idx;
                  const isSelected = selected.has(globalIdx);
                  const isEven = idx % 2 === 0;

                  return (
                    <tr
                      key={globalIdx}
                      className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${
                        isSelected
                          ? isLight
                            ? "bg-amber-50"
                            : "bg-amber-900/20"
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
                          className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                        />
                      </td>
                      <td className={`py-2.5 px-3 text-xs ${p.textMuted}`}>
                        {startIdx + idx + 1}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-xs font-medium ${p.textPrimary}`}
                      >
                        {r.product}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-xs text-right ${p.textSecondary}`}
                      >
                        {r.open_stock}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-xs text-right ${p.textSecondary}`}
                      >
                        {fmtNum(r.open_value)}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-right text-emerald-500">
                        {r.received_stock}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-right text-emerald-500">
                        {fmtNum(r.received_value)}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-right text-red-400">
                        {r.issued_stock}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-right text-red-400">
                        {fmtNum(r.issued_value)}
                      </td>
                      <td
                        className="py-2.5 px-3 text-xs text-right font-bold"
                        style={{ color: TAB_COLOR }}
                      >
                        {r.close_stock}
                      </td>
                      <td
                        className="py-2.5 px-3 text-xs text-right font-bold"
                        style={{ color: TAB_COLOR }}
                      >
                        {fmtNum(r.close_value)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* ── TOTALS ROW ── */}
            {!loading && totals && filtered.length > 0 && (
              <tfoot>
                <tr
                  className={`border-t-2 ${p.totalRowBorder} ${p.totalRowBg}`}
                >
                  <td className="py-3 px-3" />
                  <td className="py-3 px-3" />
                  <td
                    className="py-3 px-3 text-xs font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    TOTAL
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {totals.open_stock}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {fmtNum(totals.open_value)}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {totals.received_stock}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {fmtNum(totals.received_value)}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {totals.issued_stock}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {fmtNum(totals.issued_value)}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {totals.close_stock}
                  </td>
                  <td
                    className="py-3 px-3 text-xs text-right font-bold"
                    style={{ color: TAB_COLOR }}
                  >
                    {fmtNum(totals.close_value)}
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
                  className={`w-7 h-7 rounded text-xs font-semibold transition ${
                    pg === currentPage ? "text-white" : p.paginationBtn
                  }`}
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