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

// Wrap a CSV cell value in quotes and escape internal quotes
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function BillNumberWiseSales({ mode = "internal" }) {
  const isPublic = mode === "public";

  const [fromDate,        setFromDate]        = useState("");
  const [toDate,          setToDate]          = useState("");
  const [gstFilter,       setGstFilter]       = useState("ALL");        // ALL | ONLY_GSTIN | WITHOUT_GSTIN
  const [customerFilter,  setCustomerFilter]  = useState("All");        // "All" or a specific customer_name
  const [customerList,    setCustomerList]    = useState([]);           // populated after first search
  const [rows,            setRows]            = useState([]);
  const [allRows,         setAllRows]         = useState([]);           // unfiltered rows from API
  const [totals,          setTotals]          = useState(null);
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState("");
  const [searched,        setSearched]        = useState(false);
  const [searchText,      setSearchText]      = useState("");
  const tableRef = useRef(null);

  const companyName = "VIZAG ANIMAL PHARMACY";

  // Re-filter rows whenever customerFilter or searchText changes
  useEffect(() => {
    let filtered = allRows;

    // Customer dropdown filter
    if (customerFilter !== "All") {
      filtered = filtered.filter((r) => r.customer_name === customerFilter);
    }

    // Text search
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      filtered = filtered.filter((r) =>
        (r.customer_name || "").toLowerCase().includes(q) ||
        (r.gstin_number  || "").toLowerCase().includes(q) ||
        (r.invoice_no    || "").toLowerCase().includes(q)
      );
    }

    // Recompute totals for filtered rows
    if (filtered.length > 0) {
      const t = filtered.reduce(
        (acc, r) => {
          acc.taxable_value += r.taxable_value;
          acc.val_0  += r.val_0;  acc.tax_0  += r.tax_0;
          acc.val_5  += r.val_5;  acc.tax_5  += r.tax_5;
          acc.val_12 += r.val_12; acc.tax_12 += r.tax_12;
          acc.val_145+= r.val_145;acc.tax_145+= r.tax_145;
          acc.val_18 += r.val_18; acc.tax_18 += r.tax_18;
          acc.val_28 += r.val_28; acc.tax_28 += r.tax_28;
          acc.cgst   += r.cgst;
          acc.sgst   += r.sgst;
          acc.igst   += r.igst;
          acc.total  += r.total;
          return acc;
        },
        {
          taxable_value: 0,
          val_0: 0, tax_0: 0,
          val_5: 0, tax_5: 0,
          val_12: 0, tax_12: 0,
          val_145: 0, tax_145: 0,
          val_18: 0, tax_18: 0,
          val_28: 0, tax_28: 0,
          cgst: 0, sgst: 0, igst: 0, total: 0,
        }
      );
      setTotals(t);
    } else {
      setTotals(null);
    }

    setRows(filtered);
  }, [allRows, customerFilter, searchText]);

  // Fetch bill-wise sales data from API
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
      setCustomerFilter("All");
      setSearchText("");
      setCustomerList([]);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_billwisesalestax`,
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
          const data = res.data.data || [];
          setAllRows(data);

          // Build unique customer list for second dropdown
          const uniqueCustomers = [...new Set(data.map((r) => r.customer_name).filter(Boolean))].sort();
          setCustomerList(uniqueCustomers);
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

    const headers = [
      "Date", "Invoice", "Customer", "GSTIN", "Taxable Amount",
      "0% value", "0% tax",
      "5% value", "5% tax",
      "12% value", "12% tax",
      "14.5% value", "14.5% tax",
      "18% value", "18% tax",
      "28% value", "28% tax",
      "CGST", "SGST", "IGST", "TOTAL",
    ];

    const lines = rows.map((r) =>
      [
        csvCell(toDisplay(r.invoice_date)),
        csvCell(r.invoice_no),
        csvCell(r.customer_name),
        csvCell(r.gstin_number),
        r.taxable_value,
        r.val_0,  r.tax_0,
        r.val_5,  r.tax_5,
        r.val_12, r.tax_12,
        r.val_145,r.tax_145,
        r.val_18, r.tax_18,
        r.val_28, r.tax_28,
        r.cgst, r.sgst, r.igst, r.total,
      ].join(",")
    );

    if (totals) {
      lines.push([
        csvCell("Total"), "", "", "",
        totals.taxable_value,
        totals.val_0,  totals.tax_0,
        totals.val_5,  totals.tax_5,
        totals.val_12, totals.tax_12,
        totals.val_145,totals.tax_145,
        totals.val_18, totals.tax_18,
        totals.val_28, totals.tax_28,
        totals.cgst, totals.sgst, totals.igst, totals.total,
      ].join(","));
    }

    const csv  = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `BillWiseSalesTax_${fromDate}_to_${toDate}_${gstFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // All table columns matching the screenshot exactly
  const columns = [
    { label: "DATE",           align: "center", w: 80  },
    { label: "INVOICE",        align: "left",   w: 100 },
    { label: "CUSTOMER",       align: "left",   w: 160 },
    { label: "GSTIN",          align: "left",   w: 140 },
    { label: "TAXABLE AMOUNT", align: "right",  w: 110 },
    { label: "0% value",       align: "right",  w: 75  },
    { label: "0% tax",         align: "right",  w: 65  },
    { label: "5% value",       align: "right",  w: 75  },
    { label: "5% tax",         align: "right",  w: 65  },
    { label: "12% value",      align: "right",  w: 80  },
    { label: "12% tax",        align: "right",  w: 65  },
    { label: "14.5% value",    align: "right",  w: 90  },
    { label: "14.5% tax",      align: "right",  w: 80  },
    { label: "18% value",      align: "right",  w: 80  },
    { label: "18% tax",        align: "right",  w: 65  },
    { label: "28% value",      align: "right",  w: 80  },
    { label: "28% tax",        align: "right",  w: 65  },
    { label: "CGST",           align: "right",  w: 75  },
    { label: "SGST",           align: "right",  w: 75  },
    { label: "IGST",           align: "right",  w: 75  },
    { label: "TOTAL",          align: "right",  w: 90  },
  ];

  return (
    <div style={{ background: "#0a0f14", minHeight: "100vh", color: "#fff", padding: "24px" }}>

      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, html { background: #0a0f14 !important; color: #fff !important; }
          table { font-size: 9px; border-collapse: collapse; }
          th, td { border: 1px solid #2d3748 !important; padding: 3px 5px !important; }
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
          {isPublic ? ` BILL-WISE SALES TAX — ${companyName}` : "Bill Wise Sales Tax"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px", marginBottom: 0 }}>
          {searched && fromDate && toDate
            ? `From ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${gstFilter.replace(/_/g, " ")}`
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
              GST Filter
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

          {/* Customer filter dropdown — populated after search */}
          {searched && customerList.length > 0 && (
            <div>
              <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
                Customer
              </label>
              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                style={{
                  padding: "7px 12px",
                  background: "#0a0f14",
                  border: "1px solid #334155",
                  borderRadius: "6px",
                  color: "#fff",
                  fontSize: "13px",
                  outline: "none",
                  cursor: "pointer",
                  minWidth: "200px",
                  maxWidth: "280px",
                }}
              >
                <option value="All">All</option>
                {customerList.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}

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

          {/* Inline text search */}
          {searched && allRows.length > 0 && (
            <div style={{ flex: 1, minWidth: "200px" }}>
              <label style={{ fontSize: "11px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
                Search
              </label>
              <input
                type="text"
                placeholder="Invoice, Customer, GSTIN..."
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
            {rows.length > 0
              ? `Showing ${rows.length} bill${rows.length !== 1 ? "s" : ""} · ${toDisplay(fromDate)} to ${toDisplay(toDate)} · ${gstFilter.replace(/_/g, " ")}`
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
              BILL-WISE TAX OF {companyName} FROM {toDisplay(fromDate)} TO {toDisplay(toDate)}
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "1600px",
              fontSize: "11px",
            }}>

              {/* Table header */}
              <thead>
                <tr style={{ background: "#0f2542", borderBottom: "1px solid #1e3a5f" }}>
                  {/* Row number */}
                  <th style={{
                    width: 40, minWidth: 40, textAlign: "center",
                    padding: "9px 8px", fontSize: "10px", fontWeight: 600,
                    color: "#94a3b8", textTransform: "uppercase",
                  }}>
                    #
                  </th>
                  {columns.map((col, i) => (
                    <th
                      key={i}
                      style={{
                        width: col.w, minWidth: col.w,
                        textAlign: col.align,
                        padding: "9px 8px",
                        fontSize: "10px",
                        fontWeight: 600,
                        color: "#94a3b8",
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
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
                    <td style={{ padding: "7px 8px", textAlign: "center", color: "#64748b" }}>
                      {i + 1}
                    </td>

                    {/* Date */}
                    <td style={{ padding: "7px 8px", textAlign: "center", color: "#94a3b8" }}>
                      {toDisplay(r.invoice_date)}
                    </td>

                    {/* Invoice */}
                    <td style={{ padding: "7px 8px", color: "#60a5fa", fontFamily: "monospace", fontSize: "11px" }}>
                      {r.invoice_no || "—"}
                    </td>

                    {/* Customer */}
                    <td style={{ padding: "7px 8px", color: "#e2e8f0", fontWeight: 500 }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "160px" }}>
                        {r.customer_name || "—"}
                      </div>
                    </td>

                    {/* GSTIN */}
                    <td style={{ padding: "7px 8px", color: "#94a3b8", fontFamily: "monospace", fontSize: "10px" }}>
                      {r.gstin_number || ""}
                    </td>

                    {/* Taxable Amount */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#e2e8f0" }}>
                      {fmt(r.taxable_value)}
                    </td>

                    {/* 0% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#94a3b8" }}>{fmt(r.val_0)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#94a3b8" }}>{fmt(r.tax_0)}</td>

                    {/* 5% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#34d399" }}>{fmt(r.val_5)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#34d399" }}>{fmt(r.tax_5)}</td>

                    {/* 12% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#60a5fa" }}>{fmt(r.val_12)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#60a5fa" }}>{fmt(r.tax_12)}</td>

                    {/* 14.5% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#a78bfa" }}>{fmt(r.val_145)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#a78bfa" }}>{fmt(r.tax_145)}</td>

                    {/* 18% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#facc15" }}>{fmt(r.val_18)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#facc15" }}>{fmt(r.tax_18)}</td>

                    {/* 28% value / tax */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#f87171" }}>{fmt(r.val_28)}</td>
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#f87171" }}>{fmt(r.tax_28)}</td>

                    {/* CGST */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#34d399" }}>{fmt(r.cgst)}</td>

                    {/* SGST */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#34d399" }}>{fmt(r.sgst)}</td>

                    {/* IGST */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#60a5fa" }}>{fmt(r.igst)}</td>

                    {/* TOTAL */}
                    <td style={{ padding: "7px 8px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Footer totals row */}
              {totals && (
                <tfoot>
                  <tr style={{ background: "#0f2542", borderTop: "2px solid #1e3a5f" }}>
                    {/* # + Date + Invoice blank */}
                    <td style={{ padding: "8px 8px" }} />
                    <td style={{ padding: "8px 8px" }} />
                    <td style={{ padding: "8px 8px" }} />

                    {/* "Total" label spans Customer + GSTIN */}
                    <td style={{ padding: "8px 8px", color: "#94a3b8", fontSize: "11px", fontWeight: 700 }}>
                      Total
                    </td>
                    <td style={{ padding: "8px 8px" }} />

                    {/* Taxable */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#fff", fontWeight: 700 }}>
                      {fmt(totals.taxable_value)}
                    </td>

                    {/* 0% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#94a3b8", fontWeight: 700 }}>{fmt(totals.val_0)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#94a3b8", fontWeight: 700 }}>{fmt(totals.tax_0)}</td>

                    {/* 5% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.val_5)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.tax_5)}</td>

                    {/* 12% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>{fmt(totals.val_12)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>{fmt(totals.tax_12)}</td>

                    {/* 14.5% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#a78bfa", fontWeight: 700 }}>{fmt(totals.val_145)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#a78bfa", fontWeight: 700 }}>{fmt(totals.tax_145)}</td>

                    {/* 18% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>{fmt(totals.val_18)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#facc15", fontWeight: 700 }}>{fmt(totals.tax_18)}</td>

                    {/* 28% */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#f87171", fontWeight: 700 }}>{fmt(totals.val_28)}</td>
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#f87171", fontWeight: 700 }}>{fmt(totals.tax_28)}</td>

                    {/* CGST */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.cgst)}</td>

                    {/* SGST */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#34d399", fontWeight: 700 }}>{fmt(totals.sgst)}</td>

                    {/* IGST */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#60a5fa", fontWeight: 700 }}>{fmt(totals.igst)}</td>

                    {/* TOTAL */}
                    <td style={{ padding: "8px 8px", textAlign: "right", color: "#fff", fontWeight: 700, fontSize: "12px" }}>
                      {fmt(totals.total)}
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
          <p style={{ fontSize: "16px", margin: 0 }}>No bills found</p>
          <p style={{ fontSize: "13px", marginTop: "6px" }}>Try a different date range or filter.</p>
        </div>
      )}

    </div>
  );
}