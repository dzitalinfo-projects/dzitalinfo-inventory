import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiSearch,
  FiBarChart2,
  FiEdit2,
  FiX,
  FiAlertCircle,
  FiCheckCircle,
  FiPackage,
  FiBox,
  FiTag,
  FiTruck,
  FiHash,
  FiLayers,
  FiArrowDown,
  FiArrowUp,
  FiCalendar,
  FiTrash2,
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

function fmtNum(v) {
  return parseFloat(v || 0).toFixed(2);
}

const STOCK_COLS = [
  { key: "product_name", label: "Product" },
  { key: "uom", label: "UOM" },
  { key: "mrp", label: "MRP", right: true, fmt: fmtNum },
  { key: "supplier_name", label: "Supplier" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "hsn_code", label: "HSN" },
  { key: "batch_number", label: "Batch" },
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

const PAGE_SIZES = [15, 25, 50, 100];
const TAB_COLOR = "#10b981";

// ─── ALERT MODAL ──────────────────────────────────────────────────────────────
function AlertModal({
  isOpen,
  type,
  title,
  message,
  onClose,
  onConfirm,
  theme,
}) {
  const isLight = theme === "light";
  const isError = type === "error";
  const isSuccess = type === "success";
  const isConfirm = type === "confirm";
  if (!isOpen) return null;

  const bgColor = isError ? "#fee2e2" : isSuccess ? "#dcfce7" : "#fef3c7";
  const borderColor = isError ? "#fecaca" : isSuccess ? "#bbf7d0" : "#fcd34d";
  const textColor = isError ? "#dc2626" : isSuccess ? "#16a34a" : "#d97706";
  const IconComponent = isError
    ? FiAlertCircle
    : isSuccess
      ? FiCheckCircle
      : FiAlertCircle;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div
        className={`${isLight ? "bg-white" : "bg-[#1a1f26]"} rounded-2xl shadow-2xl border-2 w-full max-w-sm p-6`}
        style={{ borderColor }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 rounded-full" style={{ background: bgColor }}>
            <IconComponent size={24} style={{ color: textColor }} />
          </div>
          <h2
            className="text-lg font-bold"
            style={{ color: isLight ? "#1e293b" : "#f1f5f9" }}
          >
            {title}
          </h2>
        </div>
        <p
          className="mb-6 text-sm leading-relaxed"
          style={{ color: isLight ? "#475569" : "#cbd5e1" }}
        >
          {message}
        </p>
        <div className="flex gap-3 justify-end">
          {isConfirm ? (
            <>
              <button
                onClick={onClose}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                  isLight
                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    : "bg-slate-700 text-white hover:bg-slate-600"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition"
                style={{ background: textColor }}
              >
                Delete
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition"
              style={{ background: textColor }}
            >
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── FIELD COMPONENT ──────────────────────────────────────────────────────────
function Field({ icon: Icon, label, children, isLight, required }) {
  return (
    <div>
      <label
        className={`flex items-center gap-1.5 text-[10px] font-semibold mb-1.5 uppercase tracking-wide ${
          isLight ? "text-slate-500" : "text-slate-400"
        }`}
      >
        <Icon size={11} style={{ color: TAB_COLOR }} />
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

// ─── EDIT MODAL ───────────────────────────────────────────────────────────────
function EditModal({ isOpen, item, onClose, onSave, theme }) {
  const isLight = theme === "light";
  const [formData, setFormData] = useState({
    product_name: "",
    stock_in: "",
    stock_out: "",
    stock_balance: "",
    uom: "",
    mrp: "",
    batch_number: "",
    expiry_date: "",
    hsn_code: "",
    manufacturer: "",
    supplier_name: "",
    total_qty: "",
    remark: "",
    tax: "",
    sale_price: "",
    stock_type: "",
    stock_qty: "",
  });
  const [inlineAlert, setInlineAlert] = useState("");

  useEffect(() => {
    if (item && isOpen) {
      setFormData({
        product_name: item.product_name || "",
        stock_type: "",
        stock_qty: "",
        stock_balance: item.stock_balance || "",
        tax: item.tax || "",
        sale_price: item.sale_price || "",
        expiry_date: item.exp_date || item.expiry_date || "",
        uom: item.uom || "",
        mrp: item.mrp || "",
        batch_number: item.batch_number || "",
        hsn_code: item.hsn_code || "",
        manufacturer: item.manufacturer || "",
        supplier_name: item.supplier_name || "",
        total_qty: item.stock_balance || "",
        remark: item.remark || "",
      });

      setInlineAlert("");
    }
  }, [item, isOpen]);

  const handleChange = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const handleInputFocus = (e) => {
    e.target.select();
  };

  const showInlineAlert = (msg) => {
    setInlineAlert(msg);
    setTimeout(() => setInlineAlert(""), 3500);
  };

  const handleSave = () => {
    if (!formData.product_name.trim()) {
      showInlineAlert("Product name is required.");
      return;
    }

    // ✅ Check if sale price > MRP
    const mrpVal = parseFloat(formData.mrp || 0);
    const salePriceVal = parseFloat(formData.sale_price || 0);

    if (salePriceVal > mrpVal) {
      showInlineAlert("Sale price cannot be higher than MRP.");
      return;
    }

    onSave(formData);
  };

  if (!isOpen) return null;

  const inputCls = `w-full px-2.5 py-2 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
    isLight
      ? "bg-white border-slate-200 text-slate-900 placeholder-slate-400"
      : "bg-[#2a3038] border-slate-600 text-white placeholder-slate-400"
  }`;

  const readOnlyCls = `w-full px-2.5 py-2 border rounded-lg text-xs ${
    isLight
      ? "bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed"
      : "bg-slate-900/30 border-slate-700 text-slate-300 cursor-not-allowed"
  }`;

  const sectionCls = `rounded-xl p-4 border ${
    isLight ? "bg-slate-50 border-slate-200" : "bg-[#151b22] border-slate-700"
  }`;

  const sectionTitleCls = `text-[10px] font-bold uppercase tracking-widest mb-3 flex items-center gap-2 ${
    isLight ? "text-slate-400" : "text-slate-500"
  }`;

  const totalQty = parseFloat(formData.total_qty || 0);
  const stockOut = parseFloat(formData.stock_out || 0);
  const balanceVal = fmtNum(totalQty - stockOut);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        className={`rounded-2xl shadow-2xl border w-full max-w-3xl max-h-[90vh] overflow-y-auto ${
          isLight
            ? "bg-white border-slate-200"
            : "bg-[#1a1f26] border-slate-700"
        }`}
      >
        {/* ── Header ── */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10 ${
            isLight
              ? "bg-white border-slate-200"
              : "bg-[#1a1f26] border-slate-700"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-lg"
              style={{ background: `${TAB_COLOR}22` }}
            >
              <FiEdit2 style={{ color: TAB_COLOR }} size={15} />
            </div>
            <div>
              <h2
                className="text-sm font-bold"
                style={{ color: isLight ? "#1e293b" : "#f1f5f9" }}
              >
                Edit Item
              </h2>
              {item?.product_name && (
                <p
                  className={`text-xs ${isLight ? "text-slate-400" : "text-slate-500"}`}
                >
                  {item.product_name}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition ${
              isLight
                ? "text-slate-400 hover:bg-slate-100"
                : "text-slate-400 hover:bg-slate-700"
            }`}
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="px-5 py-4 flex flex-col gap-3">
          {/* ── Inline Alert ── */}
          {inlineAlert && (
            <div
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs ${
                isLight
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-red-900/20 border-red-500/40 text-red-400"
              }`}
            >
              <FiAlertCircle size={13} className="shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* ── ROW 1: Product Info (READ-ONLY) ── */}
          <div className={sectionCls}>
            <p className={sectionTitleCls}>
              <FiPackage size={11} style={{ color: TAB_COLOR }} />
              Product Information (Read-Only)
            </p>
            <div className="grid grid-cols-5 gap-3">
              {/* Product Name - READ-ONLY */}
              <div className="col-span-2">
                <Field icon={FiPackage} label="Product Name" isLight={isLight}>
                  <input
                    type="text"
                    value={formData.product_name}
                    readOnly
                    className={readOnlyCls}
                  />
                </Field>
              </div>
              {/* UOM - READ-ONLY */}
              <div className="col-span-1">
                <Field icon={FiBox} label="UOM" isLight={isLight}>
                  <input
                    type="text"
                    value={formData.uom}
                    readOnly
                    className={readOnlyCls}
                  />
                </Field>
              </div>
              {/* MRP - READ-ONLY */}
              {/* MRP - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiTag} label="MRP" isLight={isLight}>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.mrp}
                    onChange={(e) => handleChange("mrp", e.target.value)}
                    onFocus={handleInputFocus}
                    className={inputCls}
                    placeholder="0.00"
                  />
                </Field>
              </div>

              {/* Batch No - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiHash} label="Batch No." isLight={isLight}>
                  <input
                    type="text"
                    value={formData.batch_number}
                    onChange={(e) =>
                      handleChange("batch_number", e.target.value)
                    }
                    onFocus={handleInputFocus}
                    className={inputCls}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* ── ROW 2: Supply Chain Info (READ-ONLY) ── */}
          <div className={sectionCls}>
            <p className={sectionTitleCls}>
              <FiTruck size={11} style={{ color: TAB_COLOR }} />
              Supply Chain Information
            </p>
            <div className="grid grid-cols-3 gap-3">
              {/* Supplier - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiTruck} label="Supplier" isLight={isLight}>
                  <input
                    type="text"
                    value={formData.supplier_name}
                    onChange={(e) =>
                      handleChange("supplier_name", e.target.value)
                    }
                    onFocus={handleInputFocus}
                    className={inputCls}
                  />
                </Field>
              </div>

              {/* HSN Code - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiHash} label="HSN Code" isLight={isLight}>
                  <input
                    type="text"
                    value={formData.hsn_code}
                    onChange={(e) => handleChange("hsn_code", e.target.value)}
                    onFocus={handleInputFocus}
                    className={inputCls}
                  />
                </Field>
              </div>
              {/* Total Qty - READ-ONLY */}
              <div className="col-span-1">
                <Field icon={FiLayers} label="Total Qty" isLight={isLight}>
                  <input
                    type="text"
                    value={fmtNum(formData.total_qty)}
                    readOnly
                    className={readOnlyCls}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* ── ROW 3: Editable Fields (Tax, Sale Price, Expiry, Stock) ── */}
          <div className={sectionCls}>
            <p className={sectionTitleCls}>
              <FiEdit2 size={11} style={{ color: TAB_COLOR }} />
              Editable Fields
            </p>
            <div className="grid grid-cols-6 gap-3">
              {/* Tax - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiHash} label="Tax %" isLight={isLight}>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.tax}
                    onChange={(e) => handleChange("tax", e.target.value)}
                    onFocus={handleInputFocus}
                    className={inputCls}
                    placeholder="0.00"
                  />
                </Field>
              </div>

              {/* Sale Price - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiTag} label="Sale Price" isLight={isLight}>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.sale_price}
                    onChange={(e) => handleChange("sale_price", e.target.value)}
                    onFocus={handleInputFocus}
                    className={inputCls}
                    placeholder="0.00"
                  />
                </Field>
              </div>

              {/* Expiry Date - EDITABLE */}
              <div className="col-span-1">
                <Field icon={FiCalendar} label="Expiry" isLight={isLight}>
                  <input
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) =>
                      handleChange("expiry_date", e.target.value)
                    }
                    className={inputCls}
                    style={{ colorScheme: isLight ? "light" : "dark" }}
                  />
                </Field>
              </div>

              {/* Stock Type - EDITABLE (Only Stock Out) */}
              <div className="col-span-1">
                <Field icon={FiArrowDown} label="Stock Type" isLight={isLight}>
                  <select
                    value={formData.stock_type}
                    onChange={(e) => handleChange("stock_type", e.target.value)}
                    className={inputCls}
                    style={{ colorScheme: isLight ? "light" : "dark" }}
                  >
                    <option value="">Select…</option>
                    <option value="stock_in">Stock In</option>
                    <option value="stock_out">Stock Out</option>
                  </select>
                </Field>
              </div>

              {/* Stock Qty - EDITABLE (OPTIONAL) */}
              <div className="col-span-1">
                <Field
                  icon={
                    formData.stock_type === "stock_out"
                      ? FiArrowUp
                      : FiArrowDown
                  }
                  label={
                    formData.stock_type === "stock_out" ? "Out Qty" : "In Qty"
                  }
                  isLight={isLight}
                >
                  <input
                    type="number"
                    step="0.01"
                    value={formData.stock_qty}
                    onChange={(e) => handleChange("stock_qty", e.target.value)}
                    onFocus={handleInputFocus}
                    disabled={!formData.stock_type}
                    className={`${inputCls} ${
                      !formData.stock_type
                        ? "opacity-40 cursor-not-allowed"
                        : formData.stock_type === "stock_in"
                          ? isLight
                            ? "border-emerald-400"
                            : "border-emerald-600"
                          : isLight
                            ? "border-red-400"
                            : "border-red-600"
                    }`}
                    placeholder="0.00"
                  />
                </Field>
              </div>

              {/* Balance - DISPLAY ONLY */}
              <div className="col-span-1">
                <Field icon={FiLayers} label="Balance" isLight={isLight}>
                  <div
                    className={`w-full px-2.5 py-2 border rounded-lg text-xs font-bold flex items-center justify-between ${
                      isLight
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-emerald-900/20 border-emerald-700 text-emerald-400"
                    }`}
                  >
                    <span>
                      {fmtNum(
                        formData.stock_type === "stock_in"
                          ? parseFloat(formData.total_qty || 0) +
                              parseFloat(formData.stock_qty || 0)
                          : parseFloat(formData.total_qty || 0) -
                              parseFloat(formData.stock_qty || 0),
                      )}
                    </span>
                    <span
                      className={`text-[10px] font-normal ${isLight ? "text-slate-400" : "text-slate-500"}`}
                    >
                      auto
                    </span>
                  </div>
                </Field>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div
          className={`flex gap-3 px-5 py-4 border-t sticky bottom-0 ${
            isLight
              ? "bg-white border-slate-200"
              : "bg-[#1a1f26] border-slate-700"
          }`}
        >
          <button
            onClick={onClose}
            className={`px-5 py-2 rounded-lg text-xs font-semibold transition ${
              isLight
                ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                : "bg-slate-700 text-white hover:bg-slate-600"
            }`}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-500 hover:bg-emerald-600 transition"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function ItemOutstanding() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState(new Set());
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    type: "error",
    title: "",
    message: "",
    onConfirm: null,
  });

  const showAlert = ({ type, title, message, onConfirm }) => {
    setAlertModal({
      isOpen: true,
      type,
      title,
      message,
      onConfirm: onConfirm || null,
    });
  };

  const closeAlert = () => {
    setAlertModal((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  };

  const p = {
    pageBg: isLight
      ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
      : "linear-gradient(to bottom, #0b1116, #0f1419, #0b1116)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "#ffffff" : "#0f1419",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #1e2d3d",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-700" : "text-slate-300",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#111820]",
    tableRowHover: isLight ? "hover:bg-emerald-50" : "hover:bg-[#161b22]",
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
      ? "bg-emerald-50 border-emerald-200"
      : "bg-emerald-900/20 border-emerald-500/30",
    selectionText: isLight ? "text-emerald-700" : "text-emerald-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    setSelectedSupplier("");
    setSelected(new Set());
    try {
      const res = await axios.get(
        `${API_BASE}/item_wise_report.php?type=stock`,
      );

      // PHP returns { status, data } — handle both shapes safely
      let rows = [];
      if (Array.isArray(res.data)) {
        rows = res.data;
      } else if (res.data?.data && Array.isArray(res.data.data)) {
        rows = res.data.data;
      }

      const uniqueSuppliers = [
        ...new Map(
          rows
            .filter((r) => r.supplier_name)
            .map((r) => [
              r.supplier_name,
              { id: r.supplier_name, name: r.supplier_name },
            ]),
        ).values(),
      ];
      setSuppliers(uniqueSuppliers);
      setData(rows);
      setFiltered(rows);
    } catch (err) {
      console.error("Error loading stock report:", err);
      setData([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (query, supplier, source) => {
    let result = source;
    if (supplier) result = result.filter((r) => r.supplier_name === supplier);
    if (query.trim()) {
      const s = query.toLowerCase();
      result = result.filter((r) =>
        Object.values(r).some((v) =>
          String(v || "")
            .toLowerCase()
            .includes(s),
        ),
      );
    }
    return result;
  };

  const handleSearch = (q) => {
    setSearchQuery(q);
    setCurrentPage(1);
    setSelected(new Set());
    setFiltered(applyFilters(q, selectedSupplier, data));
  };

  const handleSupplierChange = (s) => {
    setSelectedSupplier(s);
    setCurrentPage(1);
    setSelected(new Set());
    setFiltered(applyFilters(searchQuery, s, data));
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditingItem(null);
  };

  const handleSaveEdit = async (formData) => {
    // Only validate that product_name exists
    if (!formData.product_name.trim()) {
      showAlert({
        type: "error",
        title: "Missing",
        message: "Product name is required.",
      });
      return;
    }

    // ✅ Check if sale price > MRP
    const mrpVal = parseFloat(formData.mrp || 0);
    const salePriceVal = parseFloat(formData.sale_price || 0);

    if (salePriceVal > 0 && salePriceVal > mrpVal) {
      showAlert({
        type: "error",
        title: "Invalid Price",
        message: "Sale price cannot be higher than MRP.",
      });
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/item_wise_report.php`, {
        ...formData,
        manufacturer: editingItem?.manufacturer || "",
        product_id: editingItem?.product_id || 0,
        supplier_id: editingItem?.supplier_id || 0,
        customer_id: editingItem?.customer_id || 0,
        customer_name: editingItem?.customer_name || "",
        store_details_id: editingItem?.id || 0,
        updated_by_id: localStorage.getItem("user_id") || 0,
        updated_by_name: localStorage.getItem("user_name") || "Admin",
      });

      if (res.data?.status !== "success") {
        throw new Error(res.data?.message || "Save failed");
      }

      showAlert({
        type: "success",
        title: "Saved",
        message: "Stock adjustment saved successfully.",
      });
      closeEditModal();
      loadData();
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error",
        message: err.message || "Failed to save data",
      });
    }
  };

  const handleDeleteSelected = () => {
    if (selected.size === 0) {
      showAlert({
        type: "error",
        title: "No Selection",
        message: "Please select items to delete.",
      });
      return;
    }
    showAlert({
      type: "confirm",
      title: `Delete ${selected.size} Item(s)?`,
      message: `Are you sure you want to delete ${selected.size} selected item(s)? This action cannot be undone.`,
      onConfirm: () => {
        const selectedIds = Array.from(selected).map((i) => filtered[i]?.id);
        setData((d) => d.filter((item) => !selectedIds.includes(item.id)));
        setFiltered((f) => f.filter((item) => !selectedIds.includes(item.id)));
        setSelected(new Set());
        closeAlert();
      },
    });
  };
  const handleDelete = (row) => {
    showAlert({
      type: "confirm",
      title: "Delete Item?",
      message: `Delete "${row.product_name}"? Are you sure to delete the item from the stock.`,
      onConfirm: async () => {
        try {
          const res = await axios.post(`${API_BASE}/item_wise_report.php`, {
            action: "soft_delete",
            store_details_id: row.id,
            updated_by_id: localStorage.getItem("user_id") || 0,
            updated_by_name: localStorage.getItem("user_name") || "Admin",
          });
          if (res.data?.status !== "success")
            throw new Error(res.data?.message || "Delete failed");
          showAlert({
            type: "success",
            title: "Deleted",
            message: "Item removed successfully.",
          });
          // remove from frontend
          setData((d) => d.filter((r) => r.id !== row.id));
          setFiltered((f) => f.filter((r) => r.id !== row.id));
          closeAlert();
        } catch (err) {
          showAlert({
            type: "error",
            title: "Error",
            message: err.message || "Failed to delete",
          });
        }
      },
    });
  };
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);
  const goTo = (pg) => setCurrentPage(Math.min(Math.max(1, pg), totalPages));

  const pageNumbers = () => {
    const delta = 2;
    const range = [];
    for (
      let i = Math.max(1, currentPage - delta);
      i <= Math.min(totalPages, currentPage + delta);
      i++
    )
      range.push(i);
    return range;
  };

  useEffect(() => {
    setCurrentPage(1);
    setSelected(new Set());
  }, [pageSize, searchQuery, selectedSupplier]);

  const isPageFullySelected =
    pageRows.length > 0 &&
    pageRows.every((_, idx) => selected.has(startIdx + idx));
  const isAllSelected =
    filtered.length > 0 && selected.size === filtered.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleOne = (globalIdx) => {
    const next = new Set(selected);
    next.has(globalIdx) ? next.delete(globalIdx) : next.add(globalIdx);
    setSelected(next);
  };

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      pageRows.forEach((_, i) => next.delete(startIdx + i));
    } else {
      pageRows.forEach((_, i) => next.add(startIdx + i));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((_, i) => i)));
    }
  };

  const selectedRows = Array.from(selected)
    .map((i) => filtered[i])
    .filter(Boolean);
  const exportSource = selected.size > 0 ? selectedRows : filtered;

  const exportCSV = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export.",
      });
      return;
    }
    const headers = STOCK_COLS.map((c) => c.label);
    const rows = exportSource.map((r) =>
      STOCK_COLS.map((c) => {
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
    a.download = "item_wise_stock.csv";
    a.click();
  };

  const exportExcel = () => {
    if (!exportSource.length) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "No data to export.",
      });
      return;
    }
    const wsData = exportSource.map((r) =>
      Object.fromEntries(
        STOCK_COLS.map((c) => [
          c.label,
          c.fmt ? c.fmt(r[c.key]) : (r[c.key] ?? ""),
        ]),
      ),
    );
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Stock Report");
    XLSX.writeFile(wb, "item_wise_stock.xlsx");
  };

  const exportPDF = () => {
  if (!exportSource.length) {
    showAlert({
      type: "error",
      title: "No Data",
      message: "No data to export.",
    });
    return;
  }

  const doc = new jsPDF("l", "mm", "a4");

  const pw = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.text("Item-Wise Stock Report", pw / 2, 14, {
    align: "center",
  });

  autoTable(doc, {
    head: [STOCK_COLS.map((c) => c.label)],
    body: exportSource.map((r) =>
      STOCK_COLS.map((c) => {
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
      fillColor: [16, 185, 129],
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

  doc.save("item_wise_stock.pdf");
};

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <AlertModal
        isOpen={alertModal.isOpen}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        onClose={closeAlert}
        onConfirm={alertModal.onConfirm}
        theme={theme}
      />

      <EditModal
        isOpen={editModalOpen}
        item={editingItem}
        onClose={closeEditModal}
        onSave={handleSaveEdit}
        theme={theme}
      />

      {/* ── PAGE HEADER ── */}
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2.5 rounded-lg"
            style={{ background: `${TAB_COLOR}22` }}
          >
            <FiBarChart2 className="text-xl" style={{ color: TAB_COLOR }} />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Item Outstanding
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              {filtered.length} records found
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: TAB_COLOR }}
                >
                  · {selected.size} selected
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* ── FILTER BAR ── */}
      <div
        className={`border rounded-lg p-3 mb-4 flex flex-wrap gap-3 items-center ${p.filterBar}`}
      >
        <div
          className={`flex items-center gap-2 border rounded-lg px-3 py-2 flex-1 min-w-[180px] ${p.inputBg}`}
        >
          <FiSearch className={p.textMuted} size={14} />
          <input
            type="text"
            placeholder="Search products, suppliers, manufacturers…"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={selectedSupplier}
          onChange={(e) => handleSupplierChange(e.target.value)}
          className={`border rounded-lg px-3 py-2 text-sm focus:outline-none transition min-w-[160px] ${p.inputBg}`}
          style={{ colorScheme: isLight ? "light" : "dark" }}
        >
          <option value="">All Suppliers</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-green-500/30"
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
          >
            <FaFileCsv size={12} /> CSV
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportExcel}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-emerald-500/30"
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
          >
            <FaFileExcel size={12} /> Excel
            {selected.size > 0 && ` (${selected.size})`}
          </button>
          <button
            onClick={exportPDF}
            disabled={!filtered.length}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition hover:border-red-500/30"
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
          >
            <FaFilePdf size={12} /> PDF
            {selected.size > 0 && ` (${selected.size})`}
          </button>
        </div>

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

      {/* ── SELECTION BANNER ── */}
      {selected.size > 0 && (
        <div
          className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${p.selectionBanner}`}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`flex items-center gap-2 text-sm font-semibold ${p.selectionText}`}
            >
              <FaCheckSquare />
              {selected.size} selected
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                isAllSelected
                  ? isLight
                    ? "bg-green-100 text-green-700"
                    : "bg-green-900/40 text-green-300"
                  : isLight
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-emerald-800/50 text-emerald-300"
              }`}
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
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${
                  isLight
                    ? "border-green-300 text-green-700 hover:bg-green-50"
                    : "border-green-500/40 text-green-400 hover:bg-green-900/30"
                }`}
              >
                Select all {filtered.length}
              </button>
            )}
            {isAllSelected && (
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${
                  isLight
                    ? "border-slate-300 text-slate-600 hover:bg-slate-100"
                    : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"
                }`}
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
            <button
              onClick={handleDeleteSelected}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-medium transition whitespace-nowrap bg-red-100 text-red-700 hover:bg-red-200"
            >
              <FiTrash2 size={12} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* ── TABLE ── */}
      <div
        className="rounded-xl overflow-hidden flex flex-col"
        style={{ background: p.cardBg, border: p.cardBorder }}
      >
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 1200 }}>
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
                    className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                  />
                </th>
                <th
                  className={`py-3 px-3 text-left w-10 border-b ${p.borderDivider}`}
                >
                  #
                </th>
                {STOCK_COLS.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-3 text-xs font-semibold uppercase whitespace-nowrap border-b ${p.borderDivider} ${col.right ? "text-right" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th
                  className={`py-3 px-3 text-left w-20 border-b ${p.borderDivider}`}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={STOCK_COLS.length + 3}
                    className="text-center py-16"
                  >
                    <div className="flex justify-center">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-b-2"
                        style={{ borderColor: TAB_COLOR }}
                      />
                    </div>
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={STOCK_COLS.length + 3}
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
                      className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${
                        isSelected
                          ? isLight
                            ? "bg-emerald-50"
                            : "bg-emerald-900/20"
                          : isEven
                            ? p.tableRowEven
                            : p.tableRowOdd
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(globalIdx)}
                          className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                        />
                      </td>
                      <td className={`py-2.5 px-3 text-xs ${p.textMuted}`}>
                        {startIdx + idx + 1}
                      </td>
                      {STOCK_COLS.map((col) => {
                        const raw = row[col.key] ?? "";
                        const display = col.fmt ? col.fmt(raw) : raw;
                        const isHighlight = col.highlight;
                        const isProduct = col.key === "product_name";

                        let cellClass =
                          "py-2.5 px-3 text-xs whitespace-nowrap ";
                        if (col.right) cellClass += "text-right ";
                        if (isProduct)
                          cellClass += `font-medium ${p.textPrimary} `;
                        else if (isHighlight) cellClass += "font-bold ";
                        else cellClass += p.textSecondary + " ";

                        const style = isHighlight ? { color: TAB_COLOR } : {};

                        return (
                          <td key={col.key} className={cellClass} style={style}>
                            {display || "-"}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-center flex gap-1 justify-center">
                        <button
                          onClick={() => openEditModal(row)}
                          className="p-2 rounded-lg transition text-emerald-600 hover:bg-emerald-100"
                          title="Edit item"
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          className="p-2 rounded-lg transition text-red-500 hover:bg-red-100"
                          title="Delete item"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── PAGINATION ── */}
        {!loading && filtered.length > 0 && (
          <div
            className={`flex flex-col gap-3 px-4 py-4 border-t ${p.borderDivider}`}
            style={{ background: p.paginationBg }}
          >
            <p className={`text-xs ${p.textMuted}`}>
              Showing{" "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {startIdx + 1}
              </span>
              {" – "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {Math.min(startIdx + pageSize, filtered.length)}
              </span>
              {" of "}
              <span className="font-semibold" style={{ color: TAB_COLOR }}>
                {filtered.length}
              </span>{" "}
              records
              {selected.size > 0 && (
                <span
                  className="ml-2 font-semibold"
                  style={{ color: TAB_COLOR }}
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
              {pageNumbers().map((pg) => (
                <button
                  key={pg}
                  onClick={() => goTo(pg)}
                  className={`w-7 h-7 rounded text-xs font-semibold transition ${
                    pg === currentPage ? "text-white" : p.paginationBtn
                  }`}
                  style={pg === currentPage ? { background: TAB_COLOR } : {}}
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
