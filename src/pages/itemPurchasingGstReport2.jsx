import React, { useState, useCallback } from "react";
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

const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const COLOR_PALETTE = [
  { light: "#6b7280", dark: "#94a3b8" },
  { light: "#059669", dark: "#34d399" },
  { light: "#2563eb", dark: "#60a5fa" },
  { light: "#7c3aed", dark: "#a78bfa" },
  { light: "#d97706", dark: "#facc15" },
  { light: "#dc2626", dark: "#f87171" },
  { light: "#0891b2", dark: "#22d3ee" },
  { light: "#c2410c", dark: "#fb923c" },
  { light: "#0f766e", dark: "#2dd4bf" },
];

const buildTaxRates = (rateKeyMap, rows) => {
  if (rateKeyMap && Object.keys(rateKeyMap).length > 0) {
    return Object.entries(rateKeyMap)
      .map(([rate, key]) => ({
        rate: String(parseFloat(rate)),
        valKey: `val_${key}`,
        taxKey: `tax_${key}`,
      }))
      .filter((tr) =>
        rows.some((r) => (r[tr.valKey] || 0) > 0 || (r[tr.taxKey] || 0) > 0),
      )
      .sort((a, b) => parseFloat(a.rate) - parseFloat(b.rate));
  }
  if (!rows.length) return [];
  return Object.keys(rows[0])
    .filter((k) => /^val_/.test(k))
    .map((valKey) => {
      const suffix = valKey.replace("val_", "");
      const taxKey = `tax_${suffix}`;
      const displayRate =
        suffix === "145" ? "14.5" : suffix.replace(/^0+(?=\d)/, "") || "0";
      return { rate: displayRate, valKey, taxKey };
    })
    .filter((tr) =>
      rows.some((r) => (r[tr.valKey] || 0) > 0 || (r[tr.taxKey] || 0) > 0),
    )
    .sort((a, b) => parseFloat(a.rate) - parseFloat(b.rate));
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function ItemPurchasingGstReport2({ mode = "internal" }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const isPublic = mode === "public";

  // ── Theme tokens ──────────────────────────────────────────────────────────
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
    // raw values for inline styles
    cardBg: isLight ? "#ffffff" : "#111620",
    borderClr: isLight ? "#e4e8f0" : "#1e2638",
    theadBg: isLight ? "#f0f2f8" : "#0e1320",
    theadBdClr: isLight ? "#dde2ef" : "#1a2235",
    thead2: isLight ? "#e8ecf5" : "#0a1e35",
    rowBdClr: isLight ? "#eef0f6" : "#181e2c",
    hoverBg: isLight ? "rgba(59,130,246,0.06)" : "rgba(30,58,96,0.35)",
    txt1Raw: isLight ? "#111827" : "#e8edf5",
    txt2Raw: isLight ? "#4b5563" : "#8a95a8",
    txt3Raw: isLight ? "#9ca3af" : "#4e5a6e",
    monoClr: isLight ? "#374151" : "#94a3b8",
    purchNoClr: isLight ? "#2563eb" : "#60a5fa",
    invoiceClr: isLight ? "#111827" : "#e2e8f0",
    cgstClr: isLight ? "#059669" : "#34d399",
    igstClr: isLight ? "#2563eb" : "#60a5fa",
    totalRowBg: isLight ? "#fff7ed" : "#1a100a",
    totalRowBd: isLight ? "#fed7aa" : "rgba(124,45,18,0.4)",
  };

  // ── State ─────────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [rateKeyMap, setRateKeyMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [companyName, setCompanyName] = useState("");

  const activeTaxRates = buildTaxRates(rateKeyMap, rows);
  const totalCols = 7 + activeTaxRates.length * 2 + 3;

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
      setLoading(true);
      setSearched(false);
      setRows([]);
      setTotals(null);
      setRateKeyMap({});
      setSearchText("");

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_tax_bifirication`,
          {
            params: {
              from_date: fromDate,
              to_date: toDate,
              type: "purchase",
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          },
        );
        if (res.data.status === "success") {
          setRows(res.data.data || []);
          setTotals(res.data.totals || null);
          setRateKeyMap(res.data.rate_key_map || {});
          if (res.data.company_name) setCompanyName(res.data.company_name);
          setSearched(true);
        } else {
          setError(res.data.message || "Failed to fetch report.");
        }
      } catch (err) {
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
      (r.transaction_number || "").toLowerCase().includes(q) ||
      (r.invoice_no || "").toLowerCase().includes(q)
    );
  });

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleCsvExport = () => {
    if (!filteredRows.length) return;
    const slabHeaders = activeTaxRates.flatMap((tr) => [
      `${tr.rate}% Value`,
      `${tr.rate}% Tax`,
    ]);
    const headers = [
      "#",
      "Supplier",
      "GSTIN",
      "Purchased Date",
      "Purchased Number",
      "Bill Number",
      "Invoice Amt",
      ...slabHeaders,
      "CGST",
      "SGST",
      "IGST",
    ];
    const lines = filteredRows.map((r, i) =>
      [
        i + 1,
        csvCell(r.supplier_name),
        csvCell(r.gstin_number),
        csvCell(r.invoice_date),
        csvCell(r.transaction_number),
        csvCell(r.invoice_no),
        r.invoice_amount,
        ...activeTaxRates.flatMap((tr) => [
          r[tr.valKey] ?? 0,
          r[tr.taxKey] ?? 0,
        ]),
        r.cgst_amount,
        r.sgst_amount,
        r.igst_amount,
      ].join(","),
    );
    if (totals) {
      lines.push(
        [
          csvCell("Total"),
          "",
          "",
          "",
          "",
          "",
          totals.invoice_amount,
          ...activeTaxRates.flatMap((tr) => [
            totals[tr.valKey] ?? 0,
            totals[tr.taxKey] ?? 0,
          ]),
          totals.cgst_amount,
          totals.sgst_amount,
          totals.igst_amount,
        ].join(","),
      );
    }
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tax_Bifurcation_Report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Summary items ─────────────────────────────────────────────────────────
  const summaryItems = totals
    ? [
        {
          label: "Taxable",
          value: fmt(totals.taxable_amount),
          color: t.txt1Raw,
        },
        { label: "CGST", value: fmt(totals.cgst_amount), color: t.cgstClr },
        { label: "SGST", value: fmt(totals.sgst_amount), color: t.cgstClr },
        { label: "IGST", value: fmt(totals.igst_amount), color: t.igstClr },
        {
          label: "Total Tax",
          value: fmt(totals.total_tax),
          color: isLight ? "#d97706" : "#facc15",
        },
        {
          label: "Grand Total",
          value: fmt(totals.total_amount),
          color: "#3b82f6",
          big: true,
        },
      ]
    : [];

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
          #tax-bifurcation-print-area,
          #tax-bifurcation-print-area * { visibility: visible !important; }

          #tax-bifurcation-print-area {
            position: absolute !important;
            top: 0; left: 0;
            width: 100%;
            overflow: visible !important;
          }

          /* Print header */
          #tax-bifurcation-print-area .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 8px;
            border-bottom: 1.5px solid #1a2235;
            padding-bottom: 6px;
          }
          #tax-bifurcation-print-area .print-header h1 {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.04em;
            color: #111827;
            text-transform: uppercase;
            margin: 0 0 2px 0;
          }
          #tax-bifurcation-print-area .print-header p {
            font-size: 9px;
            color: #6b7280;
            margin: 0;
          }

          /* Print summary strip */
          #tax-bifurcation-print-area .print-summary {
            display: flex !important;
            gap: 16px;
            margin-bottom: 6px;
            font-size: 8px;
            color: #374151;
          }
          #tax-bifurcation-print-area .print-summary span {
            font-weight: 600;
          }

          #tax-bifurcation-print-area > div {
            border-radius: 0 !important;
            overflow: visible !important;
            border: none !important;
          }

          #tax-bifurcation-print-area [style*="overflow"] {
            overflow: visible !important;
          }

          table {
            width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            font-size: 7px !important;
          }

          th, td {
            border: 0.5px solid #aaa !important;
            padding: 2px 3px !important;
            white-space: nowrap !important;
          }

          /* Supplier col allow wrap */
          td:nth-child(2), th:nth-child(2) {
            white-space: normal !important;
            max-width: 120px !important;
            word-break: break-word !important;
          }

          th {
            background: #e8edf5 !important;
            color: #111 !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
          }

          tr:nth-child(even) td { background: #f8f9fc !important; }
          tfoot tr td, tr[data-total] td {
            background: #fff3e0 !important;
            font-weight: bold !important;
          }

          .no-print { display: none !important; }
        }

        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isLight ? "none" : "invert(1)"};
        }
        @keyframes spin { to { transform: rotate(360deg); } }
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
                ? `Item-Wise GST Report — ${companyName}`
                : "Item-Wise Tax Bifurcation Report"}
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

          {searched && rows.length > 0 && (
            <div
              className={`flex items-center gap-2 flex-1 min-w-[200px] rounded-lg border px-3 py-[9px] ${t.input}`}
            >
              <FiSearch size={13} className="flex-shrink-0 opacity-40" />
              <input
                type="text"
                placeholder="Supplier, GSTIN, purchased no, bill no…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full bg-transparent text-[13px] outline-none"
              />
              {searchText && (
                <button
                  onClick={() => setSearchText("")}
                  className="opacity-40 hover:opacity-70 transition-opacity"
                >
                  <FiX size={12} />
                </button>
              )}
            </div>
          )}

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

        {searched && filteredRows.length > 0 && (
          <div
            className={`flex items-center gap-2 px-3 py-2.5 border-t ${t.filterBottom}`}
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
                  · ₹{fmt(totals.total_amount, 2)}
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
          <FiAlertCircle className="flex-shrink-0" /> {error}
        </div>
      )}

      {/* ── Totals Summary Bar (screen only) ─────────────────────────────── */}
      {searched && totals && filteredRows.length > 0 && (
        <div
          className="no-print"
          style={{
            background: t.cardBg,
            border: `1px solid ${t.borderClr}`,
            borderBottom: "none",
            borderRadius: "12px 12px 0 0",
            padding: "16px 20px",
            display: "flex",
            flexWrap: "wrap",
            gap: 0,
          }}
        >
          {summaryItems.map((item, i, arr) => (
            <div
              key={i}
              style={{
                paddingRight: 24,
                marginRight: 24,
                marginBottom: 4,
                borderRight:
                  i < arr.length - 1 ? `1px solid ${t.borderClr}` : "none",
              }}
            >
              <div style={{ fontSize: 11, marginBottom: 2, color: t.txt3Raw }}>
                {item.label}
              </div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: item.big ? 16 : 14,
                  color: item.color,
                }}
              >
                ₹{item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Table (print target) ─────────────────────────────────────────── */}
      {searched && (
        <div
          id="tax-bifurcation-print-area"
          style={{
            background: t.cardBg,
            border: `1px solid ${t.borderClr}`,
            borderRadius:
              totals && filteredRows.length > 0 ? "0 0 12px 12px" : "12px",
            overflow: "hidden",
          }}
        >
          {/* ── Print-only header (hidden on screen) ── */}
          <div className="print-header" style={{ display: "none" }}>
            <h1>Item-Wise Tax Bifurcation Report — {companyName}</h1>
            <p>
              Period: {toDisplay(fromDate)} to {toDisplay(toDate)}
              &nbsp;&nbsp;|&nbsp;&nbsp;
              {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
              {totals
                ? `\u00a0\u00a0|\u00a0\u00a0Grand Total: ₹${fmt(totals.total_amount, 2)}`
                : ""}
              &nbsp;&nbsp;|&nbsp;&nbsp; Printed on{" "}
              {new Date().toLocaleDateString("en-IN")}
            </p>
          </div>

          {/* ── Print-only summary strip ── */}
          {totals && (
            <div className="print-summary" style={{ display: "none" }}>
              <div>
                Taxable: <span>{fmt(totals.taxable_amount)}</span>
              </div>
              <div>
                CGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmt(totals.cgst_amount)}
                </span>
              </div>
              <div>
                SGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmt(totals.sgst_amount)}
                </span>
              </div>
              <div>
                IGST:{" "}
                <span style={{ color: "#2563eb" }}>
                  {fmt(totals.igst_amount)}
                </span>
              </div>
              <div>
                Total Tax:{" "}
                <span style={{ color: "#d97706" }}>
                  {fmt(totals.total_tax)}
                </span>
              </div>
              <div>
                Grand Total:{" "}
                <span style={{ color: "#3b82f6" }}>
                  ₹{fmt(totals.total_amount)}
                </span>
              </div>
            </div>
          )}

          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: 900 + activeTaxRates.length * 140,
                fontSize: "12px",
              }}
            >
              {/* ── THEAD — two rows ──────────────────────────────────── */}
              <thead>
                <tr
                  style={{
                    background: t.theadBg,
                    borderBottom: `1px solid ${t.theadBdClr}`,
                  }}
                >
                  <th rowSpan={2} style={thStyle("center", 36, t.txt3Raw)}>
                    #
                  </th>
                  <th rowSpan={2} style={thStyle("left", 160, t.txt3Raw)}>
                    Supplier
                  </th>
                  <th rowSpan={2} style={thStyle("left", 140, t.txt3Raw)}>
                    GSTIN
                  </th>
                  <th rowSpan={2} style={thStyle("center", 88, t.txt3Raw)}>
                    Purchased Date
                  </th>
                  <th rowSpan={2} style={thStyle("left", 130, t.txt3Raw)}>
                    Purchased Number
                  </th>
                  <th rowSpan={2} style={thStyle("left", 90, t.txt3Raw)}>
                    Bill Number
                  </th>
                  <th rowSpan={2} style={thStyle("right", 90, t.txt3Raw)}>
                    Invoice Amt
                  </th>

                  {activeTaxRates.map((tr, ci) => {
                    const color =
                      COLOR_PALETTE[ci % COLOR_PALETTE.length][
                        isLight ? "light" : "dark"
                      ];
                    return (
                      <th
                        key={tr.rate}
                        colSpan={2}
                        style={{
                          textAlign: "center",
                          padding: "6px 8px",
                          fontSize: "10px",
                          fontWeight: 700,
                          color,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          borderLeft: `1px solid ${t.theadBdClr}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {tr.rate}% Tax
                      </th>
                    );
                  })}

                  <th rowSpan={2} style={thStyle("right", 80, t.cgstClr)}>
                    CGST
                  </th>
                  <th rowSpan={2} style={thStyle("right", 80, t.cgstClr)}>
                    SGST
                  </th>
                  <th rowSpan={2} style={thStyle("right", 80, t.igstClr)}>
                    IGST
                  </th>
                </tr>

                <tr
                  style={{
                    background: t.thead2,
                    borderBottom: `1px solid ${t.theadBdClr}`,
                  }}
                >
                  {activeTaxRates.map((tr, ci) => {
                    const color =
                      COLOR_PALETTE[ci % COLOR_PALETTE.length][
                        isLight ? "light" : "dark"
                      ];
                    return (
                      <React.Fragment key={tr.rate}>
                        <th style={subThStyle(color)}>Value</th>
                        <th style={subThStyle(color)}>Tax</th>
                      </React.Fragment>
                    );
                  })}
                </tr>
              </thead>

              {/* ── TBODY ─────────────────────────────────────────────── */}
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={totalCols}
                      style={{ textAlign: "center", padding: "60px 0" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            border: "2px solid #3b82f6",
                            borderTopColor: "transparent",
                            animation: "spin 0.7s linear infinite",
                          }}
                        />
                        <span style={{ color: t.txt3Raw, fontSize: 12 }}>
                          Loading records…
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={totalCols}
                      style={{ textAlign: "center", padding: "60px 0" }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 13, color: t.txt3Raw }}>
                          No records found
                        </span>
                        <span style={{ fontSize: 11, color: t.txt3Raw }}>
                          Try a different date range.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <>
                    {filteredRows.map((r, i) => (
                      <tr
                        key={i}
                        style={{
                          borderBottom: `1px solid ${t.rowBdClr}`,
                          transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.background = t.hoverBg)
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.background = "transparent")
                        }
                      >
                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "center",
                            color: t.txt3Raw,
                            fontSize: 11,
                          }}
                        >
                          {i + 1}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            color: t.txt1Raw,
                            fontWeight: 500,
                          }}
                        >
                          <div
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              maxWidth: 160,
                            }}
                          >
                            {r.supplier_name || "—"}
                          </div>
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            color: t.monoClr,
                            fontSize: 11,
                            fontFamily: "monospace",
                          }}
                        >
                          {r.gstin_number || "—"}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "center",
                            color: t.txt2Raw,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {toDisplay(r.invoice_date) || "—"}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            color: t.purchNoClr,
                            fontSize: 11,
                            fontFamily: "monospace",
                          }}
                        >
                          {r.transaction_number || "—"}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            color: t.monoClr,
                            fontSize: 11,
                          }}
                        >
                          {r.invoice_no || "—"}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "right",
                            color: t.invoiceClr,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {fmt(r.invoice_amount)}
                        </td>

                        {activeTaxRates.map((tr, ci) => {
                          const color =
                            COLOR_PALETTE[ci % COLOR_PALETTE.length][
                              isLight ? "light" : "dark"
                            ];
                          return (
                            <React.Fragment key={tr.rate}>
                              <td
                                style={{
                                  padding: "7px 8px",
                                  textAlign: "right",
                                  color,
                                  fontSize: 12,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {fmt(r[tr.valKey])}
                              </td>
                              <td
                                style={{
                                  padding: "7px 8px",
                                  textAlign: "right",
                                  color,
                                  fontSize: 12,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {fmt(r[tr.taxKey])}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "right",
                            color: t.cgstClr,
                            fontSize: 12,
                          }}
                        >
                          {fmt(r.cgst_amount)}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "right",
                            color: t.cgstClr,
                            fontSize: 12,
                          }}
                        >
                          {fmt(r.sgst_amount)}
                        </td>
                        <td
                          style={{
                            padding: "7px 8px",
                            textAlign: "right",
                            color: t.igstClr,
                            fontSize: 12,
                          }}
                        >
                          {fmt(r.igst_amount)}
                        </td>
                      </tr>
                    ))}

                    {/* Grand Total Row */}
                    {totals && (
                      <tr
                        data-total="1"
                        style={{
                          background: t.totalRowBg,
                          borderTop: `2px solid ${t.totalRowBd}`,
                        }}
                      >
                        <td />
                        <td
                          colSpan={5}
                          style={{
                            padding: "9px 8px",
                            color: t.txt1Raw,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          Grand Total — {filteredRows.length} record
                          {filteredRows.length !== 1 ? "s" : ""}
                        </td>
                        <td
                          style={{
                            padding: "9px 8px",
                            textAlign: "right",
                            color: t.txt1Raw,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          {fmt(totals.invoice_amount)}
                        </td>

                        {activeTaxRates.map((tr, ci) => {
                          const color =
                            COLOR_PALETTE[ci % COLOR_PALETTE.length][
                              isLight ? "light" : "dark"
                            ];
                          return (
                            <React.Fragment key={tr.rate}>
                              <td
                                style={{
                                  padding: "9px 8px",
                                  textAlign: "right",
                                  color,
                                  fontWeight: 700,
                                }}
                              >
                                {fmt(totals[tr.valKey])}
                              </td>
                              <td
                                style={{
                                  padding: "9px 8px",
                                  textAlign: "right",
                                  color,
                                  fontWeight: 700,
                                }}
                              >
                                {fmt(totals[tr.taxKey])}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td
                          style={{
                            padding: "9px 8px",
                            textAlign: "right",
                            color: t.cgstClr,
                            fontWeight: 700,
                          }}
                        >
                          {fmt(totals.cgst_amount)}
                        </td>
                        <td
                          style={{
                            padding: "9px 8px",
                            textAlign: "right",
                            color: t.cgstClr,
                            fontWeight: 700,
                          }}
                        >
                          {fmt(totals.sgst_amount)}
                        </td>
                        <td
                          style={{
                            padding: "9px 8px",
                            textAlign: "right",
                            color: t.igstClr,
                            fontWeight: 700,
                          }}
                        >
                          {fmt(totals.igst_amount)}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── th style helpers ──────────────────────────────────────────────────────────
function thStyle(align, minW, color) {
  return {
    minWidth: minW,
    textAlign: align,
    padding: "8px 8px",
    fontSize: "10px",
    fontWeight: 600,
    color,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    whiteSpace: "nowrap",
    verticalAlign: "middle",
  };
}

function subThStyle(color) {
  return {
    textAlign: "right",
    padding: "5px 8px",
    fontSize: "10px",
    fontWeight: 600,
    color,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    whiteSpace: "nowrap",
  };
}
