import React, { useState, useRef, useCallback, useEffect } from "react";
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
  const valKeys = Object.keys(rows[0]).filter((k) => /^val_/.test(k));
  return valKeys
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
export default function BillNumberWiseSales({ mode = "internal" }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const isPublic = mode === "public";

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
    pgBtn: isLight
      ? "bg-white border-[#dde2ef] text-[#374151] hover:bg-[#f0f2f8]"
      : "bg-[#111620] border-[#1e2638] text-[#8a95a8] hover:bg-[#161c28]",
    pagination: isLight
      ? "bg-[#f8f9fc] border-[#e4e8f0]"
      : "bg-[#0e1320] border-[#1e2638]",
    errorBox: isLight
      ? "bg-red-50 border-red-200 text-red-700"
      : "bg-red-950/30 border-red-800/40 text-red-400",
    badge: isLight
      ? "bg-blue-50 text-blue-700 border border-blue-200"
      : "bg-blue-900/30 text-blue-400 border border-blue-700/40",
  };

  // ── State ─────────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [gstFilter, setGstFilter] = useState("ALL");
  const [customerFilter, setCustomerFilter] = useState("All");
  const [customerList, setCustomerList] = useState([]);
  const [rows, setRows] = useState([]);
  const [allRows, setAllRows] = useState([]);
  const [rateKeyMap, setRateKeyMap] = useState({});
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [companyName, setCompanyName] = useState(""); // ← NEW

  const activeTaxRates = buildTaxRates(rateKeyMap, allRows);

  const fixedColsBefore = [
    "#",
    "DATE",
    "INVOICE",
    "CUSTOMER",
    "GSTIN",
    "TAXABLE AMT",
  ];
  const fixedColsAfter = ["CGST", "SGST", "IGST", "TOTAL"];
  const totalCols =
    fixedColsBefore.length + activeTaxRates.length * 2 + fixedColsAfter.length;

  // ── Re-filter on customer/search change ──────────────────────────────────
  useEffect(() => {
    let filtered = allRows;

    if (customerFilter !== "All") {
      filtered = filtered.filter((r) => r.customer_name === customerFilter);
    }

    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.customer_name || "").toLowerCase().includes(q) ||
          (r.gstin_number || "").toLowerCase().includes(q) ||
          (r.invoice_no || "").toLowerCase().includes(q),
      );
    }

    if (filtered.length > 0) {
      const initAcc = { taxable_value: 0, cgst: 0, sgst: 0, igst: 0, total: 0 };
      if (filtered[0]) {
        Object.keys(filtered[0]).forEach((k) => {
          if (/^(val_|tax_)/.test(k)) initAcc[k] = 0;
        });
      }
      const sum = filtered.reduce((acc, r) => {
        acc.taxable_value += Number(r.taxable_value) || 0;
        acc.cgst += Number(r.cgst) || 0;
        acc.sgst += Number(r.sgst) || 0;
        acc.igst += Number(r.igst) || 0;
        acc.total += Number(r.total) || 0;
        Object.keys(initAcc).forEach((k) => {
          if (/^(val_|tax_)/.test(k)) acc[k] += Number(r[k]) || 0;
        });
        return acc;
      }, initAcc);
      setTotals(sum);
    } else {
      setTotals(null);
    }

    setRows(filtered);
  }, [allRows, customerFilter, searchText]);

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
      setAllRows([]);
      setRows([]);
      setTotals(null);
      setRateKeyMap({});
      setCustomerFilter("All");
      setSearchText("");
      setCustomerList([]);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_billwisesalestax`,
          {
            params: {
              from_date: fromDate,
              to_date: toDate,
              gst_filter: gstFilter,
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          },
        );

        if (res.data.status === "success") {
          const data = res.data.data || [];
          setAllRows(data);
          setRateKeyMap(res.data.rate_key_map || {});
          if (res.data.company_name) setCompanyName(res.data.company_name); // ← NEW
          const uniqueCustomers = [
            ...new Set(data.map((r) => r.customer_name).filter(Boolean)),
          ].sort();
          setCustomerList(uniqueCustomers);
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
    [fromDate, toDate, gstFilter, isPublic],
  );

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleCsvExport = () => {
    if (!rows.length) return;

    const taxHeaders = activeTaxRates.flatMap((tr) => [
      `${tr.rate}% value`,
      `${tr.rate}% tax`,
    ]);
    const headers = [
      "Date",
      "Invoice",
      "Customer",
      "GSTIN",
      "Taxable Amount",
      ...taxHeaders,
      "CGST",
      "SGST",
      "IGST",
      "TOTAL",
    ];

    const lines = rows.map((r) =>
      [
        csvCell(toDisplay(r.invoice_date)),
        csvCell(r.invoice_no),
        csvCell(r.customer_name),
        csvCell(r.gstin_number),
        r.taxable_value,
        ...activeTaxRates.flatMap((tr) => [r[tr.valKey], r[tr.taxKey]]),
        r.cgst,
        r.sgst,
        r.igst,
        r.total,
      ].join(","),
    );

    if (totals) {
      lines.push(
        [
          csvCell("Total"),
          "",
          "",
          "",
          totals.taxable_value,
          ...activeTaxRates.flatMap((tr) => [
            totals[tr.valKey],
            totals[tr.taxKey],
          ]),
          totals.cgst,
          totals.sgst,
          totals.igst,
          totals.total,
        ].join(","),
      );
    }

    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BillWiseSalesTax_${fromDate}_to_${toDate}_${gstFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Pagination ────────────────────────────────────────────────────────────
  const itemsPerPage = 50;
  const [currentPage, setCurrentPage] = useState(1);
  useEffect(() => {
    setCurrentPage(1);
  }, [rows]);

  const totalPages = Math.ceil(rows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRows = rows.slice(startIndex, startIndex + itemsPerPage);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen p-6 ${t.page}`}>
      {/* ── Print styles ─────────────────────────────────────────────────── */}
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm 6mm; }

          body * { visibility: hidden !important; }
          #bill-print-area, #bill-print-area * { visibility: visible !important; }

          #bill-print-area {
            position: absolute !important;
            top: 0; left: 0;
            width: 100%;
            overflow: visible !important;
          }

          #bill-print-area > div {
            border-radius: 0 !important;
            overflow: visible !important;
            border: none !important;
          }

          #bill-print-area .overflow-x-auto {
            overflow: visible !important;
          }

          .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 8px;
            border-bottom: 1.5px solid #1a2235;
            padding-bottom: 6px;
          }
          .print-header h1 {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.04em;
            color: #111827;
            text-transform: uppercase;
            margin: 0 0 2px 0;
          }
          .print-header p {
            font-size: 9px;
            color: #6b7280;
            margin: 0;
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

          td:nth-child(4), th:nth-child(4) {
            white-space: normal !important;
            max-width: 120px !important;
            word-break: break-word !important;
          }

          th { background: #e8edf5 !important; color: #111 !important; }
          tr:nth-child(even) td { background: #f8f9fc !important; }
          tfoot tr td { background: #fff3e0 !important; font-weight: bold !important; }

          .no-print { display: none !important; }
        }

        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isLight ? "none" : "invert(1)"};
        }
      `}</style>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-5 no-print">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isLight ? "bg-blue-100" : "bg-blue-900/40"}`}
        >
          <HiOutlineDocumentReport
            className={`text-xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
              {isPublic
                ? `Bill-Wise Sales Tax — ${companyName}`
                : "Bill Wise Sales Tax"}
            </h1>
            {searched && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${t.badge}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-blue-500" : "bg-blue-400"}`}
                />
                {gstFilter.replace(/_/g, " ")}
              </span>
            )}
          </div>
          <p className={`text-[12px] ${t.txt3}`}>
            {searched && fromDate && toDate ? (
              <>
                {toDisplay(fromDate)} – {toDisplay(toDate)}
                {rows.length > 0 && (
                  <span
                    className="ml-2 font-semibold"
                    style={{ color: "#3b82f6" }}
                  >
                    · {rows.length} bills
                  </span>
                )}
              </>
            ) : (
              "Select a date range and filter, then click Search"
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

          {/* GST Filter */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              GST
            </span>
            <select
              value={gstFilter}
              onChange={(e) => setGstFilter(e.target.value)}
              style={{ colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors cursor-pointer min-w-[150px] ${t.input}`}
            >
              <option value="ALL">ALL</option>
              <option value="ONLY_GSTIN">ONLY GSTIN</option>
              <option value="WITHOUT_GSTIN">WITHOUT GSTIN</option>
            </select>
          </div>

          {/* Customer Filter */}
          {searched && customerList.length > 0 && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span
                className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
              >
                Customer
              </span>
              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                style={{ colorScheme: isLight ? "light" : "dark" }}
                className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors cursor-pointer min-w-[180px] max-w-[260px] ${t.input}`}
              >
                <option value="All">All customers</option>
                {customerList.map((c, i) => (
                  <option key={i} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Inline text search */}
          {searched && allRows.length > 0 && (
            <div
              className={`flex items-center gap-2 flex-1 min-w-[180px] rounded-lg border px-3 py-[9px] ${t.input}`}
            >
              <FiSearch size={13} className="flex-shrink-0 opacity-40" />
              <input
                type="text"
                placeholder="Invoice, customer, GSTIN…"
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
        {searched && rows.length > 0 && (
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
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 no-print"
            >
              <FiPrinter size={11} /> Print
            </button>
            <span className={`ml-auto text-[11px] ${t.txt3}`}>
              {rows.length} bill{rows.length !== 1 ? "s" : ""}
              {totals && (
                <span className="ml-2 font-bold" style={{ color: "#3b82f6" }}>
                  · ₹{fmt(totals.total, 2)}
                </span>
              )}
            </span>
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

      {/* ── Table (print target) ─────────────────────────────────────────── */}
      {searched && (
        <div
          id="bill-print-area"
          className={`rounded-xl border overflow-hidden ${t.card}`}
        >
          {/* ── Print-only header ─────────────────────────────────────────── */}
          <div className="print-header" style={{ display: "none" }}>
            <h1>Bill Wise Sales Tax — {companyName}</h1>
            <p>
              Period: {toDisplay(fromDate)} to {toDisplay(toDate)}
              &nbsp;&nbsp;|&nbsp;&nbsp; Filter: {gstFilter.replace(/_/g, " ")}
              {customerFilter !== "All" && (
                <>&nbsp;&nbsp;|&nbsp;&nbsp; Customer: {customerFilter}</>
              )}
              &nbsp;&nbsp;|&nbsp;&nbsp; Printed on{" "}
              {new Date().toLocaleDateString("en-IN")}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table
              className="w-full text-[11.5px]"
              style={{
                minWidth: 900 + activeTaxRates.length * 145,
                borderCollapse: "collapse",
              }}
            >
              {/* ── THEAD ─────────────────────────────────────────────── */}
              <thead className={`${t.thead} border-b ${t.theadBorder}`}>
                <tr>
                  {[
                    "#",
                    "DATE",
                    "INVOICE",
                    "CUSTOMER",
                    "GSTIN",
                    "TAXABLE AMT",
                  ].map((col, i) => (
                    <th
                      key={col}
                      className={`py-3 px-3 text-[10px] font-semibold uppercase tracking-wide ${t.txt3} ${
                        i === 0
                          ? "text-center w-10"
                          : i <= 1
                            ? "text-center"
                            : i >= 4
                              ? "text-right"
                              : "text-left"
                      }`}
                      style={{
                        minWidth:
                          i === 0
                            ? 36
                            : i === 1
                              ? 80
                              : i === 2
                                ? 100
                                : i === 3
                                  ? 160
                                  : i === 4
                                    ? 140
                                    : 110,
                      }}
                    >
                      {col}
                    </th>
                  ))}

                  {activeTaxRates.map((tr, ci) => {
                    const color =
                      COLOR_PALETTE[ci % COLOR_PALETTE.length][
                        isLight ? "light" : "dark"
                      ];
                    return (
                      <React.Fragment key={tr.rate}>
                        <th
                          className="py-3 px-3 text-right text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap"
                          style={{ color, minWidth: 80 }}
                        >
                          {tr.rate}% val
                        </th>
                        <th
                          className="py-3 px-3 text-right text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap"
                          style={{ color, minWidth: 70 }}
                        >
                          {tr.rate}% tax
                        </th>
                      </React.Fragment>
                    );
                  })}

                  {["CGST", "SGST", "IGST", "TOTAL"].map((col) => (
                    <th
                      key={col}
                      className={`py-3 px-3 text-right text-[10px] font-semibold uppercase tracking-wide ${t.txt3}`}
                      style={{ minWidth: col === "TOTAL" ? 90 : 75 }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>

              {/* ── TBODY ─────────────────────────────────────────────── */}
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={totalCols} className="text-center py-16">
                      <div className="flex flex-col items-center gap-3">
                        <div
                          className="animate-spin rounded-full h-8 w-8 border-2"
                          style={{
                            borderColor: "#3b82f6",
                            borderTopColor: "transparent",
                          }}
                        />
                        <span className={`text-[12px] ${t.txt3}`}>
                          Loading bills…
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={totalCols} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <HiOutlineDocumentReport
                          className={`text-4xl ${t.txt3}`}
                        />
                        <p className={`text-[13px] ${t.txt3}`}>
                          No bills found for the selected filters.
                        </p>
                        <p className={`text-[11px] ${t.txt3}`}>
                          Try a different date range or filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <>
                    {currentRows.map((r, i) => (
                      <tr
                        key={i}
                        className={`border-b transition-colors ${t.rowBorder} ${t.rowHover}`}
                      >
                        <td
                          className={`py-2.5 px-3 text-center font-medium ${t.txt3}`}
                        >
                          {startIndex + i + 1}
                        </td>
                        <td className={`py-2.5 px-3 text-center ${t.txt2}`}>
                          {toDisplay(r.invoice_date)}
                        </td>
                        <td
                          className="py-2.5 px-3 font-mono text-[11px]"
                          style={{ color: "#3b82f6" }}
                        >
                          {r.invoice_no || "—"}
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>
                          <div className="overflow-hidden text-ellipsis whitespace-nowrap max-w-[160px]">
                            {r.customer_name || "—"}
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[10px] ${t.txt2}`}
                        >
                          {r.gstin_number || ""}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${t.txt1}`}>
                          {fmt(r.taxable_value)}
                        </td>

                        {activeTaxRates.map((tr, ci) => {
                          const color =
                            COLOR_PALETTE[ci % COLOR_PALETTE.length][
                              isLight ? "light" : "dark"
                            ];
                          return (
                            <React.Fragment key={tr.rate}>
                              <td
                                className="py-2.5 px-3 text-right"
                                style={{ color }}
                              >
                                {fmt(r[tr.valKey])}
                              </td>
                              <td
                                className="py-2.5 px-3 text-right"
                                style={{ color }}
                              >
                                {fmt(r[tr.taxKey])}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td
                          className="py-2.5 px-3 text-right"
                          style={{ color: isLight ? "#059669" : "#34d399" }}
                        >
                          {fmt(r.cgst)}
                        </td>
                        <td
                          className="py-2.5 px-3 text-right"
                          style={{ color: isLight ? "#059669" : "#34d399" }}
                        >
                          {fmt(r.sgst)}
                        </td>
                        <td
                          className="py-2.5 px-3 text-right"
                          style={{ color: isLight ? "#2563eb" : "#60a5fa" }}
                        >
                          {fmt(r.igst)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}
                        >
                          {fmt(r.total)}
                        </td>
                      </tr>
                    ))}

                    {/* ── Grand Total Row ──────────────────────────────── */}
                    {totals && (
                      <tr className={t.totalRow}>
                        <td />
                        <td
                          colSpan={4}
                          className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                        >
                          Grand Total — {rows.length} bill
                          {rows.length !== 1 ? "s" : ""}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          {fmt(totals.taxable_value)}
                        </td>

                        {activeTaxRates.map((tr, ci) => {
                          const color =
                            COLOR_PALETTE[ci % COLOR_PALETTE.length][
                              isLight ? "light" : "dark"
                            ];
                          return (
                            <React.Fragment key={tr.rate}>
                              <td
                                className="py-3 px-3 text-right text-[12px] font-bold"
                                style={{ color }}
                              >
                                {fmt(totals[tr.valKey])}
                              </td>
                              <td
                                className="py-3 px-3 text-right text-[12px] font-bold"
                                style={{ color }}
                              >
                                {fmt(totals[tr.taxKey])}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: isLight ? "#059669" : "#34d399" }}
                        >
                          {fmt(totals.cgst)}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: isLight ? "#059669" : "#34d399" }}
                        >
                          {fmt(totals.sgst)}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: isLight ? "#2563eb" : "#60a5fa" }}
                        >
                          {fmt(totals.igst)}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: "#3b82f6" }}
                        >
                          {fmt(totals.total)}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ───────────────────────────────────────────────── */}
          {totalPages > 1 && (
            <div
              className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t no-print ${t.pagination}`}
            >
              <p className={`text-[12px] ${t.txt3}`}>
                Showing{" "}
                <span className="font-semibold" style={{ color: "#3b82f6" }}>
                  {startIndex + 1}
                </span>
                {" – "}
                <span className="font-semibold" style={{ color: "#3b82f6" }}>
                  {Math.min(startIndex + itemsPerPage, rows.length)}
                </span>
                {" of "}
                <span className="font-semibold" style={{ color: "#3b82f6" }}>
                  {rows.length}
                </span>
                {" bills"}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
                >
                  ← Prev
                </button>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  const page =
                    totalPages <= 7
                      ? i + 1
                      : currentPage <= 4
                        ? i + 1
                        : currentPage >= totalPages - 3
                          ? totalPages - 6 + i
                          : currentPage - 3 + i;
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded-lg text-[12px] font-medium transition border ${t.pgBtn}`}
                      style={
                        currentPage === page
                          ? {
                              background: "#3b82f6",
                              color: "#fff",
                              borderColor: "#3b82f6",
                            }
                          : {}
                      }
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
