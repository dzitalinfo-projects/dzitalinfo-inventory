import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiSearch, FiX, FiPrinter } from "react-icons/fi";
import { AiOutlineShoppingCart } from "react-icons/ai";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
} from "react-icons/fa";
import { HiOutlineDocumentReport } from "react-icons/hi";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

export default function MyPurchases() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const pageCheckboxRef = useRef(null);

  const todayStr = () => new Date().toISOString().split("T")[0];

  const [purchases, setPurchases] = useState([]);
  const [filteredPurchases, setFilteredPurchases] = useState([]);
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(todayStr());
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all"); // all | purchases | credit_note
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [gstEnabled, setGstEnabled] = useState(true);
  const navigate = useNavigate();
  const [printModal, setPrintModal] = useState({ show: false, txn: "" });
  const sortByDateDesc = (arr) =>
    [...arr].sort(
      (a, b) => new Date(b.invoice_date) - new Date(a.invoice_date),
    );

    useEffect(() => {
  const s = searchQuery.trim().toLowerCase();
  const list = purchases.filter((p) => {
    if (typeFilter !== "all" && p.master_data !== typeFilter) return false;
    if (!s) return true;
    return (
      p.invoice_no?.toLowerCase().includes(s) ||
      p.customer_name?.toLowerCase().includes(s) ||
      p.transaction_number?.toLowerCase().includes(s) ||
      p.place_of_supply?.toLowerCase().includes(s)
    );
  });
    setFilteredPurchases(sortByDateDesc(list));
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [purchases, searchQuery, typeFilter]);

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
    isBulk: false,
  });

  // ─── THEME ─────────────────────────────────────────────────────────────────
  const t = {
    page: isLight ? "bg-[#f4f6fb]" : "bg-[#0b0f14]",
    card: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    cardHover: isLight ? "hover:bg-[#f8f9fc]" : "hover:bg-[#161c28]",
    thead: isLight ? "bg-[#f0f2f8]" : "bg-[#0e1320]",
    theadBorder: isLight ? "border-[#dde2ef]" : "border-[#1a2235]",
    rowBorder: isLight ? "border-[#eef0f6]" : "border-[#181e2c]",
    rowSel: isLight ? "bg-blue-50" : "bg-blue-950/30",
    rowCN: isLight ? "bg-orange-50" : "bg-orange-950/20",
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
    bulkBar: isLight
      ? "bg-blue-50 border-blue-200"
      : "bg-blue-950/40 border-blue-800/50",
    statCard: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    totalRow: isLight
      ? "bg-[#eef2ff] border-t-2 border-[#c7d2fe]"
      : "bg-[#0f1428] border-t-2 border-[#2a3560]",
  };

  const formatDateInput = (date) => {
    if (!date) return "";
    const [y, m, d] = date.split("-");
    return `${m}/${d}/${y}`;
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const [y, m, day] = d.split("-");
    if (!y || !m || !day) return d;
    return `${day}-${m}-${y}`;
  };

  const totalPages = Math.ceil(filteredPurchases.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRows = filteredPurchases.slice(startIndex, endIndex);

  const isPageFullySelected =
    currentRows.length > 0 && currentRows.every((p) => selectedIds.has(p.id));
  const isAllSelected =
    filteredPurchases.length > 0 &&
    selectedIds.size === filteredPurchases.length;
  const isPageIndeterminate =
    currentRows.some((p) => selectedIds.has(p.id)) && !isPageFullySelected;

  useEffect(() => {
    if (!pageCheckboxRef.current) return;
    pageCheckboxRef.current.indeterminate = isPageIndeterminate;
    pageCheckboxRef.current.checked = isPageFullySelected;
  }, [selectedIds, currentRows, isPageFullySelected, isPageIndeterminate]);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const res = await axios.get(`${API_BASE}/company.php`);
        if (res.data.status === "success" && res.data.data?.length) {
          const c = res.data.data[0];
          setGstEnabled(String(c.gstin_type) !== "1");
        }
      } catch {
        // silent
      }
    };
    fetchCompany();
    window.addEventListener("companyTypeChanged", fetchCompany);
    return () => window.removeEventListener("companyTypeChanged", fetchCompany);
  }, []);

  useEffect(() => {
    if (fromDate && toDate) loadPurchases();
  }, [fromDate, toDate]);

  const loadPurchases = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    setSelectedIds(new Set());
    try {
      const res = await axios.get(
        `${API_BASE}/purchase.php?from_date=${fromDate}&to_date=${toDate}`,
      );
      if (res.data.status === "success") {
        const sorted = sortByDateDesc(res.data.data);
        setPurchases(sorted);
        setFilteredPurchases(sorted);
      } else {
        setPurchases([]);
        setFilteredPurchases([]);
      }
    } catch {
      showPopup("error", "Error", "Failed to load purchases");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
    setSelectedIds(new Set());
    if (!query.trim()) {
      setFilteredPurchases(purchases);
      return;
    }
    const s = query.toLowerCase();
    setFilteredPurchases(
      sortByDateDesc(
        purchases.filter(
          (p) =>
            p.invoice_no?.toLowerCase().includes(s) ||
            p.customer_name?.toLowerCase().includes(s) ||
            p.transaction_number?.toLowerCase().includes(s) ||
            p.place_of_supply?.toLowerCase().includes(s),
        ),
      ),
    );
  };

  const toggleSelectPage = () => {
    const next = new Set(selectedIds);
    if (isPageFullySelected) {
      currentRows.forEach((p) => next.delete(p.id));
    } else {
      currentRows.forEach((p) => next.add(p.id));
    }
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPurchases.map((p) => p.id)));
    }
  };

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const clearSelection = () => setSelectedIds(new Set());
      // ── Dynamic print URL (client code from localStorage) ──
  const PRINT_ROUTES = {
    a4: "purchase-invoice",
    a5: "purchase-invoice-a5",
    thermal: "purchase-thermal",
  };

  const buildPrintPath = (type, txn) => {
    const clientCode = localStorage.getItem("client_code") || "";
    const base = `/${PRINT_ROUTES[type]}/${encodeURIComponent(txn)}`;
    return clientCode ? `${base}/${encodeURIComponent(clientCode)}` : base;
  };

  const handlePrintSelect = (type) => {
    const path = buildPrintPath(type, printModal.txn);
    setPrintModal({ show: false, txn: "" });
    navigate(type === "thermal" ? path : `${path}?print=true&from=my-purchases`);
  };

  const showPopup = (type, title, message, id = null, isBulk = false) => {
    setPopup({ show: true, type, title, message, id, isBulk });
    if (type !== "delete")
      setTimeout(() => setPopup((p) => ({ ...p, show: false })), 3000);
  };

  const confirmDelete = async (id) => {
    try {
      if (popup.isBulk) {
        await Promise.all(
          [...selectedIds].map((sid) =>
            axios.post(`${API_BASE}/purchase.php`, {
              action: "delete",
              id: sid,
            }),
          ),
        );
        const count = selectedIds.size;
        setPopup((p) => ({ ...p, show: false }));
        clearSelection();
        loadPurchases();
        showPopup("success", "Deleted!", `${count} purchases deleted.`);
      } else {
        const res = await axios.post(`${API_BASE}/purchase.php`, {
          action: "delete",
          id,
        });
        if (res.data.status === "success") {
          setPopup((p) => ({ ...p, show: false }));
          loadPurchases();
          showPopup("success", "Deleted!", "Purchase deleted successfully!");
        } else {
          showPopup("error", "Error", res.data.message || "Failed to delete");
        }
      }
    } catch {
      showPopup("error", "Error", "Error deleting purchase");
    }
  };

  const totals = filteredPurchases.reduce(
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

  const exportToCSV = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const headers = [
      "S.No",
      "Txn No",
      "Invoice No",
      "Date",
      "Supplier",
      "Place of Supply",
      "Disc%",
      "Disc Amt",
      ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
      "Total",
    ];
    const rows = filteredPurchases.map((p, i) => [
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
    a.download = `purchases_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully!");
  };

  const exportToExcel = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const data = filteredPurchases.map((p, i) => ({
      "S.No": i + 1,
      "Txn No": p.transaction_number,
      "Invoice No": p.invoice_no,
      Date: fmtDate(p.invoice_date),
      Supplier: p.customer_name,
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
    XLSX.utils.book_append_sheet(wb, ws, "Purchases");
    XLSX.writeFile(wb, `purchases_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully!");
  };

  const exportToPDF = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const doc = new jsPDF("l", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    doc.setFontSize(16);
    doc.text("Purchase History Report", pw / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(
      `From: ${formatDateInput(fromDate)}   To: ${formatDateInput(toDate)}`,
      pw / 2,
      22,
      { align: "center" },
    );
    const pdfHead = [
      "S.No",
      "Txn No",
      "Invoice No",
      "Date",
      "Supplier",
      "Place",
      "Disc%",
      "Disc Amt",
      ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
      "Total",
    ];
    const pdfBody = filteredPurchases.map((p, i) => [
      i + 1,
      p.transaction_number,
      p.invoice_no,
      fmtDate(p.invoice_date),
      p.customer_name.substring(0, 12),
      p.place_of_supply.substring(0, 10),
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
    doc.autoTable({
      head: [pdfHead],
      body: pdfBody,
      startY: 28,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { top: 10, right: 5, bottom: 5, left: 5 },
    });
    doc.save(`purchases_${fromDate}_to_${toDate}.pdf`);
    showPopup("success", "Exported!", "PDF exported successfully!");
  };

  // ─── SMALL REUSABLE COMPONENTS ───────────────────────────────────────────────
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

  return (
    <div className={`min-h-screen ${t.page}`}>
      {/* PAGE HEADER */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isLight ? "bg-blue-100" : "bg-blue-900/40"}`}
        >
          <AiOutlineShoppingCart
            className={`text-xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
              Purchase Orders
            </h1>
            <GstBadge />
          </div>
          <p className={`text-[12px] ${t.txt3}`}>
            {filteredPurchases.length} records
            {filteredPurchases.length > 0 && (
              <span className="ml-2 text-blue-500 font-semibold">
                · ₹{totals.total.toFixed(2)}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* STAT CARDS */}
      {filteredPurchases.length > 0 && (
        <div
          className={`grid gap-3 mb-4 ${gstEnabled ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
        >
          <StatCard
            label="Orders"
            value={filteredPurchases.length}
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
          {/* ── Search ── */}
          <div
            className={`flex items-center gap-2 flex-1 min-w-[160px] rounded-lg border px-3 py-[9px] ${t.input}`}
          >
            <FiSearch size={14} className="flex-shrink-0 opacity-40" />
            <input
              type="text"
              placeholder="Search invoice, supplier, txn ID…"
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

                    {/* ── Type filter dropdown ── */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`flex-shrink-0 rounded-lg border px-2.5 py-[9px] text-[12px] font-medium outline-none cursor-pointer focus:border-blue-500 transition-colors ${t.input}`}
          >
            <option value="all">All</option>
            <option value="purchases">Purchase</option>
            <option value="credit_note">Credit Note (Purchase Return)</option>
          </select>

          <div
            className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`}
          />

          {/* ── From date ── */}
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

          {/* ── To date ── */}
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

          {/* ── Quick date shortcuts ── */}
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
        </div>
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
              disabled={!filteredPurchases.length}
              style={{ background: bg, color, border: `0.5px solid ${border}` }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>

      {/* BULK ACTION BAR */}
      {selectedIds.size > 0 && (
        <div
          className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border mb-4 ${t.bulkBar}`}
        >
          <span className="flex items-center gap-2 text-[13px] font-semibold text-blue-500">
            <FaCheckSquare size={13} />
            {selectedIds.size} row{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
              isAllSelected
                ? isLight
                  ? "bg-green-100 text-green-700"
                  : "bg-green-900/40 text-green-300"
                : isLight
                  ? "bg-blue-100 text-blue-700"
                  : "bg-blue-800/50 text-blue-300"
            }`}
          >
            {isAllSelected
              ? `All ${filteredPurchases.length} purchases`
              : `${selectedIds.size} of ${filteredPurchases.length}`}
          </span>
          {!isAllSelected && (
            <button
              onClick={toggleSelectAll}
              className={`text-[12px] px-2.5 py-1 rounded-lg border font-medium transition ${
                isLight
                  ? "border-green-300 text-green-700 hover:bg-green-50"
                  : "border-green-500/40 text-green-400 hover:bg-green-900/30"
              }`}
            >
              Select all {filteredPurchases.length}
            </button>
          )}
          {isAllSelected && (
            <button
              onClick={clearSelection}
              className={`text-[12px] px-2.5 py-1 rounded-lg border font-medium transition ${
                isLight
                  ? "border-slate-300 text-slate-600 hover:bg-slate-100"
                  : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"
              }`}
            >
              Deselect all
            </button>
          )}
          <button
            onClick={() =>
              showPopup(
                "delete",
                "Delete Selected",
                `Delete ${selectedIds.size} purchase(s)?`,
                null,
                true,
              )
            }
            style={{
              background: "rgba(239,68,68,0.12)",
              color: "#ef4444",
              border: "0.5px solid rgba(239,68,68,0.3)",
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold hover:opacity-80 transition"
          >
            <FiTrash size={11} /> Delete selected
          </button>
          <button
            onClick={clearSelection}
            className={`ml-auto flex items-center gap-1 text-[12px] transition hover:opacity-70 ${t.txt3}`}
          >
            <FiX size={12} /> Clear
          </button>
        </div>
      )}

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
                  className={`flex-1 py-2.5 text-[13px] font-semibold rounded-xl transition ${
                    isLight
                      ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                      : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
                  }`}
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
      {/* PRINT TYPE MODAL */}
      {printModal.show && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4"
          onClick={() => setPrintModal({ show: false, txn: "" })}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`rounded-2xl border w-full max-w-[320px] p-5 ${t.card}`}
          >
            <h3 className={`text-center text-[15px] font-bold mb-1 ${t.txt1}`}>
              Select Print Type
            </h3>
            <p className={`text-center text-[10px] font-mono mb-4 ${t.txt3}`}>
              {printModal.txn}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "a4", label: "A4", color: "#0ea5e9" },
                { key: "a5", label: "A5", color: "#8b5cf6" },
                { key: "thermal", label: "Thermal", color: "#a855f7" },
              ].map(({ key, label, color }) => (
                <button
                  key={key}
                  onClick={() => handlePrintSelect(key)}
                  style={{ background: `${color}1f`, color, border: `1px solid ${color}55` }}
                  className="py-3 rounded-xl text-[13px] font-bold hover:opacity-75 transition"
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPrintModal({ show: false, txn: "" })}
              className={`w-full mt-3 py-2 text-[12px] font-semibold rounded-xl transition ${
                isLight
                  ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                  : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
              }`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className={`rounded-xl border overflow-hidden ${t.card}`}>
        <div className="overflow-x-auto">
          <table
            className="w-full text-[12.5px]"
            style={{ minWidth: gstEnabled ? 1460 : 900 }}
          >
            <thead className={`${t.thead} border-b ${t.theadBorder}`}>
              <tr>
                <th className="py-3 px-3 text-center w-10">
                  <input
                    ref={pageCheckboxRef}
                    type="checkbox"
                    onChange={toggleSelectPage}
                    className="w-[15px] h-[15px] rounded accent-blue-600 cursor-pointer"
                  />
                </th>
                {["#", "Txn No", "Invoice No", "Date", "Supplier", "Place"].map(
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
                  <td
                    colSpan={gstEnabled ? 17 : 12}
                    className="text-center py-16"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent" />
                      <span className={`text-[12px] ${t.txt3}`}>
                        Loading purchases…
                      </span>
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={gstEnabled ? 17 : 12}
                    className="text-center py-16"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <HiOutlineDocumentReport
                        className={`text-4xl ${t.txt3}`}
                      />
                      <p className={`text-[13px] ${t.txt3}`}>
                        No purchases found for {fmtDate(fromDate)} –{" "}
                        {fmtDate(toDate)}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {currentRows.map((p, idx) => {
                    const isSel = selectedIds.has(p.id);
                    const isCN = p.master_data === "credit_note";
                    return (
                      <tr
                        key={p.id}
                        className={`border-b transition-colors ${t.rowBorder} ${isSel ? t.rowSel : isCN ? t.rowCN : t.cardHover}`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleRow(p.id)}
                            className="w-[15px] h-[15px] rounded accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>
                          {startIndex + idx + 1}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[11px] ${t.txt2}`}
                        >
                          {p.transaction_number}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-blue-500">
                            {p.invoice_no}
                          </span>
                          {isCN && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md font-bold bg-orange-100 text-orange-600">
                              CN
                            </span>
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

                        {/* ── ACTIONS ── */}
                        <td className="py-2.5 px-3">
                          <div className="flex gap-1 justify-center flex-wrap">
                            {/* Edit */}
                            <ActionBtn
                              onClick={() =>
                                navigate(
                                  `/purchase?transaction_number=${p.transaction_number}`,
                                )
                              }
                              title="Edit"
                              color="#3b82f6"
                              bg={
                                isLight
                                  ? "rgba(59,130,246,0.1)"
                                  : "rgba(59,130,246,0.15)"
                              }
                            >
                              <FiEdit size={11} />
                            </ActionBtn>

                                                       {/* Print */}
                            <ActionBtn
                              onClick={() =>
                                setPrintModal({ show: true, txn: p.transaction_number })
                              }
                              title="Print"
                              color="#0ea5e9"
                              bg={
                                isLight
                                  ? "rgba(14,165,233,0.1)"
                                  : "rgba(14,165,233,0.15)"
                              }
                            >
                              <FiPrinter size={12} />
                            </ActionBtn>

                            {/* Delete */}
                            <ActionBtn
                              onClick={() =>
                                showPopup(
                                  "delete",
                                  "Confirm Delete",
                                  "Delete this purchase?",
                                  p.id,
                                )
                              }
                              title="Delete"
                              color="#ef4444"
                              bg={
                                isLight
                                  ? "rgba(239,68,68,0.1)"
                                  : "rgba(239,68,68,0.15)"
                              }
                            >
                              <FiTrash size={11} />
                            </ActionBtn>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* TOTALS ROW */}
                  <tr className={t.totalRow}>
                    <td />
                    <td
                      colSpan="7"
                      className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                    >
                      Total — {filteredPurchases.length} records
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
        {filteredPurchases.length > itemsPerPage && (
          <div
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t ${t.pagination}`}
          >
            <p className={`text-[12px] ${t.txt3}`}>
              Showing{" "}
              <span className="text-blue-400 font-semibold">
                {startIndex + 1}
              </span>
              {" – "}
              <span className="text-blue-400 font-semibold">
                {Math.min(endIndex, filteredPurchases.length)}
              </span>
              {" of "}
              <span className="text-blue-400 font-semibold">
                {filteredPurchases.length}
              </span>
              {" purchases"}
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
                    className={`w-7 h-7 rounded-lg text-[12px] font-medium transition border ${
                      currentPage === page
                        ? "bg-blue-600 text-white border-blue-600"
                        : t.pgBtn
                    }`}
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
