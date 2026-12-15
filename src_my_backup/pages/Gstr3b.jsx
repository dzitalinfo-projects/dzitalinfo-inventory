import React, { useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

// Convert YYYY-MM-DD to DD-MM-YYYY for display
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

// Get today's date in YYYY-MM-DD format
const todayISO = () => new Date().toISOString().slice(0, 10);

// Format number — show blank if zero/null, else show as-is
const fmtVal = (v) => {
  const n = Number(v || 0);
  return n === 0 ? 0 : n;
};

export default function Gstr3b({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate, setFromDate] = useState("");
  const [toDate,   setToDate]   = useState("");
  const [data,     setData]     = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [searched, setSearched] = useState(false);
  const tableRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

  // Fetch GSTR-3B data from API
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
      setData(null);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_gstr3b`,
          {
            params: {
              from_date: fromDate,
              to_date:   toDate,
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          }
        );

        if (res.data.status === "success") {
          setData(res.data.data || null);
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
    [fromDate, toDate, isPublic]
  );

  const handlePrint = () => window.print();

  // Table rows definition — maps API fields to display labels
  const rows = data
    ? [
        {
          label:   "(a) Outward Taxable Supplies(Other Than Zero, Nil & Exempt.,)",
          taxable: data.outward_taxable_taxable,
          igst:    data.outward_taxable_igst,
          cgst:    data.outward_taxable_cgst,
          sgst:    data.outward_taxable_sgst,
          cess:    data.outward_taxable_cess,
        },
        {
          label:   "(b) Outward Taxable Supplies (Zero rated)",
          taxable: data.zero_rated_taxable,
          igst:    data.zero_rated_igst,
          cgst:    null,
          sgst:    null,
          cess:    data.zero_rated_cess,
        },
        {
          label:   "(c) Other outward supplies (Nil rated, exempted)",
          taxable: data.nil_rated_taxable,
          igst:    null,
          cgst:    null,
          sgst:    null,
          cess:    null,
        },
        {
          label:   "(d) Inward supplies (liable to reverse)",
          taxable: data.inward_reverse_taxable,
          igst:    data.inward_reverse_igst,
          cgst:    data.inward_reverse_cgst,
          sgst:    null,
          cess:    data.inward_reverse_cess,
        },
        {
          label:   "(e) Non GST Outward Supplies",
          taxable: data.non_gst_taxable,
          igst:    null,
          cgst:    data.non_gst_cgst,
          sgst:    data.non_gst_sgst,
          cess:    null,
        },
      ]
    : [];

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
      `}</style>

      {/* Page title */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{
          fontSize: "20px", fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", gap: "8px", margin: 0,
        }}>
          <span style={{ color: "#3b82f6" }}>📊</span>
          {isPublic ? ` GSTR-3B REPORT — ${companyName}` : "GSTR-3B Report"}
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

          {/* Print button */}
          {searched && data && (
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
          )}
        </div>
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

      {/* GSTR-3B Table */}
      {searched && data && (
        <div
          ref={tableRef}
          style={{
            background: "#0d1520",
            border: "1px solid #1e293b",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* Report heading inside table card */}
          <div style={{
            padding: "14px 20px",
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
              GSTR-3B REPORT OF {companyName} FROM {toDisplay(fromDate)} TO {toDisplay(toDate)}
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "700px",
              fontSize: "13px",
            }}>

              {/* Table header */}
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {[
                    { label: "",               align: "left",   w: 360 },
                    { label: "Total Taxable",  align: "right",  w: 140 },
                    { label: "IGST",           align: "right",  w: 110 },
                    { label: "CGST",           align: "right",  w: 110 },
                    { label: "SGST",           align: "right",  w: 110 },
                    { label: "CESS",           align: "right",  w: 90  },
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
                    {/* Row label */}
                    <td style={{ padding: "11px 16px", color: "#e2e8f0", fontSize: "13px" }}>
                      {r.label}
                    </td>

                    {/* Total Taxable */}
                    <td style={{ padding: "11px 16px", textAlign: "right", color: "#e2e8f0" }}>
                      {r.taxable !== null ? fmtVal(r.taxable) : ""}
                    </td>

                    {/* IGST */}
                    <td style={{ padding: "11px 16px", textAlign: "right", color: "#60a5fa" }}>
                      {r.igst !== null ? fmtVal(r.igst) : ""}
                    </td>

                    {/* CGST */}
                    <td style={{ padding: "11px 16px", textAlign: "right", color: "#34d399" }}>
                      {r.cgst !== null ? fmtVal(r.cgst) : ""}
                    </td>

                    {/* SGST */}
                    <td style={{ padding: "11px 16px", textAlign: "right", color: "#34d399" }}>
                      {r.sgst !== null ? fmtVal(r.sgst) : ""}
                    </td>

                    {/* CESS */}
                    <td style={{ padding: "11px 16px", textAlign: "right", color: "#64748b" }}>
                      {r.cess !== null ? fmtVal(r.cess) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty state */}
      {searched && !data && !loading && !error && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#475569" }}>
          <p style={{ fontSize: "16px", margin: 0 }}>No GSTR-3B data found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range.</p>
        </div>
      )}

    </div>
  );
}