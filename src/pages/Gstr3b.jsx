import React, { useState, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter, FiSearch, FiAlertCircle } from "react-icons/fi";
import { HiOutlineDocumentText } from "react-icons/hi";
import { useTheme } from "../context/ThemeContext";

// ─── Helpers ────────────────────────────────────────────────────────────────
const toDisplay = (s) => {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}-${m}-${y}`;
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const fmt = (v) => {
  const n = Number(v || 0);
  return n.toFixed(3);
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function Gstr3b({ mode = "internal" }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const isPublic = mode === "public";

  // ── Theme tokens ──────────────────────────────────────────────────────────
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
    errorBox: isLight
      ? "bg-red-50 border-red-200 text-red-700"
      : "bg-red-950/30 border-red-800/40 text-red-400",
    labelCell: isLight ? "text-[#374151]" : "text-[#c8d3e0]",
  };

  // ── State ─────────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  // ── NEW: company name state ───────────────────────────────────────────────
  const [companyName, setCompanyName] = useState("");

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
      setData(null);

      try {
        const res = await axios.get(
          `${API_BASE}/GstReport.php?key=pharmacy_key&pswd=phar@123&transac=get_gstr3b`,
          {
            params: {
              from_date: fromDate,
              to_date: toDate,
              ...(isPublic ? { public: "1" } : {}),
            },
            timeout: 30000,
          },
        );

        if (res.data.status === "success") {
          setData(res.data.data || null);
          // ── NEW: pick up company name if the API returns it ───────────
          if (res.data.company_name) setCompanyName(res.data.company_name);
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
    [fromDate, toDate, isPublic],
  );

  // ── Build display rows from API data ─────────────────────────────────────
  const tableRows = data
    ? [
        {
          label: "(a) Outward Taxable Supplies (Other Than Zero, Nil & Exempt)",
          taxable: data.outward_taxable_taxable,
          igst: data.outward_taxable_igst,
          cgst: data.outward_taxable_cgst,
          sgst: data.outward_taxable_sgst,
          cess: data.outward_taxable_cess,
        },
        {
          label: "(b) Outward Taxable Supplies (Zero rated)",
          taxable: data.zero_rated_taxable,
          igst: data.zero_rated_igst,
          cgst: null,
          sgst: null,
          cess: data.zero_rated_cess,
        },
        {
          label: "(c) Other Outward Supplies (Nil rated, exempted)",
          taxable: data.nil_rated_taxable,
          igst: null,
          cgst: null,
          sgst: null,
          cess: null,
        },
        {
          label: "(d) Inward Supplies (liable to reverse charge)",
          taxable: data.inward_reverse_taxable,
          igst: data.inward_reverse_igst,
          cgst: data.inward_reverse_cgst,
          sgst: null,
          cess: data.inward_reverse_cess,
        },
        {
          label: "(e) Non GST Outward Supplies",
          taxable: data.non_gst_taxable,
          igst: null,
          cgst: data.non_gst_cgst,
          sgst: data.non_gst_sgst,
          cess: null,
        },
      ]
    : [];

  // ── Cell renderer — blank when null, fmt when present ────────────────────
  const cell = (v, color) =>
    v === null ? (
      <span className={t.txt3}>—</span>
    ) : (
      <span style={{ color }}>{fmt(v)}</span>
    );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen p-6 ${t.page}`}>
      {/* ── Print styles ─────────────────────────────────────────────────── */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm 6mm;
          }

          body * { visibility: hidden !important; }
          #gstr3b-print-area, #gstr3b-print-area * { visibility: visible !important; }

          #gstr3b-print-area {
            position: absolute !important;
            top: 0; left: 0;
            width: 100%;
            overflow: visible !important;
          }

          #gstr3b-print-area > div {
            border-radius: 0 !important;
            overflow: visible !important;
            border: none !important;
          }

          #gstr3b-print-area .overflow-x-auto {
            overflow: visible !important;
          }

          /* ── print header ── */
          #gstr3b-print-area .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 8px;
            border-bottom: 1.5px solid #1a2235;
            padding-bottom: 6px;
          }
          #gstr3b-print-area .print-header h1 {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.04em;
            color: #111827;
            text-transform: uppercase;
            margin: 0 0 2px 0;
          }
          #gstr3b-print-area .print-header p {
            font-size: 9px;
            color: #6b7280;
            margin: 0;
          }

          /* ── print summary strip ── */
          #gstr3b-print-area .print-summary {
            display: flex !important;
            gap: 16px;
            margin-bottom: 6px;
            font-size: 8px;
            color: #374151;
          }
          #gstr3b-print-area .print-summary span {
            font-weight: 600;
          }

          table {
            width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            font-size: 8px !important;
          }

          th, td {
            border: 0.5px solid #aaa !important;
            padding: 4px 8px !important;
            white-space: nowrap !important;
          }

          /* Nature of Supplies column: allow wrap */
          td:nth-child(1), th:nth-child(1) {
            white-space: normal !important;
            max-width: 260px !important;
            word-break: break-word !important;
          }

          th { background: #e8edf5 !important; color: #111 !important; }
          tr:nth-child(even) td { background: #f8f9fc !important; }

          .no-print { display: none !important; }
        }

        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isLight ? "none" : "invert(1)"};
        }
      `}</style>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-5 no-print">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isLight ? "bg-blue-100" : "bg-blue-900/40"
          }`}
        >
          <HiOutlineDocumentText
            className={`text-xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
        <div className="flex-1">
          <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
            {isPublic ? `GSTR-3B Report — ${companyName}` : "GSTR-3B Report"}
          </h1>
          <p className={`text-[12px] ${t.txt3}`}>
            {searched && fromDate && toDate
              ? `${toDisplay(fromDate)} – ${toDisplay(toDate)}`
              : "Select a date range and click Search"}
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

        {/* Print row */}
        {searched && data && (
          <div
            className={`flex items-center gap-2 px-3 py-2.5 border-t no-print ${t.filterBottom}`}
          >
            <button
              onClick={() => window.print()}
              style={{
                background: "rgba(239,68,68,0.12)",
                color: "#dc2626",
                border: "0.5px solid rgba(239,68,68,0.3)",
              }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75"
            >
              <FiPrinter size={11} /> Print
            </button>
            <span className={`ml-auto text-[11px] ${t.txt3}`}>
              {toDisplay(fromDate)} – {toDisplay(toDate)}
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
          id="gstr3b-print-area"
          className={`rounded-xl border overflow-hidden ${t.card}`}
        >
          {/* ── NEW: Print-only header (hidden on screen) ─────────────────── */}
          <div className="print-header" style={{ display: "none" }}>
            <h1>GSTR-3B Report — {companyName}</h1>
            <p>
              Period: {toDisplay(fromDate)} to {toDisplay(toDate)}
              &nbsp;&nbsp;|&nbsp;&nbsp; Printed on{" "}
              {new Date().toLocaleDateString("en-IN")}
            </p>
          </div>

          {/* ── NEW: Print-only summary strip (hidden on screen) ──────────── */}
          {data && (
            <div className="print-summary" style={{ display: "none" }}>
              <div>
                Outward Taxable:{" "}
                <span>{fmt(data.outward_taxable_taxable)}</span>
              </div>
              <div>
                IGST:{" "}
                <span style={{ color: "#2563eb" }}>
                  {fmt(data.outward_taxable_igst)}
                </span>
              </div>
              <div>
                CGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmt(data.outward_taxable_cgst)}
                </span>
              </div>
              <div>
                SGST:{" "}
                <span style={{ color: "#059669" }}>
                  {fmt(data.outward_taxable_sgst)}
                </span>
              </div>
              <div>
                Zero Rated: <span>{fmt(data.zero_rated_taxable)}</span>
              </div>
              <div>
                Nil Rated: <span>{fmt(data.nil_rated_taxable)}</span>
              </div>
              <div>
                Non-GST: <span>{fmt(data.non_gst_taxable)}</span>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center gap-3 py-16">
              <div
                className="animate-spin rounded-full h-8 w-8 border-2"
                style={{
                  borderColor: "#3b82f6",
                  borderTopColor: "transparent",
                }}
              />
              <span className={`text-[12px] ${t.txt3}`}>Loading…</span>
            </div>
          ) : !data ? (
            <div className="flex flex-col items-center gap-2 py-16">
              <HiOutlineDocumentText className={`text-4xl ${t.txt3}`} />
              <p className={`text-[13px] ${t.txt3}`}>No GSTR-3B data found.</p>
              <p className={`text-[11px] ${t.txt3}`}>
                Try a different date range.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full text-[12px]"
                style={{ minWidth: 700, borderCollapse: "collapse" }}
              >
                {/* ── THEAD ───────────────────────────────────────────── */}
                <thead className={`${t.thead} border-b ${t.theadBorder}`}>
                  <tr>
                    {[
                      {
                        label: "NATURE OF SUPPLIES",
                        align: "text-left",
                        w: 360,
                      },
                      { label: "TOTAL TAXABLE", align: "text-right", w: 130 },
                      { label: "IGST", align: "text-right", w: 110 },
                      { label: "CGST", align: "text-right", w: 110 },
                      { label: "SGST / UTGST", align: "text-right", w: 120 },
                      { label: "CESS", align: "text-right", w: 90 },
                    ].map((col, i) => (
                      <th
                        key={i}
                        className={`py-3 px-4 ${col.align} text-[10px] font-semibold uppercase tracking-wide ${t.txt3}`}
                        style={{ minWidth: col.w }}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* ── TBODY ───────────────────────────────────────────── */}
                <tbody>
                  {tableRows.map((r, i) => (
                    <tr
                      key={i}
                      className={`border-b transition-colors ${t.rowBorder} ${t.rowHover}`}
                    >
                      {/* Label */}
                      <td
                        className={`py-3 px-4 text-[12px] leading-snug ${t.labelCell}`}
                      >
                        {r.label}
                      </td>

                      {/* Total Taxable */}
                      <td className="py-3 px-4 text-right">
                        {cell(r.taxable, isLight ? "#111827" : "#e8edf5")}
                      </td>

                      {/* IGST */}
                      <td className="py-3 px-4 text-right">
                        {cell(r.igst, isLight ? "#2563eb" : "#60a5fa")}
                      </td>

                      {/* CGST */}
                      <td className="py-3 px-4 text-right">
                        {cell(r.cgst, isLight ? "#059669" : "#34d399")}
                      </td>

                      {/* SGST */}
                      <td className="py-3 px-4 text-right">
                        {cell(r.sgst, isLight ? "#059669" : "#34d399")}
                      </td>

                      {/* CESS */}
                      <td className="py-3 px-4 text-right">
                        {cell(r.cess, isLight ? "#9ca3af" : "#4e5a6e")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
