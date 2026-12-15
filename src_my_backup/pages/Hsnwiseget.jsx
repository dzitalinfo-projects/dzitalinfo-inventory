import React, { useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiDownload, FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

const fmt = (v, d = 3) => Number(v || 0).toFixed(d);
const fmtR = (v, d = 3) => `₹${fmt(v, d)}`;
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};
const todayISO = () => new Date().toISOString().slice(0, 10);
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function HsnWiseGet({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,   setFromDate]   = useState("");
  const [toDate,     setToDate]     = useState("");
  const [gstFilter,  setGstFilter]  = useState("ALL");          // ← NEW
  const [rows,       setRows]       = useState([]);
  const [totals,     setTotals]     = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [searched,   setSearched]   = useState(false);
  const [searchText, setSearchText] = useState("");
  const tableRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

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

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_hsnwise`,
          {
            params: {
              from_date:  fromDate,
              to_date:    toDate,
              type:       "sale",
              gst_filter: gstFilter,               // ← NEW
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
    [fromDate, toDate, gstFilter, isPublic]   // ← gstFilter added
  );

  const filteredRows = rows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (r.hsn_code    || "").toLowerCase().includes(q) ||
      (r.description || "").toLowerCase().includes(q) ||
      (r.uqc         || "").toLowerCase().includes(q)
    );
  });

  const handlePrint = () => window.print();

  const handleCsvExport = () => {
    if (!filteredRows.length) return;

    const headers = [
      "#", "HSN", "Description", "UQC",
      "Total Qty", "Total Value", "Taxable Value",
      "Tax(%)", "Tax Value", "IGST", "CGST", "SGST", "CESS",
    ];

    const lines = filteredRows.map((r, i) =>
      [
        i + 1,
        csvCell(r.hsn_code),
        csvCell(r.description),
        csvCell(r.uqc),
        r.total_qty,
        r.total_value,
        r.taxable_value,
        r.tax_rate,
        r.tax_value,
        r.igst_amount,
        r.cgst_amount,
        r.sgst_amount,
        r.cess_amount ?? 0,
      ].join(",")
    );

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `HSN_Wise_Report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Shared select style ───────────────────────────────────────────────
  const selectStyle = {
    colorScheme: "dark",
    padding: "7px 12px",
    background: "#0a0f14",
    border: "1px solid #334155",
    borderRadius: "6px",
    color: "#fff",
    fontSize: "13px",
    outline: "none",
    cursor: "pointer",
  };

  return (
    <div style={{ background: "#0a0f14", minHeight: "100vh", color: "#fff", padding: "24px" }}>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 11px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; }
        }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
      `}</style>

      {/* Page title */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{
          fontSize: "20px", fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", gap: "8px", margin: 0,
        }}>
          <span style={{ color: "#3b82f6" }}>📊</span>
          {isPublic ? ` HSN CODE REPORT — ${companyName}` : "HSN Wise GST Report"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
            : "Select a date range and click Search"}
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

          {/* GST Filter dropdown ← NEW */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              GST Filter
            </label>
            <select
              value={gstFilter}
              onChange={(e) => setGstFilter(e.target.value)}
              style={selectStyle}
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

          {/* CSV and Print buttons */}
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
                placeholder="HSN code, description, UQC..."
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

        {/* Record count info */}
        {searched && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", marginBottom: 0 }}>
            {filteredRows.length > 0
              ? `Showing ${filteredRows.length} record${filteredRows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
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
      {searched && totals && filteredRows.length > 0 && (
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
            { label: "Total Value",   value: fmtR(totals.total_value),   color: "#fff"    },
            { label: "Taxable",       value: fmtR(totals.taxable_value),  color: "#fff"    },
            { label: "CGST",          value: fmtR(totals.cgst_amount),    color: "#34d399" },
            { label: "SGST",          value: fmtR(totals.sgst_amount),    color: "#34d399" },
            { label: "IGST",          value: fmtR(totals.igst_amount),    color: "#60a5fa" },
            { label: "Total Tax",     value: fmtR(totals.total_tax),      color: "#facc15" },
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
              <div style={{ fontSize: "14px", fontWeight: 700, color: item.color }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Data table */}
      {searched && filteredRows.length > 0 && (
        <div
          ref={tableRef}
          style={{
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderRadius: totals ? "0 0 8px 8px" : "8px",
            overflow: "hidden",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "980px",
              fontSize: "13px",
            }}>
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {[
                    { label: "#",             align: "center", w: 40  },
                    { label: "HSN",           align: "left",   w: 100 },
                    { label: "Description",   align: "left",   w: 220 },
                    { label: "UQC",           align: "center", w: 110 },
                    { label: "Total Qty",     align: "right",  w: 80  },
                    { label: "Total Value",   align: "right",  w: 100 },
                    { label: "Taxable Value", align: "right",  w: 105 },
                    { label: "Tax(%)",        align: "center", w: 60  },
                    { label: "Tax Value",     align: "right",  w: 90  },
                    { label: "IGST",          align: "right",  w: 80  },
                    { label: "CGST",          align: "right",  w: 80  },
                    { label: "SGST",          align: "right",  w: 80  },
                    { label: "CESS",          align: "right",  w: 70  },
                  ].map((col, i) => (
                    <th
                      key={i}
                      style={{
                        width: col.w, minWidth: col.w,
                        textAlign: col.align,
                        padding: "10px 12px",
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

              <tbody>
                {filteredRows.map((r, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: "1px solid #1a2535", transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(30,58,96,0.3)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "9px 12px", textAlign: "center", color: "#64748b" }}>{i + 1}</td>
                    <td style={{ padding: "9px 12px", color: "#94a3b8", fontSize: "12px", fontFamily: "monospace" }}>{r.hsn_code || "—"}</td>
                    <td style={{ padding: "9px 12px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "220px" }}>{r.description || "—"}</div>
                    </td>
                    <td style={{ padding: "9px 12px", textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>{r.uqc || "NOS-Numbers"}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#e2e8f0" }}>{fmt(r.total_qty, 0)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#e2e8f0" }}>{fmtR(r.total_value)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#e2e8f0" }}>{fmtR(r.taxable_value)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "center" }}>
                      <span style={{ padding: "2px 6px", background: "#1e293b", borderRadius: "4px", fontSize: "11px", color: "#94a3b8" }}>{r.tax_rate}%</span>
                    </td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#facc15" }}>{fmtR(r.tax_value)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#60a5fa" }}>{fmtR(r.igst_amount)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#34d399" }}>{fmtR(r.cgst_amount)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#34d399" }}>{fmtR(r.sgst_amount)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", color: "#64748b" }}>{fmtR(r.cess_amount ?? 0)}</td>
                  </tr>
                ))}
              </tbody>

              {totals && (
                <tfoot>
                  <tr style={{ background: "#0f2542", borderTop: "2px solid #1e3a5f" }}>
                    <td colSpan={4} style={{ padding: "10px 12px", color: "#94a3b8", fontSize: "12px", fontWeight: 600 }}>
                      Grand Total — {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#fff", fontWeight: 700 }}>{fmt(totals.total_qty, 0)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#fff", fontWeight: 700 }}>{fmtR(totals.total_value)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#fff", fontWeight: 700 }}>{fmtR(totals.taxable_value)}</td>
                    <td />
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>{fmtR(totals.total_tax)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>{fmtR(totals.igst_amount)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmtR(totals.cgst_amount)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmtR(totals.sgst_amount)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#64748b", fontWeight: 700 }}>₹0.000</td>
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
          <p style={{ fontSize: "16px", margin: 0 }}>No HSN records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range.</p>
        </div>
      )}

    </div>
  );
}