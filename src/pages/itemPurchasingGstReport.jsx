import React, { useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiDownload,
  FiPrinter,
  FiSearch,
  FiAlertCircle,
  FiX,
} from "react-icons/fi";
import { HiOutlineDocumentReport } from "react-icons/hi";
import { useTheme } from "../context/ThemeContext";

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmt = (v, d = 3) => Number(v || 0).toFixed(d);
const fmtR = (v, d = 3) => `₹${fmt(v, d)}`;

const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// ─── Component ───────────────────────────────────────────────────────────────
export default function ItemPurchasingGstReport({ mode = "internal" }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const isPublic = mode === "public";

  // ── Theme tokens ─────────────────────────────────────────────────────────
  const t = {
    page: isLight ? "bg-[#f4f6fb]" : "bg-[#0b0f14]",
    card: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    thead: isLight ? "bg-[#f0f2f8]" : "bg-[#0e1320]",
    theadBorder: isLight ? "border-[#dde2ef]" : "border-[#1a2235]",
    rowBorder: isLight ? "border-[#eef0f6]" : "border-[#181e2c]",
    rowHover: isLight ? "hover:bg-[#f8f9fc]" : "hover:bg-[#161c28]",
    txt1: isLight ? "text-[#111827]" : "text-[#e8edf5]",
    txt2: isLight ? "text-[#4b5563]" : "text-[#8a95a8]",
    txt3: isLight ? "text-[#9ca3af]" : "text-[#4e5a6e]",
    input: isLight
      ? "bg-[#f0f2f8] border-[#dde2ef] text-[#111827] placeholder-[#9ca3af]"
      : "bg-[#0d1320] border-[#1e2638] text-[#e8edf5] placeholder-[#4e5a6e]",
    filterCard: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    filterBottom: isLight
      ? "border-[#eef0f6] bg-[#f8f9fd]"
      : "border-[#181e2c] bg-[#0d1120]",
    totalRow: isLight
      ? "bg-[#fff7ed] border-t-2 border-[#fed7aa]"
      : "bg-[#1a100a] border-t-2 border-[#7c2d12]/40",
    errorBox: isLight
      ? "bg-red-50 border-red-200 text-red-700"
      : "bg-red-950/30 border-red-800/40 text-red-400",
    badge: isLight
      ? "bg-blue-50 text-blue-700 border border-blue-200"
      : "bg-blue-900/30 text-blue-400 border border-blue-700/40",
    summaryCard: isLight
      ? "bg-[#f0f2f8] border-[#dde2ef]"
      : "bg-[#0e1a2e] border-[#1e2e50]",
  };

  // ── State ─────────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchText, setSearchText] = useState("");
  // Dynamic company name from API response
  const [companyName, setCompanyName] = useState("");
  const abortRef = useRef(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(
    async (e) => {
      e?.preventDefault();
      setError("");

      if (!fromDate || !toDate) {
        setError("Please select both From and To dates.");
        return;
      }
      if (fromDate > toDate) {
        setError("From date must be on or before To date.");
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      setLoading(true);
      setSearched(false);
      setRows([]);
      setTotals(null);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_itemPurchasingGstReport`,
          {
            params: {
              from_date: fromDate,
              to_date: toDate,
              type: "purchase",
              ...(isPublic ? { public: "1" } : {}),
            },
            signal: abortRef.current.signal,
            timeout: 30000,
          },
        );

        if (res.data.status === "success") {
          setRows(res.data.data || []);
          setTotals(res.data.totals || null);
          // Pick up dynamic company name if the API returns it
          if (res.data.company_name) {
            setCompanyName(res.data.company_name);
          }
          setSearched(true);
        } else {
          setError(res.data.message || "Failed to fetch report.");
        }
      } catch (err) {
        if (axios.isCancel(err)) return;
        if (err.response?.status === 401)
          setError("Access denied. Invalid credentials.");
        else if (err.response?.status === 429)
          setError("Too many requests. Please wait a moment.");
        else if (err.response?.data?.message)
          setError(err.response.data.message);
        else setError("Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [fromDate, toDate, isPublic],
  );

  // ── Filter ────────────────────────────────────────────────────────────────
  const filteredRows = rows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (r.supplier_name || "").toLowerCase().includes(q) ||
      (r.gstin_number || "").toLowerCase().includes(q) ||
      (r.product_name || "").toLowerCase().includes(q)
    );
  });

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleCsvExport = () => {
    if (!filteredRows.length) return;

    const headers = [
      "#",
      "Supplier",
      "GSTIN",
      "Taxable",
      "Tax%",
      "CGST",
      "SGST",
      "IGST",
      "Total Amount",
    ];
    const lines = filteredRows.map((r, i) =>
      [
        i + 1,
        csvCell(r.supplier_name),
        csvCell(r.gstin_number),
        r.taxable_amount,
        r.tax_rate,
        r.cgst_amount,
        r.sgst_amount,
        r.igst_amount,
        r.total_amount,
      ].join(","),
    );

    if (totals) {
      lines.push(
        [
          csvCell("Total"),
          "",
          "",
          totals.taxable_amount,
          "",
          totals.cgst_amount,
          totals.sgst_amount,
          totals.igst_amount,
          totals.total_amount,
        ].join(","),
      );
    }

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GST_Purchase_Report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Totals summary items ──────────────────────────────────────────────────
  const summaryItems = totals
    ? [
        {
          label: "Taxable",
          value: fmtR(totals.taxable_amount),
          color: isLight ? "#111827" : "#fff",
        },
        {
          label: "CGST",
          value: fmtR(totals.cgst_amount),
          color: isLight ? "#059669" : "#34d399",
        },
        {
          label: "SGST",
          value: fmtR(totals.sgst_amount),
          color: isLight ? "#059669" : "#34d399",
        },
        {
          label: "IGST",
          value: fmtR(totals.igst_amount),
          color: isLight ? "#2563eb" : "#60a5fa",
        },
        {
          label: "Total Tax",
          value: fmtR(totals.total_tax),
          color: isLight ? "#d97706" : "#facc15",
        },
        {
          label: "Grand Total",
          value: fmtR(totals.total_amount),
          color: "#3b82f6",
          big: true,
        },
      ]
    : [];

  // ── Column config ─────────────────────────────────────────────────────────
  const cols = [
    { label: "#", align: "center", w: 36 },
    { label: "Supplier", align: "left", w: 220 },
    { label: "GSTIN", align: "left", w: 160 },
    { label: "Taxable", align: "right", w: 120 },
    { label: "Tax %", align: "center", w: 70 },
    { label: "CGST", align: "right", w: 110 },
    { label: "SGST", align: "right", w: 110 },
    { label: "IGST", align: "right", w: 110 },
    { label: "Total Amt", align: "right", w: 120 },
  ];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen p-6 ${t.page}`}>
      {/* ── Print styles ─────────────────────────────────────────────────── */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm 6mm;
          }

          body * { visibility: hidden !important; }
          #purchase-gst-print-area,
          #purchase-gst-print-area * { visibility: visible !important; }

          #purchase-gst-print-area {
            position: absolute !important;
            top: 0; left: 0;
            width: 100%;
            overflow: visible !important;
          }

          /* ── Print header ── */
          #purchase-gst-print-area .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 8px;
            border-bottom: 1.5px solid #1a2235;
            padding-bottom: 6px;
          }
          #purchase-gst-print-area .print-header h1 {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.04em;
            color: #111827;
            text-transform: uppercase;
            margin: 0 0 2px 0;
          }
          #purchase-gst-print-area .print-header p {
            font-size: 9px;
            color: #6b7280;
            margin: 0;
          }

          /* ── Summary strip ── */
          #purchase-gst-print-area .print-summary {
            display: flex !important;
            gap: 16px;
            margin-bottom: 6px;
            font-size: 8px;
            color: #374151;
          }
          #purchase-gst-print-area .print-summary span {
            font-weight: 600;
          }

          #purchase-gst-print-area > div {
            border-radius: 0 !important;
            overflow: visible !important;
            border: none !important;
          }

          #purchase-gst-print-area .overflow-x-auto {
            overflow: visible !important;
          }

          table {
            width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            font-size: 7.5px !important;
          }

          th, td {
            border: 0.5px solid #aaa !important;
            padding: 3px 4px !important;
            white-space: nowrap !important;
            overflow: visible !important;
            text-overflow: clip !important;
            max-width: none !important;
          }

          /* Supplier: allow wrap */
          td:nth-child(2), th:nth-child(2) {
            white-space: normal !important;
            max-width: 160px !important;
            word-break: break-word !important;
          }

          th {
            background: #e8edf5 !important;
            color: #111 !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.03em !important;
          }

          tr:nth-child(even) td { background: #f8f9fc !important; }
          tfoot tr td {
            background: #fff3e0 !important;
            font-weight: bold !important;
          }

          .no-print { display: none !important; }
        }

        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isLight ? "none" : "invert(1)"};
        }
      `}</style>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-5 no-print">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isLight ? "bg-blue-100" : "bg-blue-900/40"
          }`}
        >
          <HiOutlineDocumentReport
            className={`text-xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
              {isPublic
                ? `GST Purchase Report — ${companyName}`
                : "Purchase GST Report"}
            </h1>
            {searched && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${t.badge}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-blue-500" : "bg-blue-400"}`}
                />
                Purchase
              </span>
            )}
          </div>
          <p className={`text-[12px] ${t.txt3}`}>
            {searched && fromDate && toDate ? (
              <>
                {toDisplay(fromDate)} – {toDisplay(toDate)}
                {filteredRows.length > 0 && (
                  <span
                    className="ml-2 font-semibold"
                    style={{ color: "#3b82f6" }}
                  >
                    · {filteredRows.length} record
                    {filteredRows.length !== 1 ? "s" : ""}
                  </span>
                )}
              </>
            ) : (
              "Select a date range and click Search"
            )}
          </p>
        </div>
      </div>

      {/* ── Filter Card ──────────────────────────────────────────────────── */}
      <div
        className={`rounded-xl border mb-4 overflow-hidden no-print ${t.filterCard}`}
      >
        <div className="flex items-center gap-2 flex-wrap p-3">
          {/* From date */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              From
            </span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              max={toDate || todayISO()}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors ${t.input}`}
            />
          </div>

          {/* To date */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              To
            </span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              min={fromDate}
              max={todayISO()}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors ${t.input}`}
            />
          </div>

          {/* Inline search (post-search) */}
          {searched && rows.length > 0 && (
            <div
              className={`flex items-center gap-2 flex-1 min-w-[180px] rounded-lg border px-3 py-[9px] ${t.input}`}
            >
              <FiSearch size={13} className="flex-shrink-0 opacity-40" />
              <input
                type="text"
                placeholder="Supplier, GSTIN, product…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full bg-transparent text-[13px] outline-none"
              />
              {searchText && (
                <button
                  onClick={() => setSearchText("")}
                  className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity"
                >
                  <FiX size={12} />
                </button>
              )}
            </div>
          )}

          {/* Search button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className={`flex items-center gap-2 px-4 py-[9px] rounded-lg text-[13px] font-semibold transition flex-shrink-0 ${
              loading
                ? "opacity-50 cursor-not-allowed bg-blue-600 text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white"
            }`}
          >
            <FiSearch size={13} />
            {loading ? "Loading…" : "Search"}
          </button>
        </div>

        {/* Export row */}
        {searched && filteredRows.length > 0 && (
          <div
            className={`flex items-center gap-2 px-3 py-2.5 border-t no-print ${t.filterBottom}`}
          >
            <span className={`text-[11px] font-medium mr-1 ${t.txt3}`}>
              Export as
            </span>
            <button
              onClick={handleCsvExport}
              style={{
                background: "rgba(34,197,94,0.12)",
                color: "#16a34a",
                border: "0.5px solid rgba(34,197,94,0.3)",
              }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75"
            >
              <FiDownload size={11} /> CSV
            </button>
            <button
              onClick={() => window.print()}
              style={{
                background: "rgba(239,68,68,0.12)",
                color: "#dc2626",
                border: "0.5px solid rgba(239,68,68,0.3)",
              }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75"
            >
              <FiPrinter size={11} /> Print
            </button>
            {totals && (
              <span className={`ml-auto text-[11px] ${t.txt3}`}>
                {filteredRows.length} record
                {filteredRows.length !== 1 ? "s" : ""}
                <span className="ml-2 font-bold" style={{ color: "#3b82f6" }}>
                  · {fmtR(totals.total_amount, 2)}
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Error ────────────────────────────────────────────────────────── */}
      {error && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-[13px] mb-4 no-print ${t.errorBox}`}
        >
          <FiAlertCircle className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* ── Totals Summary Bar (screen only) ─────────────────────────────── */}
      {searched && totals && filteredRows.length > 0 && (
        <div
          className={`rounded-xl border mb-3 px-5 py-4 no-print ${t.summaryCard}`}
        >
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {summaryItems.map((item, i) => (
              <div key={i}>
                <div
                  className={`text-[10px] font-semibold uppercase tracking-wide mb-0.5 ${t.txt3}`}
                >
                  {item.label}
                </div>
                <div
                  className={`font-bold ${item.big ? "text-[16px]" : "text-[15px]"} ${!item.color ? t.txt1 : ""}`}
                  style={item.color ? { color: item.color } : {}}
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Table (print target) ─────────────────────────────────────────── */}
      {searched && filteredRows.length > 0 && (
        <div
          id="purchase-gst-print-area"
          className={`rounded-xl border overflow-hidden ${t.card}`}
        >
          {/* ── Print-only header (hidden on screen) ── */}
          <div className="print-header" style={{ display: "none" }}>
            <h1>GST Purchase Report — {companyName}</h1>
            <p>
              Period: {toDisplay(fromDate)} to {toDisplay(toDate)}
              &nbsp;&nbsp;|&nbsp;&nbsp;
              {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
              {totals
                ? `\u00a0\u00a0|\u00a0\u00a0Grand Total: ${fmtR(totals.total_amount, 2)}`
                : ""}
              &nbsp;&nbsp;|&nbsp;&nbsp; Printed on{" "}
              {new Date().toLocaleDateString("en-IN")}
            </p>
          </div>

          {/* ── Print-only summary strip ── */}
          {totals && (
            <div className="print-summary" style={{ display: "none" }}>
              <div>
                Taxable: <span>{fmtR(totals.taxable_amount)}</span>
              </div>
              <div>
                CGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmtR(totals.cgst_amount)}
                </span>
              </div>
              <div>
                SGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmtR(totals.sgst_amount)}
                </span>
              </div>
              <div>
                IGST:{" "}
                <span style={{ color: "#2563eb" }}>
                  {fmtR(totals.igst_amount)}
                </span>
              </div>
              <div>
                Total Tax:{" "}
                <span style={{ color: "#d97706" }}>
                  {fmtR(totals.total_tax)}
                </span>
              </div>
              <div>
                Grand Total:{" "}
                <span style={{ color: "#3b82f6" }}>
                  {fmtR(totals.total_amount)}
                </span>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table
              className="w-full text-[11.5px]"
              style={{ minWidth: 900, borderCollapse: "collapse" }}
            >
              {/* THEAD */}
              <thead className={`${t.thead} border-b ${t.theadBorder}`}>
                <tr>
                  {cols.map((col) => (
                    <th
                      key={col.label}
                      style={{ minWidth: col.w, textAlign: col.align }}
                      className={`py-3 px-3 text-[10px] font-semibold uppercase tracking-wide ${t.txt3}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>

              {/* TBODY */}
              <tbody>
                {filteredRows.map((r, i) => (
                  <tr
                    key={i}
                    className={`border-b transition-colors ${t.rowBorder} ${t.rowHover}`}
                  >
                    {/* # */}
                    <td
                      className={`py-2.5 px-3 text-center font-medium ${t.txt3}`}
                    >
                      {i + 1}
                    </td>

                    {/* Supplier */}
                    <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>
                      <div className="overflow-hidden text-ellipsis whitespace-nowrap max-w-[180px]">
                        {r.supplier_name || "—"}
                      </div>
                    </td>

                    {/* GSTIN */}
                    <td
                      className={`py-2.5 px-3 font-mono text-[10px] ${t.txt2}`}
                    >
                      {r.gstin_number || "—"}
                    </td>

                    {/* Taxable */}
                    <td className={`py-2.5 px-3 text-right ${t.txt1}`}>
                      {fmtR(r.taxable_amount)}
                    </td>

                    {/* Tax Rate */}
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          isLight
                            ? "bg-gray-100 text-gray-500"
                            : "bg-[#1e293b] text-[#94a3b8]"
                        }`}
                      >
                        {r.tax_rate}%
                      </span>
                    </td>

                    {/* CGST */}
                    <td
                      className="py-2.5 px-3 text-right"
                      style={{ color: isLight ? "#059669" : "#34d399" }}
                    >
                      {fmtR(r.cgst_amount)}
                    </td>

                    {/* SGST */}
                    <td
                      className="py-2.5 px-3 text-right"
                      style={{ color: isLight ? "#059669" : "#34d399" }}
                    >
                      {fmtR(r.sgst_amount)}
                    </td>

                    {/* IGST */}
                    <td
                      className="py-2.5 px-3 text-right"
                      style={{ color: isLight ? "#2563eb" : "#60a5fa" }}
                    >
                      {fmtR(r.igst_amount)}
                    </td>

                    {/* Total */}
                    <td
                      className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}
                    >
                      {fmtR(r.total_amount)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Grand Total Footer */}
              {totals && (
                <tfoot>
                  <tr className={t.totalRow}>
                    <td />
                    <td
                      colSpan={2}
                      className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                    >
                      Grand Total — {filteredRows.length} record
                      {filteredRows.length !== 1 ? "s" : ""}
                    </td>
                    <td
                      className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                    >
                      {fmtR(totals.taxable_amount)}
                    </td>
                    <td />
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: isLight ? "#059669" : "#34d399" }}
                    >
                      {fmtR(totals.cgst_amount)}
                    </td>
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: isLight ? "#059669" : "#34d399" }}
                    >
                      {fmtR(totals.sgst_amount)}
                    </td>
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: isLight ? "#2563eb" : "#60a5fa" }}
                    >
                      {fmtR(totals.igst_amount)}
                    </td>
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: "#3b82f6" }}
                    >
                      {fmtR(totals.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* ── Empty State ───────────────────────────────────────────────────── */}
      {searched && filteredRows.length === 0 && !loading && !error && (
        <div
          className={`rounded-xl border flex flex-col items-center justify-center py-20 gap-3 ${t.card}`}
        >
          <HiOutlineDocumentReport className={`text-4xl ${t.txt3}`} />
          <p className={`text-[13px] ${t.txt3}`}>
            No GST purchase records found
          </p>
          <p className={`text-[11px] ${t.txt3}`}>Try a different date range.</p>
        </div>
      )}
    </div>
  );
}
