import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter, FiX, FiTrash2, FiAlertCircle } from "react-icons/fi";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { AiOutlineWarning } from "react-icons/ai";
import { useTheme } from "../context/ThemeContext";

const TAB_COLOR = "#dc2626"; // red for expiry theme
const PAGE_SIZES = [15, 25, 50, 100];

// ─── ALERT MODAL ──────────────────────────────────────────────────────────────
function AlertModal({
  isOpen,
  type,
  title,
  message,
  onClose,
  onConfirm,
  theme,
}) {
  const isLight = theme === "light";
  const isError = type === "error";
  const isSuccess = type === "success";
  const isConfirm = type === "confirm";
  if (!isOpen) return null;

  const bgColor = isError ? "#fee2e2" : isSuccess ? "#dcfce7" : "#fef3c7";
  const borderColor = isError ? "#fecaca" : isSuccess ? "#bbf7d0" : "#fcd34d";
  const textColor = isError ? "#dc2626" : isSuccess ? "#16a34a" : "#d97706";
  const IconComponent = isError
    ? FiAlertCircle
    : isSuccess
      ? FiAlertCircle
      : FiAlertCircle;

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
            className={`text-lg font-bold ${isLight ? "text-slate-900" : "text-white"}`}
          >
            {title}
          </h2>
        </div>
        <p
          className={`mb-6 text-sm leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
        >
          {message}
        </p>
        <div className="flex gap-3 justify-end">
          {isConfirm ? (
            <>
              <button
                onClick={onClose}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                  isLight
                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    : "bg-slate-700 text-white hover:bg-slate-600"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition"
                style={{ background: textColor }}
              >
                Delete
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition"
              style={{ background: textColor }}
            >
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExpiryStock() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  // ─── STATE ───────────────────────────────────────────────────────────────
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterDays, setFilterDays] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState(new Set());

  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    type: "error",
    title: "",
    message: "",
    onConfirm: null,
  });

  // ─── THEME COLORS ────────────────────────────────────────────────────────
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
    tableRowHover: isLight ? "hover:bg-red-50" : "hover:bg-[#161b22]",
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
      ? "bg-red-50 border-red-200"
      : "bg-red-900/20 border-red-500/30",
    selectionText: isLight ? "text-red-700" : "text-red-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
  };

  // ─── HELPERS ──────────────────────────────────────────────────────────────
  const getDateFromNow = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split("T")[0];
  };

  const getToday = () => {
    return new Date().toISOString().split("T")[0];
  };

  const showAlert = ({ type, title, message, onConfirm }) => {
    setAlertModal({
      isOpen: true,
      type,
      title,
      message,
      onConfirm: onConfirm || null,
    });
  };

  const closeAlert = () => {
    setAlertModal((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  };

  // ─── QUICK FILTERS ───────────────────────────────────────────────────────
  const handleQuickFilter = (days) => {
    const today = getToday();
    const futureDate = getDateFromNow(days);
    setFrom(today);
    setTo(futureDate);
    setFilterDays(days);
    setCurrentPage(1);
    setSelected(new Set());
  };

  const handleExpiredFilter = () => {
    setFrom("2000-01-01");
    setTo(getToday());
    setFilterDays("expired");
    setCurrentPage(1);
    setSelected(new Set());
  };

  const handleClearFilters = () => {
    setFrom("");
    setTo("");
    setSupplier("");
    setFilterDays(null);
    setRows([]);
    setFiltered([]);
    setCurrentPage(1);
    setSelected(new Set());
  };

  // ─── DATA LOADING ────────────────────────────────────────────────────────
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/expiry_stock.php`, {
        params: { from, to, supplier },
      });

      setSuppliers(res.data.suppliers || []);
      const data = res.data.data || [];
      setRows(data);
      setFiltered(data);
      setCurrentPage(1);
      setSelected(new Set());
    } catch (error) {
      console.error("Error loading data:", error);
      showAlert({
        type: "error",
        title: "Error",
        message: "Failed to load expiry stock data",
      });
      setRows([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/expiry_stock.php`);
        setSuppliers(res.data.suppliers || []);
      } catch (error) {
        console.error("Error loading suppliers:", error);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (from && to) {
      loadData();
    }
  }, [from, to, supplier]);

  // ─── EXPORT FUNCTIONS ────────────────────────────────────────────────────
  const exportToExcel = () => {
    const exportData =
      selected.size > 0
        ? Array.from(selected)
            .map((i) => filtered[i])
            .filter(Boolean)
        : filtered;

    if (exportData.length === 0) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export",
      });
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Expiry Stock");
    XLSX.writeFile(workbook, `ExpiryStock_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    const exportData =
      selected.size > 0
        ? Array.from(selected)
            .map((i) => filtered[i])
            .filter(Boolean)
        : filtered;

    if (exportData.length === 0) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export",
      });
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `ExpiryStock_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    const exportData =
      selected.size > 0
        ? Array.from(selected)
            .map((i) => filtered[i])
            .filter(Boolean)
        : filtered;

    if (exportData.length === 0) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export",
      });
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("EXPIRY STOCK POSITION", 14, 14);
    doc.setFontSize(10);
    doc.text(`From: ${from}   To: ${to}`, 14, 22);

    autoTable(doc, {
      head: [["SNO", "Batch", "Product", "MRP", "Stock", "Expiry Date"]],
      body: exportData.map((r, idx) => [
        idx + 1,
        r.batch || "-",
        r.name || "-",
        r.mrp || "-",
        r.stock || "-",
        r.expiry || "-",
      ]),
      startY: 28,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [220, 38, 38] },
    });

    doc.save(`ExpiryStock_${from}_to_${to}.pdf`);
  };

  const handlePrint = () => {
    const styleId = "expiry-print-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.innerHTML = `
        @media print {
          * { margin: 0; padding: 0; }
          body { visibility: hidden; }
          #expiry-print-table { visibility: visible; position: absolute; top: 0; left: 0; width: 100%; }
          #expiry-print-table * { visibility: visible; }
          
          #expiry-print-table {
            background: white;
            color: black;
            padding: 10mm;
            font-family: Arial, sans-serif;
          }
          
          .print-header { text-align: center; margin-bottom: 12px; }
          .print-title { font-size: 14px; font-weight: bold; margin-bottom: 2px; }
          .print-subtitle { font-size: 10px; color: #333; }
          
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8px;
          }
          
          th, td {
            border: 1px solid #000;
            padding: 3px 4px;
            text-align: left;
          }
          
          th {
            background: #ccc;
            font-weight: bold;
            color: black;
          }
          
          td {
            color: black;
            background: white;
          }
          
          thead { display: table-header-group; }
          tr { page-break-inside: avoid; }
          
          .overflow-x-auto {
            overflow: visible;
          }
        }
      `;
      document.head.appendChild(style);
    }
    window.print();
  };

  // ─── SELECTION LOGIC ─────────────────────────────────────────────────────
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
    ) {
      range.push(i);
    }
    return range;
  };

  useEffect(() => {
    setCurrentPage(1);
    setSelected(new Set());
  }, [pageSize, supplier]);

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

  const handleDeleteSelected = () => {
    if (selected.size === 0) {
      showAlert({
        type: "error",
        title: "No Selection",
        message: "Please select items to delete.",
      });
      return;
    }
    showAlert({
      type: "confirm",
      title: `Delete ${selected.size} Item(s)?`,
      message: `Are you sure you want to delete ${selected.size} selected item(s)?`,
      onConfirm: () => {
        const selectedIds = Array.from(selected).map((i) => filtered[i]?.id);
        const newRows = rows.filter((item) => !selectedIds.includes(item.id));
        const newFiltered = filtered.filter(
          (item) => !selectedIds.includes(item.id),
        );
        setRows(newRows);
        setFiltered(newFiltered);
        setSelected(new Set());
        closeAlert();
      },
    });
  };

  // ─── RENDER ──────────────────────────────────────────────────────────────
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
        onConfirm={alertModal.onConfirm}
        theme={theme}
      />

      {/* ── PAGE HEADER ── */}
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-red-600 rounded-lg">
            <AiOutlineWarning className="text-xl text-white" />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Expiry Stock
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              {filtered.length} records found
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

      {/* ── INFO MESSAGE ── */}
      <div
        className={`${isLight ? "bg-white border-red-200" : "bg-[#0f1419] border-red-800/30"} border rounded-lg p-3 mb-4`}
      >
        <p className={`text-xs ${p.textMuted}`}>
          ℹ️ Products expiring before the selected date will be displayed
          <br />
          <span className={`${p.textMuted} text-[10px] mt-1 block`}>
            💡 Expiry Date shown = Manufacturer's Expiry Date (shelf life of the
            product)
          </span>
        </p>
      </div>

      {/* ── QUICK FILTER BUTTONS ── */}
      <div className={`border rounded-lg p-4 mb-4 ${p.filterBar}`}>
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className={`text-xs font-medium ${p.textMuted}`}>
            Quick Filter:
          </span>

          <button
            onClick={handleExpiredFilter}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              filterDays === "expired"
                ? "bg-red-700 text-white"
                : isLight
                  ? "bg-slate-100 text-red-600 hover:bg-red-50 border border-red-200"
                  : "bg-slate-800 text-red-400 hover:bg-red-900/40 border border-red-800/40"
            }`}
          >
            🔴 Expired
          </button>

          <button
            onClick={() => handleQuickFilter(30)}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              filterDays === 30
                ? "bg-orange-600 text-white"
                : isLight
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            30 Days
          </button>

          <button
            onClick={() => handleQuickFilter(60)}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              filterDays === 60
                ? "bg-yellow-600 text-white"
                : isLight
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            60 Days
          </button>

          <button
            onClick={() => handleQuickFilter(90)}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              filterDays === 90
                ? "bg-yellow-500 text-white"
                : isLight
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            90 Days
          </button>

          <button
            onClick={handleClearFilters}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              isLight
                ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            Clear
          </button>
        </div>

        {/* ── DATE & SUPPLIER FILTERS ── */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="flex flex-col gap-1">
            <span className={`text-xs font-medium ${p.textMuted}`}>From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setFilterDays(null);
              }}
              className={`w-full border rounded text-sm px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 transition ${p.inputBg}`}
              style={{ colorScheme: isLight ? "light" : "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className={`text-xs font-medium ${p.textMuted}`}>To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setFilterDays(null);
              }}
              className={`w-full border rounded text-sm px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 transition ${p.inputBg}`}
              style={{ colorScheme: isLight ? "light" : "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className={`text-xs font-medium ${p.textMuted}`}>
              Supplier
            </span>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className={`w-full border rounded text-sm px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 transition ${p.inputBg}`}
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
        </div>

        {/* ── ACTION BUTTONS ── */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Submit"}
          </button>
          <button
            onClick={handlePrint}
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-green-500/30 text-xs font-semibold transition"
          >
            <FiPrinter size={12} /> Print
          </button>
          <button
            onClick={exportToExcel}
            disabled={filtered.length === 0 || loading}
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-emerald-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileExcel size={12} /> Excel
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportToCSV}
            disabled={filtered.length === 0 || loading}
            style={{ background: "rgba(251,146,60,0.1)", color: "#fb923c" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-orange-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileCsv size={12} /> CSV
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportToPDF}
            disabled={filtered.length === 0 || loading}
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-red-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFilePdf size={12} /> PDF
            {selected.size > 0 && ` (${selected.size})`}
          </button>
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
                    ? "bg-red-100 text-red-700"
                    : "bg-red-900/40 text-red-300"
                  : isLight
                    ? "bg-red-100 text-red-700"
                    : "bg-red-800/50 text-red-300"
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
                    ? "border-red-300 text-red-700 hover:bg-red-50"
                    : "border-red-500/40 text-red-400 hover:bg-red-900/30"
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
            <button
              onClick={handleDeleteSelected}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-medium transition whitespace-nowrap bg-red-100 text-red-700 hover:bg-red-200"
            >
              <FiTrash2 size={12} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* ── TABLE ── */}
      <div
        id="expiry-print-table"
        className="rounded-xl overflow-hidden flex flex-col"
        style={{ background: p.cardBg, border: p.cardBorder }}
      >
        {/* Print-only header */}
        <div className="print-header">
          <div className="print-title">EXPIRY STOCK POSITION</div>
          <div className="print-subtitle">
            From: {from} &nbsp; To: {to}
          </div>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: "100%" }}>
            <thead
              className={`${p.tableHeaderBg} ${p.tableHeaderText} uppercase text-xs font-semibold sticky top-0 z-10`}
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
                    className="w-4 h-4 rounded accent-red-600 cursor-pointer"
                  />
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  #
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Batch
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Product
                </th>
                <th
                  className={`py-3 px-3 text-right border-b ${p.borderDivider}`}
                >
                  MRP
                </th>
                <th
                  className={`py-3 px-3 text-right border-b ${p.borderDivider}`}
                >
                  Stock
                </th>
                <th
                  className={`py-3 px-3 text-left border-b ${p.borderDivider}`}
                >
                  Expiry Date
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                    </div>
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className={`text-center py-12 ${p.textMuted}`}
                  >
                    No expiry records found
                  </td>
                </tr>
              ) : (
                pageRows.map((r, idx) => {
                  const globalIdx = startIdx + idx;
                  const isSelected = selected.has(globalIdx);
                  const isEven = idx % 2 === 0;

                  return (
                    <tr
                      key={r.id ?? globalIdx}
                      className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${
                        isSelected
                          ? isLight
                            ? "bg-red-50"
                            : "bg-red-900/20"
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
                          className="w-4 h-4 rounded accent-red-600 cursor-pointer"
                        />
                      </td>
                      <td className={`py-3 px-3 text-xs ${p.textMuted}`}>
                        {globalIdx + 1}
                      </td>
                      <td
                        className={`py-3 px-3 font-mono text-xs ${p.textSecondary}`}
                      >
                        {r.batch || "-"}
                      </td>
                      <td className={`py-3 px-3 font-medium ${p.textPrimary}`}>
                        {r.name || "-"}
                      </td>
                      <td className={`py-3 px-3 text-right ${p.textSecondary}`}>
                        ₹{r.mrp || "-"}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-red-400">
                        {r.stock || "-"}
                      </td>
                      <td className="py-3 px-3 font-semibold text-red-400">
                        {r.expiry || "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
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

      {/* ── PAGE SIZE SELECTOR ── */}
      {filtered.length > 0 && (
        <div className="mt-4 flex items-center gap-3 justify-end">
          <span className={`text-xs whitespace-nowrap ${p.textMuted}`}>
            Rows per page:
          </span>
          <select
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition ${p.inputBg}`}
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
      )}
    </div>
  );
}
