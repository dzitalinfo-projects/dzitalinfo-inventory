import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiPrinter, FiSearch } from "react-icons/fi";
import {
  FaStethoscope,
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronLeft,
  FaChevronRight,
  FaTrash,
  FaCheckSquare,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

// ── Theme palette ──────────────────────────────────────────────────────────────
const getTheme = (isLight) => ({
  pageBg: isLight
    ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
    : "linear-gradient(135deg, #0b1116 0%, #0f1419 50%, #0b1116 100%)",
  cardBg: isLight
    ? "linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)"
    : "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
  cardBorder: isLight ? "1px solid #7dd3fc" : "1px solid #1e3a5f",
  tableBg: isLight
    ? "linear-gradient(135deg, #e8f4fd 0%, #dbeafe 100%)"
    : "linear-gradient(135deg, #0f1e3a 0%, #0d1b36 100%)",
  tableBorder: isLight ? "1px solid #bfdbfe" : "1px solid #1e3a5f",
  theadBg: isLight ? "#dbeafe" : "#080f1e",
  theadBorder: isLight ? "1px solid #93c5fd" : "1px solid #1e3a5f",
  theadText: isLight ? "#475569" : "#64748b",
  rowHover: isLight ? "#eff6ff" : "#0d1b36",
  rowBorder: isLight ? "1px solid #dbeafe" : "1px solid #1e3a5f",
  tfootBg: isLight ? "#dbeafe" : "#080f1e",
  tfootBorder: isLight ? "1px solid #93c5fd" : "1px solid #1e3a5f",
  inputBg: isLight ? "#ffffff" : "#0a0f1e",
  inputBorder: isLight ? "1px solid #93c5fd" : "1px solid #1e3a5f",
  inputColor: isLight ? "#1e293b" : "#cbd5e1",
  inputPlaceholder: isLight ? "#94a3b8" : "#475569",
  searchBg: isLight ? "#f0f9ff" : "#0a0f1e",
  searchBorder: isLight ? "1px solid #7dd3fc" : "1px solid #1e3a5f",
  textPrimary: isLight ? "#0f172a" : "#f1f5f9",
  textSecondary: isLight ? "#334155" : "#94a3b8",
  textMuted: isLight ? "#64748b" : "#475569",
  paginationBg: isLight ? "#dbeafe" : "#080f1e",
  paginationBorder: isLight ? "1px solid #93c5fd" : "1px solid #1e3a5f",
  paginationBtn: isLight ? "#bfdbfe" : "#1e3a5f",
  paginationBtnText: isLight ? "#1e3b70" : "#cbd5e1",
  paginationActive: "#2563eb",
  paginationInactiveText: isLight ? "#64748b" : "#94a3b8",
  billColor: isLight ? "#0284c7" : "#38bdf8",
  amountColor: isLight ? "#16a34a" : "#34d399",
  totalAmountColor: isLight ? "#16a34a" : "#34d399",
  popupDeleteBg: isLight ? "rgba(234,179,8,0.12)" : "rgba(234,179,8,0.15)",
  popupDeleteBorder: isLight
    ? "1px solid rgba(234,179,8,0.4)"
    : "1px solid rgba(234,179,8,0.3)",
  popupSuccessBg: isLight ? "rgba(34,197,94,0.12)" : "rgba(34,197,94,0.15)",
  popupSuccessBorder: isLight
    ? "1px solid rgba(34,197,94,0.4)"
    : "1px solid rgba(34,197,94,0.3)",
  popupErrorBg: isLight ? "rgba(239,68,68,0.12)" : "rgba(239,68,68,0.15)",
  popupErrorBorder: isLight
    ? "1px solid rgba(239,68,68,0.4)"
    : "1px solid rgba(239,68,68,0.3)",
  headerBg: isLight
    ? "linear-gradient(135deg, #dbeafe 0%, #e0f2fe 100%)"
    : "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
  headerBorder: isLight ? "1px solid #93c5fd" : "1px solid #1e3a5f",
  // Selection banner
  selBg: isLight ? "rgba(2,132,199,0.06)" : "rgba(59,158,255,0.08)",
  selBorder: isLight ? "rgba(2,132,199,0.25)" : "rgba(59,158,255,0.25)",
  selText: isLight ? "#0284c7" : "#3b9eff",
  selBadgeBg: isLight ? "rgba(2,132,199,0.12)" : "rgba(59,158,255,0.15)",
  redDim: isLight ? "rgba(220,38,38,0.1)" : "rgba(239,68,68,0.1)",
  red: isLight ? "#dc2626" : "#ef4444",
});

const todayISO = () => new Date().toISOString().split("T")[0];

export default function OPReport() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const t = getTheme(isLight);

  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [fromDate, setFromDate] = useState(todayISO());
  const [toDate, setToDate] = useState(todayISO());
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const navigate = useNavigate();

  // ── Selection state ──────────────────────────────────────────────────────────
  const [selected, setSelected] = useState(new Set());

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
    bulkDelete: false,
  });

  useEffect(() => {
    loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  const loadRecords = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    setSelected(new Set());
    try {
      const res = await axios.get(
        `${API_BASE}/opbill.php?from_date=${fromDate}&to_date=${toDate}`,
      );
      const data = Array.isArray(res.data) ? res.data : [];
      setRecords(data);
      setFiltered(data);
    } catch (err) {
      console.error("Error loading OP records:", err);
      showPopup("error", "Error", "Failed to load OP records");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    setSelected(new Set());
    if (!q.trim()) {
      setFiltered(records);
      return;
    }
    const lq = q.toLowerCase();
    setFiltered(
      records.filter(
        (r) =>
          r.bill_no?.toLowerCase().includes(lq) ||
          r.customer_name?.toLowerCase().includes(lq) ||
          r.patient_name?.toLowerCase().includes(lq) ||
          r.doctor_name?.toLowerCase().includes(lq) ||
          r.customer_mobile?.toLowerCase().includes(lq) ||
          r.contact?.toLowerCase().includes(lq),
      ),
    );
  };

  const showPopup = (type, title, message, id = null, bulkDelete = false) => {
    setPopup({ show: true, type, title, message, id, bulkDelete });
    if (type !== "delete")
      setTimeout(() => setPopup((p) => ({ ...p, show: false })), 3000);
  };

  const confirmDelete = async (id) => {
    try {
      const res = await axios.delete(`${API_BASE}/opbill.php`, {
        data: { op_num: id },
      });
      if (res.data.success) {
        setPopup((p) => ({ ...p, show: false }));
        loadRecords();
        showPopup("success", "Deleted!", "OP bill deleted successfully.");
      } else showPopup("error", "Error", res.data.message || "Delete failed");
    } catch (err) {
      showPopup("error", "Error", "Error deleting record");
    }
  };

  // ── Bulk delete ──────────────────────────────────────────────────────────────
  const handleBulkDelete = () => {
    if (selected.size === 0) return;
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Bills?`,
      message: "This action cannot be undone.",
      id: null,
      bulkDelete: true,
    });
  };

  const confirmBulkDelete = async () => {
    try {
      await Promise.all(
        Array.from(selected).map((id) =>
          axios.delete(`${API_BASE}/opbill.php`, { data: { op_num: id } }),
        ),
      );
      setSelected(new Set());
      setPopup((p) => ({ ...p, show: false }));
      loadRecords();
    } catch (err) {
      showPopup("error", "Error", "Error during bulk delete");
    }
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const parts = d.split("-");
    if (parts.length !== 3) return d;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const genderLabel = (g) =>
    g === "M" ? "Male" : g === "F" ? "Female" : "Other";

  // ── Pagination ───────────────────────────────────────────────────────────────
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRows = filtered.slice(startIndex, startIndex + itemsPerPage);

  const getPaginationNumbers = () => {
    const pages = [];
    const maxButtons = 5;
    const halfRange = Math.floor(maxButtons / 2);
    if (totalPages <= maxButtons) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > halfRange + 2) pages.push("...");
      const startPage = Math.max(2, currentPage - halfRange);
      const endPage = Math.min(totalPages - 1, currentPage + halfRange);
      for (let i = startPage; i <= endPage; i++) pages.push(i);
      if (currentPage < totalPages - halfRange - 1) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  // ── Selection helpers ────────────────────────────────────────────────────────
  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const isPageFullySelected =
    currentRows.length > 0 && currentRows.every((r) => selected.has(r.id));
  const isAllSelected =
    filtered.length > 0 && selected.size === filtered.length;
  const isIndeterminate =
    selected.size > 0 &&
    currentRows.some((r) => selected.has(r.id)) &&
    !isPageFullySelected;

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      currentRows.forEach((r) => next.delete(r.id));
    } else {
      currentRows.forEach((r) => next.add(r.id));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((r) => r.id)));
    }
  };

  // ── Exports ──────────────────────────────────────────────────────────────────
  const getPatientName = (r) => r.patient_name || r.customer_name || "-";
  const getContact = (r) => r.contact || r.customer_mobile || "-";

  // export from selected if any, else all filtered
  const exportData =
    selected.size > 0 ? filtered.filter((r) => selected.has(r.id)) : filtered;

  const exportCSV = () => {
    if (!exportData.length)
      return showPopup("error", "No Data", "Nothing to export");
    const headers = [
      "#",
      "Bill No",
      "Date",
      "Patient",
      "Age",
      "Gender",
      "Doctor",
      "Contact",
      "Amount",
    ];
    const rows = exportData.map((r, i) => [
      i + 1,
      r.bill_no,
      fmtDate(r.date),
      getPatientName(r),
      r.age || "-",
      genderLabel(r.gender),
      r.doctor_name,
      getContact(r),
      parseFloat(r.amount || 0).toFixed(2),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `op_report_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully.");
  };

  const exportExcel = () => {
    if (!exportData.length)
      return showPopup("error", "No Data", "Nothing to export");
    const data = exportData.map((r, i) => ({
      "#": i + 1,
      "Bill No": r.bill_no,
      Date: fmtDate(r.date),
      Patient: getPatientName(r),
      Age: r.age || "-",
      Gender: genderLabel(r.gender),
      Doctor: r.doctor_name,
      Contact: getContact(r),
      Amount: parseFloat(r.amount || 0).toFixed(2),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "OP Report");
    XLSX.writeFile(wb, `op_report_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully.");
  };

  const exportPDF = () => {
  if (!exportData.length) {
    showPopup("error", "No Data", "Nothing to export");
    return;
  }

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(16);
  doc.text("OP Consultation Report", pageWidth / 2, 15, {
    align: "center",
  });

  doc.setFontSize(10);
  doc.text(
    `From: ${fmtDate(fromDate)}   To: ${fmtDate(toDate)}`,
    pageWidth / 2,
    22,
    { align: "center" }
  );

  autoTable(doc, {
    startY: 28,
    head: [[
      "#",
      "Bill No",
      "Date",
      "Patient",
      "Age",
      "Gender",
      "Doctor",
      "Contact",
      "Amount"
    ]],
    body: exportData.map((r, i) => [
      i + 1,
      r.bill_no,
      fmtDate(r.date),
      getPatientName(r),
      r.age || "-",
      genderLabel(r.gender),
      r.doctor_name,
      getContact(r),
      parseFloat(r.amount || 0).toFixed(2),
    ]),
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    margin: {
      left: 5,
      right: 5,
    },
  });

  doc.save(`op_report_${fromDate}_to_${toDate}.pdf`);

  showPopup("success", "Exported!", "PDF exported successfully.");
};

  const totalAmount = filtered.reduce(
    (sum, r) => sum + parseFloat(r.amount || 0),
    0,
  );

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ background: t.pageBg }}
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div
        className="mb-6 rounded-xl p-4"
        style={{ background: t.headerBg, border: t.headerBorder }}
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 rounded-lg">
            <FaStethoscope className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: t.textPrimary }}>
              OP Consultation Report
            </h1>
            <p className="text-xs" style={{ color: t.textSecondary }}>
              Total: {records.length} records
            </p>
          </div>
        </div>
      </div>

      {/* ── Filters Card ───────────────────────────────────────────────────── */}
      <div
        className="rounded-xl p-4 mb-4 transition-colors duration-300"
        style={{ background: t.cardBg, border: t.cardBorder }}
      >
        {/* Search */}
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-3"
          style={{ background: t.searchBg, border: t.searchBorder }}
        >
          <FiSearch size={16} style={{ color: t.textMuted, flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search by bill no, patient, doctor, contact..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              background: "transparent",
              color: t.inputColor,
              outline: "none",
              width: "100%",
              fontSize: 14,
            }}
            className="placeholder-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => handleSearch("")}
              style={{ color: t.textMuted, fontSize: 12 }}
              className="hover:opacity-70"
            >
              ✕
            </button>
          )}
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          {[
            { label: "From", value: fromDate, setter: setFromDate },
            { label: "To", value: toDate, setter: setToDate },
          ].map((d) => (
            <div key={d.label} className="flex flex-col gap-1">
              <span
                className="text-xs font-medium"
                style={{ color: t.textSecondary }}
              >
                {d.label}
              </span>
              <input
                type="date"
                value={d.value}
                onChange={(e) => d.setter(e.target.value)}
                style={{
                  colorScheme: isLight ? "light" : "dark",
                  background: t.inputBg,
                  border: t.inputBorder,
                  color: t.inputColor,
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "14px",
                  outline: "none",
                  width: "100%",
                }}
                className="focus:border-blue-500 transition"
              />
            </div>
          ))}
        </div>

        {/* Export Buttons */}
        <div className="flex gap-2 flex-wrap">
          {[
            {
              label: "CSV",
              fn: exportCSV,
              icon: <FaFileCsv size={12} />,
              color: "#22c55e",
              bg: isLight ? "rgba(34,197,94,0.12)" : "rgba(34,197,94,0.1)",
            },
            {
              label: "Excel",
              fn: exportExcel,
              icon: <FaFileExcel size={12} />,
              color: "#10b981",
              bg: isLight ? "rgba(16,185,129,0.12)" : "rgba(16,185,129,0.1)",
            },
            {
              label: "PDF",
              fn: exportPDF,
              icon: <FaFilePdf size={12} />,
              color: "#ef4444",
              bg: isLight ? "rgba(239,68,68,0.12)" : "rgba(239,68,68,0.1)",
            },
          ].map((btn) => (
            <button
              key={btn.label}
              onClick={btn.fn}
              disabled={!filtered.length}
              style={{ background: btn.bg, color: btn.color }}
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:opacity-80"
            >
              {btn.icon} {btn.label}
            </button>
          ))}
          {selected.size > 0 && (
            <span
              className="text-xs self-center ml-1"
              style={{ color: t.textMuted }}
            >
              · exporting {selected.size} selected
            </span>
          )}
        </div>
      </div>

      {/* ── Selection Banner ────────────────────────────────────────────────── */}
      {selected.size > 0 && (
        <div
          className="rounded-xl px-4 py-3 mb-3 flex items-center justify-between flex-wrap gap-2"
          style={{
            background: t.selBg,
            border: `1px solid ${t.selBorder}`,
          }}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className="flex items-center gap-2 text-sm font-semibold"
              style={{ color: t.selText }}
            >
              <FaCheckSquare size={13} /> {selected.size} selected
            </span>
            <span
              className="text-xs font-semibold rounded-full px-3 py-0.5"
              style={{ background: t.selBadgeBg, color: t.selText }}
            >
              {isAllSelected
                ? `All ${filtered.length} bills`
                : `${selected.size} of ${filtered.length}`}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!isAllSelected && (
              <button
                onClick={toggleSelectAll}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border transition"
                style={{
                  borderColor: t.amountColor || "#16a34a",
                  color: t.amountColor || "#16a34a",
                  background: "transparent",
                }}
              >
                Select all {filtered.length}
              </button>
            )}
            <button
              onClick={() => setSelected(new Set())}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border transition"
              style={{
                borderColor: t.cardBorder,
                color: t.textSecondary,
                background: "transparent",
              }}
            >
              Clear
            </button>
            <button
              onClick={handleBulkDelete}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
              style={{ background: t.red, color: "#fff" }}
            >
              <FaTrash size={10} /> Delete ({selected.size})
            </button>
          </div>
        </div>
      )}

      {/* ── Popup Modal ────────────────────────────────────────────────────── */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div
            className="rounded-xl shadow-2xl w-full max-w-sm p-6"
            style={{
              background:
                popup.type === "success"
                  ? t.popupSuccessBg
                  : popup.type === "delete"
                    ? t.popupDeleteBg
                    : t.popupErrorBg,
              border:
                popup.type === "success"
                  ? t.popupSuccessBorder
                  : popup.type === "delete"
                    ? t.popupDeleteBorder
                    : t.popupErrorBorder,
              backdropFilter: "blur(12px)",
            }}
          >
            <div className="flex justify-center mb-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold"
                style={{
                  background:
                    popup.type === "success"
                      ? "rgba(34,197,94,0.2)"
                      : popup.type === "delete"
                        ? "rgba(234,179,8,0.2)"
                        : "rgba(239,68,68,0.2)",
                  color:
                    popup.type === "success"
                      ? "#22c55e"
                      : popup.type === "delete"
                        ? "#eab308"
                        : "#ef4444",
                }}
              >
                {popup.type === "success"
                  ? "✓"
                  : popup.type === "delete"
                    ? "?"
                    : "✕"}
              </div>
            </div>
            <h3
              className="text-center text-lg font-bold mb-2"
              style={{
                color:
                  popup.type === "success"
                    ? isLight
                      ? "#16a34a"
                      : "#86efac"
                    : popup.type === "delete"
                      ? isLight
                        ? "#ca8a04"
                        : "#fde047"
                      : isLight
                        ? "#dc2626"
                        : "#fca5a5",
              }}
            >
              {popup.title}
            </h3>
            <p
              className="text-center mb-5 text-sm"
              style={{ color: t.textSecondary }}
            >
              {popup.message}
            </p>
            {popup.type === "delete" ? (
              <div className="flex gap-3">
                <button
                  onClick={() =>
                    popup.bulkDelete
                      ? confirmBulkDelete()
                      : confirmDelete(popup.id)
                  }
                  className="flex-1 py-2 rounded-lg font-semibold text-sm transition"
                  style={{ background: "#dc2626", color: "#fff" }}
                >
                  {popup.bulkDelete ? "Delete All" : "Delete"}
                </button>
                <button
                  onClick={() => setPopup((p) => ({ ...p, show: false }))}
                  className="flex-1 py-2 rounded-lg font-semibold text-sm transition"
                  style={{
                    background: isLight ? "#e2e8f0" : "#1e3a5f",
                    color: isLight ? "#334155" : "#cbd5e1",
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPopup((p) => ({ ...p, show: false }))}
                className="w-full py-2 rounded-lg font-semibold text-sm transition"
                style={{ background: "#2563eb", color: "#fff" }}
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <div
        className="rounded-xl overflow-hidden flex flex-col transition-colors duration-300"
        style={{ background: t.tableBg, border: t.tableBorder }}
      >
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 960 }}>
            <thead
              style={{ background: t.theadBg, borderBottom: t.theadBorder }}
            >
              <tr>
                {/* Checkbox header */}
                <th className="py-3 px-3" style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    checked={isPageFullySelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isIndeterminate;
                    }}
                    onChange={toggleSelectPage}
                    style={{
                      width: 14,
                      height: 14,
                      cursor: "pointer",
                      accentColor: "#2563eb",
                    }}
                    title="Select / deselect this page"
                  />
                </th>
                {[
                  "#",
                  "Bill No",
                  "Date",
                  "Patient",
                  "Age / Gender",
                  "Doctor",
                  "Contact",
                  "Amount (₹)",
                  "Actions",
                ].map((h, i) => (
                  <th
                    key={i}
                    className="py-3 px-3 text-xs font-semibold uppercase tracking-wide"
                    style={{
                      color: t.theadText,
                      textAlign:
                        i === 7 ? "right" : i === 8 ? "center" : "left",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-16 text-center text-sm"
                    style={{ color: t.textMuted }}
                  >
                    No OP records found for the selected date range
                  </td>
                </tr>
              ) : (
                currentRows.map((r, idx) => (
                  <tr
                    key={r.id}
                    style={{
                      borderBottom: t.rowBorder,
                      background: selected.has(r.id) ? t.selBg : "transparent",
                    }}
                    className="transition-colors duration-150"
                    onMouseEnter={(e) => {
                      if (!selected.has(r.id))
                        e.currentTarget.style.background = t.rowHover;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = selected.has(r.id)
                        ? t.selBg
                        : "transparent";
                    }}
                  >
                    {/* Checkbox */}
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={selected.has(r.id)}
                        onChange={() => toggleOne(r.id)}
                        style={{
                          width: 14,
                          height: 14,
                          cursor: "pointer",
                          accentColor: "#2563eb",
                        }}
                      />
                    </td>

                    {/* # */}
                    <td
                      className="py-3 px-3 text-xs"
                      style={{ color: t.textMuted }}
                    >
                      {startIndex + idx + 1}
                    </td>

                    {/* Bill No */}
                    <td className="py-3 px-3">
                      <span
                        className="font-semibold"
                        style={{ color: t.billColor }}
                      >
                        {r.bill_no}
                      </span>
                    </td>

                    {/* Date */}
                    <td
                      className="py-3 px-3 text-xs whitespace-nowrap"
                      style={{ color: t.textSecondary }}
                    >
                      {fmtDate(r.date)}
                    </td>

                    {/* Patient */}
                    <td
                      className="py-3 px-3 font-medium max-w-[160px] truncate"
                      style={{ color: t.textPrimary }}
                    >
                      {r.patient_name || r.customer_name || "-"}
                    </td>

                    {/* Age / Gender */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-xs"
                          style={{ color: t.textSecondary }}
                        >
                          {r.age || "-"} yrs
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-xs font-semibold"
                          style={{
                            background:
                              r.gender === "F"
                                ? "rgba(236,72,153,0.15)"
                                : r.gender === "M"
                                  ? "rgba(56,189,248,0.15)"
                                  : "rgba(148,163,184,0.15)",
                            color:
                              r.gender === "F"
                                ? "#f472b6"
                                : r.gender === "M"
                                  ? isLight
                                    ? "#0284c7"
                                    : "#38bdf8"
                                  : t.textMuted,
                          }}
                        >
                          {genderLabel(r.gender)}
                        </span>
                      </div>
                    </td>

                    {/* Doctor */}
                    <td
                      className="py-3 px-3 text-xs max-w-[140px] truncate"
                      style={{ color: t.textSecondary }}
                    >
                      {r.doctor_name}
                    </td>

                    {/* Contact */}
                    <td
                      className="py-3 px-3 text-xs"
                      style={{ color: t.textMuted }}
                    >
                      {r.contact || r.customer_mobile || "-"}
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className="font-semibold"
                        style={{ color: t.amountColor }}
                      >
                        ₹{parseFloat(r.amount || 0).toFixed(2)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3">
                      <div className="flex gap-1.5 justify-center">
                        <button
                          onClick={() => navigate(`/op-bill?op_num=${r.id}`)}
                          title="Edit"
                          style={{
                            background: isLight
                              ? "rgba(59,130,246,0.12)"
                              : "rgba(59,130,246,0.12)",
                            color: "#3b82f6",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiEdit size={12} />
                        </button>
                        <button
                          onClick={() => navigate(`/op-invoice/${r.bill_no}`)}
                          title="Print"
                          style={{
                            background: isLight
                              ? "rgba(34,197,94,0.12)"
                              : "rgba(34,197,94,0.12)",
                            color: "#22c55e",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiPrinter size={12} />
                        </button>
                        <button
                          onClick={() =>
                            showPopup(
                              "delete",
                              "Delete Bill?",
                              "This action cannot be undone.",
                              r.id,
                            )
                          }
                          title="Delete"
                          style={{ background: t.redDim, color: t.red }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FaTrash size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {filtered.length > 0 && !loading && (
              <tfoot
                style={{ borderTop: t.tfootBorder, background: t.tfootBg }}
              >
                <tr>
                  <td />
                  <td
                    colSpan={7}
                    className="py-3 px-3 text-xs font-semibold uppercase tracking-wide"
                    style={{ color: t.textMuted }}
                  >
                    Total ({filtered.length} records)
                  </td>
                  <td
                    className="py-3 px-3 text-right font-bold text-base"
                    style={{ color: t.totalAmountColor }}
                  >
                    ₹{totalAmount.toFixed(2)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* ── Pagination ──────────────────────────────────────────────────── */}
        {filtered.length > 0 && (
          <div
            style={{
              borderTop: t.paginationBorder,
              background: t.paginationBg,
            }}
            className="px-4 py-4 transition-colors duration-300"
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs" style={{ color: t.textSecondary }}>
                Showing{" "}
                <span className="font-semibold" style={{ color: t.billColor }}>
                  {startIndex + 1}
                </span>
                {" – "}
                <span className="font-semibold" style={{ color: t.billColor }}>
                  {Math.min(startIndex + itemsPerPage, filtered.length)}
                </span>
                {" of "}
                <span className="font-semibold" style={{ color: t.billColor }}>
                  {filtered.length}
                </span>
                {" records"}
              </p>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center w-8 h-8 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background:
                      currentPage === 1 ? "transparent" : t.paginationBtn,
                    color: t.paginationBtnText,
                  }}
                >
                  <FaChevronLeft size={12} />
                </button>

                {getPaginationNumbers().map((page, idx) =>
                  page === "..." ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-xs"
                      style={{ color: t.textMuted }}
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className="flex items-center justify-center w-8 h-8 rounded-full text-xs font-medium transition"
                      style={{
                        background:
                          currentPage === page
                            ? t.paginationActive
                            : "transparent",
                        color:
                          currentPage === page
                            ? "#fff"
                            : t.paginationInactiveText,
                      }}
                    >
                      {page}
                    </button>
                  ),
                )}

                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center w-8 h-8 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background:
                      currentPage === totalPages
                        ? "transparent"
                        : t.paginationBtn,
                    color: t.paginationBtnText,
                  }}
                >
                  <FaChevronRight size={12} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
