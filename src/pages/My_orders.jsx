import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiSearch, FiX, FiShoppingCart } from "react-icons/fi";
import { AiOutlineShopping } from "react-icons/ai";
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
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";

const ACCENT = "#ea580c";

export default function MyOrders() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const navigate = useNavigate();
  const pageCheckboxRef = useRef(null);

  const todayStr = () => new Date().toISOString().split("T")[0];
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().split("T")[0];
  };

  const [orders, setOrders] = useState([]);
  const [report, setReport] = useState(null);
  const [fromDate, setFromDate] = useState(daysAgo(30));
  const [toDate, setToDate] = useState(todayStr());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All"); // All | Pending | Converted
  const [view, setView] = useState("orders"); // orders | product | customer | salesman
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
    isBulk: false,
  });

  // ─── THEME (same tokens as MySales / MyPurchases) ───────────────────────────
  const t = {
    page: isLight ? "bg-[#f4f6fb]" : "bg-[#0b0f14]",
    card: isLight ? "bg-white border-[#e4e8f0]" : "bg-[#111620] border-[#1e2638]",
    cardHover: isLight ? "hover:bg-[#f8f9fc]" : "hover:bg-[#161c28]",
    thead: isLight ? "bg-[#f0f2f8]" : "bg-[#0e1320]",
    theadBorder: isLight ? "border-[#dde2ef]" : "border-[#1a2235]",
    rowBorder: isLight ? "border-[#eef0f6]" : "border-[#181e2c]",
    rowSel: isLight ? "bg-orange-50" : "bg-orange-950/30",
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
      ? "bg-orange-50 border-orange-200"
      : "bg-orange-950/40 border-orange-800/50",
    statCard: isLight ? "bg-white border-[#e4e8f0]" : "bg-[#111620] border-[#1e2638]",
    totalRow: isLight
      ? "bg-[#fff7ed] border-t-2 border-[#fed7aa]"
      : "bg-[#1a100a] border-t-2 border-[#7c2d12]/40",
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const [y, m, day] = String(d).split("T")[0].split("-");
    if (!y || !m || !day) return d;
    return `${day}-${m}-${y}`;
  };
  const n2 = (v) =>
    Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

  // ─── LOAD ───────────────────────────────────────────────────────────────────
  const showPopup = (type, title, message, id = null, isBulk = false) => {
    setPopup({ show: true, type, title, message, id, isBulk });
    if (type !== "delete")
      setTimeout(
        () => setPopup((p) => ({ ...p, show: false })),
        type === "error" ? 6000 : 3000,
      );
  };

  const loadOrders = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSelectedIds(new Set());
    try {
      const q = `from_date=${fromDate}&to_date=${toDate}`;
      const [o, r] = await Promise.all([
        axios.get(`${API_BASE}/get_orders.php?${q}&status=${statusFilter}`),
        axios.get(`${API_BASE}/get_orders.php?action=report&${q}`),
      ]);
      setOrders(o.data.status === "success" ? o.data.data || [] : []);
      setReport(r.data.status === "success" ? r.data.data : null);
    } catch (e) {
      showPopup("error", "Error", e.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fromDate && toDate) loadOrders();
  }, [fromDate, toDate, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [view, searchQuery]);

  // ─── FILTERED ROWS PER VIEW ─────────────────────────────────────────────────
  const s = searchQuery.trim().toLowerCase();
  const has = (...vals) => !s || vals.some((v) => String(v || "").toLowerCase().includes(s));

  const filteredOrders = useMemo(
    () => orders.filter((o) => has(o.order_number, o.customer, o.route, o.sales_man, o.order_remarks, o.products)),
    [orders, s],
  );
  const byProduct = useMemo(
    () => (report?.by_product || []).filter((p) => has(p.product_name)),
    [report, s],
  );
  const byCustomer = useMemo(
    () => (report?.by_customer || []).filter((c) => has(c.customer)),
    [report, s],
  );
  const bySalesman = useMemo(
    () => (report?.by_salesman || []).filter((c) => has(c.sales_man)),
    [report, s],
  );

  const activeRows =
    view === "orders" ? filteredOrders
    : view === "product" ? byProduct
    : view === "customer" ? byCustomer
    : bySalesman;

  const totalPages = Math.ceil(activeRows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRows = activeRows.slice(startIndex, endIndex);

  const totals = useMemo(
    () =>
      filteredOrders.reduce(
        (a, o) => {
          a.qty += parseFloat(o.total_qty || 0);
          a.items += parseInt(o.item_count || 0, 10);
          if (o.status === "Converted") a.converted += 1;
          else a.pending += 1;
          return a;
        },
        { qty: 0, items: 0, pending: 0, converted: 0 },
      ),
    [filteredOrders],
  );

  // ─── SELECTION (orders view, Pending only can be deleted) ───────────────────
  const selectableRows = view === "orders" ? currentRows : [];
  const isPageFullySelected =
    selectableRows.length > 0 && selectableRows.every((o) => selectedIds.has(o.id));
  const isPageIndeterminate =
    selectableRows.some((o) => selectedIds.has(o.id)) && !isPageFullySelected;
  const isAllSelected =
    filteredOrders.length > 0 && selectedIds.size === filteredOrders.length;

  useEffect(() => {
    if (!pageCheckboxRef.current) return;
    pageCheckboxRef.current.indeterminate = isPageIndeterminate;
    pageCheckboxRef.current.checked = isPageFullySelected;
  }, [selectedIds, currentRows, isPageFullySelected, isPageIndeterminate]);

  const toggleSelectPage = () => {
    const next = new Set(selectedIds);
    if (isPageFullySelected) selectableRows.forEach((o) => next.delete(o.id));
    else selectableRows.forEach((o) => next.add(o.id));
    setSelectedIds(next);
  };
  const toggleSelectAll = () =>
    setSelectedIds(isAllSelected ? new Set() : new Set(filteredOrders.map((o) => o.id)));
  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const clearSelection = () => setSelectedIds(new Set());

  // ─── DELETE ─────────────────────────────────────────────────────────────────
  const confirmDelete = async (id) => {
    try {
      if (popup.isBulk) {
        const ids = orders
          .filter((o) => selectedIds.has(o.id) && o.status !== "Converted")
          .map((o) => o.id);
        await Promise.all(
          ids.map((sid) =>
            axios.post(`${API_BASE}/get_orders.php`, { action: "delete", id: sid }),
          ),
        );
        setPopup((p) => ({ ...p, show: false }));
        clearSelection();
        loadOrders();
        showPopup("success", "Deleted!", `${ids.length} orders deleted.`);
      } else {
        const res = await axios.post(`${API_BASE}/get_orders.php`, { action: "delete", id });
        if (res.data.status === "success") {
          setPopup((p) => ({ ...p, show: false }));
          loadOrders();
          showPopup("success", "Deleted!", "Order deleted successfully!");
        } else {
          showPopup("error", "Error", res.data.message || "Failed to delete");
        }
      }
    } catch (e) {
      showPopup("error", "Error", e.response?.data?.message || "Error deleting order");
    }
  };

  // ─── EXPORT (exports whatever view is open) ─────────────────────────────────
  const exportSpec = () => {
    if (view === "product")
      return {
        name: "orders_by_product",
        title: "Orders by Product",
        head: ["S.No", "Product", "Total Cases", "Total Pcs", "Total Qty", "In Orders"],
        body: byProduct.map((p, i) => [i + 1, p.product_name, p.total_cases, p.total_pieces, p.total_qty, p.orders]),
      };
    if (view === "customer")
      return {
        name: "orders_by_customer",
        title: "Orders by Customer",
        head: ["S.No", "Customer", "Orders", "Total Qty", "Last Order"],
        body: byCustomer.map((c, i) => [i + 1, c.customer, c.orders, c.total_qty, fmtDate(c.last_order)]),
      };
    if (view === "salesman")
      return {
        name: "orders_by_order_by",
        title: "Orders by Order-By",
        head: ["S.No", "Order By", "Orders", "Total Qty"],
        body: bySalesman.map((c, i) => [i + 1, c.sales_man, c.orders, c.total_qty]),
      };
    return {
      name: "orders",
      title: "Order Report",
head: ["S.No", "Order No", "Date", "Customer", "Route", "Products", "Order By", "Items", "Qty", "Status"],
      body: filteredOrders.map((o, i) => [
        i + 1, o.order_number, fmtDate(o.order_date), o.customer, o.route, o.products, o.sales_man,
        o.item_count, o.total_qty, o.status,
      ]),
    };
  };

  const exportToCSV = () => {
    const sp = exportSpec();
    if (!sp.body.length) return showPopup("error", "No Data", "No data to export");
    const csv = [sp.head.join(","), ...sp.body.map((r) => r.map((c) => `"${c ?? ""}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `${sp.name}_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully!");
  };

  const exportToExcel = () => {
    const sp = exportSpec();
    if (!sp.body.length) return showPopup("error", "No Data", "No data to export");
    const ws = XLSX.utils.aoa_to_sheet([sp.head, ...sp.body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    XLSX.writeFile(wb, `${sp.name}_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully!");
  };

  const exportToPDF = () => {
    const sp = exportSpec();
    if (!sp.body.length) return showPopup("error", "No Data", "No data to export");
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pw = doc.internal.pageSize.getWidth();
      doc.setFontSize(16);
      doc.text(sp.title, pw / 2, 15, { align: "center" });
      doc.setFontSize(10);
      doc.text(`From: ${fmtDate(fromDate)}   To: ${fmtDate(toDate)}`, pw / 2, 22, { align: "center" });
      autoTable(doc, {
        head: [sp.head],
        body: sp.body,
        startY: 28,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [234, 88, 12], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 10, right: 5, bottom: 5, left: 5 },
      });
      doc.save(`${sp.name}_${fromDate}_to_${toDate}.pdf`);
      showPopup("success", "Exported!", "PDF exported successfully!");
    } catch {
      showPopup("error", "Error", "Failed to generate PDF report.");
    }
  };

  // ─── SMALL COMPONENTS ───────────────────────────────────────────────────────
  const StatCard = ({ label, value, accent }) => (
    <div className={`rounded-xl border px-4 py-3 ${t.statCard}`}>
      <p className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${t.txt3}`}>{label}</p>
      <p className="text-[18px] font-bold" style={{ color: accent }}>{value}</p>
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
      wrap: isLight ? "bg-green-50 border-green-200" : "bg-green-950/40 border-green-800/40",
      icon: isLight ? "bg-green-100" : "bg-green-900/40",
      text: isLight ? "text-green-700" : "text-green-300",
    },
    delete: {
      wrap: isLight ? "bg-amber-50 border-amber-200" : "bg-amber-950/40 border-amber-800/40",
      icon: isLight ? "bg-amber-100" : "bg-amber-900/40",
      text: isLight ? "text-amber-700" : "text-amber-300",
    },
    error: {
      wrap: isLight ? "bg-red-50 border-red-200" : "bg-red-950/40 border-red-800/40",
      icon: isLight ? "bg-red-100" : "bg-red-900/40",
      text: isLight ? "text-red-700" : "text-red-300",
    },
  };
  const ps = popupStyles[popup.type] || popupStyles.error;

  const StatusBadge = ({ status }) => {
    const conv = status === "Converted";
    return (
      <span
        style={{
          display: "inline-block",
          padding: "1px 8px",
          borderRadius: 999,
          fontSize: 10,
          fontWeight: 700,
          color: conv ? "#10b981" : "#f59e0b",
          background: conv ? "rgba(16,185,129,0.12)" : "rgba(245,158,11,0.12)",
        }}
      >
        {status}
      </span>
    );
  };

  const th = (label, align = "left") => (
    <th
      key={label}
      className={`text-${align} py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
    >
      {label}
    </th>
  );

  const views = [
    ["orders", "Orders"],
    ["product", "By Product"],
    ["customer", "By Customer"],
    ["salesman", "By Order-By"],
  ];

  const colCount = view === "orders" ? 12 : view === "product" ? 6 : view === "customer" ? 5 : 4;

  return (
    <div className={`min-h-screen ${t.page}`}>
      {/* PAGE HEADER */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isLight ? "bg-orange-100" : "bg-orange-900/40"}`}
        >
          <AiOutlineShopping className={`text-xl ${isLight ? "text-orange-600" : "text-orange-400"}`} />
        </div>
        <div className="flex-1">
          <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>Order Report</h1>
          <p className={`text-[12px] ${t.txt3}`}>
            {filteredOrders.length} records
            {filteredOrders.length > 0 && (
              <span className="ml-2 font-semibold" style={{ color: ACCENT }}>
                · Qty: {n2(totals.qty)} | Pending: {totals.pending} | Converted: {totals.converted}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => navigate("/orders")}
          className="px-4 py-2 rounded-lg text-[12px] font-semibold text-white bg-orange-600 hover:bg-orange-700 transition"
        >
          + New Order
        </button>
      </div>

      {/* STAT CARDS */}
      {filteredOrders.length > 0 && (
        <div className="grid gap-3 mb-4 grid-cols-2 sm:grid-cols-4">
          <StatCard label="Orders" value={filteredOrders.length} accent={isLight ? "#c2410c" : "#fb923c"} />
          <StatCard label="Pending" value={totals.pending} accent="#f59e0b" />
          <StatCard label="Converted to sale" value={totals.converted} accent="#10b981" />
          <StatCard label="Total qty" value={n2(totals.qty)} accent={ACCENT} />
        </div>
      )}

      {/* FILTER CARD */}
      <div className={`rounded-xl border mb-4 ${t.card}`}>
        <div className="flex items-center gap-2 flex-wrap p-3">
          <div className={`flex items-center gap-2 flex-1 min-w-[160px] rounded-lg border px-3 py-[9px] ${t.input}`}>
            <FiSearch size={14} className="flex-shrink-0 opacity-40" />
            <input
              type="text"
              placeholder="Search order no, customer, order by…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-[13px] outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity">
                <FiX size={13} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`rounded-lg border px-2.5 py-[9px] text-[13px] outline-none cursor-pointer min-w-[130px] ${t.input}`}
          >
            <option value="All">All status</option>
            <option value="Pending">Pending</option>
            <option value="Converted">Converted</option>
          </select>

          <div className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`} />

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}>From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-orange-500 transition-colors ${t.input}`}
            />
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}>To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-orange-500 transition-colors ${t.input}`}
            />
          </div>

          <div className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`} />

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
                  setFromDate(daysAgo(days));
                  setToDate(todayStr());
                }}
                className={`px-2.5 py-[6px] rounded-lg text-[11px] font-semibold border transition hover:opacity-80 ${t.pgBtn}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* View tabs + export */}
        <div className={`flex items-center gap-2 flex-wrap px-3 py-2.5 border-t ${t.filterBottom}`}>
          <span className={`text-[11px] font-medium mr-1 ${t.txt3}`}>View</span>
          {views.map(([k, l]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              style={view === k ? { background: ACCENT, color: "#fff", borderColor: ACCENT } : {}}
              className={`px-3 py-[6px] rounded-lg text-[12px] font-semibold border transition ${t.pgBtn}`}
            >
              {l}
            </button>
          ))}

          <span className={`text-[11px] font-medium ml-auto mr-1 ${t.txt3}`}>Export as</span>
          {[
            { label: "CSV", icon: <FaFileCsv size={11} />, fn: exportToCSV, color: "#16a34a", bg: "rgba(34,197,94,0.12)", border: "rgba(34,197,94,0.3)" },
            { label: "Excel", icon: <FaFileExcel size={11} />, fn: exportToExcel, color: "#059669", bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.3)" },
            { label: "PDF", icon: <FaFilePdf size={11} />, fn: exportToPDF, color: "#dc2626", bg: "rgba(239,68,68,0.12)", border: "rgba(239,68,68,0.3)" },
          ].map(({ label, icon, fn, color, bg, border }) => (
            <button
              key={label}
              onClick={fn}
              disabled={!activeRows.length}
              style={{ background: bg, color, border: `0.5px solid ${border}` }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>

      {/* BULK ACTION BAR */}
      {view === "orders" && selectedIds.size > 0 && (
        <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border mb-4 ${t.bulkBar}`}>
          <span className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: ACCENT }}>
            <FaCheckSquare size={13} />
            {selectedIds.size} row{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          {!isAllSelected && (
            <button
              onClick={toggleSelectAll}
              className={`text-[12px] px-2.5 py-1 rounded-lg border font-medium transition ${
                isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"
              }`}
            >
              Select all {filteredOrders.length}
            </button>
          )}
          <button
            onClick={() =>
              showPopup("delete", "Delete Selected", `Delete ${selectedIds.size} order(s)? Converted orders are skipped.`, null, true)
            }
            style={{ background: "rgba(239,68,68,0.12)", color: "#ef4444", border: "0.5px solid rgba(239,68,68,0.3)" }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold hover:opacity-80 transition"
          >
            <FiTrash size={11} /> Delete selected
          </button>
          <button onClick={clearSelection} className={`ml-auto flex items-center gap-1 text-[12px] transition hover:opacity-70 ${t.txt3}`}>
            <FiX size={12} /> Clear
          </button>
        </div>
      )}

      {/* POPUP MODAL */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
          <div className={`rounded-2xl border w-full max-w-[340px] p-6 ${ps.wrap}`}>
            <h3 className={`text-center text-[17px] font-bold mb-1.5 ${ps.text}`}>{popup.title}</h3>
            <p className={`text-center text-[13px] mb-5 ${t.txt2}`}>{popup.message}</p>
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
                    isLight ? "bg-gray-200 hover:bg-gray-300 text-gray-800" : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
                  }`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPopup((p) => ({ ...p, show: false }))}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-semibold rounded-xl transition"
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
          <table className="w-full text-[12.5px]" style={{ minWidth: 900 }}>
            <thead className={`${t.thead} border-b ${t.theadBorder}`}>
              <tr>
                {view === "orders" && (
                  <>
                    <th className="py-3 px-3 text-center w-10">
                      <input
                        ref={pageCheckboxRef}
                        type="checkbox"
                        onChange={toggleSelectPage}
                        className="w-[15px] h-[15px] rounded cursor-pointer"
                        style={{ accentColor: ACCENT }}
                      />
                    </th>
                    {th("#")}
                    {th("Order No")}
                    {th("Date")}
                    {th("Customer")}
                    {th("Route")}
                    {th("Products")}
                    {th("Order By")}
                    {th("Items", "right")}
                    {th("Qty", "right")}
                    {th("Status", "center")}
                    {th("Actions", "center")}
                  </>
                )}
                {view === "product" && (
                  <>
                    {th("#")}
                    {th("Product")}
                    {th("Total Cases", "right")}
                    {th("Total Pcs", "right")}
                    {th("Total Qty", "right")}
                    {th("In Orders", "right")}
                  </>
                )}
                {view === "customer" && (
                  <>
                    {th("#")}
                    {th("Customer")}
                    {th("Orders", "right")}
                    {th("Total Qty", "right")}
                    {th("Last Order")}
                  </>
                )}
                {view === "salesman" && (
                  <>
                    {th("#")}
                    {th("Order By")}
                    {th("Orders", "right")}
                    {th("Total Qty", "right")}
                  </>
                )}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={colCount} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-2 border-t-transparent"
                        style={{ borderColor: ACCENT, borderTopColor: "transparent" }}
                      />
                      <span className={`text-[12px] ${t.txt3}`}>Loading orders…</span>
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <HiOutlineDocumentReport className={`text-4xl ${t.txt3}`} />
                      <p className={`text-[13px] ${t.txt3}`}>
                        No orders found for {fmtDate(fromDate)} – {fmtDate(toDate)}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {view === "orders" &&
                    currentRows.map((o, idx) => {
                      const isSel = selectedIds.has(o.id);
                      const converted = o.status === "Converted";
                      return (
                        <tr key={o.id} className={`border-b transition-colors ${t.rowBorder} ${isSel ? t.rowSel : t.cardHover}`}>
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSel}
                              disabled={converted}
                              onChange={() => toggleRow(o.id)}
                              className="w-[15px] h-[15px] rounded cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{ accentColor: ACCENT }}
                            />
                          </td>
                          <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>{startIndex + idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold" style={{ color: ACCENT }}>{o.order_number}</td>
                          <td className={`py-2.5 px-3 ${t.txt2}`}>{fmtDate(o.order_date)}</td>
                          <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>{o.customer}</td>
                          <td className={`py-2.5 px-3 ${t.txt2}`}>{o.route || <span className={t.txt3}>—</span>}</td>
                          <td className={`py-2.5 px-3 ${t.txt2}`} style={{ maxWidth: 280 }} title={o.products || ""}>
                            <div className="truncate">{o.products || <span className={t.txt3}>—</span>}</div>
                          </td>
                          <td className={`py-2.5 px-3 ${t.txt2}`}>{o.sales_man || <span className={t.txt3}>—</span>}</td>
                          <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{o.item_count}</td>
                          <td className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}>{n2(o.total_qty)}</td>
                          <td className="py-2.5 px-3 text-center"><StatusBadge status={o.status} /></td>
                          <td className="py-2.5 px-3">
                            <div className="flex gap-1 justify-center flex-wrap">
                              {!converted && (
                                <>
                                  <ActionBtn
                                    onClick={() => navigate(`/sales?from_order=${encodeURIComponent(o.order_number)}`)}
                                    title="Convert to Sale"
                                    color="#10b981"
                                    bg={isLight ? "rgba(16,185,129,0.1)" : "rgba(16,185,129,0.15)"}
                                  >
                                    <FiShoppingCart size={11} /> Convert
                                  </ActionBtn>
                                  <ActionBtn
                                    onClick={() => navigate(`/orders?order_number=${encodeURIComponent(o.order_number)}`)}
                                    title="Edit"
                                    color="#3b82f6"
                                    bg={isLight ? "rgba(59,130,246,0.1)" : "rgba(59,130,246,0.15)"}
                                  >
                                    <FiEdit size={11} />
                                  </ActionBtn>
                                  <ActionBtn
                                    onClick={() => showPopup("delete", "Confirm Delete", `Delete order ${o.order_number}?`, o.id)}
                                    title="Delete"
                                    color="#ef4444"
                                    bg={isLight ? "rgba(239,68,68,0.1)" : "rgba(239,68,68,0.15)"}
                                  >
                                    <FiTrash size={11} />
                                  </ActionBtn>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {view === "product" &&
                    currentRows.map((p, idx) => (
                      <tr key={`${p.product_id}-${idx}`} className={`border-b transition-colors ${t.rowBorder} ${t.cardHover}`}>
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>{startIndex + idx + 1}</td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>{p.product_name}</td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{n2(p.total_cases)}</td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{n2(p.total_pieces)}</td>
                        <td className="py-2.5 px-3 text-right font-bold" style={{ color: ACCENT }}>{n2(p.total_qty)}</td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{p.orders}</td>
                      </tr>
                    ))}

                  {view === "customer" &&
                    currentRows.map((c, idx) => (
                      <tr key={idx} className={`border-b transition-colors ${t.rowBorder} ${t.cardHover}`}>
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>{startIndex + idx + 1}</td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>{c.customer}</td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{c.orders}</td>
                        <td className="py-2.5 px-3 text-right font-bold" style={{ color: ACCENT }}>{n2(c.total_qty)}</td>
                        <td className={`py-2.5 px-3 ${t.txt2}`}>{fmtDate(c.last_order)}</td>
                      </tr>
                    ))}

                  {view === "salesman" &&
                    currentRows.map((c, idx) => (
                      <tr key={idx} className={`border-b transition-colors ${t.rowBorder} ${t.cardHover}`}>
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>{startIndex + idx + 1}</td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>{c.sales_man || "—"}</td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>{c.orders}</td>
                        <td className="py-2.5 px-3 text-right font-bold" style={{ color: ACCENT }}>{n2(c.total_qty)}</td>
                      </tr>
                    ))}

                  {/* GRAND TOTAL ROW (orders view) */}
                  {view === "orders" && (
                    <tr className={t.totalRow}>
                      <td />
                      <td colSpan={7} className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}>
                        Grand Total — {filteredOrders.length} records
                      </td>
                      <td className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}>{totals.items}</td>
                      <td className="py-3 px-3 text-right text-[12px] font-bold" style={{ color: ACCENT }}>
                        {n2(totals.qty)}
                      </td>
                      <td />
                      <td />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {activeRows.length > itemsPerPage && (
          <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t ${t.pagination}`}>
            <p className={`text-[12px] ${t.txt3}`}>
              Showing <span className="font-semibold" style={{ color: ACCENT }}>{startIndex + 1}</span>
              {" – "}
              <span className="font-semibold" style={{ color: ACCENT }}>{Math.min(endIndex, activeRows.length)}</span>
              {" of "}
              <span className="font-semibold" style={{ color: ACCENT }}>{activeRows.length}</span>
              {" records"}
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
                  totalPages <= 7 ? i + 1
                  : currentPage <= 4 ? i + 1
                  : currentPage >= totalPages - 3 ? totalPages - 6 + i
                  : currentPage - 3 + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-[12px] font-medium transition border ${t.pgBtn}`}
                    style={currentPage === page ? { background: ACCENT, color: "#fff", borderColor: ACCENT } : {}}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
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