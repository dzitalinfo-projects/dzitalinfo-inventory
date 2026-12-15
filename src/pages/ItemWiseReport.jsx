import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiSearch,
  FiPackage,
  FiShoppingCart,
  FiBarChart2,
  FiTag,
} from "react-icons/fi";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const todayStr = () => new Date().toISOString().slice(0, 10);

function fmtDate(d) {
  if (!d) return "-";
  const parts = d.split("-");
  if (parts.length !== 3) return d;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}
function fmtNum(v) {
  return parseFloat(v || 0).toFixed(2);
}

// ─── TABS ─────────────────────────────────────────────────────────────────────
const TABS = [
  {
    key: "purchase",
    label: "Purchase",
    icon: FiShoppingCart,
    color: "#3b82f6",
  },
  { key: "sale", label: "Sale", icon: FiPackage, color: "#f97316" },
  { key: "stock", label: "Stock", icon: FiBarChart2, color: "#10b981" },
  { key: "brand", label: "Brand Wise", icon: FiTag, color: "#7c3aed" },
];

// ─── COLUMN DEFINITIONS ───────────────────────────────────────────────────────
const PURCHASE_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "gstin", label: "GSTIN" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "invoice_disc_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "invoice_disc_amt", label: "Disc Amt", right: true, fmt: fmtNum },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Purchase", right: true, fmt: fmtNum },
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "cases", label: "Cases", right: true },
  { key: "pieces", label: "Pcs", right: true },
  { key: "free_cases", label: "Free Cs", right: true },
  { key: "free_pieces", label: "Free Pcs", right: true },
  { key: "total_pieces", label: "Total Pcs", right: true },
  { key: "subtotal", label: "Subtotal", right: true, fmt: fmtNum },
];

// SALE — supplier_name replaced with customer_name; gstin = customer GSTIN
const SALE_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "customer_name", label: "Customer" }, // ← was supplier_name
  { key: "customer_gstin", label: "Customer GSTIN" }, // ← customer's GSTIN
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "invoice_disc_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "invoice_disc_amt", label: "Disc Amt", right: true, fmt: fmtNum },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Pur.Price", right: true, fmt: fmtNum },
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "cases", label: "Cases", right: true },
  { key: "pieces", label: "Pcs", right: true },
  { key: "free_cases", label: "Free Cs", right: true },
  { key: "free_pieces", label: "Free Pcs", right: true },
  { key: "total_pieces", label: "Total Pcs", right: true },
  { key: "subtotal", label: "Subtotal", right: true, fmt: fmtNum },
];

