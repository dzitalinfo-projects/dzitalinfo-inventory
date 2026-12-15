import React, { useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiDownload, FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

// ── Helpers ──────────────────────────────────────────────────
const fmt   = (v, d = 3) => Number(v || 0).toFixed(d);
const fmtR  = (v, d = 3) => `₹${fmt(v, d)}`;

// DD-MM-YYYY display
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// ── Colours (matching Image 3 dark-blue palette) ─────────────
const bg         = "#0a0f14";
const cardBg     = "#0d1520";
const border     = "#1e293b";
const headerBg   = "#0f2542";
const headerBdr  = "#1e3a5f";
const rowBorder  = "#1a2535";

export default function B2BReport({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,    setFromDate]    = useState("");
  const [toDate,      setToDate]      = useState("");
  const [rows,        setRows]        = useState([]);
  const [totals,      setTotals]      = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [searched,    setSearched]    = useState(false);
  const [searchText,  setSearchText]  = useState("");
  const abortRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

  // ── Fetch ─────────────────────────────────────────────────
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

      // Cancel any previous in-flight request
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      setLoading(true);
      setSearched(false);
      setRows([]);
      setTotals(null);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=b2breport`,
          {
            params: {
              from_date: fromDate,
              to_date:   toDate,
              type:      "sale",
              ...(isPublic ? { public: "1" } : {}),
            },
            signal:  abortRef.current.signal,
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
        if (axios.isCancel(err)) return;
        if (err.response?.status === 401)       setError("Access denied. Invalid credentials.");
        else if (err.response?.status === 429)  setError("Too many requests. Please wait a moment.");
        else if (err.response?.data?.message)   setError(err.response.data.message);
        else                                     setError("Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [fromDate, toDate, isPublic]
  );

  // ── Client-side filter ────────────────────────────────────
  const filteredRows = rows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (r.gstin_receiver   || "").toLowerCase().includes(q) ||
      (r.receiver_name    || "").toLowerCase().includes(q) ||
      (r.invoice_number   || "").toLowerCase().includes(q) ||
      (r.place_of_supply  || "").toLowerCase().includes(q) ||
      (r.invoice_type     || "").toLowerCase().includes(q) ||
      (r.e_com_gstin      || "").toLowerCase().includes(q)
    );
  });

  const handlePrint = () => window.print();

  // ── CSV export ────────────────────────────────────────────
  const handleCsvExport = () => {
    if (!filteredRows.length) return;

    const headers = [
      "#", "GSTIN of Receiver", "Receiver Name", "Invoice Number",
      "Invoice Date", "Invoice Value", "Place of Supply",
      "Reverse Charge", "Invoice Type", "E-COM GSTIN", "Rate", "Tax Value", "Taxable",
    ];

    const lines = filteredRows.map((r, i) =>
      [
        i + 1,
        csvCell(r.gstin_receiver),
        csvCell(r.receiver_name),
        csvCell(r.invoice_number),
        csvCell(r.invoice_date),
        fmt(r.invoice_value, 3),
        csvCell(r.place_of_supply),
        csvCell(r.reverse_charge),
        csvCell(r.invoice_type),
        csvCell(r.e_com_gstin),
        fmt(r.rate, 0),
        fmt(r.tax_value, 3),
        fmt(r.taxable_amount, 3),
      ].join(",")
    );

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `B2B_Report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Reusable number cell ───────────────────────────────────
  const numCell = (v, color = "#e2e8f0") => (
    <td style={{ padding: "8px 10px", textAlign: "right", color, fontSize: "12px", whiteSpace: "nowrap" }}>
      {fmt(v)}
    </td>
  );

  return (
    <div style={{ background: bg, minHeight: "100vh", color: "#fff", padding: "24px" }}>

      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 10px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; padding: 4px 6px !important; }
        }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
      `}</style>

      {/* ── Title ────────────────────────────────────────── */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{
          fontSize: "20px", fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", gap: "8px", margin: 0,
        }}>
          <span style={{ color: "#3b82f6" }}>📊</span>
          {isPublic ? `B2B REPORT — ${companyName}` : "B2B Sales Report"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
            : "Select a date range and click Search"}
        </p>
      </div>

      {/* ── Filter bar ───────────────────────────────────── */}
      <div
        className="no-print"
        style={{
          background: cardBg, border: `1px solid ${border}`,
          borderRadius: "8px", padding: "16px", marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "12px" }}>

          {/* From date */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>From</label>
            <input
              type="date" value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              max={toDate || todayISO()}
              style={{ colorScheme: "dark", padding: "7px 12px", background: bg, border: "1px solid #334155", borderRadius: "6px", color: "#fff", fontSize: "13px", outline: "none" }}
            />
          </div>

          {/* To date */}
          <div>
            <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>To</label>
            <input
              type="date" value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              min={fromDate} max={todayISO()}
              style={{ colorScheme: "dark", padding: "7px 12px", background: bg, border: "1px solid #334155", borderRadius: "6px", color: "#fff", fontSize: "13px", outline: "none" }}
            />
          </div>

          {/* Search button */}
          <button
            onClick={handleSubmit} disabled={loading}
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

          {/* CSV & Print */}
          {searched && filteredRows.length > 0 && (
            <>
              <button onClick={handleCsvExport}
                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 16px", background: "#15803d", border: "none", borderRadius: "6px", color: "#fff", fontSize: "13px", fontWeight: 500, cursor: "pointer" }}>
                <FiDownload size={13} /> CSV
              </button>
              <button onClick={handlePrint}
                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 16px", background: "#b91c1c", border: "none", borderRadius: "6px", color: "#fff", fontSize: "13px", fontWeight: 500, cursor: "pointer" }}>
                <FiPrinter size={13} /> Print
              </button>
            </>
          )}

          {/* Inline search */}
          {searched && rows.length > 0 && (
            <div style={{ flex: 1, minWidth: "200px" }}>
              <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>Search</label>
              <input
                type="text"
                placeholder="GSTIN, receiver, invoice no, place of supply..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", padding: "7px 12px", background: bg, border: "1px solid #334155", borderRadius: "6px", color: "#fff", fontSize: "13px", outline: "none" }}
              />
            </div>
          )}
        </div>

        {/* Record count */}
        {searched && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "10px", marginBottom: 0 }}>
            {filteredRows.length > 0
              ? `Showing ${filteredRows.length} record${filteredRows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
              : "No records found for the selected range."}
          </p>
        )}
      </div>

      {/* ── Error ────────────────────────────────────────── */}
      {error && (
        <div className="no-print"
          style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px 16px", background: "rgba(127,29,29,0.3)", border: "1px solid #7f1d1d", borderRadius: "8px", color: "#fca5a5", fontSize: "13px", marginBottom: "16px" }}>
          <FiAlertCircle /> {error}
        </div>
      )}

      {/* ── Totals bar ───────────────────────────────────── */}
      {searched && totals && filteredRows.length > 0 && (
        <div style={{
          display: "flex", flexWrap: "wrap",
          background: cardBg, border: `1px solid ${border}`, borderBottom: "none",
          borderRadius: "8px 8px 0 0", padding: "14px 20px", gap: 0,
        }}>
          {[
            { label: "Taxable",     value: fmtR(totals.taxable_amount), color: "#fff"    },
            { label: "Tax Value",   value: fmtR(totals.tax_value),      color: "#facc15" },
            { label: "CGST",        value: fmtR(totals.cgst_amount),    color: "#34d399" },
            { label: "SGST",        value: fmtR(totals.sgst_amount),    color: "#34d399" },
            { label: "IGST",        value: fmtR(totals.igst_amount),    color: "#60a5fa" },
            { label: "Grand Total", value: fmtR(totals.invoice_value),  color: "#fff", big: true },
          ].map((item, i, arr) => (
            <div key={i} style={{ paddingRight: "24px", marginRight: "24px", borderRight: i < arr.length - 1 ? `1px solid ${border}` : "none", marginBottom: "4px" }}>
              <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>{item.label}</div>
              <div style={{ fontSize: item.big ? "16px" : "14px", fontWeight: 700, color: item.color }}>{item.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Main table ───────────────────────────────────── */}
      {searched && filteredRows.length > 0 && (
        <div style={{
          background: cardBg, border: `1px solid ${border}`,
          borderRadius: totals ? "0 0 8px 8px" : "8px", overflow: "hidden",
        }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "1100px", fontSize: "12px" }}>

              {/* Header */}
              <thead>
                <tr style={{ background: headerBg, borderBottom: `1px solid ${headerBdr}` }}>
                  {[
                    { label: "#",               align: "center", w: 36  },
                    { label: "GSTIN",            align: "left",   w: 155 },
                    { label: "Receiver",         align: "left",   w: 180 },
                    { label: "Invoice Number",   align: "left",   w: 130 },
                    { label: "Invoice Date",     align: "center", w: 100 },
                    { label: "Invoice Value",    align: "right",  w: 100 },
                    { label: "Place of Supply",  align: "left",   w: 130 },
                    { label: "Reverse Charge",   align: "center", w: 90  },
                    { label: "Invoice Type",     align: "left",   w: 90  },
                    { label: "E-COM GSTIN",      align: "left",   w: 130 },
                    { label: "Rate",             align: "center", w: 55  },
                    { label: "Tax Value",        align: "right",  w: 90  },
                    { label: "Taxable",          align: "right",  w: 90  },
                  ].map((col, i) => (
                    <th key={i} style={{
                      width: col.w, minWidth: col.w, textAlign: col.align,
                      padding: "9px 10px", fontSize: "10px", fontWeight: 600,
                      color: "#94a3b8", textTransform: "uppercase",
                      letterSpacing: "0.05em", whiteSpace: "nowrap", verticalAlign: "middle",
                    }}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Body */}
              <tbody>
                {filteredRows.map((r, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: `1px solid ${rowBorder}`, transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(30,58,96,0.35)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* # */}
                    <td style={{ padding: "8px 10px", textAlign: "center", color: "#64748b", fontSize: "11px" }}>{i + 1}</td>

                    {/* GSTIN */}
                    <td style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.gstin_receiver || "—"}
                    </td>

                    {/* Receiver */}
                    <td style={{ padding: "8px 10px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "180px" }}>
                        {r.receiver_name || "—"}
                      </div>
                    </td>

                    {/* Invoice number */}
                    <td style={{ padding: "8px 10px", color: "#60a5fa", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.invoice_number || "—"}
                    </td>

                    {/* Invoice date */}
                    <td style={{ padding: "8px 10px", textAlign: "center", color: "#94a3b8", whiteSpace: "nowrap" }}>
                      {r.invoice_date || "—"}
                    </td>

                    {/* Invoice value */}
                    {numCell(r.invoice_value, "#e2e8f0")}

                    {/* Place of supply */}
                    <td style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "11px" }}>
                      {r.place_of_supply || "—"}
                    </td>

                    {/* Reverse charge */}
                    <td style={{ padding: "8px 10px", textAlign: "center" }}>
                      <span style={{
                        padding: "2px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: 700,
                        background: r.reverse_charge === "Y" ? "rgba(127,29,29,0.4)" : "rgba(6,78,59,0.3)",
                        color:      r.reverse_charge === "Y" ? "#fca5a5" : "#6ee7b7",
                        border:     `1px solid ${r.reverse_charge === "Y" ? "#7f1d1d" : "#065f46"}`,
                      }}>
                        {r.reverse_charge || "N"}
                      </span>
                    </td>

                    {/* Invoice type */}
                    <td style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "11px" }}>
                      {r.invoice_type || "Regular"}
                    </td>

                    {/* E-COM GSTIN */}
                    <td style={{ padding: "8px 10px", color: "#64748b", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.e_com_gstin || "—"}
                    </td>

                    {/* Rate */}
                    <td style={{ padding: "8px 10px", textAlign: "center" }}>
                      <span style={{ padding: "2px 6px", background: "#1e293b", borderRadius: "4px", fontSize: "11px", color: "#94a3b8" }}>
                        {Number(r.rate || 0)}%
                      </span>
                    </td>

                    {/* Tax value */}
                    {numCell(r.tax_value, "#facc15")}

                    {/* Taxable */}
                    {numCell(r.taxable_amount, "#e2e8f0")}
                  </tr>
                ))}
              </tbody>

              {/* Footer totals */}
              {totals && (
                <tfoot>
                  <tr style={{ background: headerBg, borderTop: `2px solid ${headerBdr}` }}>
                    <td colSpan={5} style={{ padding: "9px 10px", color: "#94a3b8", fontSize: "11px", fontWeight: 600 }}>
                      Grand Total — {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
                    </td>
                    {/* Invoice value */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "12px" }}>
                      {fmt(totals.invoice_value)}
                    </td>
                    {/* Place of supply, reverse charge, invoice type, e-com gstin, rate */}
                    <td colSpan={5} />
                    {/* Tax value */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>
                      {fmt(totals.tax_value)}
                    </td>
                    {/* Taxable */}
                    <td style={{ padding: "9px 10px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>
                      {fmt(totals.taxable_amount)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────── */}
      {searched && filteredRows.length === 0 && !loading && !error && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#475569" }}>
          <p style={{ fontSize: "16px", margin: 0 }}>No B2B records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range.</p>
        </div>
      )}

    </div>
  );
}