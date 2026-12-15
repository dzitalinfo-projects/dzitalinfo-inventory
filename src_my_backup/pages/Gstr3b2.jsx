import React, { useState, useRef, useCallback } from "react";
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

// Wrap a CSV cell value in quotes and escape internal quotes
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function Gstr3b2({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,   setFromDate]   = useState("");
  const [toDate,     setToDate]     = useState("");
  const [gstFilter,  setGstFilter]  = useState("ALL");          // ALL | ONLY_GSTIN | WITHOUT_GSTIN
  const [rows,       setRows]       = useState([]);
  const [totals,     setTotals]     = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [searched,   setSearched]   = useState(false);
  const tableRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

  // Fetch Sales-by-Tax data from API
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
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_salesbytax`,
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

  const handlePrint = () => window.print();

  // Export visible rows to CSV
  const handleCsvExport = () => {
    if (!rows.length) return;

    const headers = ["#", "Taxable", "Tax(%)", "CGST", "SGST", "Total Amount"];

    const lines = rows.map((r, i) =>
      [
        i + 1,
        r.taxable_value,
        r.tax_rate,
        r.cgst_amount,
        r.sgst_amount,
        r.total_amount,
      ].join(",")
    );

    // Totals row
    if (totals) {
      lines.push(
        [
          "",
          totals.taxable_value,
          "",
          totals.cgst_amount,
          totals.sgst_amount,
          totals.total_amount,
        ].join(",")
      );
    }

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `Sales_By_Tax_${fromDate}_to_${toDate}_${gstFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Dropdown label map
  const filterLabel = {
    ALL:             "ALL",
    ONLY_GSTIN:      "ONLY GSTIN",
    WITHOUT_GSTIN:   "WITHOUT GSTIN",
  };

  return (
    <div style={{ background: "#0a0f14", minHeight: "100vh", color: "#fff", padding: "24px" }}>

      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 11px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; }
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
          {isPublic ? ` SALES BY TAX — ${companyName}` : "Sales By Tax Report"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${filterLabel[gstFilter]}`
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
                minWidth: "150px",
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

          {/* CSV and Print buttons — shown after results load */}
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

        {/* Record count info */}
        {searched && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", marginBottom: 0 }}>
            {rows.length > 0
              ? `Showing ${rows.length} tax slab${rows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${filterLabel[gstFilter]}`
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

      {/* Totals summary bar */}
      {searched && totals && rows.length > 0 && (
        <div
          style={{
            display: "flex", flexWrap: "wrap",
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderBottom: "none",
            borderRadius: "8px 8px 0 0",
            padding: "14px 20px",
            gap: "0",
          }}
        >
          {[
            { label: "Taxable",     value: fmt(totals.taxable_value), color: "#fff"    },
            { label: "CGST",        value: fmt(totals.cgst_amount),   color: "#34d399" },
            { label: "SGST",        value: fmt(totals.sgst_amount),   color: "#34d399" },
            { label: "Total Tax",   value: fmt(totals.total_tax),     color: "#facc15" },
            { label: "Grand Total", value: fmt(totals.total_amount),  color: "#fff", big: true },
          ].map((item, i, arr) => (
            <div
              key={i}
              style={{
                paddingRight: "24px",
                marginRight: "24px",
                borderRight: i < arr.length - 1 ? "1px solid #1e293b" : "none",
                marginBottom: "4px",
              }}
            >
              <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>{item.label}</div>
              <div style={{
                fontSize: item.big ? "16px" : "14px",
                fontWeight: 700,
                color: item.color,
              }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Data table */}
      {searched && rows.length > 0 && (
        <div
          ref={tableRef}
          style={{
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderRadius: totals ? "0 0 8px 8px" : "8px",
            overflow: "hidden",
          }}
        >
          {/* Report heading inside table card */}
          <div style={{
            padding: "12px 20px",
            borderBottom: "1px solid #1e293b",
            textAlign: "center",
          }}>
            <p style={{
              margin: 0,
              fontSize: "13px",
              fontWeight: 700,
              color: "#ef4444",
              letterSpacing: "0.02em",
            }}>
              SALES BY TAX OF {companyName} FROM {toDisplay(fromDate)} TO {toDisplay(toDate)}
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "600px",
              fontSize: "13px",
            }}>

              {/* Table header */}
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {[
                    { label: "#",            align: "center", w: 50  },
                    { label: "Taxable",      align: "right",  w: 180 },
                    { label: "Tax(%)",       align: "center", w: 100 },
                    { label: "CGST",         align: "right",  w: 150 },
                    { label: "SGST",         align: "right",  w: 150 },
                    { label: "Total Amount", align: "right",  w: 160 },
                  ].map((col, i) => (
                    <th
                      key={i}
                      style={{
                        width: col.w, minWidth: col.w,
                        textAlign: col.align,
                        padding: "10px 16px",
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
                    {/* Row number */}
                    <td style={{ padding: "10px 16px", textAlign: "center", color: "#64748b" }}>
                      {i + 1}
                    </td>

                    {/* Taxable */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#e2e8f0" }}>
                      {fmt(r.taxable_value)}
                    </td>

                    {/* Tax rate badge */}
                    <td style={{ padding: "10px 16px", textAlign: "center" }}>
                      <span style={{
                        padding: "2px 8px",
                        background: "#1e293b",
                        borderRadius: "4px",
                        fontSize: "12px",
                        color: "#94a3b8",
                        fontWeight: 600,
                      }}>
                        {r.tax_rate}
                      </span>
                    </td>

                    {/* CGST */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#34d399" }}>
                      {fmt(r.cgst_amount)}
                    </td>

                    {/* SGST */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#34d399" }}>
                      {fmt(r.sgst_amount)}
                    </td>

                    {/* Total Amount */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(r.total_amount)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Table footer — grand totals row */}
              {totals && (
                <tfoot>
                  <tr style={{ background: "#0f2542", borderTop: "2px solid #1e3a5f" }}>
                    {/* Blank # cell */}
                    <td style={{ padding: "10px 16px" }} />

                    {/* Taxable total */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(totals.taxable_value)}
                    </td>

                    {/* Tax% — blank in totals row */}
                    <td style={{ padding: "10px 16px" }} />

                    {/* CGST total */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>
                      {fmt(totals.cgst_amount)}
                    </td>

                    {/* SGST total */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>
                      {fmt(totals.sgst_amount)}
                    </td>

                    {/* Grand total */}
                    <td style={{ padding: "10px 16px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "14px" }}>
                      {fmt(totals.total_amount)}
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
          <p style={{ fontSize: "16px", margin: 0 }}>No sales records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range or filter.</p>
        </div>
      )}

    </div>
  );
}