// STOCK — gstin column removed entirely
const STOCK_COLS = [
  { key: "invoice_date", label: "Date", fmt: fmtDate },
  { key: "invoice_no", label: "Invoice No" },
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
  { key: "exp_date", label: "Exp", fmt: fmtDate },
  { key: "base_price", label: "Base", right: true, fmt: fmtNum },
  {
    key: "invoice_disc_per",
    label: "Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "invoice_disc_amt", label: "Disc Amt", right: true, fmt: fmtNum },
  { key: "unit_price", label: "Unit", right: true, fmt: fmtNum },
  { key: "tax", label: "Tax%", right: true, fmt: (v) => `${fmtNum(v)}%` },
  { key: "purchase_price", label: "Pur.Price", right: true, fmt: fmtNum },
  {
    key: "profit_per",
    label: "Profit%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  { key: "sale_price", label: "Sale", right: true, fmt: fmtNum },
  { key: "stock_in", label: "Stock In", right: true, fmt: fmtNum },
  { key: "stock_out", label: "Stock Out", right: true, fmt: fmtNum },
  {
    key: "stock_balance",
    label: "Balance",
    right: true,
    fmt: fmtNum,
    highlight: true,
  },
];

const BRAND_COLS = [
  { key: "brand_name", label: "Brand" },
  { key: "product_names", label: "Products" },
  { key: "stock_in", label: "Stock In", right: true, fmt: fmtNum },
  { key: "stock_out", label: "Stock Out", right: true, fmt: fmtNum },
  {
    key: "stock_balance",
    label: "Balance Qty",
    right: true,
    fmt: fmtNum,
    highlight: true,
  },
  {
    key: "purchase_value",
    label: "Purchase Value",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
  {
    key: "purchase_disc_per",
    label: "Pur Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  {
    key: "purchase_disc_amt",
    label: "Pur Disc Amt",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
  {
    key: "sale_value",
    label: "Sale Value",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
  {
    key: "sale_disc_per",
    label: "Sale Disc%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  {
    key: "sale_disc_amt",
    label: "Sale Disc Amt",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
  {
    key: "avg_tax",
    label: "Avg Tax%",
    right: true,
    fmt: (v) => `${fmtNum(v)}%`,
  },
  {
    key: "avg_mrp",
    label: "Avg MRP",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
  {
    key: "avg_sale_price",
    label: "Avg Sale Price",
    right: true,
    fmt: (v) => `₹${fmtNum(v)}`,
  },
];

const COLS_MAP = {
  purchase: PURCHASE_COLS,
  sale: SALE_COLS,
  stock: STOCK_COLS,
  brand: BRAND_COLS,
};


// Columns that get a total in the footer (Purchase & Sale only)
const SUM_KEYS = {
  purchase: [
    "cases",
    "pieces",
    "free_cases",
    "free_pieces",
    "total_pieces",
    "invoice_disc_amt",
    "subtotal",
  ],
  sale: [
    "cases",
    "pieces",
    "free_cases",
    "free_pieces",
    "total_pieces",
    "invoice_disc_amt",
    "subtotal",
  ],
};
const MONEY_SUM_KEYS = ["invoice_disc_amt", "subtotal"];

const PAGE_SIZES = [15, 25, 50, 100];

// ─── QUICK DATE PRESETS ───────────────────────────────────────────────────────
const getPresetDates = (preset) => {
  const today = new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  switch (preset) {
    case "today":
      return { from: fmt(today), to: fmt(today) };
    case "yesterday": {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      return { from: fmt(y), to: fmt(y) };
    }
    case "this_week": {
      const s = new Date(today);
      s.setDate(today.getDate() - today.getDay());
      return { from: fmt(s), to: fmt(today) };
    }
    case "this_month": {
      const s = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: fmt(s), to: fmt(today) };
    }
    case "last_month": {
      const s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const e = new Date(today.getFullYear(), today.getMonth(), 0);
      return { from: fmt(s), to: fmt(e) };
    }
    case "this_year": {
      const s = new Date(today.getFullYear(), 0, 1);
      return { from: fmt(s), to: fmt(today) };
    }
    default:
      return { from: fmt(today), to: fmt(today) };
  }
};

// ─── CACHE ────────────────────────────────────────────────────────────────────
const cache = {};
const CACHE_TTL = 2 * 60 * 1000;
function getCacheKey(type, from, to) {
  return `${type}__${from}__${to}`;
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function ItemWiseReport() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [activeTab, setActiveTab] = useState("purchase");
  const [data, setData] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  // ── NEW: GSTIN filter for Sale tab ──
  const [gstinFilter, setGstinFilter] = useState("all"); // "all" | "with" | "without"
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(todayStr());
  const [selected, setSelected] = useState(new Set());

  const searchDebounce = useRef(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const abortRef = useRef(null);

  const cols = COLS_MAP[activeTab];
  const tabColor = TABS.find((t) => t.key === activeTab)?.color ?? "#3b82f6";

  // ── THEME PALETTE ──────────────────────────────────────────────────────────
  const p = useMemo(
    () => ({
      pageBg: isLight
        ? "linear-gradient(135deg,#f8fafc 0%,#f1f5f9 50%,#e2e8f0 100%)"
        : "linear-gradient(to bottom,#0b1116,#0f1419,#0b1116)",
      headerText: isLight ? "text-slate-900" : "text-white",
      headerSubText: isLight ? "text-slate-500" : "text-slate-400",
      cardBg: isLight ? "#ffffff" : "#0f1419",
      cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #1e2d3d",
      tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
      tableHeaderText: isLight ? "text-slate-700" : "text-slate-300",
      tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
      tableRowOdd: isLight ? "bg-slate-50" : "bg-[#111820]",
      tableRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-[#161b22]",
      borderDivider: isLight ? "border-slate-200" : "border-slate-800",
      inputBg: isLight
        ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
        : "bg-[#0a0f14] border-slate-700 text-white placeholder-slate-500",
      textMuted: isLight ? "text-slate-500" : "text-slate-400",
      textPrimary: isLight ? "text-slate-900" : "text-white",
      textSecondary: isLight ? "text-slate-600" : "text-slate-300",
      filterBar: isLight
        ? "bg-white border-slate-200"
        : "bg-[#0f1419] border-slate-800",
      paginationBg: isLight ? "rgba(248,250,252,0.8)" : "rgba(13,18,24,0.8)",
      paginationBtn: isLight
        ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
        : "bg-slate-700 hover:bg-slate-600 text-white",
      selectionBanner: isLight
        ? "bg-blue-50 border-blue-200"
        : "bg-blue-900/20 border-blue-500/30",
      selectionText: isLight ? "text-blue-700" : "text-blue-300",
      cancelBtnBg: isLight
        ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
        : "bg-slate-700 hover:bg-slate-600 text-white",
      datePresetBtn: isLight
        ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200"
        : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700",
    }),
    [isLight],
  );

  // ── FETCH ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async (type, from, to) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    const key = getCacheKey(type, from, to);
    const cached = cache[key];
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      setData(cached.rows);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE}/item_wise_report.php?type=${type}&from_date=${from}&to_date=${to}`,
        { signal: abortRef.current.signal },
      );
      const rows = res.data?.data ?? res.data ?? [];
      cache[key] = { rows, ts: Date.now() };
      setData(rows);
    } catch (err) {
      if (axios.isCancel(err)) return;
      console.error("Error loading report:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── TAB CHANGE ─────────────────────────────────────────────────────────────
  const handleTabChange = useCallback((tabKey) => {
    setActiveTab(tabKey);
    setSearchQuery("");
    setDebouncedSearch("");
    setBrandFilter("");
    setGstinFilter("all");
    setSelected(new Set());
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    setData([]);
    setSelected(new Set());
    setCurrentPage(1);
    fetchData(activeTab, fromDate, toDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleApply = useCallback(() => {
    const key = getCacheKey(activeTab, fromDate, toDate);
    delete cache[key];
    setSelected(new Set());
    setCurrentPage(1);
    fetchData(activeTab, fromDate, toDate);
  }, [activeTab, fromDate, toDate, fetchData]);

  const applyPreset = useCallback(
    (preset) => {
      const { from, to } = getPresetDates(preset);
      setFromDate(from);
      setToDate(to);
      const key = getCacheKey(activeTab, from, to);
      delete cache[key];
      setSelected(new Set());
      setCurrentPage(1);
      fetchData(activeTab, from, to);
    },
    [activeTab, fetchData],
  );

  // ── DEBOUNCED SEARCH ───────────────────────────────────────────────────────
  const handleSearchChange = useCallback((q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    setSelected(new Set());
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => setDebouncedSearch(q), 150);
  }, []);

  const handleBrandFilter = useCallback((b) => {
    setBrandFilter(b);
    setCurrentPage(1);
    setSelected(new Set());
  }, []);
  const handleGstinFilter = useCallback((g) => {
    setGstinFilter(g);
    setCurrentPage(1);
    setSelected(new Set());
  }, []);

  // ── MEMOIZED FILTER ────────────────────────────────────────────────────────
  const { filtered, availableBrands } = useMemo(() => {
    let result = data;

    // Brand filter (brand tab)
    if (activeTab === "brand" && brandFilter) {
      result = result.filter((r) => r.brand_name === brandFilter);
    }

    // GSTIN filter (sale tab only)
    if (activeTab === "sale" && gstinFilter !== "all") {
      if (gstinFilter === "with") {
        result = result.filter(
          (r) => r.customer_gstin && r.customer_gstin.trim() !== "",
        );
      } else if (gstinFilter === "without") {
        result = result.filter(
          (r) => !r.customer_gstin || r.customer_gstin.trim() === "",
        );
      }
    }

    // Search
    const s = debouncedSearch.trim().toLowerCase();
    if (s) {
      result = result.filter((r) =>
        Object.values(r).some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(s),
        ),
      );
    }

    const brands =
      activeTab === "brand"
        ? [...new Set(data.map((r) => r.brand_name))].sort()
        : [];

    return { filtered: result, availableBrands: brands };
  }, [data, debouncedSearch, brandFilter, gstinFilter, activeTab]);

  // Reset page when filtered result set changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filtered.length, pageSize]);

  // ── PAGINATION ─────────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = useMemo(
    () => filtered.slice(startIdx, startIdx + pageSize),
    [filtered, startIdx, pageSize],
  );
  const goTo = useCallback(
    (pg) => setCurrentPage(Math.min(Math.max(1, pg), totalPages)),
    [totalPages],
  );
  const pageNumbers = useMemo(() => {
    const delta = 2,
      range = [];
    for (
      let i = Math.max(1, currentPage - delta);
      i <= Math.min(totalPages, currentPage + delta);
      i++
    )
      range.push(i);
    return range;
  }, [currentPage, totalPages]);

  // ── SELECTION ──────────────────────────────────────────────────────────────
  const isPageFullySelected =
    pageRows.length > 0 &&
    pageRows.every((_, idx) => selected.has(startIdx + idx));
  const isAllSelected =
    filtered.length > 0 && selected.size === filtered.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleOne = useCallback((globalIdx) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(globalIdx) ? next.delete(globalIdx) : next.add(globalIdx);
      return next;
    });
  }, []);

  const toggleSelectPage = useCallback(() => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (isPageFullySelected)
        pageRows.forEach((_, i) => next.delete(startIdx + i));
      else pageRows.forEach((_, i) => next.add(startIdx + i));
      return next;
    });
  }, [isPageFullySelected, pageRows, startIdx]);

  const toggleSelectAll = useCallback(() => {
    setSelected(isAllSelected ? new Set() : new Set(filtered.map((_, i) => i)));
  }, [isAllSelected, filtered]);

  const selectedRows = useMemo(
    () =>
      Array.from(selected)
        .map((i) => filtered[i])
        .filter(Boolean),
    [selected, filtered],
  );
  const exportSource = selected.size > 0 ? selectedRows : filtered;

    // ── TOTALS (all filtered rows, or only selected rows if any are selected) ──
  const totals = useMemo(() => {
    const keys = SUM_KEYS[activeTab] || [];
    const t = {};
    keys.forEach((k) => (t[k] = 0));
    exportSource.forEach((r) => {
      keys.forEach((k) => {
        t[k] += parseFloat(r[k]) || 0;
      });
    });
    return t;
  }, [exportSource, activeTab]);

  // ── EXPORTS ────────────────────────────────────────────────────────────────
  const exportCSV = useCallback(() => {
    if (!exportSource.length) return alert("No data to export");
    const headers = cols.map((c) => c.label);
    const rows = exportSource.map((r) =>
      cols.map((c) => {
        const v = r[c.key] ?? "";
        return c.fmt ? c.fmt(v) : v;
      }),
    );
    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `item_wise_${activeTab}.csv`;
    a.click();
  }, [exportSource, cols, activeTab]);

  const exportExcel = useCallback(() => {
    if (!exportSource.length) return alert("No data to export");
    const wsData = exportSource.map((r) =>
      Object.fromEntries(
        cols.map((c) => [c.label, c.fmt ? c.fmt(r[c.key]) : (r[c.key] ?? "")]),
      ),
    );
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${activeTab} Report`);
    XLSX.writeFile(wb, `item_wise_${activeTab}.xlsx`);
  }, [exportSource, cols, activeTab]);

  const exportPDF = useCallback(() => {
  if (!exportSource.length) {
    alert("No data to export");
    return;
  }

  const doc = new jsPDF("l", "mm", "a4");

  const pw = doc.internal.pageSize.getWidth();

  const colors = {
    purchase: [37, 99, 235],
    sale: [234, 88, 12],
    stock: [16, 185, 129],
    brand: [124, 58, 237],
  };

  doc.setFontSize(14);

  doc.text(
    `Item-Wise ${
      activeTab.charAt(0).toUpperCase() + activeTab.slice(1)
    } Report`,
    pw / 2,
    14,
    { align: "center" }
  );

  autoTable(doc, {
    head: [cols.map((c) => c.label)],
    body: exportSource.map((r) =>
      cols.map((c) => {
        const value = r[c.key] ?? "";
        return c.fmt ? c.fmt(value) : value;
      })
    ),
    startY: 22,
    styles: {
      fontSize: 6,
      cellPadding: 1.5,
    },
    headStyles: {
      fillColor: colors[activeTab],
      textColor: [255, 255, 255],
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    margin: {
      top: 8,
      right: 4,
      bottom: 4,
      left: 4,
    },
  });

  doc.save(`item_wise_${activeTab}.pdf`);
}, [exportSource, cols, activeTab]);

  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      {/* PAGE HEADER */}
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2.5 rounded-lg"
            style={{ background: `${tabColor}22` }}
          >
            <FiBarChart2 className="text-xl" style={{ color: tabColor }} />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Item Wise Report
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              {loading ? "Loading…" : `${filtered.length} records found`}
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: tabColor }}
                >
                  · {selected.size} selected
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 border"
              style={
                active
                  ? {
                      background: `${tab.color}22`,
                      borderColor: `${tab.color}66`,
                      color: tab.color,
                      boxShadow: `0 0 12px ${tab.color}33`,
                    }
                  : isLight
                    ? {
                        background: "#f1f5f9",
                        borderColor: "#e2e8f0",
                        color: "#64748b",
                      }
                    : {
                        background: "transparent",
                        borderColor: "#334155",
                        color: "#94a3b8",
                      }
              }
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* DATE FILTER BAR */}
      <div
        className={`border rounded-lg p-3 mb-3 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
          >
            From:
          </span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
          >
            To:
          </span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
          />
        </div>
        <button
          onClick={handleApply}
          className="px-4 py-2 rounded-lg text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          style={{ background: tabColor }}
        >
          Apply
        </button>
        <div
          className={`h-6 w-px ${isLight ? "bg-slate-200" : "bg-slate-700"}`}
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "today", label: "Today" },
            { key: "yesterday", label: "Yesterday" },
            { key: "this_week", label: "This Week" },
            { key: "this_month", label: "This Month" },
            { key: "last_month", label: "Last Month" },
            { key: "this_year", label: "This Year" },
          ].map((preset) => (
            <button
              key={preset.key}
              onClick={() => applyPreset(preset.key)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition hover:opacity-80 active:scale-95 ${p.datePresetBtn}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* FILTER BAR */}
      <div
        className={`border rounded-lg p-3 mb-4 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        {/* Search */}
        <div
          className={`flex items-center gap-2 border rounded-lg px-3 py-2 flex-1 min-w-[180px] ${p.inputBg}`}
        >
          <FiSearch className={p.textMuted} size={14} />
          <input
            type="text"
            placeholder="Search products, invoices, batches…"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        {/* Brand Filter (brand tab only) */}
        {activeTab === "brand" && (
          <div className="flex items-center gap-2">
            <span
              className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
            >
              Brand:
            </span>
            <select
              className={`border rounded-lg px-3 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
              value={brandFilter}
              onChange={(e) => handleBrandFilter(e.target.value)}
              style={{ colorScheme: isLight ? "light" : "dark" }}
            >
              <option value="">All Brands</option>
              {availableBrands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* ── GSTIN Filter (sale tab only) ── */}
        {activeTab === "sale" && (
          <div className="flex items-center gap-2">
            <span
              className={`text-xs whitespace-nowrap font-medium ${p.textMuted}`}
            >
              GSTIN:
            </span>
            <select
              className={`border rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none transition ${p.inputBg}`}
              value={gstinFilter}
              onChange={(e) => handleGstinFilter(e.target.value)}
              style={{ colorScheme: isLight ? "light" : "dark" }}
            >
              <option value="all">All Customers</option>
              <option value="with">With GSTIN</option>
              <option value="without">Without GSTIN</option>
            </select>
          </div>
        )}

        {/* Export Buttons */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-green-500/30"
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
            title={
              selected.size > 0
                ? `Export ${selected.size} selected`
                : "Export all"
            }
          >
            <FaFileCsv size={12} /> CSV{" "}
            {selected.size > 0 && `(${selected.size})`}
          </button>
          <button
            onClick={exportExcel}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-emerald-500/30"
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
            title={
              selected.size > 0
                ? `Export ${selected.size} selected`
                : "Export all"
            }
          >
            <FaFileExcel size={12} /> Excel{" "}
            {selected.size > 0 && `(${selected.size})`}
          </button>
          <button
            onClick={exportPDF}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-red-500/30"
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            title={
              selected.size > 0
                ? `Export ${selected.size} selected`
                : "Export all"
            }
          >
            <FaFilePdf size={12} /> PDF{" "}
            {selected.size > 0 && `(${selected.size})`}
          </button>
        </div>

        {/* Page Size */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs whitespace-nowrap ${p.textMuted}`}>
            Rows:
          </span>
          <select
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none transition ${p.inputBg}`}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            style={{ colorScheme: isLight ? "light" : "dark" }}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SELECTION BANNER */}
      {selected.size > 0 && (
        <div
          className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${p.selectionBanner}`}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`flex items-center gap-2 text-sm font-semibold ${p.selectionText}`}
            >
              <FaCheckSquare /> {selected.size} selected
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${isAllSelected ? (isLight ? "bg-green-100 text-green-700" : "bg-green-900/40 text-green-300") : isLight ? "bg-blue-100 text-blue-700" : "bg-blue-800/50 text-blue-300"}`}
            >
              {isAllSelected
                ? `All ${filtered.length} records`
                : `${selected.size} of ${filtered.length}`}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!isAllSelected && (
              <button
                onClick={toggleSelectAll}
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
              >
                Select all {filtered.length}
              </button>
            )}
            {isAllSelected && (
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${isLight ? "border-slate-300 text-slate-600 hover:bg-slate-100" : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"}`}
              >
                Deselect all
              </button>
            )}
            <button
              onClick={() => setSelected(new Set())}
              className={`text-xs px-3 py-2 rounded-lg font-medium transition whitespace-nowrap ${p.cancelBtnBg}`}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div
        className="rounded-xl overflow-hidden flex flex-col"
        style={{ background: p.cardBg, border: p.cardBorder }}
      >
        <div className="overflow-x-auto flex-1">
          <table
            className="w-full text-sm"
            style={{
              minWidth:
                activeTab === "stock"
                  ? 1750
                  : activeTab === "brand"
                    ? 2000
                    : 2050,
            }}
          >
            <thead
              style={{ background: p.tableHeaderBg }}
              className={`${p.tableHeaderText} uppercase text-xs font-semibold sticky top-0 z-10`}
            >
              <tr>
                <th
                  className={`py-3 px-3 text-left w-10 border-b ${p.borderDivider}`}
                >
                  <input
                    type="checkbox"
                    checked={isPageFullySelected}
                    ref={(el) => {
                      if (el)
                        el.indeterminate =
                          isIndeterminate &&
                          pageRows.some((_, i) => selected.has(startIdx + i));
                    }}
                    onChange={toggleSelectPage}
                    className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    title="Select / deselect this page"
                  />
                </th>
                <th
                  className={`py-3 px-3 text-left w-10 border-b ${p.borderDivider}`}
                >
                  #
                </th>
                {cols.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-3 text-xs font-semibold uppercase whitespace-nowrap border-b ${p.borderDivider} ${col.right ? "text-right" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={cols.length + 2} className="text-center py-16">
                    <div className="flex justify-center">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-b-2"
                        style={{ borderColor: tabColor }}
                      />
                    </div>
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={cols.length + 2}
                    className={`text-center py-16 text-sm ${p.textMuted}`}
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => {
                  const globalIdx = startIdx + idx;
                  const isSelected = selected.has(globalIdx);
                  const isEven = idx % 2 === 0;
                  return (
                    <tr
                      key={row.id ?? globalIdx}
                      className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${isSelected ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : isEven ? p.tableRowEven : p.tableRowOdd}`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(globalIdx)}
                          className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className={`py-2.5 px-3 text-xs ${p.textMuted}`}>
                        {startIdx + idx + 1}
                      </td>
                      {cols.map((col) => {
                        const raw = row[col.key] ?? "";
                        const display = col.fmt ? col.fmt(raw) : raw;

                        const isHighlight = col.highlight;
                        const isBrandName = col.key === "brand_name";
                        const isProductNames = col.key === "product_names";
                        const isGstin =
                          col.key === "gstin" || col.key === "customer_gstin";
                        const isPurchaseDisc =
                          col.key === "purchase_disc_amt" ||
                          col.key === "purchase_disc_per";
                        const isSaleDisc =
                          col.key === "sale_disc_amt" ||
                          col.key === "sale_disc_per";
                        // Highlight "Without GSTIN" rows in sale tab
                        const isMissingGstin =
                          activeTab === "sale" &&
                          col.key === "customer_gstin" &&
                          (!raw || String(raw).trim() === "");

                        let cellClass =
                          "py-2.5 px-3 text-xs whitespace-nowrap ";
                        if (col.right) cellClass += "text-right ";
                        if (isBrandName)
                          cellClass += `font-semibold ${p.textPrimary} `;
                        else if (isProductNames)
                          cellClass += `font-medium ${p.textPrimary} `;
                        else if (isHighlight) cellClass += "font-bold ";
                        else if (isGstin) cellClass += "font-mono ";
                        else cellClass += p.textSecondary + " ";

                        const style = isHighlight
                          ? { color: tabColor }
                          : isBrandName
                            ? { color: tabColor }
                            : isPurchaseDisc
                              ? { color: "#8b5cf6" }
                              : isSaleDisc
                                ? { color: "#f97316" }
                                : isGstin && !isMissingGstin
                                  ? { color: isLight ? "#0369a1" : "#38bdf8" }
                                  : isMissingGstin
                                    ? {
                                        color: isLight ? "#94a3b8" : "#475569",
                                        fontStyle: "italic",
                                      }
                                    : {};

                        return (
                          <td key={col.key} className={cellClass} style={style}>
                            {isMissingGstin ? "No GSTIN" : display || "-"}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
            {!loading && filtered.length > 0 && SUM_KEYS[activeTab] && (
              <tfoot
                style={{ background: p.tableHeaderBg }}
                className={`${p.tableHeaderText} font-bold`}
              >
                <tr>
                  <td
                    colSpan={2}
                    className={`py-3 px-3 text-xs uppercase border-t-2 ${p.borderDivider}`}
                    style={{ color: tabColor }}
                  >
                    {selected.size > 0
                      ? `Total (${selected.size} selected)`
                      : "Total (All)"}
                  </td>
                  {cols.map((col) => {
                    const isSum = SUM_KEYS[activeTab].includes(col.key);
                    return (
                      <td
                        key={col.key}
                        className={`py-3 px-3 text-xs whitespace-nowrap border-t-2 ${p.borderDivider} ${col.right ? "text-right" : "text-left"}`}
                        style={isSum ? { color: tabColor } : {}}
                      >
                        {isSum
                          ? MONEY_SUM_KEYS.includes(col.key)
                            ? fmtNum(totals[col.key])
                            : parseFloat(totals[col.key].toFixed(2))
                          : ""}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* PAGINATION */}
        {!loading && filtered.length > 0 && (
          <div
            className={`flex flex-col gap-3 px-4 py-4 border-t ${p.borderDivider}`}
            style={{ background: p.paginationBg }}
          >
            <p className={`text-xs ${p.textMuted}`}>
              Showing{" "}
              <span className="font-semibold" style={{ color: tabColor }}>
                {startIdx + 1}
              </span>
              {" – "}
              <span className="font-semibold" style={{ color: tabColor }}>
                {Math.min(startIdx + pageSize, filtered.length)}
              </span>
              {" of "}
              <span className="font-semibold" style={{ color: tabColor }}>
                {filtered.length}
              </span>{" "}
              records
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: tabColor }}
                >
                  · {selected.size} selected
                </span>
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                onClick={() => goTo(1)}
                disabled={currentPage === 1}
                className={`px-2 py-2 rounded text-xs font-medium transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
                title="First page"
              >
                «
              </button>
              <button
                onClick={() => goTo(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                <FaChevronLeft size={9} />
              </button>
              {pageNumbers.map((pg) => (
                <button
                  key={pg}
                  onClick={() => goTo(pg)}
                  className={`w-7 h-7 rounded text-xs font-semibold transition ${pg === currentPage ? "text-white" : p.paginationBtn}`}
                  style={pg === currentPage ? { background: tabColor } : {}}
                >
                  {pg}
                </button>
              ))}
              <button
                onClick={() => goTo(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
              >
                <FaChevronRight size={9} />
              </button>
              <button
                onClick={() => goTo(totalPages)}
                disabled={currentPage === totalPages}
                className={`px-2 py-2 rounded text-xs font-medium transition disabled:opacity-30 disabled:cursor-not-allowed ${p.paginationBtn}`}
                title="Last page"
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
