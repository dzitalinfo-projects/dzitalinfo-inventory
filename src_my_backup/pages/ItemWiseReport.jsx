import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiSearch,
  FiPackage,
  FiShoppingCart,
  FiBarChart2,
} from "react-icons/fi";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

// ─── TABS ──────────────────────────────────────────────────────────────────────
const TABS = [
  {
    key: "purchase",
    label: "Purchase",
    icon: FiShoppingCart,
    color: "#3b82f6",
  },
  { key: "sale", label: "Sale", icon: FiPackage, color: "#f97316" },
  { key: "stock", label: "Stock", icon: FiBarChart2, color: "#10b981" },
];

// ─── COLUMN DEFINITIONS ────────────────────────────────────────────────────────
const PURCHASE_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "scheme_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Purchase", right: true, fmt: fmtNum },
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "cases", label: "Cases", right: true },
  { key: "pieces", label: "Pcs", right: true },
  { key: "free_cases", label: "Free Cs", right: true },
  { key: "free_pieces", label: "Free Pcs", right: true },
  { key: "total_pieces", label: "Total Pcs", right: true },
  { key: "subtotal", label: "Subtotal", right: true, fmt: fmtNum },
];

const SALE_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "scheme_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Pur.Price", right: true, fmt: fmtNum }, // ✅ ADDED
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "cases", label: "Cases", right: true },
  { key: "pieces", label: "Pcs", right: true },
  { key: "free_cases", label: "Free Cs", right: true },
  { key: "free_pieces", label: "Free Pcs", right: true },
  { key: "total_pieces", label: "Total Pcs", right: true },
  { key: "subtotal", label: "Subtotal", right: true, fmt: fmtNum },
];

const STOCK_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "scheme_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Pur.Price", right: true, fmt: fmtNum }, // ✅ ADDED
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "stock_in", label: "Stock In", right: true, fmt: fmtNum },
  { key: "stock_out", label: "Stock Out", right: true, fmt: fmtNum },
  {
    key: "stock_balance",
    label: "Balance",
    right: true,
    fmt: fmtNum,
    highlight: true,
  },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────
function fmtDate(d) {
  if (!d) return "-";
  const parts = d.split("-");
  if (parts.length !== 3) return d;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}
