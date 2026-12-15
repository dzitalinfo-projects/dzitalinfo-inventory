import React, { useState, useRef, useCallback, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiDownload, FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

// Format number to fixed decimal places
const fmt = (v, d = 3) => Number(v || 0).toFixed(d);

// Convert YYYY-MM-DD to DD-MM-YYYY for display
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

// Get today's date in YYYY-MM-DD format
const todayISO = () => new Date().toISOString().slice(0, 10);

// One year ago in YYYY-MM-DD format
const oneYearAgoISO = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
};

// Wrap a CSV cell value in quotes and escape internal quotes
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function BuyerToCustomerSales({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,       setFromDate]       = useState("");
  const [toDate,         setToDate]         = useState("");
  const [taxFilter,      setTaxFilter]      = useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");
  const [customerFilter, setCustomerFilter] = useState("All");

  const [rows,     setRows]     = useState([]);
  const [totals,   setTotals]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [searched, setSearched] = useState(false);

  // Dropdown option lists — populated on mount
  const [taxOptions,      setTaxOptions]      = useState([]);
  const [supplierOptions, setSupplierOptions] = useState([]);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [optionsLoading,  setOptionsLoading]  = useState(true);

  const tableRef    = useRef(null);
  const companyName = "VIZAG ANIMAL PHARMACY";

  // ── Load dropdown options once on mount ──────────────────────────────
  // Uses the existing get_buyertocustomersales API with a 1-year window
  // and all filters = All to collect every distinct tax / supplier / customer
  useEffect(() => {
    const loadOptions = async () => {
      setOptionsLoading(true);
      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_buyertocustomersales`,
          {
            params: {
              from_date:       oneYearAgoISO(),
              to_date:         todayISO(),
              tax_filter:      "All",
              supplier_filter: "All",
              customer_filter: "All",
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          }
        );

        if (res.data.status === "success") {
          const data = res.data.data || [];

          // Distinct taxes — sorted numerically, 0 shown as EXEMPTED
          const taxSet = [...new Set(data.map((r) => r.tax))]
            .filter((t) => t !== null && t !== undefined)
            .sort((a, b) => Number(a) - Number(b));
          setTaxOptions(taxSet);

          // Distinct suppliers — sorted alphabetically
          const supplierSet = [...new Set(data.map((r) => r.supplier_name).filter(Boolean))].sort();
          setSupplierOptions(supplierSet);

          // Distinct customers (route) — sorted alphabetically
          const customerSet = [...new Set(data.map((r) => r.route).filter(Boolean))].sort();
          setCustomerOptions(customerSet);
        }
      } catch (err) {
        console.error("Failed to load dropdown options:", err);
      } finally {
        setOptionsLoading(false);
      }
    };

    loadOptions();
  }, [isPublic]);

  // ── Fetch report data on Search click ────────────────────────────────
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

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_buyertocustomersales`,
          {
            params: {
              from_date:       fromDate,
              to_date:         toDate,
              tax_filter:      taxFilter,
              supplier_filter: supplierFilter,
              customer_filter: customerFilter,
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          }
        );

        if (res.data.status === "success") {
          setRows(res.data.data || []);
          setTotals(res.data.totals || null);
          setSearched(true);
        } else {
          setError(res.data.message || "Failed to fetch report.");
        }
      } catch (err) {
        if (err.response?.status === 401) {
          setError("Access denied. Invalid credentials.");
        } else if (err.response?.status === 429) {
          setError("Too many requests. Please wait a moment.");
        } else if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else {
          setError("Network error. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    },
    [fromDate, toDate, taxFilter, supplierFilter, customerFilter, isPublic]
  );

  const handlePrint = () => window.print();

  // Export to CSV
  const handleCsvExport = () => {
    if (!rows.length) return;

    const headers = ["Sno.", "Invoice", "TIN (GSTIN)", "Sale Date", "Customer", "Tax", "Sales Total Amount"];
    const lines = rows.map((r, i) =>
      [
        i + 1,
        csvCell(r.invoice_no),
        csvCell(r.gstin_number),
        csvCell(r.invoice_date),
        csvCell(r.customer_name),
        r.tax,
        r.sales_total,
      ].join(",")
    );

    if (totals) {
      lines.push(["", "Total", "", "", "", "", totals.sales_total].join(","));
    }

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `BuyerToCustomer_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Select styles reused
  const selectStyle = {
    padding: "7px 12px",
    background: "#0a0f14",
    border: "1px solid #334155",
    borderRadius: "6px",
    color: "#fff",
    fontSize: "13px",
    outline: "none",
    cursor: optionsLoading ? "wait" : "pointer",
    minWidth: "160px",
    opacity: optionsLoading ? 0.6 : 1,
  };

  return (
    <div style={{ background: "#0a0f14", minHeight: "100vh", color: "#fff", padding: "24px" }}>

      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 11px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; padding: 4px 8px !important; }
        }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
        select option { background: #0d1520; color: #fff; }
      `}</style>

      {/* Page title */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{
          fontSize: "20px", fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", gap: "8px", margin: 0,
        }}>
          <span style={{ color: "#3b82f6" }}>📊</span>
          {isPublic ? ` BUYER TO CUSTOMER TRANSACTIONS — ${companyName}` : "Buyer To Customer Transactions"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
            : "Select filters and click Search"}
        </p>
      </div>

      {/* Filter bar */}
      <div
        className="no-print"
        style={{
          background: "#0d1520",
          border: "1px solid #1e293b",
          borderRadius: "8px",
          padding: "16px",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "12px" }}>

          {/* From date */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              max={toDate || todayISO()}
              style={{
                colorScheme: "dark",
                padding: "7px 12px",
                background: "#0a0f14",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "13px",
                outline: "none",
              }}
            />
          </div>

          {/* To date */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              min={fromDate}
              max={todayISO()}
              style={{
                colorScheme: "dark",
                padding: "7px 12px",
                background: "#0a0f14",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "13px",
                outline: "none",
              }}
            />
          </div>

          {/* Tax filter */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              Tax *{optionsLoading && <span style={{ marginLeft: "4px", color: "#475569" }}>(loading...)</span>}
            </label>
            <select
              value={taxFilter}
              onChange={(e) => setTaxFilter(e.target.value)}
              disabled={optionsLoading}
              style={selectStyle}
            >
              <option value="All">All</option>
              {taxOptions.map((t) => (
                <option key={t} value={String(t)}>
                  {Number(t) === 0 ? "EXEMPTED" : `${t}%`}
                </option>
              ))}
            </select>
          </div>

          {/* Supplier filter */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              Supplier *{optionsLoading && <span style={{ marginLeft: "4px", color: "#475569" }}>(loading...)</span>}
            </label>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              disabled={optionsLoading}
              style={selectStyle}
            >
              <option value="All">All</option>
              {supplierOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Customer / Route filter */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              Customer *{optionsLoading && <span style={{ marginLeft: "4px", color: "#475569" }}>(loading...)</span>}
            </label>
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              disabled={optionsLoading}
              style={selectStyle}
            >
              <option value="All">All</option>
              {customerOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Search button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              display: "flex", alignItems: "center", gap: "6px",
              padding: "8px 20px",
              background: loading ? "#334155" : "#2563eb",
              border: "none", borderRadius: "6px",
              color: "#fff", fontSize: "13px", fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            <FiSearch size={13} />
            {loading ? "Loading..." : "Search"}
          </button>

          {/* CSV and Print */}
          {searched && rows.length > 0 && (
            <>
              <button
                onClick={handleCsvExport}
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  padding: "8px 16px",
                  background: "#15803d",
                  border: "none", borderRadius: "6px",
                  color: "#fff", fontSize: "13px", fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                <FiDownload size={13} /> CSV
              </button>
              <button
                onClick={handlePrint}
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  padding: "8px 16px",
                  background: "#b91c1c",
                  border: "none", borderRadius: "6px",
                  color: "#fff", fontSize: "13px", fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                <FiPrinter size={13} /> Print
              </button>
            </>
          )}
        </div>

        {/* Record count */}
        {searched && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", marginBottom: 0 }}>
            {rows.length > 0
              ? `Showing ${rows.length} record${rows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
              : "No records found for the selected filters."}
          </p>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div
          className="no-print"
          style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: "12px 16px",
            background: "rgba(127,29,29,0.3)",
            border: "1px solid #7f1d1d",
            borderRadius: "8px",
            color: "#fca5a5", fontSize: "13px",
            marginBottom: "16px",
          }}
        >
          <FiAlertCircle /> {error}
        </div>
      )}

      {/* Data table */}
      {searched && rows.length > 0 && (
        <div
          ref={tableRef}
          style={{
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* Report headings */}
          <div style={{ padding: "14px 20px", borderBottom: "1px solid #1e293b", textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#22c55e" }}>
              Buyer To Customer Transactions
            </p>
            <p style={{ margin: "6px 0 2px", fontSize: "13px", fontWeight: 700, color: "#fff" }}>
              COMPANY WISE SALE REPORT FROM {fromDate} TO {toDate}
            </p>
            <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>
              OF {supplierFilter === "All" ? "all" : supplierFilter}
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "750px",
              fontSize: "13px",
            }}>

              {/* Table header */}
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {[
                    { label: "Sno.",              align: "center", w: 50  },
                    { label: "Invoice",            align: "left",   w: 130 },
                    { label: "TIN (GSTIN)",        align: "left",   w: 160 },
                    { label: "Sale Date",          align: "center", w: 110 },
                    { label: "Customer",           align: "left",   w: 280 },
                    { label: "Tax",                align: "center", w: 60  },
                    { label: "Sales Total Amount", align: "right",  w: 140 },
                  ].map((col, i) => (
                    <th
                      key={i}
                      style={{
                        width: col.w, minWidth: col.w,
                        textAlign: col.align,
                        padding: "10px 14px",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#94a3b8",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Table rows */}
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: "1px solid #1a2535", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(30,58,96,0.3)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "9px 14px", textAlign: "center", color: "#64748b" }}>
                      {i + 1}
                    </td>
                    <td style={{ padding: "9px 14px", color: "#60a5fa", fontWeight: 500 }}>
                      {r.invoice_no || "—"}
                    </td>
                    <td style={{ padding: "9px 14px", color: "#94a3b8", fontSize: "12px", fontFamily: "monospace" }}>
                      {r.gstin_number || ""}
                    </td>
                    <td style={{ padding: "9px 14px", textAlign: "center", color: "#e2e8f0" }}>
                      {r.invoice_date}
                    </td>
                    <td style={{ padding: "9px 14px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "280px" }}>
                        {r.customer_name || "—"}
                      </div>
                    </td>
                    <td style={{ padding: "9px 14px", textAlign: "center" }}>
                      <span style={{
                        padding: "2px 7px",
                        background: "#1e293b",
                        borderRadius: "4px",
                        fontSize: "11px",
                        color: "#facc15",
                        fontWeight: 600,
                      }}>
                        {r.tax}
                      </span>
                    </td>
                    <td style={{ padding: "9px 14px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(r.sales_total)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Footer totals row */}
              {totals && (
                <tfoot>
                  <tr style={{ background: "#0f2542", borderTop: "2px solid #1e3a5f" }}>
                    <td colSpan={6} style={{ padding: "10px 14px", color: "#94a3b8", fontSize: "12px", fontWeight: 600 }}>
                      Total — {rows.length} record{rows.length !== 1 ? "s" : ""}
                    </td>
                    <td style={{ padding: "10px 14px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "14px" }}>
                      {fmt(totals.sales_total)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Empty state */}
      {searched && rows.length === 0 && !loading && !error && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#475569" }}>
          <p style={{ fontSize: "16px", margin: 0 }}>No records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try different filters or a wider date range.</p>
        </div>
      )}

    </div>
  );
}