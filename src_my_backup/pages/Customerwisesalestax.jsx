import React, { useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiDownload, FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

// Format number to fixed decimal places — show raw number (no ₹)
const fmt = (v, d = 3) => Number(v || 0).toFixed(d);

// Convert YYYY-MM-DD to DD-MM-YYYY for display
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

// Get today's date in YYYY-MM-DD format
const todayISO = () => new Date().toISOString().slice(0, 10);

// Wrap a CSV cell value in quotes and escape internal quotes
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function CustomerWiseSalesTax({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,  setFromDate]  = useState("");
  const [toDate,    setToDate]    = useState("");
  const [gstFilter, setGstFilter] = useState("ALL");   // ALL | ONLY_GSTIN | WITHOUT_GSTIN
  const [rows,      setRows]      = useState([]);
  const [totals,    setTotals]    = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [searched,  setSearched]  = useState(false);
  const [searchText,setSearchText]= useState("");
  const tableRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

  // Fetch customer-wise sales tax data from API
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
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_customerwisesalestax`,
          {
            params: {
              from_date:  fromDate,
              to_date:    toDate,
              gst_filter: gstFilter,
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
    [fromDate, toDate, gstFilter, isPublic]
  );

  // Filter rows by customer name or GSTIN
  const filteredRows = rows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (r.customer_name || "").toLowerCase().includes(q) ||
      (r.gstin_number  || "").toLowerCase().includes(q)
    );
  });

  const handlePrint = () => window.print();

  // Export to CSV
  const handleCsvExport = () => {
    if (!filteredRows.length) return;

    const headers = [
      "Customer", "GSTIN", "Bills", "Taxable Value",
      "0% Sales", "0% Tax",
      "5% Sales", "5% Tax",
      "12% Sales", "12% Tax",
      "14.5% Sales", "14.5% Tax",
      "18% Sales", "18% Tax",
      "28% Sales", "28% Tax",
      "Others", "Net Sale",
    ];

    const lines = filteredRows.map((r) =>
      [
        csvCell(r.customer_name),
        csvCell(r.gstin_number),
        r.bill_count,
        r.taxable_value,
        r.val_0,   r.tax_0,
        r.val_5,   r.tax_5,
        r.val_12,  r.tax_12,
        r.val_145, r.tax_145,
        r.val_18,  r.tax_18,
        r.val_28,  r.tax_28,
        r.others,
        r.net_sale,
      ].join(",")
    );

    // Totals row
    if (totals) {
      lines.push([
        csvCell("Total"),
        "",
        totals.bill_count,
        totals.taxable_value,
        totals.val_0,   totals.tax_0,
        totals.val_5,   totals.tax_5,
        totals.val_12,  totals.tax_12,
        totals.val_145, totals.tax_145,
        totals.val_18,  totals.tax_18,
        totals.val_28,  totals.tax_28,
        totals.others,
        totals.net_sale,
      ].join(","));
    }

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `CustomerWiseSalesTax_${fromDate}_to_${toDate}_${gstFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Table column definitions — matches screenshot exactly
  const columns = [
    { label: "Customer",      align: "left",   w: 180 },
    { label: "GSTIN",         align: "left",   w: 140 },
    { label: "Bills",         align: "center", w: 50  },
    { label: "Taxable Value", align: "right",  w: 100 },
    { label: "0% Sales",      align: "right",  w: 80  },
    { label: "0% Tax",        align: "right",  w: 70  },
    { label: "5% Sales",      align: "right",  w: 80  },
    { label: "5% Tax",        align: "right",  w: 70  },
    { label: "12% Sales",     align: "right",  w: 80  },
    { label: "12% Tax",       align: "right",  w: 70  },
    { label: "14.5% Sales",   align: "right",  w: 90  },
    { label: "14.5% Tax",     align: "right",  w: 80  },
    { label: "18% Sales",     align: "right",  w: 80  },
    { label: "18% Tax",       align: "right",  w: 70  },
    { label: "28% Sales",     align: "right",  w: 80  },
    { label: "28% Tax",       align: "right",  w: 70  },
    { label: "Others",        align: "right",  w: 70  },
    { label: "Net Sale",      align: "right",  w: 90  },
  ];

  return (
    <div style={{ background: "#0a0f14", minHeight: "100vh", color: "#fff", padding: "24px" }}>

      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 10px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; padding: 4px 6px !important; }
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
          {isPublic ? ` CUSTOMER-WISE SALES TAX — ${companyName}` : "Customer Wise Sales Tax"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${gstFilter.replace("_", " ")}`
            : "Select a date range and filter, then click Search"}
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
              From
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
              To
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

          {/* GST Filter dropdown — ALL / ONLY GSTIN / WITHOUT GSTIN */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              Filter
            </label>
            <select
              value={gstFilter}
              onChange={(e) => setGstFilter(e.target.value)}
              style={{
                padding: "7px 12px",
                background: "#0a0f14",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "13px",
                outline: "none",
                cursor: "pointer",
                minWidth: "160px",
              }}
            >
              <option value="ALL">ALL</option>
              <option value="ONLY_GSTIN">ONLY GSTIN</option>
              <option value="WITHOUT_GSTIN">WITHOUT GSTIN</option>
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

          {/* CSV and Print — shown after results load */}
          {searched && filteredRows.length > 0 && (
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

          {/* Inline search box */}
          {searched && rows.length > 0 && (
            <div style={{ flex: 1, minWidth: "200px" }}>
              <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
                Search
              </label>
              <input
                type="text"
                placeholder="Customer, GSTIN..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "7px 12px",
                  background: "#0a0f14",
                  border: "1px solid #334155",
                  borderRadius: "6px",
                  color: "#fff", fontSize: "13px", outline: "none",
                }}
              />
            </div>
          )}
        </div>

        {/* Record count */}
        {searched && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", marginBottom: 0 }}>
            {filteredRows.length > 0
              ? `Showing ${filteredRows.length} customer${filteredRows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${gstFilter.replace(/_/g, " ")}`
              : "No records found for the selected range."}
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
      {searched && filteredRows.length > 0 && (
        <div
          ref={tableRef}
          style={{
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* Report heading */}
          <div style={{
            padding: "12px 20px",
            borderBottom: "1px solid #1e293b",
            textAlign: "center",
          }}>
            <p style={{
              margin: 0, fontSize: "13px", fontWeight: 700,
              color: "#ef4444", letterSpacing: "0.02em",
            }}>
              CUSTOMER-WISE TAX OF {companyName} FROM {toDisplay(fromDate)} TO {toDisplay(toDate)}
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "1400px",
              fontSize: "12px",
            }}>

              {/* Table header */}
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {columns.map((col, i) => (
                    <th
                      key={i}
                      style={{
                        width: col.w, minWidth: col.w,
                        textAlign: col.align,
                        padding: "9px 10px",
                        fontSize: "10px",
                        fontWeight: 600,
                        color: "#94a3b8",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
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
                {filteredRows.map((r, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: "1px solid #1a2535", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(30,58,96,0.3)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* Customer */}
                    <td style={{ padding: "8px 10px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "180px" }}>
                        {r.customer_name || "—"}
                      </div>
                    </td>

                    {/* GSTIN */}
                    <td style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.gstin_number || ""}
                    </td>

                    {/* Bills */}
                    <td style={{ padding: "8px 10px", textAlign: "center", color: "#e2e8f0" }}>
                      {r.bill_count}
                    </td>

                    {/* Taxable Value */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#e2e8f0" }}>
                      {fmt(r.taxable_value)}
                    </td>

                    {/* 0% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#94a3b8" }}>
                      {fmt(r.val_0)}
                    </td>
                    {/* 0% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#94a3b8" }}>
                      {fmt(r.tax_0)}
                    </td>

                    {/* 5% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#34d399" }}>
                      {fmt(r.val_5)}
                    </td>
                    {/* 5% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#34d399" }}>
                      {fmt(r.tax_5)}
                    </td>

                    {/* 12% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#60a5fa" }}>
                      {fmt(r.val_12)}
                    </td>
                    {/* 12% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#60a5fa" }}>
                      {fmt(r.tax_12)}
                    </td>

                    {/* 14.5% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#a78bfa" }}>
                      {fmt(r.val_145)}
                    </td>
                    {/* 14.5% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#a78bfa" }}>
                      {fmt(r.tax_145)}
                    </td>

                    {/* 18% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#facc15" }}>
                      {fmt(r.val_18)}
                    </td>
                    {/* 18% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#facc15" }}>
                      {fmt(r.tax_18)}
                    </td>

                    {/* 28% Sales */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#f87171" }}>
                      {fmt(r.val_28)}
                    </td>
                    {/* 28% Tax */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#f87171" }}>
                      {fmt(r.tax_28)}
                    </td>

                    {/* Others */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#94a3b8" }}>
                      {fmt(r.others)}
                    </td>

                    {/* Net Sale */}
                    <td style={{ padding: "8px 10px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(r.net_sale)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Footer — totals row */}
              {totals && (
                <tfoot>
                  <tr style={{ background: "#0f2542", borderTop: "2px solid #1e3a5f" }}>
                    {/* Label spans Customer + GSTIN */}
                    <td style={{ padding: "9px 10px", color: "#94a3b8", fontSize: "11px", fontWeight: 600 }}>
                      Total
                    </td>
                    <td style={{ padding: "9px 10px" }} />

                    {/* Bills total */}
                    <td style={{ padding: "9px 10px", textAlign: "center", color: "#fff", fontWeight: 700 }}>
                      {totals.bill_count}
                    </td>

                    {/* Taxable Value */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(totals.taxable_value)}
                    </td>

                    {/* 0% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#94a3b8", fontWeight: 700 }}>
                      {fmt(totals.val_0)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#94a3b8", fontWeight: 700 }}>
                      {fmt(totals.tax_0)}
                    </td>

                    {/* 5% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>
                      {fmt(totals.val_5)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>
                      {fmt(totals.tax_5)}
                    </td>

                    {/* 12% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>
                      {fmt(totals.val_12)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>
                      {fmt(totals.tax_12)}
                    </td>

                    {/* 14.5% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#a78bfa", fontWeight: 700 }}>
                      {fmt(totals.val_145)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#a78bfa", fontWeight: 700 }}>
                      {fmt(totals.tax_145)}
                    </td>

                    {/* 18% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>
                      {fmt(totals.val_18)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>
                      {fmt(totals.tax_18)}
                    </td>

                    {/* 28% Sales / Tax */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#f87171", fontWeight: 700 }}>
                      {fmt(totals.val_28)}
                    </td>
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#f87171", fontWeight: 700 }}>
                      {fmt(totals.tax_28)}
                    </td>

                    {/* Others */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#94a3b8", fontWeight: 700 }}>
                      {fmt(totals.others)}
                    </td>

                    {/* Net Sale */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "13px" }}>
                      {fmt(totals.net_sale)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Empty state */}
      {searched && filteredRows.length === 0 && !loading && !error && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#475569" }}>
          <p style={{ fontSize: "16px", margin: 0 }}>No records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range or filter.</p>
        </div>
      )}

    </div>
  );
}