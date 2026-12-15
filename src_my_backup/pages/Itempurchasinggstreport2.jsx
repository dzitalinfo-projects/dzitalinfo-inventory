import React, { useState, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiDownload, FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";

// Format a number to 3 decimal places
const fmt = (v, d = 3) => Number(v || 0).toFixed(d);

// Convert YYYY-MM-DD  →  DD-MM-YYYY  for display
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

// Today in YYYY-MM-DD (used as max for date inputs)
const todayISO = () => new Date().toISOString().slice(0, 10);

// Safely wrap a value for CSV
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function ItemPurchasingGstReport2({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,   setFromDate]   = useState("");
  const [toDate,     setToDate]     = useState("");
  const [rows,       setRows]       = useState([]);
  const [totals,     setTotals]     = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [searched,   setSearched]   = useState(false);
  const [searchText, setSearchText] = useState("");

  const companyName = "VIZAG ANIMAL PHARMACY";

  // ── Fetch data from API when user clicks Search ───────────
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
        // Auth is done via key, pswd, transac in the URL — no localStorage
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_tax_bifirication`,
          {
            params: {
              from_date: fromDate,
              to_date:   toDate,
              type:      "purchase",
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
    [fromDate, toDate, isPublic]
  );

  // ── Filter rows by supplier, gstin, purchased number, bill number ──
  const filteredRows = rows.filter((r) => {
    if (!searchText.trim()) return true;
    const q = searchText.toLowerCase();
    return (
      (r.supplier_name      || "").toLowerCase().includes(q) ||
      (r.gstin_number       || "").toLowerCase().includes(q) ||
      (r.transaction_number || "").toLowerCase().includes(q) ||
      (r.invoice_no         || "").toLowerCase().includes(q)
    );
  });

  const handlePrint = () => window.print();

  // ── Export filtered rows to CSV ───────────────────────────
  const handleCsvExport = () => {
    if (!filteredRows.length) return;

    const headers = [
      "#", "Supplier", "GSTIN", "Purchased Date", "Purchased Number", "Bill Number",
      "Invoice Amt",
      "0% Value", "0% Tax",
      "5% Value", "5% Tax",
      "12% Value", "12% Tax",
      "18% Value", "18% Tax",
      "28% Value", "28% Tax",
      "CGST", "SGST", "IGST",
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
        r.val_0, r.tax_0,
        r.val_5, r.tax_5,
        r.val_12, r.tax_12,
        r.val_18, r.tax_18,
        r.val_28, r.tax_28,
        r.cgst_amount,
        r.sgst_amount,
        r.igst_amount,
      ].join(",")
    );

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `Tax_Bifurcation_Report_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Colours (from Image 3 dark theme) ────────────────────
  const bg        = "#0a0f14";   // page background
  const cardBg    = "#0d1520";   // card / table background
  const border    = "#1e293b";   // border colour
  const headerBg  = "#0f2542";   // table header row background
  const headerBorder = "#1e3a5f";
  const rowBorder = "#1a2535";

  // ── Reusable number cell value display ───────────────────
  const numCell = (v, color = "#e2e8f0") => (
    <td style={{ padding: "7px 8px", textAlign: "right", color, fontSize: "12px", whiteSpace: "nowrap" }}>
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

      {/* ── Page title ──────────────────────────────────── */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{
          fontSize: "20px", fontWeight: 700, color: "#fff",
          display: "flex", alignItems: "center", gap: "8px", margin: 0,
        }}>
          <span style={{ color: "#3b82f6" }}>📊</span>
          {isPublic
            ? `ITEM-WISE GST REPORT — ${companyName}`
            : "Item-Wise Tax Bifurcation Report"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
            : "Select a date range and click Search"}
        </p>
      </div>

      {/* ── Filter bar ──────────────────────────────────── */}
      <div
        className="no-print"
        style={{
          background: cardBg,
          border: `1px solid ${border}`,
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
                background: bg,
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
                background: bg,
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

          {/* CSV and Print — appear after results load */}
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
                placeholder="Supplier, GSTIN, purchased no, bill no..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "7px 12px",
                  background: bg,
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
              ? `Showing ${filteredRows.length} record${filteredRows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)}`
              : "No records found for the selected range."}
          </p>
        )}
      </div>

      {/* ── Error message ───────────────────────────────── */}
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

      {/* ── Totals summary bar ──────────────────────────── */}
      {searched && totals && filteredRows.length > 0 && (
        <div
          style={{
            display: "flex", flexWrap: "wrap",
            background: cardBg,
            border: `1px solid ${border}`,
            borderBottom: "none",
            borderRadius: "8px 8px 0 0",
            padding: "14px 20px",
            gap: "0",
          }}
        >
          {[
            { label: "Taxable",     value: fmt(totals.taxable_amount), color: "#fff"    },
            { label: "CGST",        value: fmt(totals.cgst_amount),    color: "#34d399" },
            { label: "SGST",        value: fmt(totals.sgst_amount),    color: "#34d399" },
            { label: "IGST",        value: fmt(totals.igst_amount),    color: "#60a5fa" },
            { label: "Total Tax",   value: fmt(totals.total_tax),      color: "#facc15" },
            { label: "Grand Total", value: fmt(totals.total_amount),   color: "#fff", big: true },
          ].map((item, i, arr) => (
            <div
              key={i}
              style={{
                paddingRight: "24px",
                marginRight: "24px",
                borderRight: i < arr.length - 1 ? `1px solid ${border}` : "none",
                marginBottom: "4px",
              }}
            >
              <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>{item.label}</div>
              <div style={{ fontSize: item.big ? "16px" : "14px", fontWeight: 700, color: item.color }}>
                ₹{item.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Main table ──────────────────────────────────── */}
      {searched && filteredRows.length > 0 && (
        <div
          style={{
            background: cardBg,
            border: `1px solid ${border}`,
            borderRadius: totals ? "0 0 8px 8px" : "8px",
            overflow: "hidden",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "1400px",
              fontSize: "12px",
            }}>

              {/* ── Table header — two rows like Image 2 ── */}
              <thead>
                {/* Row 1: group headers */}
                <tr style={{ background: headerBg, borderBottom: `1px solid ${headerBorder}` }}>
                  <th rowSpan={2} style={thStyle("#", "center", 36)}>#</th>
                  <th rowSpan={2} style={thStyle("Supplier", "left",   160)}>Supplier</th>
                  <th rowSpan={2} style={thStyle("GSTIN",    "left",   140)}>GSTIN</th>
                  <th rowSpan={2} style={thStyle("Date",     "center", 88)}>Purchased Date</th>
                  <th rowSpan={2} style={thStyle("PurchNo",  "left",   130)}>Purchased Number</th>
                  <th rowSpan={2} style={thStyle("BillNo",   "left",   90)}>Bill Number</th>
                  <th rowSpan={2} style={thStyle("InvAmt",   "right",  90)}>Invoice Amt</th>

                  {/* Tax slab group headers */}
                  {["0%", "5%", "12%", "18%", "28%"].map((slab) => (
                    <th
                      key={slab}
                      colSpan={2}
                      style={{
                        textAlign: "center",
                        padding: "6px 8px",
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#60a5fa",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        borderLeft: `1px solid ${headerBorder}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {slab} Tax
                    </th>
                  ))}

                  <th rowSpan={2} style={thStyle("CGST",  "right", 80, "#34d399")}>CGST</th>
                  <th rowSpan={2} style={thStyle("SGST",  "right", 80, "#34d399")}>SGST</th>
                  <th rowSpan={2} style={thStyle("IGST",  "right", 80, "#60a5fa")}>IGST</th>
                </tr>

                {/* Row 2: Value / Tax sub-headers for each slab */}
                <tr style={{ background: "#0a1e35", borderBottom: `1px solid ${headerBorder}` }}>
                  {["0%", "5%", "12%", "18%", "28%"].map((slab) => (
                    <React.Fragment key={slab}>
                      <th style={subThStyle("Value")}>Value</th>
                      <th style={subThStyle("Tax")}>Tax</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>

              {/* ── Table body ──────────────────────────── */}
              <tbody>
                {filteredRows.map((r, i) => (
                  <tr
                    key={i}
                    style={{ borderBottom: `1px solid ${rowBorder}`, transition: "background 0.15s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(30,58,96,0.35)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* # */}
                    <td style={{ padding: "7px 8px", textAlign: "center", color: "#64748b", fontSize: "11px" }}>
                      {i + 1}
                    </td>

                    {/* Supplier */}
                    <td style={{ padding: "7px 8px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "160px" }}>
                        {r.supplier_name || "—"}
                      </div>
                    </td>

                    {/* GSTIN */}
                    <td style={{ padding: "7px 8px", color: "#94a3b8", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.gstin_number || "—"}
                    </td>

                    {/* Purchased date */}
                    <td style={{ padding: "7px 8px", textAlign: "center", color: "#94a3b8", whiteSpace: "nowrap" }}>
                      {r.invoice_date || "—"}
                    </td>

                    {/* Purchased number */}
                    <td style={{ padding: "7px 8px", color: "#60a5fa", fontSize: "11px", fontFamily: "monospace" }}>
                      {r.transaction_number || "—"}
                    </td>

                    {/* Bill number */}
                    <td style={{ padding: "7px 8px", color: "#94a3b8", fontSize: "11px" }}>
                      {r.invoice_no || "—"}
                    </td>

                    {/* Invoice amount */}
                    {numCell(r.invoice_amount, "#e2e8f0")}

                    {/* 0% slab */}
                    {numCell(r.val_0)}
                    {numCell(r.tax_0)}

                    {/* 5% slab */}
                    {numCell(r.val_5)}
                    {numCell(r.tax_5)}

                    {/* 12% slab */}
                    {numCell(r.val_12)}
                    {numCell(r.tax_12)}

                    {/* 18% slab */}
                    {numCell(r.val_18)}
                    {numCell(r.tax_18)}

                    {/* 28% slab */}
                    {numCell(r.val_28)}
                    {numCell(r.tax_28)}

                    {/* CGST */}
                    {numCell(r.cgst_amount, "#34d399")}

                    {/* SGST */}
                    {numCell(r.sgst_amount, "#34d399")}

                    {/* IGST */}
                    {numCell(r.igst_amount, "#60a5fa")}
                  </tr>
                ))}
              </tbody>

              {/* ── Table footer — grand totals ──────────── */}
              {totals && (
                <tfoot>
                  <tr style={{ background: headerBg, borderTop: `2px solid ${headerBorder}` }}>
                    <td colSpan={6} style={{ padding: "8px 10px", color: "#94a3b8", fontSize: "11px", fontWeight: 600 }}>
                      Grand Total — {filteredRows.length} record{filteredRows.length !== 1 ? "s" : ""}
                    </td>

                    {/* Invoice total */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "12px" }}>
                      {fmt(totals.invoice_amount)}
                    </td>

                    {/* 0% slab totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.val_0)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.tax_0)}</td>

                    {/* 5% slab totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.val_5)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.tax_5)}</td>

                    {/* 12% slab totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.val_12)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.tax_12)}</td>

                    {/* 18% slab totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.val_18)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.tax_18)}</td>

                    {/* 28% slab totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.val_28)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#e2e8f0", fontWeight: 700 }}>{fmt(totals.tax_28)}</td>

                    {/* CGST / SGST / IGST totals */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.cgst_amount)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.sgst_amount)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>{fmt(totals.igst_amount)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* ── Empty state ─────────────────────────────────── */}
      {searched && filteredRows.length === 0 && !loading && !error && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#475569" }}>
          <p style={{ fontSize: "16px", margin: 0 }}>No records found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range.</p>
        </div>
      )}

    </div>
  );
}

// ── Helper: main header cell style ──────────────────────────
function thStyle(label, align, w, color = "#94a3b8") {
  return {
    width: w, minWidth: w,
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

// ── Helper: sub-header cell style (Value / Tax under each slab) ──
function subThStyle(label) {
  return {
    textAlign: "right",
    padding: "5px 8px",
    fontSize: "10px",
    fontWeight: 600,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    whiteSpace: "nowrap",
  };
}