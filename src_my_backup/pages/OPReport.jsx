import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiPrinter, FiSearch } from "react-icons/fi";
import {
  FaStethoscope,
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function OPReport() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const navigate = useNavigate();

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
  });

  // ── Init dates from localStorage ──────────────────
  useEffect(() => {
    const saved_from = localStorage.getItem("opReportFromDate");
    const saved_to = localStorage.getItem("opReportToDate");
    if (saved_from && saved_to) {
      setFromDate(saved_from);
      setToDate(saved_to);
    } else {
      const today = new Date().toISOString().split("T")[0];
      setFromDate(today);
      setToDate(today);
    }
  }, []);

  // ── Load when dates change ─────────────────────────
  useEffect(() => {
    if (fromDate && toDate) {
      localStorage.setItem("opReportFromDate", fromDate);
      localStorage.setItem("opReportToDate", toDate);
      loadRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  const loadRecords = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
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
    if (!q.trim()) {
      setFiltered(records);
      return;
    }
    const lq = q.toLowerCase();
    setFiltered(
      records.filter(
        (r) =>
          r.bill_no?.toLowerCase().includes(lq) ||
          r.patient_name?.toLowerCase().includes(lq) ||
          r.doctor_name?.toLowerCase().includes(lq) ||
          r.contact?.toLowerCase().includes(lq),
      ),
    );
  };

  const showPopup = (type, title, message, id = null) => {
    setPopup({ show: true, type, title, message, id });
    if (type !== "delete") {
      setTimeout(() => setPopup((p) => ({ ...p, show: false })), 3000);
    }
  };

  const handleDelete = (id) => {
    showPopup(
      "delete",
      "Confirm Delete",
      "Are you sure you want to delete this OP bill?",
      id,
    );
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
      } else {
        showPopup("error", "Error", res.data.message || "Delete failed");
      }
    } catch (err) {
      showPopup("error", "Error", "Error deleting record");
    }
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const parts = d.split("-");
    if (parts.length !== 3) return d;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const genderLabel = (g) => {
    if (g === "M") return "Male";
    if (g === "F") return "Female";
    return "Other";
  };

  // ── Pagination ─────────────────────────────────────
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRows = filtered.slice(startIndex, startIndex + itemsPerPage);

  // Generate pagination numbers with ellipsis
  const getPaginationNumbers = () => {
    const pages = [];
    const maxButtons = 5;
    const halfRange = Math.floor(maxButtons / 2);

    if (totalPages <= maxButtons) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage > halfRange + 2) {
        pages.push("...");
      }

      const startPage = Math.max(2, currentPage - halfRange);
      const endPage = Math.min(totalPages - 1, currentPage + halfRange);

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - halfRange - 1) {
        pages.push("...");
      }

      pages.push(totalPages);
    }

    return pages;
  };

  // ── Exports ────────────────────────────────────────
  const exportCSV = () => {
    if (!filtered.length)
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
    const rows = filtered.map((r, i) => [
      i + 1,
      r.bill_no,
      fmtDate(r.date),
      r.patient_name,
      r.age || "-",
      genderLabel(r.gender),
      r.doctor_name,
      r.contact || "-",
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
    if (!filtered.length)
      return showPopup("error", "No Data", "Nothing to export");
    const data = filtered.map((r, i) => ({
      "#": i + 1,
      "Bill No": r.bill_no,
      Date: fmtDate(r.date),
      Patient: r.patient_name,
      Age: r.age || "-",
      Gender: genderLabel(r.gender),
      Doctor: r.doctor_name,
      Contact: r.contact || "-",
      Amount: parseFloat(r.amount || 0).toFixed(2),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "OP Report");
    XLSX.writeFile(wb, `op_report_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully.");
  };

  const exportPDF = () => {
    if (!filtered.length)
      return showPopup("error", "No Data", "Nothing to export");
    const doc = new jsPDF("l", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    doc.setFontSize(16);
    doc.text("OP Consultation Report", pw / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(
      `From: ${fmtDate(fromDate)}   To: ${fmtDate(toDate)}`,
      pw / 2,
      22,
      { align: "center" },
    );
    doc.autoTable({
      head: [
        [
          "#",
          "Bill No",
          "Date",
          "Patient",
          "Age",
          "Gender",
          "Doctor",
          "Contact",
          "Amount",
        ],
      ],
      body: filtered.map((r, i) => [
        i + 1,
        r.bill_no,
        fmtDate(r.date),
        r.patient_name,
        r.age || "-",
        genderLabel(r.gender),
        r.doctor_name,
        r.contact || "-",
        `₹${parseFloat(r.amount || 0).toFixed(2)}`,
      ]),
      startY: 28,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { top: 10, right: 5, bottom: 5, left: 5 },
    });
    doc.save(`op_report_${fromDate}_to_${toDate}.pdf`);
    showPopup("success", "Exported!", "PDF exported successfully.");
  };

  const totalAmount = filtered.reduce(
    (sum, r) => sum + parseFloat(r.amount || 0),
    0,
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* ── Header ─────────────────────────────────── */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-blue-600 rounded-lg">
            <FaStethoscope className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              OP Consultation Report
            </h1>
            <p className="text-slate-400 text-xs">
              Total: {records.length} records
            </p>
          </div>
        </div>
      </div>

      {/* ── Summary Cards ──────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Records", value: records.length, color: "#38bdf8" },
          { label: "Filtered", value: filtered.length, color: "#a78bfa" },
          {
            label: "Total Amount",
            value: `₹${totalAmount.toFixed(2)}`,
            color: "#34d399",
          },
          {
            label: "Avg Amount",
            value: filtered.length
              ? `₹${(totalAmount / filtered.length).toFixed(2)}`
              : "₹0.00",
            color: "#fb923c",
          },
        ].map((card, i) => (
          <div
            key={i}
            className="rounded-xl p-4"
            style={{
              background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
              border: "1px solid #1e3a5f",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
              {card.label}
            </p>
            <p className="text-xl font-bold" style={{ color: card.color }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* ── Filters Card ───────────────────────────── */}
      <div
        className="rounded-xl p-4 mb-4"
        style={{
          background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
          border: "1px solid #1e3a5f",
        }}
      >
        {/* Search */}
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-3"
          style={{ background: "#0a0f1e", border: "1px solid #1e3a5f" }}
        >
          <FiSearch className="text-slate-500 shrink-0" size={16} />
          <input
            type="text"
            placeholder="Search by bill no, patient, doctor, contact..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-white text-sm outline-none placeholder-slate-500"
          />
          {searchQuery && (
            <button
              onClick={() => handleSearch("")}
              className="text-slate-500 hover:text-white text-xs"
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
              <span className="text-slate-400 text-xs font-medium">
                {d.label}
              </span>
              <input
                type="date"
                value={d.value}
                onChange={(e) => d.setter(e.target.value)}
                style={{
                  colorScheme: "dark",
                  background: "#0a0f1e",
                  border: "1px solid #1e3a5f",
                  color: "#cbd5e1",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "14px",
                  outline: "none",
                }}
                className="w-full focus:border-blue-500 transition"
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
              bg: "rgba(34,197,94,0.1)",
            },
            {
              label: "Excel",
              fn: exportExcel,
              icon: <FaFileExcel size={12} />,
              color: "#10b981",
              bg: "rgba(16,185,129,0.1)",
            },
            {
              label: "PDF",
              fn: exportPDF,
              icon: <FaFilePdf size={12} />,
              color: "#ef4444",
              bg: "rgba(239,68,68,0.1)",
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
        </div>
      </div>

      {/* ── Popup Modal ────────────────────────────── */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div
            className="rounded-xl shadow-2xl w-full max-w-sm p-6"
            style={{
              background:
                popup.type === "success"
                  ? "linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.05))"
                  : popup.type === "delete"
                    ? "linear-gradient(135deg, rgba(234,179,8,0.15), rgba(234,179,8,0.05))"
                    : "linear-gradient(135deg, rgba(239,68,68,0.15), rgba(239,68,68,0.05))",
              border: `1px solid ${popup.type === "success" ? "rgba(34,197,94,0.3)" : popup.type === "delete" ? "rgba(234,179,8,0.3)" : "rgba(239,68,68,0.3)"}`,
            }}
          >
            <div className="flex justify-center mb-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-2xl"
                style={{
                  background:
                    popup.type === "success"
                      ? "rgba(34,197,94,0.2)"
                      : popup.type === "delete"
                        ? "rgba(234,179,8,0.2)"
                        : "rgba(239,68,68,0.2)",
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
                    ? "#86efac"
                    : popup.type === "delete"
                      ? "#fde047"
                      : "#fca5a5",
              }}
            >
              {popup.title}
            </h3>
            <p className="text-center text-slate-300 mb-5 text-sm">
              {popup.message}
            </p>
            {popup.type === "delete" ? (
              <div className="flex gap-3">
                <button
                  onClick={() => confirmDelete(popup.id)}
                  className="flex-1 py-2 rounded-lg font-semibold text-sm transition"
                  style={{ background: "#dc2626", color: "#fff" }}
                >
                  Delete
                </button>
                <button
                  onClick={() => setPopup((p) => ({ ...p, show: false }))}
                  className="flex-1 py-2 rounded-lg font-semibold text-sm transition"
                  style={{ background: "#1e3a5f", color: "#cbd5e1" }}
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

      {/* ── Table ──────────────────────────────────── */}
      <div
        className="rounded-xl overflow-hidden flex flex-col"
        style={{
          background: "linear-gradient(135deg, #0f1e3a 0%, #0d1b36 100%)",
          border: "1px solid #1e3a5f",
        }}
      >
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 900 }}>
            <thead
              style={{
                background: "#080f1e",
                borderBottom: "1px solid #1e3a5f",
              }}
            >
              <tr>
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
                      color: "#64748b",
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
                  <td colSpan={9} className="py-16 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-16 text-center text-slate-500 text-sm"
                  >
                    No OP records found for the selected date range
                  </td>
                </tr>
              ) : (
                currentRows.map((r, idx) => (
                  <tr
                    key={r.id}
                    style={{ borderBottom: "1px solid #1e3a5f" }}
                    className="hover:bg-[#0d1b36] transition"
                  >
                    <td className="py-3 px-3 text-slate-500 text-xs">
                      {startIndex + idx + 1}
                    </td>

                    {/* Bill No */}
                    <td className="py-3 px-3">
                      <span
                        className="font-semibold"
                        style={{ color: "#38bdf8" }}
                      >
                        {r.bill_no}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-3 text-slate-300 text-xs whitespace-nowrap">
                      {fmtDate(r.date)}
                    </td>

                    {/* Patient */}
                    <td className="py-3 px-3 text-white font-medium max-w-[160px] truncate">
                      {r.patient_name}
                    </td>

                    {/* Age / Gender */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-300 text-xs">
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
                                  ? "#38bdf8"
                                  : "#94a3b8",
                          }}
                        >
                          {genderLabel(r.gender)}
                        </span>
                      </div>
                    </td>

                    {/* Doctor */}
                    <td className="py-3 px-3 text-slate-300 text-xs max-w-[140px] truncate">
                      {r.doctor_name}
                    </td>

                    {/* Contact */}
                    <td className="py-3 px-3 text-slate-400 text-xs">
                      {r.contact || "-"}
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className="font-semibold"
                        style={{ color: "#34d399" }}
                      >
                        ₹{parseFloat(r.amount || 0).toFixed(2)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3">
                      <div className="flex gap-1.5 justify-center">
                        {/* Edit → navigate to OPBill with op_num */}
                        <button
                          onClick={() => navigate(`/op-bill?op_num=${r.id}`)}
                          title="Edit"
                          style={{
                            background: "rgba(59,130,246,0.12)",
                            color: "#3b82f6",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiEdit size={12} />
                        </button>

                        {/* Print → navigate to OP Invoice using bill_no */}
                        <button
                          onClick={() => navigate(`/op-invoice/${r.bill_no}`)}
                          title="Print"
                          style={{
                            background: "rgba(34,197,94,0.12)",
                            color: "#3b82f6",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiPrinter size={12} />
                        </button>

                        {/* Delete */}
                        {/* <button
                          onClick={() => handleDelete(r.id)}
                          title="Delete"
                          style={{
                            background: "rgba(239,68,68,0.12)",
                            color: "#ef4444",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiTrash size={12} />
                        </button> */}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Footer Total */}
            {filtered.length > 0 && !loading && (
              <tfoot
                style={{
                  borderTop: "1px solid #1e3a5f",
                  background: "#080f1e",
                }}
              >
                <tr>
                  <td
                    colSpan={7}
                    className="py-3 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wide"
                  >
                    Total ({filtered.length} records)
                  </td>
                  <td
                    className="py-3 px-3 text-right font-bold text-base"
                    style={{ color: "#34d399" }}
                  >
                    ₹{totalAmount.toFixed(2)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* ── PAGINATION ─────────────────────────── */}
        {filtered.length > 0 && (
          <div
            style={{ borderTop: "1px solid #1e3a5f", background: "#080f1e" }}
            className="px-4 py-4"
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-slate-400 text-xs">
                Showing{" "}
                <span className="font-semibold" style={{ color: "#38bdf8" }}>
                  {startIndex + 1}
                </span>
                {" – "}
                <span className="font-semibold" style={{ color: "#38bdf8" }}>
                  {Math.min(startIndex + itemsPerPage, filtered.length)}
                </span>
                {" of "}
                <span className="font-semibold" style={{ color: "#38bdf8" }}>
                  {filtered.length}
                </span>
                {" records"}
              </p>

              {/* PAGINATION BUTTONS */}
              <div
                className="flex items-center gap-1"
                style={{
                  borderBottom: "2px solid #8b5a7d",
                  paddingBottom: "8px",
                }}
              >
                {/* Previous Button */}
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center w-8 h-8 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: currentPage === 1 ? "transparent" : "#1e3a5f",
                    color: "#cbd5e1",
                  }}
                  title="Previous page"
                >
                  <FaChevronLeft size={12} />
                </button>

                {/* Page Numbers with Ellipsis */}
                {getPaginationNumbers().map((page, idx) =>
                  page === "..." ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-slate-500 text-xs"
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
                          currentPage === page ? "#2563eb" : "transparent",
                        color: currentPage === page ? "#fff" : "#94a3b8",
                        border:
                          currentPage === page
                            ? "none"
                            : "1px solid transparent",
                      }}
                    >
                      {page}
                    </button>
                  ),
                )}

                {/* Next Button */}
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center w-8 h-8 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background:
                      currentPage === totalPages ? "transparent" : "#1e3a5f",
                    color: "#cbd5e1",
                  }}
                  title="Next page"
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
