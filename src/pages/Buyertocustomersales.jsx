import React, { useState, useCallback, useEffect } from "react";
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

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (v, d = 3) => Number(v || 0).toFixed(d);
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};
const todayISO = () => new Date().toISOString().slice(0, 10);
const oneYearAgo = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
};
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// ─── Component ────────────────────────────────────────────────────────────────
export default function BuyerToCustomerSales({ mode = "internal" }) {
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
      ? "bg-[#f0f2f8] border-[#dde2ef] text-[#111827]"
      : "bg-[#0d1320] border-[#1e2638] text-[#e8edf5]",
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
  const [taxFilter, setTaxFilter] = useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");
  const [customerFilter, setCustomerFilter] = useState("All");

  const [allRows, setAllRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [companyName, setCompanyName] = useState("");

  const [taxOptions, setTaxOptions] = useState([]);
  const [supplierOptions, setSupplierOptions] = useState([]);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);

  const ITEMS_PER_PAGE = 50;
  const [currentPage, setCurrentPage] = useState(1);

  // ── Load dropdown options on mount ───────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setOptionsLoading(true);
      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_buyertocustomersales`,
          {
            params: {
              from_date: oneYearAgo(),
              to_date: todayISO(),
              tax_filter: "All",
              supplier_filter: "All",
              customer_filter: "All",
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          },
        );
        if (res.data.status === "success") {
          if (res.data.company_name) setCompanyName(res.data.company_name);

          if (res.data.tax_options?.length) setTaxOptions(res.data.tax_options);
          if (res.data.supplier_options?.length)
            setSupplierOptions(res.data.supplier_options);
          if (res.data.customer_options?.length)
            setCustomerOptions(res.data.customer_options);

          if (!res.data.tax_options && res.data.data?.length) {
            const data = res.data.data;
            setTaxOptions(
              [...new Set(data.map((r) => r.tax))]
                .filter((v) => v !== null)
                .sort((a, b) => Number(a) - Number(b)),
            );
            setSupplierOptions(
              [
                ...new Set(data.map((r) => r.supplier_name).filter(Boolean)),
              ].sort(),
            );
            setCustomerOptions(
              [
                ...new Set(data.map((r) => r.customer_name).filter(Boolean)),
              ].sort(),
            );
          }
        }
      } catch (e) {
        console.error("Options load failed:", e);
      } finally {
        setOptionsLoading(false);
      }
    };
    load();
  }, [isPublic]);

  useEffect(() => {
    setCurrentPage(1);
  }, [allRows, searchText]);

  // ── Fetch report on Search ────────────────────────────────────────────────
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
      setTotals(null);
      setSearchText("");

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_buyertocustomersales`,
          {
            params: {
              from_date: fromDate,
              to_date: toDate,
              tax_filter: taxFilter,
              supplier_filter: supplierFilter,
              customer_filter: customerFilter,
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          },
        );
        if (res.data.status === "success") {
          const data = res.data.data || [];
          setAllRows(data);
          setTotals(res.data.totals || null);
          if (res.data.company_name) setCompanyName(res.data.company_name);

          if (res.data.tax_options) setTaxOptions(res.data.tax_options);
          if (res.data.supplier_options)
            setSupplierOptions(res.data.supplier_options);
          if (res.data.customer_options)
            setCustomerOptions(res.data.customer_options);

          setSearched(true);
        } else {
          setError(res.data.message || "Failed to fetch report.");
        }
      } catch (err) {
        if (err.response?.status === 401)
          setError("Access denied. Invalid credentials.");
        else if (err.response?.status === 429)
          setError("Too many requests. Please wait.");
        else if (err.response?.data?.message)
          setError(err.response.data.message);
        else setError("Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [fromDate, toDate, taxFilter, supplierFilter, customerFilter, isPublic],
  );

  // ── Client-side text search ───────────────────────────────────────────────
  const filteredRows = searchText.trim()
    ? allRows.filter((r) => {
        const q = searchText.toLowerCase();
        return (
          (r.invoice_no || "").toLowerCase().includes(q) ||
          (r.gstin_number || "").toLowerCase().includes(q) ||
          (r.customer_name || "").toLowerCase().includes(q) ||
          (r.supplier_name || "").toLowerCase().includes(q)
        );
      })
    : allRows;

  const displayTotals = searchText.trim()
    ? filteredRows.length > 0
      ? {
          sales_total: filteredRows.reduce(
            (s, r) => s + Number(r.sales_total || 0),
            0,
          ),
        }
      : null
    : totals;

  // ── Pagination ────────────────────────────────────────────────────────────
  const totalPages = Math.ceil(filteredRows.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentRows = filteredRows.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleCsvExport = () => {
    if (!filteredRows.length) return;
    const headers = [
      "Sno.",
      "Invoice",
      "TIN (GSTIN)",
      "Sale Date",
      "Customer",
      "Tax",
      "Sales Total",
    ];
    const lines = filteredRows.map((r, i) =>
      [
        i + 1,
        csvCell(r.invoice_no),
        csvCell(r.gstin_number),
        csvCell(r.invoice_date),
        csvCell(r.customer_name),
        r.tax,
        r.sales_total,
      ].join(","),
    );
    if (displayTotals)
      lines.push(
        ["", "Total", "", "", "", "", fmt(displayTotals.sales_total)].join(","),
      );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `BuyerToCustomer_${fromDate}_to_${toDate}.csv`,
    });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // ── Reusable select style ─────────────────────────────────────────────────
  const selectCls = `rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors cursor-pointer ${t.input} ${optionsLoading ? "opacity-50 cursor-wait" : ""}`;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen p-6 ${t.page}`}>
      {/* Print styles */}
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm 6mm; }
          body * { visibility: hidden !important; }
          #btc-print-area, #btc-print-area * { visibility: visible !important; }
          #btc-print-area { position: absolute !important; top:0; left:0; width:100%; overflow:visible !important; }
          #btc-print-area > div { border-radius:0 !important; overflow:visible !important; border:none !important; }
          #btc-print-area .overflow-x-auto { overflow:visible !important; }
          .print-header { display:block !important; text-align:center; margin-bottom:8px; border-bottom:1.5px solid #1a2235; padding-bottom:6px; }
          .print-header h1 { font-size:13px; font-weight:800; letter-spacing:.04em; color:#111827; text-transform:uppercase; margin:0 0 2px 0; }
          .print-header p  { font-size:9px; color:#6b7280; margin:0; }
          table { width:100% !important; border-collapse:collapse !important; font-size:8px !important; }
          th,td { border:.5px solid #aaa !important; padding:3px 5px !important; white-space:nowrap !important; }
          th { background:#e8edf5 !important; color:#111 !important; }
          tr:nth-child(even) td { background:#f8f9fc !important; }
          tfoot tr td { background:#fff3e0 !important; font-weight:bold !important; }
          .no-print { display:none !important; }
        }
        input[type="date"]::-webkit-calendar-picker-indicator { filter:${isLight ? "none" : "invert(1)"}; }
        select option { background:${isLight ? "#fff" : "#0d1520"}; color:${isLight ? "#111" : "#fff"}; }
      `}</style>

      {/* ── Page Header ────────────────────────────────────────────────── */}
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
                ? `Buyer To Customer Transactions — ${companyName}`
                : "Buyer To Customer Transactions"}
            </h1>
            {searched && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${t.badge}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-blue-500" : "bg-blue-400"}`}
                />
                {supplierFilter === "All" ? "All Suppliers" : supplierFilter}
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
              "Select filters and click Search"
            )}
          </p>
        </div>
      </div>

      {/* ── Filter Card ────────────────────────────────────────────────── */}
      <div
        className={`rounded-xl border mb-4 overflow-hidden no-print ${t.filterCard}`}
      >
        <div className="flex items-center gap-2 flex-wrap p-3">
          {/* From */}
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

          {/* To */}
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

          {/* Tax filter */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              Tax{" "}
              {optionsLoading && <span className="opacity-40">(loading…)</span>}
            </span>
            <select
              value={taxFilter}
              onChange={(e) => setTaxFilter(e.target.value)}
              disabled={optionsLoading}
              style={{ colorScheme: isLight ? "light" : "dark" }}
              className={`${selectCls} min-w-[130px]`}
            >
              <option value="All">All Tax</option>
              {taxOptions.map((tx) => (
                <option key={tx} value={String(tx)}>
                  {Number(tx) === 0 ? "EXEMPTED (0%)" : `${tx}%`}
                </option>
              ))}
            </select>
          </div>

          {/* Supplier filter */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              Supplier{" "}
              {optionsLoading && <span className="opacity-40">(loading…)</span>}
            </span>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              disabled={optionsLoading}
              style={{ colorScheme: isLight ? "light" : "dark" }}
              className={`${selectCls} min-w-[170px] max-w-[230px]`}
            >
              <option value="All">All Suppliers</option>
              {supplierOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Customer filter */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              Customer{" "}
              {optionsLoading && <span className="opacity-40">(loading…)</span>}
            </span>
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              disabled={optionsLoading}
              style={{ colorScheme: isLight ? "light" : "dark" }}
              className={`${selectCls} min-w-[170px] max-w-[230px]`}
            >
              <option value="All">All Customers</option>
              {customerOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Search text */}
          {searched && allRows.length > 0 && (
            <div
              className={`flex items-center gap-2 flex-1 min-w-[180px] rounded-lg border px-3 py-[9px] ${t.input}`}
            >
              <FiSearch size={13} className="flex-shrink-0 opacity-40" />
              <input
                type="text"
                placeholder="Invoice, customer, supplier, GSTIN…"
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
            className={`flex items-center gap-2 px-4 py-[9px] rounded-lg text-[13px] font-semibold transition flex-shrink-0 ${loading ? "opacity-50 cursor-not-allowed bg-blue-600 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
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
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 no-print"
            >
              <FiPrinter size={11} /> Print
            </button>
            <span className={`ml-auto text-[11px] ${t.txt3}`}>
              {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
              {displayTotals && (
                <span className="ml-2 font-bold" style={{ color: "#3b82f6" }}>
                  · ₹{fmt(displayTotals.sales_total, 2)}
                </span>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-[13px] mb-4 no-print ${t.errorBox}`}
        >
          <FiAlertCircle className="flex-shrink-0" /> {error}
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────────────── */}
      {searched && (
        <div
          id="btc-print-area"
          className={`rounded-xl border overflow-hidden ${t.card}`}
        >
          {/* Print-only header */}
          <div className="print-header" style={{ display: "none" }}>
            <h1>Buyer To Customer Transactions — {companyName}</h1>
            <p>
              Period: {toDisplay(fromDate)} to {toDisplay(toDate)}
              &nbsp;|&nbsp; Supplier:{" "}
              {supplierFilter === "All" ? "All" : supplierFilter}
              &nbsp;|&nbsp; Customer:{" "}
              {customerFilter === "All" ? "All" : customerFilter}
              &nbsp;|&nbsp; Tax:{" "}
              {taxFilter === "All"
                ? "All"
                : taxFilter === "0"
                  ? "EXEMPTED"
                  : `${taxFilter}%`}
              &nbsp;|&nbsp; Printed on {new Date().toLocaleDateString("en-IN")}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table
              className="w-full text-[11.5px]"
              style={{ minWidth: 760, borderCollapse: "collapse" }}
            >
              <thead className={`${t.thead} border-b ${t.theadBorder}`}>
                <tr>
                  {[
                    { label: "#", align: "center", minW: 36 },
                    { label: "INVOICE", align: "left", minW: 110 },
                    { label: "TIN (GSTIN)", align: "left", minW: 145 },
                    { label: "SALE DATE", align: "center", minW: 90 },
                    { label: "CUSTOMER", align: "left", minW: 180 },
                    { label: "TAX", align: "center", minW: 65 },
                    { label: "SALES TOTAL (₹)", align: "right", minW: 130 },
                  ].map((col, i) => (
                    <th
                      key={i}
                      style={{ minWidth: col.minW }}
                      className={`py-3 px-3 text-[10px] font-semibold uppercase tracking-wide text-${col.align} ${t.txt3}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-3">
                        <div
                          className="animate-spin rounded-full h-8 w-8 border-2"
                          style={{
                            borderColor: "#3b82f6",
                            borderTopColor: "transparent",
                          }}
                        />
                        <span className={`text-[12px] ${t.txt3}`}>
                          Loading records…
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <HiOutlineDocumentReport
                          className={`text-4xl ${t.txt3}`}
                        />
                        <p className={`text-[13px] ${t.txt3}`}>
                          No records found for the selected filters.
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

                        {/* Invoice */}
                        <td
                          className="py-2.5 px-3 font-mono text-[11px]"
                          style={{ color: "#3b82f6" }}
                        >
                          {r.invoice_no || "—"}
                        </td>

                        {/* GSTIN */}
                        <td
                          className={`py-2.5 px-3 font-mono text-[10px] ${t.txt2}`}
                        >
                          {r.gstin_number || ""}
                        </td>

                        {/* Date */}
                        <td className={`py-2.5 px-3 text-center ${t.txt2}`}>
                          {toDisplay(r.invoice_date)}
                        </td>

                        {/* Customer name */}
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>
                          <div className="overflow-hidden text-ellipsis whitespace-nowrap max-w-[180px]">
                            {r.customer_name || "—"}
                          </div>
                        </td>

                        {/* Tax badge */}
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className="px-2 py-0.5 rounded text-[11px] font-semibold"
                            style={{
                              background: isLight
                                ? "rgba(250,204,21,0.15)"
                                : "rgba(30,41,59,0.8)",
                              color: isLight ? "#92400e" : "#facc15",
                            }}
                          >
                            {Number(r.tax) === 0 ? "EX" : `${r.tax}%`}
                          </span>
                        </td>

                        {/* Sales total */}
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}
                        >
                          {fmt(r.sales_total)}
                        </td>
                      </tr>
                    ))}

                    {/* Grand total row */}
                    {displayTotals && (
                      <tr className={t.totalRow}>
                        <td />
                        <td
                          colSpan={5}
                          className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                        >
                          Grand Total — {filteredRows.length} record
                          {filteredRows.length !== 1 ? "s" : ""}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[13px] font-bold"
                          style={{ color: "#3b82f6" }}
                        >
                          {fmt(displayTotals.sales_total)}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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
                  {Math.min(startIndex + ITEMS_PER_PAGE, filteredRows.length)}
                </span>
                {" of "}
                <span className="font-semibold" style={{ color: "#3b82f6" }}>
                  {filteredRows.length}
                </span>{" "}
                records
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
