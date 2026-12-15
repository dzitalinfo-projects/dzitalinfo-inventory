import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiPrinter, FiSearch, FiX, FiRepeat } from "react-icons/fi";
import { AiOutlineFileText } from "react-icons/ai";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
} from "react-icons/fa";
import { HiOutlineDocumentReport } from "react-icons/hi";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

export default function MyPrebills() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const todayStr = () => new Date().toISOString().split("T")[0];
  const thirtyDaysAgo = () => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  };

  const [prebills, setPrebills] = useState([]);
  const [filteredPrebills, setFilteredPrebills] = useState([]);
  const [fromDate, setFromDate] = useState(thirtyDaysAgo());
  const [toDate, setToDate] = useState(todayStr());
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [gstEnabled, setGstEnabled] = useState(true); // ← same as MySales
  const [quotMode, setQuotMode] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | converted
  const navigate = useNavigate();

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
  });

  // ─── THEME ──────────────────────────────────────────────────────────────────
  const t = {
    page: isLight ? "bg-[#f4f6fb]" : "bg-[#0b0f14]",
    card: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    cardHover: isLight ? "hover:bg-[#f8f9fc]" : "hover:bg-[#161c28]",
    thead: isLight ? "bg-[#f0f2f8]" : "bg-[#0e1320]",
    theadBorder: isLight ? "border-[#dde2ef]" : "border-[#1a2235]",
    rowBorder: isLight ? "border-[#eef0f6]" : "border-[#181e2c]",
    txt1: isLight ? "text-[#111827]" : "text-[#e8edf5]",
    txt2: isLight ? "text-[#4b5563]" : "text-[#8a95a8]",
    txt3: isLight ? "text-[#9ca3af]" : "text-[#4e5a6e]",
    input: isLight
      ? "bg-[#f0f2f8] border-[#dde2ef] text-[#111827] placeholder-[#9ca3af]"
      : "bg-[#0d1320] border-[#1e2638] text-[#e8edf5] placeholder-[#4e5a6e]",
    divider: isLight ? "bg-[#dde2ef]" : "bg-[#1e2638]",
    filterBottom: isLight
      ? "border-[#eef0f6] bg-[#f8f9fd]"
      : "border-[#181e2c] bg-[#0d1120]",
    pagination: isLight
      ? "bg-[#f8f9fc] border-[#e4e8f0]"
      : "bg-[#0e1320] border-[#1e2638]",
    pgBtn: isLight
      ? "bg-white border-[#dde2ef] text-[#374151] hover:bg-[#f0f2f8]"
      : "bg-[#111620] border-[#1e2638] text-[#8a95a8] hover:bg-[#161c28]",
    statCard: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    totalRow: isLight
      ? "bg-[#eff6ff] border-t-2 border-[#bfdbfe]"
      : "bg-[#0a0e1a] border-t-2 border-[#1e3a5f]/40",
    dateHeader: isLight
      ? "bg-[#f0f2f8] border-y border-[#dde2ef]"
      : "bg-[#0e1320] border-y border-[#1a2235]",
    dateSubtotal: isLight
      ? "bg-[#f5f8ff] border-b-2 border-[#bfdbfe]"
      : "bg-[#080d18] border-b-2 border-[#1e3a5f]/30",
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const [y, m, day] = d.split("-");
    if (!y || !m || !day) return d;
    return `${day}-${m}-${y}`;
  };

  const formatDateInput = (date) => {
    if (!date) return "";
    const [y, m, d] = date.split("-");
    return `${m}/${d}/${y}`;
  };

  // ─── Fetch gstEnabled from company.php — identical to MySales ───────────────
  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const res = await axios.get(`${API_BASE}/company.php`);
        if (res.data.status === "success" && res.data.data?.length) {
          const c = res.data.data[0];
          setGstEnabled(String(c.gstin_type) !== "1");
          setQuotMode(String(c.purchase_item_mode) === "0");
        }
      } catch {
        /* silent */
      }
    };
    fetchCompany();
    window.addEventListener("companyTypeChanged", fetchCompany);
    return () => window.removeEventListener("companyTypeChanged", fetchCompany);
  }, []);

  // ─── GROUP by invoice_date ───────────────────────────────────────────────────
  const groupByDate = (rows) => {
    const map = {};
    rows.forEach((p) => {
      const key = p.invoice_date ? p.invoice_date.split("T")[0] : "unknown";
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    return Object.keys(map)
      .sort((a, b) => (a > b ? -1 : 1))
      .map((date) => {
        const dateRows = map[date];
        const sub = dateRows.reduce(
          (acc, p) => {
            acc.disc += parseFloat(p.invoice_disc_amt || 0);
            acc.cgst += parseFloat(p.invoice_cgst_amt || 0);
            acc.sgst += parseFloat(p.invoice_sgst_amt || 0);
            acc.igst += parseFloat(p.invoice_igst_amt || 0);
            acc.taxable += parseFloat(p.invoice_taxable || 0);
            acc.tax += parseFloat(p.invoice_tax_amt || 0);
            acc.total += parseFloat(p.paid_amount || 0);
            return acc;
          },
          { disc: 0, cgst: 0, sgst: 0, igst: 0, taxable: 0, tax: 0, total: 0 },
        );
        return { date, rows: dateRows, subtotals: sub };
      });
  };

  const buildFlatRows = (rows) => {
    const groups = groupByDate(rows);
    const flat = [];
    groups.forEach(({ date, rows: dateRows, subtotals }) => {
      flat.push({
        _type: "dateHeader",
        date,
        count: dateRows.length,
        subtotals,
      });
      dateRows.forEach((p) => flat.push({ _type: "sale", ...p }));
      flat.push({
        _type: "dateSubtotal",
        date,
        count: dateRows.length,
        subtotals,
      });
    });
    return flat;
  };

  const flatRows = buildFlatRows(filteredPrebills);
  const totalPages = Math.ceil(flatRows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRows = flatRows.slice(startIndex, endIndex);

  const totals = filteredPrebills.reduce(
    (acc, p) => {
      acc.disc += parseFloat(p.invoice_disc_amt || 0);
      acc.cgst += parseFloat(p.invoice_cgst_amt || 0);
      acc.sgst += parseFloat(p.invoice_sgst_amt || 0);
      acc.igst += parseFloat(p.invoice_igst_amt || 0);
      acc.taxable += parseFloat(p.invoice_taxable || 0);
      acc.tax += parseFloat(p.invoice_tax_amt || 0);
      acc.total += parseFloat(p.paid_amount || 0);
      return acc;
    },
    { disc: 0, cgst: 0, sgst: 0, igst: 0, taxable: 0, tax: 0, total: 0 },
  );

  // ─── Dynamic colspan — same formula as MySales ───────────────────────────────
  // Columns: # TxnNo InvoiceNo Date Customer Place Disc% DiscAmt [CGST SGST IGST Taxable Tax] Total Actions
  // No GST: 9 cols  |  GST: 14 cols  (+1 for checkbox col: MySales has checkbox, prebills doesn't)
  const colSpanFull = gstEnabled ? 14 : 9;

  const loadPrebills = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    try {
      const res = await axios.get(
        `${API_BASE}/prebill.php?from_date=${fromDate}&to_date=${toDate}`,
      );
      if (res.data.status === "success") {
        const sorted = [...res.data.data].sort((a, b) => {
          const da = (a.invoice_date || "").split("T")[0];
          const db = (b.invoice_date || "").split("T")[0];
          return da > db ? -1 : da < db ? 1 : 0;
        });
        setPrebills(sorted);
        setFilteredPrebills(sorted);
      }
    } catch {
      showPopup("error", "Error", "Failed to load prebills");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fromDate && toDate) loadPrebills();
  }, [fromDate, toDate]);

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  // Recompute the visible list whenever data, search text or status filter changes
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = prebills;
    if (q) {
      list = list.filter(
        (p) =>
          p.invoice_no?.toLowerCase().includes(q) ||
          p.customer_name?.toLowerCase().includes(q) ||
          p.transaction_number?.toLowerCase().includes(q) ||
          p.place_of_supply?.toLowerCase().includes(q),
      );
    }
    if (quotMode && statusFilter !== "all") {
      list = list.filter((p) =>
        statusFilter === "converted"
          ? String(p.converted_status) === "1"
          : String(p.converted_status) !== "1",
      );
    }
    setFilteredPrebills(list);
  }, [prebills, searchQuery, statusFilter, quotMode]);

  const showPopup = (type, title, message, id = null) => {
    setPopup({ show: true, type, title, message, id });
    if (type !== "delete")
      setTimeout(() => setPopup((p) => ({ ...p, show: false })), 3000);
  };

  const confirmDelete = async (id) => {
    try {
      const res = await axios.post(`${API_BASE}/prebill.php`, {
        action: "delete",
        id,
      });
      if (res.data.status === "success") {
        setPopup((p) => ({ ...p, show: false }));
        loadPrebills();
        showPopup("success", "Deleted!", "Prebill deleted successfully!");
      } else {
        showPopup(
          "error",
          "Error",
          res.data.message || "Failed to delete prebill",
        );
      }
    } catch {
      showPopup("error", "Error", "Error deleting prebill");
    }
  };

  // ─── EXPORTS ────────────────────────────────────────────────────────────────
  const exportToCSV = () => {
    if (!filteredPrebills.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const headers = [
      "S.No",
      "Txn No",
      "Invoice No",
      "Date",
      "Customer",
      "Place of Supply",
      "Disc%",
      "Disc Amt",
      ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
      "Total",
    ];
    const rows = filteredPrebills.map((p, i) => [
      i + 1,
      p.transaction_number,
      p.invoice_no,
      fmtDate(p.invoice_date),
      p.customer_name,
      p.place_of_supply,
      parseFloat(p.invoice_disc_per || 0).toFixed(2),
      parseFloat(p.invoice_disc_amt || 0).toFixed(2),
      ...(gstEnabled
        ? [
            parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
            parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
            parseFloat(p.invoice_igst_amt || 0).toFixed(2),
            parseFloat(p.invoice_taxable || 0).toFixed(2),
            parseFloat(p.invoice_tax_amt || 0).toFixed(2),
          ]
        : []),
      parseFloat(p.paid_amount || 0).toFixed(2),
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `prebills_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully!");
  };

  const exportToExcel = () => {
    if (!filteredPrebills.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const data = filteredPrebills.map((p, i) => ({
      "S.No": i + 1,
      "Txn No": p.transaction_number,
      "Invoice No": p.invoice_no,
      Date: fmtDate(p.invoice_date),
      Customer: p.customer_name,
      "Place of Supply": p.place_of_supply,
      "Disc%": parseFloat(p.invoice_disc_per || 0).toFixed(2),
      "Disc Amt": parseFloat(p.invoice_disc_amt || 0).toFixed(2),
      ...(gstEnabled
        ? {
            CGST: parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
            SGST: parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
            IGST: parseFloat(p.invoice_igst_amt || 0).toFixed(2),
            Taxable: parseFloat(p.invoice_taxable || 0).toFixed(2),
            Tax: parseFloat(p.invoice_tax_amt || 0).toFixed(2),
          }
        : {}),
      Total: parseFloat(p.paid_amount || 0).toFixed(2),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Prebills");
    XLSX.writeFile(wb, `prebills_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully!");
  };

  const exportToPDF = () => {
    if (!filteredPrebills.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }

    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pw = doc.internal.pageSize.getWidth();
      
      doc.setFontSize(16);
      doc.text(quotMode ? "Quotation Report" : "Prebill Report", pw / 2, 15, { align: "center" });
      
      doc.setFontSize(10);
      doc.text(
        `From: ${formatDateInput(fromDate)}   To: ${formatDateInput(toDate)}`,
        pw / 2,
        22,
        { align: "center" }
      );

      const pdfHead = [
        "S.No",
        "Txn No",
        "Invoice No",
        "Date",
        "Customer",
        "Place",
        "Disc%",
        "Disc Amt",
        ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
        "Total",
      ];

      const pdfBody = filteredPrebills.map((p, i) => {
        const customerName = p.customer_name ? String(p.customer_name) : "-";
        const placeOfSupply = p.place_of_supply ? String(p.place_of_supply) : "-";

        return [
          i + 1,
          p.transaction_number || "-",
          p.invoice_no || "-",
          fmtDate(p.invoice_date),
          customerName !== "-" ? customerName.substring(0, 12) : "-",
          placeOfSupply !== "-" ? placeOfSupply.substring(0, 10) : "-",
          parseFloat(p.invoice_disc_per || 0).toFixed(2),
          parseFloat(p.invoice_disc_amt || 0).toFixed(2),
          ...(gstEnabled
            ? [
                parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
                parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
                parseFloat(p.invoice_igst_amt || 0).toFixed(2),
                parseFloat(p.invoice_taxable || 0).toFixed(2),
                parseFloat(p.invoice_tax_amt || 0).toFixed(2),
              ]
            : []),
          parseFloat(p.paid_amount || 0).toFixed(2),
        ];
      });

      autoTable(doc, {
        head: [pdfHead],
        body: pdfBody,
        startY: 28,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 10, right: 5, bottom: 5, left: 5 },
      });

      doc.save(`prebills_${fromDate}_to_${toDate}.pdf`);
      showPopup("success", "Exported!", "PDF exported successfully!");
    } catch (error) {
      console.error("PDF generation crashed:", error);
      showPopup("error", "Error", "Failed to generate PDF report.");
    }
  };

  // ─── REUSABLE COMPONENTS ────────────────────────────────────────────────────
  const StatCard = ({ label, value, accent }) => (
    <div className={`rounded-xl border px-4 py-3 ${t.statCard}`}>
      <p
        className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${t.txt3}`}
      >
        {label}
      </p>
      <p className="text-[18px] font-bold" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );

  const ActionBtn = ({ onClick, title, color, bg, children }) => (
    <button
      onClick={onClick}
      title={title}
      style={{ background: bg, color }}
      className="h-[27px] px-2 rounded-[7px] flex items-center justify-center gap-1 hover:opacity-70 transition-opacity flex-shrink-0 text-[11px] font-semibold"
    >
      {children}
    </button>
  );

  // ─── GST BADGE — same as MySales ────────────────────────────────────────────
  const GstBadge = () => (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
        gstEnabled
          ? isLight
            ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
            : "bg-emerald-900/30 text-emerald-400 border border-emerald-700/40"
          : isLight
            ? "bg-slate-100 text-slate-500 border border-slate-200"
            : "bg-slate-800/50 text-slate-400 border border-slate-700/40"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${gstEnabled ? "bg-emerald-500" : "bg-slate-400"}`}
      />
      {gstEnabled ? "GST enabled" : "No GST"}
    </span>
  );

  const popupStyles = {
    success: {
      wrap: isLight
        ? "bg-green-50 border-green-200"
        : "bg-green-950/40 border-green-800/40",
      icon: isLight ? "bg-green-100" : "bg-green-900/40",
      text: isLight ? "text-green-700" : "text-green-300",
    },
    delete: {
      wrap: isLight
        ? "bg-amber-50 border-amber-200"
        : "bg-amber-950/40 border-amber-800/40",
      icon: isLight ? "bg-amber-100" : "bg-amber-900/40",
      text: isLight ? "text-amber-700" : "text-amber-300",
    },
    error: {
      wrap: isLight
        ? "bg-red-50 border-red-200"
        : "bg-red-950/40 border-red-800/40",
      icon: isLight ? "bg-red-100" : "bg-red-900/40",
      text: isLight ? "text-red-700" : "text-red-300",
    },
  };
  const ps = popupStyles[popup.type] || popupStyles.error;

  // ─── DATE GROUP HEADER ROW ──────────────────────────────────────────────────
  const DateHeaderRow = ({ date, count, subtotals }) => {
    const dateObj = new Date(date + "T00:00:00");
    const dayName = dateObj.toLocaleDateString("en-IN", { weekday: "long" });
    const yesterday = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    })();
    const isToday = date === todayStr();
    const isYesterday = date === yesterday;
    const label = isToday ? "Today" : isYesterday ? "Yesterday" : dayName;
    return (
      <tr className={t.dateHeader}>
        <td colSpan={colSpanFull} className="py-2 px-4">
          <div className="flex items-center gap-3">
            <span
              className="w-1 h-5 rounded-full flex-shrink-0"
              style={{ background: "#3b82f6" }}
            />
            <span
              className="text-[13px] font-bold"
              style={{ color: "#3b82f6" }}
            >
              {fmtDate(date)}
            </span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isToday
                  ? isLight
                    ? "bg-blue-100 text-blue-600"
                    : "bg-blue-900/40 text-blue-400"
                  : isYesterday
                    ? isLight
                      ? "bg-indigo-100 text-indigo-600"
                      : "bg-indigo-900/40 text-indigo-400"
                    : isLight
                      ? "bg-gray-100 text-gray-500"
                      : "bg-[#1e2638] text-[#8a95a8]"
              }`}
            >
              {label}
            </span>
            <span className={`text-[11px] ${t.txt3}`}>
              {count} order{count !== 1 ? "s" : ""}
            </span>
            <span
              className="ml-auto text-[12px] font-bold"
              style={{ color: "#3b82f6" }}
            >
              ₹{subtotals.total.toFixed(2)}
            </span>
          </div>
        </td>
      </tr>
    );
  };

  // ─── DATE SUBTOTAL ROW ──────────────────────────────────────────────────────
  const DateSubtotalRow = ({ subtotals, count }) => (
    <tr className={t.dateSubtotal}>
      <td />
      {/* Label — spans: TxnNo InvoiceNo Date Customer Place */}
      <td colSpan="5" className={`py-2 px-3 text-[11px] font-bold ${t.txt2}`}>
        Subtotal — {count} order{count !== 1 ? "s" : ""}
      </td>
      <td className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt2}`}>
        —
      </td>
      <td className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}>
        ₹{subtotals.disc.toFixed(2)}
      </td>
      {gstEnabled && (
        <>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.cgst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.sgst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.igst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.taxable.toFixed(2)}
          </td>
          <td
            className="py-2 px-3 text-right text-[11px] font-bold"
            style={{ color: "#10b981" }}
          >
            ₹{subtotals.tax.toFixed(2)}
          </td>
        </>
      )}
      <td
        className="py-2 px-3 text-right text-[11px] font-bold"
        style={{ color: "#3b82f6" }}
      >
        ₹{subtotals.total.toFixed(2)}
      </td>
      <td />
    </tr>
  );

  // ─── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen ${t.page}`}>
      {/* PAGE HEADER */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isLight ? "bg-blue-100" : "bg-blue-900/40"
          }`}
        >
          <AiOutlineFileText
            className={`text-xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
              {quotMode ? "Quotation Bills" : "Prebill Orders"}
            </h1>
            <GstBadge />
          </div>
          <p className={`text-[12px] ${t.txt3}`}>
            {filteredPrebills.length} records
            {filteredPrebills.length > 0 && (
              <span className="ml-2 font-semibold" style={{ color: "#3b82f6" }}>
                · ₹{totals.total.toFixed(2)}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* STAT CARDS */}
      {filteredPrebills.length > 0 && (
        <div
          className={`grid gap-3 mb-4 ${gstEnabled ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
        >
          <StatCard
            label="Orders"
            value={filteredPrebills.length}
            accent={isLight ? "#1d4ed8" : "#60a5fa"}
          />
          <StatCard
            label="Total amount"
            value={`₹${totals.total.toFixed(2)}`}
            accent="#3b82f6"
          />
          {gstEnabled && (
            <StatCard
              label="Total tax"
              value={`₹${totals.tax.toFixed(2)}`}
              accent="#10b981"
            />
          )}
          {gstEnabled && (
            <StatCard
              label="Taxable"
              value={`₹${totals.taxable.toFixed(2)}`}
              accent="#f59e0b"
            />
          )}
        </div>
      )}

      {/* FILTER CARD */}
      <div className={`rounded-xl border mb-4 overflow-hidden ${t.card}`}>
        <div className="flex items-center gap-2 flex-wrap p-3">
          {/* Search */}
          <div
            className={`flex items-center gap-2 flex-1 min-w-[160px] rounded-lg border px-3 py-[9px] ${t.input}`}
          >
            <FiSearch size={14} className="flex-shrink-0 opacity-40" />
            <input
              type="text"
              placeholder="Search invoice, customer, txn ID…"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-transparent text-[13px] outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearch("")}
                className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity"
              >
                <FiX size={13} />
              </button>
            )}
          </div>

          <div
            className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`}
          />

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
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors ${t.input}`}
            />
          </div>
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
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-blue-500 transition-colors ${t.input}`}
            />
          </div>

          <div
            className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`}
          />

          <div className="flex items-center gap-1 flex-shrink-0">
            {[
              { label: "Today", days: 0 },
              { label: "7D", days: 7 },
              { label: "30D", days: 30 },
              { label: "90D", days: 90 },
            ].map(({ label, days }) => (
              <button
                key={label}
                onClick={() => {
                  const d = new Date();
                  if (days > 0) d.setDate(d.getDate() - days);
                  setFromDate(d.toISOString().split("T")[0]);
                  setToDate(todayStr());
                }}
                className={`px-2.5 py-[6px] rounded-lg text-[11px] font-semibold border transition hover:opacity-80 ${t.pgBtn}`}
              >
                {label}
              </button>
            ))}
          </div>

          {quotMode && (
            <>
              <div className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`} />
              <div className="flex items-center gap-1 flex-shrink-0">
                {[
                  { label: "All", val: "all" },
                  { label: "Pending", val: "pending" },
                  { label: "Converted", val: "converted" },
                ].map(({ label, val }) => (
                  <button
                    key={val}
                    onClick={() => { setStatusFilter(val); setCurrentPage(1); }}
                    className={`px-2.5 py-[6px] rounded-lg text-[11px] font-semibold border transition hover:opacity-80 ${t.pgBtn}`}
                    style={
                      statusFilter === val
                        ? { background: "#3b82f6", color: "#fff", borderColor: "#3b82f6" }
                        : {}
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Export row */}
        <div
          className={`flex items-center gap-2 px-3 py-2.5 border-t ${t.filterBottom}`}
        >
          <span className={`text-[11px] font-medium mr-1 ${t.txt3}`}>
            Export as
          </span>
          {[
            {
              label: "CSV",
              icon: <FaFileCsv size={11} />,
              fn: exportToCSV,
              color: "#16a34a",
              bg: "rgba(34,197,94,0.12)",
              border: "rgba(34,197,94,0.3)",
            },
            {
              label: "Excel",
              icon: <FaFileExcel size={11} />,
              fn: exportToExcel,
              color: "#059669",
              bg: "rgba(16,185,129,0.12)",
              border: "rgba(16,185,129,0.3)",
            },
            {
              label: "PDF",
              icon: <FaFilePdf size={11} />,
              fn: exportToPDF,
              color: "#dc2626",
              bg: "rgba(239,68,68,0.12)",
              border: "rgba(239,68,68,0.3)",
            },
          ].map(({ label, icon, fn, color, bg, border }) => (
            <button
              key={label}
              onClick={fn}
              disabled={!filteredPrebills.length}
              style={{ background: bg, color, border: `0.5px solid ${border}` }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>

      {/* POPUP MODAL */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
          <div
            className={`rounded-2xl border w-full max-w-[340px] p-6 ${ps.wrap}`}
          >
            <div className="flex justify-center mb-4">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center ${ps.icon}`}
              >
                {popup.type === "success" && (
                  <svg
                    className={`w-7 h-7 ${ps.text}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
                {popup.type === "delete" && (
                  <svg
                    className={`w-7 h-7 ${ps.text}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                )}
                {popup.type === "error" && (
                  <svg
                    className={`w-7 h-7 ${ps.text}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                )}
              </div>
            </div>
            <h3
              className={`text-center text-[17px] font-bold mb-1.5 ${ps.text}`}
            >
              {popup.title}
            </h3>
            <p className={`text-center text-[13px] mb-5 ${t.txt2}`}>
              {popup.message}
            </p>
            {popup.type === "delete" ? (
              <div className="flex gap-2">
                <button
                  onClick={() => confirmDelete(popup.id)}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold rounded-xl transition"
                >
                  Delete
                </button>
                <button
                  onClick={() => setPopup((p) => ({ ...p, show: false }))}
                  className={`flex-1 py-2.5 text-[13px] font-semibold rounded-xl transition ${isLight ? "bg-gray-200 hover:bg-gray-300 text-gray-800" : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"}`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPopup((p) => ({ ...p, show: false }))}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold rounded-xl transition"
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className={`rounded-xl border overflow-hidden ${t.card}`}>
        <div className="overflow-x-auto">
          <table
            className="w-full text-[12.5px]"
            style={{ minWidth: gstEnabled ? 1300 : 820 }}
          >
            <thead className={`${t.thead} border-b ${t.theadBorder}`}>
              <tr>
                {["#", "Txn No", "Invoice No", "Date", "Customer", "Place"].map(
                  (h) => (
                    <th
                      key={h}
                      className={`text-left py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                    >
                      {h}
                    </th>
                  ),
                )}
                {["Disc%", "Disc Amt"].map((h) => (
                  <th
                    key={h}
                    className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                  >
                    {h}
                  </th>
                ))}
                {gstEnabled &&
                  ["CGST", "SGST", "IGST", "Taxable", "Tax"].map((h) => (
                    <th
                      key={h}
                      className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                    >
                      {h}
                    </th>
                  ))}
                <th
                  className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                >
                  Total
                </th>
                <th
                  className={`text-center py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={colSpanFull} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-2 border-t-transparent"
                        style={{
                          borderColor: "#3b82f6",
                          borderTopColor: "transparent",
                        }}
                      />
                      <span className={`text-[12px] ${t.txt3}`}>
                        Loading prebills…
                      </span>
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td colSpan={colSpanFull} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <HiOutlineDocumentReport
                        className={`text-4xl ${t.txt3}`}
                      />
                      <p className={`text-[13px] ${t.txt3}`}>
                        No prebills found for {fmtDate(fromDate)} –{" "}
                        {fmtDate(toDate)}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {currentRows.map((row) => {
                    if (row._type === "dateHeader") {
                      return (
                        <DateHeaderRow
                          key={`dh-${row.date}`}
                          date={row.date}
                          count={row.count}
                          subtotals={row.subtotals}
                        />
                      );
                    }
                    if (row._type === "dateSubtotal") {
                      return (
                        <DateSubtotalRow
                          key={`ds-${row.date}`}
                          subtotals={row.subtotals}
                          count={row.count}
                        />
                      );
                    }

                    const p = row;
                    const saleSerial =
                      filteredPrebills.findIndex((s) => s.id === p.id) + 1;

                    return (
                      <tr
                        key={p.id}
                        className={`border-b transition-colors ${t.rowBorder} ${t.cardHover}`}
                      >
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>
                          {saleSerial}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[11px] ${t.txt2}`}
                        >
                          {p.transaction_number}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className="font-semibold"
                            style={{ color: "#3b82f6" }}
                          >
                            {p.invoice_no}
                          </span>
                          {quotMode && (
                            String(p.converted_status) === "1" ? (
                              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 whitespace-nowrap">
                                Converted{p.converted_invoice_no ? ` → ${p.converted_invoice_no}` : ""}
                              </span>
                            ) : (
                              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                Pending
                              </span>
                            )
                          )}
                        </td>
                        <td className={`py-2.5 px-3 ${t.txt2}`}>
                          {fmtDate(p.invoice_date)}
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>
                          {p.customer_name}
                        </td>
                        <td className={`py-2.5 px-3 ${t.txt2}`}>
                          {p.place_of_supply}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                          {parseFloat(p.invoice_disc_per || 0).toFixed(2)}%
                        </td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                          ₹{parseFloat(p.invoice_disc_amt || 0).toFixed(2)}
                        </td>
                        {gstEnabled && (
                          <>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_cgst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_sgst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_igst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_taxable || 0).toFixed(2)}
                            </td>
                            <td
                              className="py-2.5 px-3 text-right font-medium"
                              style={{ color: "#10b981" }}
                            >
                              ₹{parseFloat(p.invoice_tax_amt || 0).toFixed(2)}
                            </td>
                          </>
                        )}
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}
                        >
                          ₹{parseFloat(p.paid_amount || 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex gap-1 justify-center">
                            {(() => {
                              const isConverted = quotMode && String(p.converted_status) === "1";
                              return (
                                <>
                                  {quotMode && !isConverted && (
                                    <ActionBtn
                                      onClick={() =>
                                        navigate(`/sales?from_quotation=${p.transaction_number}`)
                                      }
                                      title="Convert to Sale"
                                      color="#f97316"
                                      bg={isLight ? "rgba(249,115,22,0.1)" : "rgba(249,115,22,0.15)"}
                                    >
                                      <FiRepeat size={11} /> Sale
                                    </ActionBtn>
                                  )}
                                  {!isConverted && (
                                    <ActionBtn
                                      onClick={() =>
                                        navigate(`/sales?transaction_number=${p.transaction_number}`)
                                      }
                                      title="Edit"
                                      color="#3b82f6"
                                      bg={isLight ? "rgba(59,130,246,0.1)" : "rgba(59,130,246,0.15)"}
                                    >
                                      <FiEdit size={11} />
                                    </ActionBtn>
                                  )}
                                  <ActionBtn
                                    onClick={() =>
                                      navigate(
                                        `/reprint/${p.transaction_number}?size=a4&print=true&from=my-prebills`,
                                      )
                                    }
                                    title="Print"
                                    color="#22c55e"
                                    bg={isLight ? "rgba(34,197,94,0.1)" : "rgba(34,197,94,0.15)"}
                                  >
                                    <FiPrinter size={11} />
                                  </ActionBtn>
                                  {!isConverted && (
                                    <ActionBtn
                                      onClick={() =>
                                        showPopup(
                                          "delete",
                                          "Delete Confirm",
                                          "Are you sure you want to delete this prebill?",
                                          p.id,
                                        )
                                      }
                                      title="Delete"
                                      color="#ef4444"
                                      bg={isLight ? "rgba(239,68,68,0.1)" : "rgba(239,68,68,0.15)"}
                                    >
                                      <FiTrash size={11} />
                                    </ActionBtn>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* GRAND TOTAL ROW */}
                  <tr className={t.totalRow}>
                    <td />
                    <td
                      colSpan="5"
                      className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                    >
                      Grand Total — {filteredPrebills.length} records
                    </td>
                    <td
                      className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt2}`}
                    >
                      —
                    </td>
                    <td
                      className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                    >
                      ₹{totals.disc.toFixed(2)}
                    </td>
                    {gstEnabled && (
                      <>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.cgst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.sgst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.igst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.taxable.toFixed(2)}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: "#10b981" }}
                        >
                          ₹{totals.tax.toFixed(2)}
                        </td>
                      </>
                    )}
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: "#3b82f6" }}
                    >
                      ₹{totals.total.toFixed(2)}
                    </td>
                    <td />
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {flatRows.length > itemsPerPage && (
          <div
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t ${t.pagination}`}
          >
            <p className={`text-[12px] ${t.txt3}`}>
              Showing{" "}
              <span className="font-semibold" style={{ color: "#3b82f6" }}>
                {startIndex + 1}
              </span>
              {" – "}
              <span className="font-semibold" style={{ color: "#3b82f6" }}>
                {Math.min(endIndex, flatRows.length)}
              </span>
              {" of "}
              <span className="font-semibold" style={{ color: "#3b82f6" }}>
                {filteredPrebills.length}
              </span>
              {" prebills"}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
              >
                <FaChevronLeft size={9} /> Prev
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
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
              >
                Next <FaChevronRight size={9} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}