function fmtNum(v) {
  return parseFloat(v || 0).toFixed(2);
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function ItemWiseReport() {
  const [activeTab, setActiveTab] = useState("purchase");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 15;

  // Set today's date on mount
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setFromDate(today);
    setToDate(today);
  }, []);

  // Reload when tab or dates change
  useEffect(() => {
    if (fromDate && toDate) loadData();
    // eslint-disable-next-line
  }, [activeTab, fromDate, toDate]);

  const cols =
    activeTab === "purchase"
      ? PURCHASE_COLS
      : activeTab === "sale"
        ? SALE_COLS
        : STOCK_COLS;

  // ── LOAD ─────────────────────────────────────────────────────────────────────
  const loadData = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    try {
      const endpoint =
        activeTab === "purchase"
          ? `${API_BASE}/item_wise_report.php?type=purchase&from_date=${fromDate}&to_date=${toDate}`
          : activeTab === "sale"
            ? `${API_BASE}/item_wise_report.php?type=sale&from_date=${fromDate}&to_date=${toDate}`
            : `${API_BASE}/item_wise_report.php?type=stock&from_date=${fromDate}&to_date=${toDate}`;

      const res = await axios.get(endpoint);
      const rows = res.data?.data ?? res.data ?? [];
      setData(rows);
      setFiltered(rows);
    } catch (err) {
      console.error("Error loading item-wise report:", err);
      setData([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  // ── SEARCH ───────────────────────────────────────────────────────────────────
  const handleSearch = (q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    if (!q.trim()) {
      setFiltered(data);
      return;
    }
    const s = q.toLowerCase();
    setFiltered(
      data.filter((r) =>
        Object.values(r).some((v) =>
          String(v || "")
            .toLowerCase()
            .includes(s),
        ),
      ),
    );
  };

  // ── PAGINATION ───────────────────────────────────────────────────────────────
  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageRows = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  // ── EXPORTS ──────────────────────────────────────────────────────────────────
  const exportCSV = () => {
    if (!filtered.length) {
      alert("No data to export");
      return;
    }
    const headers = cols.map((c) => c.label);
    const rows = filtered.map((r) =>
      cols.map((c) => {
        const v = r[c.key] ?? "";
        return c.fmt ? c.fmt(v) : v;
      }),
    );
    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `item_wise_${activeTab}_${fromDate}_to_${toDate}.csv`;
    a.click();
  };

  const exportExcel = () => {
    if (!filtered.length) {
      alert("No data to export");
      return;
    }
    const wsData = filtered.map((r) =>
      Object.fromEntries(
        cols.map((c) => [c.label, c.fmt ? c.fmt(r[c.key]) : (r[c.key] ?? "")]),
      ),
    );
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${activeTab} Report`);
    XLSX.writeFile(wb, `item_wise_${activeTab}_${fromDate}_to_${toDate}.xlsx`);
  };

  const exportPDF = () => {
    if (!filtered.length) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF("l", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    doc.setFontSize(14);
    doc.text(
      `Item-Wise ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Report`,
      pw / 2,
      14,
      { align: "center" },
    );
    doc.setFontSize(9);
    doc.text(`From: ${fromDate}  To: ${toDate}`, pw / 2, 20, {
      align: "center",
    });
    doc.autoTable({
      head: [cols.map((c) => c.label)],
      body: filtered.map((r) =>
        cols.map((c) => {
          const v = r[c.key] ?? "";
          return c.fmt ? c.fmt(v) : v;
        }),
      ),
      startY: 26,
      styles: { fontSize: 6, cellPadding: 1.5 },
      headStyles: {
        fillColor:
          activeTab === "purchase"
            ? [37, 99, 235]
            : activeTab === "sale"
              ? [234, 88, 12]
              : [16, 185, 129],
        textColor: [255, 255, 255],
      },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { top: 8, right: 4, bottom: 4, left: 4 },
    });
    doc.save(`item_wise_${activeTab}_${fromDate}_to_${toDate}.pdf`);
  };

  // ── TAB COLOR ─────────────────────────────────────────────────────────────────
  const tabColor = TABS.find((t) => t.key === activeTab)?.color ?? "#3b82f6";

  // ── RENDER ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* ── PAGE HEADER ── */}
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2.5 rounded-lg"
            style={{ background: `${tabColor}22` }}
          >
            <FiBarChart2 className="text-xl" style={{ color: tabColor }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Item Wise Report</h1>
            <p className="text-slate-400 text-xs">
              {filtered.length} records found
            </p>
          </div>
        </div>
      </div>

      {/* ── TABS ── */}
      <div className="flex gap-2 mb-4">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setData([]);
                setFiltered([]);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 border"
              style={
                active
                  ? {
                      background: `${tab.color}22`,
                      borderColor: `${tab.color}66`,
                      color: tab.color,
                      boxShadow: `0 0 12px ${tab.color}33`,
                    }
                  : {
                      background: "transparent",
                      borderColor: "#334155",
                      color: "#94a3b8",
                    }
              }
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── FILTERS ── */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
        {/* Search */}
        <div className="flex items-center gap-2 bg-[#0a0f14] border border-slate-700 rounded-lg px-3 py-2.5 mb-3">
          <FiSearch className="text-slate-500 shrink-0" size={16} />
          <input
            type="text"
            placeholder={`Search products, invoices, batches...`}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-white text-sm outline-none placeholder-slate-500"
          />
        </div>

        {/* Dates + Exports */}
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-medium">From</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:outline-none"
                style={{ colorScheme: "dark" }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-medium">To</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:outline-none"
                style={{ colorScheme: "dark" }}
              />
            </div>
          </div>

          {/* Export buttons */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={exportCSV}
              disabled={!filtered.length}
              style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-green-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <FaFileCsv size={12} /> CSV
            </button>
            <button
              onClick={exportExcel}
              disabled={!filtered.length}
              style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-emerald-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <FaFileExcel size={12} /> Excel
            </button>
            <button
              onClick={exportPDF}
              disabled={!filtered.length}
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
              className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-red-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <FaFilePdf size={12} /> PDF
            </button>
          </div>
        </div>
      </div>

      {/* ── TABLE ── */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table
            className="w-full text-sm"
            style={{ minWidth: activeTab === "stock" ? 1700 : 1900 }}
          >
            <thead className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase whitespace-nowrap">
                  #
                </th>
                {cols.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-3 text-xs font-semibold uppercase whitespace-nowrap text-slate-400 ${col.right ? "text-right" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={cols.length + 1} className="text-center py-16">
                    <div className="flex justify-center">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-b-2"
                        style={{ borderColor: tabColor }}
                      />
                    </div>
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={cols.length + 1}
                    className="text-center py-16 text-slate-500"
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr
                    key={row.id ?? idx}
                    className="border-b border-slate-800 hover:bg-[#161b22] transition"
                  >
                    <td className="py-2.5 px-3 text-slate-500 text-xs">
                      {startIdx + idx + 1}
                    </td>
                    {cols.map((col) => {
                      const raw = row[col.key] ?? "";
                      const display = col.fmt ? col.fmt(raw) : raw;
                      const isHighlight = col.highlight;
                      const isDate =
                        col.key === "invoice_date" || col.key === "exp_date";
                      const isInvoice = col.key === "invoice_no";
                      const isProduct = col.key === "product_name";
                      const isPurchasePrice = col.key === "purchase_price";

                      let cellClass = "py-2.5 px-3 text-xs whitespace-nowrap ";
                      if (col.right) cellClass += "text-right ";

                      if (isHighlight) {
                        cellClass += "font-bold ";
                      } else if (isInvoice) {
                        cellClass += "font-semibold ";
                      } else if (isProduct) {
                        cellClass += "font-medium text-white ";
                      } else {
                        cellClass += "text-slate-300 ";
                      }

                      const style = isHighlight
                        ? { color: tabColor }
                        : isInvoice
                          ? { color: tabColor }
                          : isPurchasePrice
                            ? { color: "#a78bfa" } // ✅ Purple tint to distinguish purchase price
                            : isDate && col.key === "exp_date"
                              ? { color: "#f59e0b" }
                              : {};

                      return (
                        <td key={col.key} className={cellClass} style={style}>
                          {display || "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── PAGINATION ── */}
        {filtered.length > 0 && (
          <div className="border-t border-slate-700 bg-[#161b22] px-4 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-slate-400 text-xs">
                Showing{" "}
                <span className="font-semibold" style={{ color: tabColor }}>
                  {startIdx + 1}
                </span>{" "}
                –{" "}
                <span className="font-semibold" style={{ color: tabColor }}>
                  {Math.min(startIdx + ITEMS_PER_PAGE, filtered.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold" style={{ color: tabColor }}>
                  {filtered.length}
                </span>{" "}
                records
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-700 text-white text-xs font-medium disabled:opacity-50 hover:bg-slate-600 transition"
                >
                  <FaChevronLeft size={10} /> Prev
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    let page;
                    if (totalPages <= 7) {
                      page = i + 1;
                    } else if (i === 0) {
                      page = 1;
                    } else if (i === 6) {
                      page = totalPages;
                    } else {
                      const mid = Math.max(
                        3,
                        Math.min(currentPage, totalPages - 2),
                      );
                      page = mid - 2 + i;
                      if (page < 2) page = i + 1;
                      if (page > totalPages - 1) page = totalPages - (6 - i);
                    }
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className="w-7 h-7 rounded text-xs font-medium transition"
                        style={
                          currentPage === page
                            ? { background: tabColor, color: "#fff" }
                            : { color: "#94a3b8" }
                        }
                      >
                        {page}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-700 text-white text-xs font-medium disabled:opacity-50 hover:bg-slate-600 transition"
                >
                  Next <FaChevronRight size={10} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
