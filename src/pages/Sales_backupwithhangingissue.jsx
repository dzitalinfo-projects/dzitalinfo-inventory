import React, { useState, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import {
  FiPlus,
  FiTrash2,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiShoppingCart,
  FiMapPin,
  FiTruck,
  FiSave,
  FiDownload,
  FiFileText,
  FiUploadCloud,
  FiLoader,
  FiUser,
  FiPhone,
  FiHash,
  FiRefreshCw,
  FiCreditCard,
  FiTag,
  FiNavigation,
} from "react-icons/fi";
import { BsBoxSeam, BsSpeedometer2 } from "react-icons/bs";
import { MdOutlineLocalShipping } from "react-icons/md";
import { useTheme } from "../context/ThemeContext";

const hideSpinnersStyle = document.createElement("style");
hideSpinnersStyle.innerHTML = `
  input[type="number"]::-webkit-outer-spin-button,
  input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  input[type="number"] { -moz-appearance: textfield; }
`;
if (typeof document !== "undefined")
  document.head.appendChild(hideSpinnersStyle);

const fmtR = (v) => `₹${Number(v || 0).toFixed(2)}`;
const todayStr = () => new Date().toISOString().slice(0, 10);

const isExpired = (dateStr) => {
  if (!dateStr) return false;
  const expiry = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return expiry < today;
};

const isExpiringSoon = (dateStr) => {
  if (!dateStr) return false;
  const expiry = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysLater = new Date(today);
  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30);
  return expiry >= today && expiry <= thirtyDaysLater;
};

const convertDateFormat = (dateStr) => {
  if (!dateStr || dateStr === "" || dateStr === "0000-00-00") return "";
  if (typeof dateStr === "number" || /^\d{5}$/.test(String(dateStr))) {
    const serial = Number(dateStr);
    if (serial > 1000) {
      const utc = new Date(Date.UTC(1899, 11, 30));
      utc.setUTCDate(utc.getUTCDate() + serial);
      const y = utc.getUTCFullYear();
      const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
      const d = String(utc.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }
  if (dateStr instanceof Date) {
    const y = dateStr.getUTCFullYear();
    const m = String(dateStr.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dateStr.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const mdy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (mdy) {
    return `${mdy[3]}-${mdy[1].padStart(2, "0")}-${mdy[2].padStart(2, "0")}`;
  }
  return "";
};

function usePalette() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return {
    isLight,
    pageBg: isLight ? "bg-slate-50" : "bg-[#0a0f14]",
    cardBg: isLight
      ? "bg-white border border-slate-200 shadow-sm"
      : "border border-slate-700",
    headerBg: isLight
      ? "bg-white border-b border-slate-200"
      : "bg-[#0b1116] border-b border-slate-700",
    tableHeaderBg: isLight ? "bg-slate-50" : "bg-[#0d1520]",
    summaryBg: isLight
      ? "bg-slate-50 border-t border-slate-200"
      : "bg-[#0d1520] border-t border-slate-700",
    rowHover: isLight ? "hover:bg-slate-50" : "hover:bg-slate-800/30",
    rowBorder: isLight
      ? "border-b border-slate-100"
      : "border-b border-slate-800",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-800 focus:border-sky-500 placeholder:text-slate-400"
      : "bg-[#0a0f14] border-slate-700 text-white focus:border-indigo-500",
    inputBase: "w-full px-2 py-1 border rounded text-sm focus:outline-none",
    textPrimary: isLight ? "text-slate-800" : "text-white",
    textSecondary: isLight ? "text-slate-500" : "text-slate-400",
    textMuted: isLight ? "text-slate-400" : "text-slate-400",
    divider: isLight
      ? "border-r border-slate-200"
      : "border-r border-slate-700",
    btnPrimary: isLight
      ? "bg-orange-500 hover:bg-orange-600 text-white"
      : "bg-orange-600 hover:bg-orange-700 text-white",
    btnPrebill: isLight
      ? "bg-sky-600 hover:bg-sky-700 text-white"
      : "bg-blue-600 hover:bg-blue-700 text-white",
    btnSecondary: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    btnAdd: isLight
      ? "bg-orange-500 hover:bg-orange-600 text-white"
      : "bg-orange-600 hover:bg-orange-700 text-white",
    btnImport: isLight
      ? "bg-indigo-500 hover:bg-indigo-600 text-white"
      : "bg-indigo-600 hover:bg-indigo-700 text-white",
    btnSample: isLight
      ? "bg-cyan-500 hover:bg-cyan-600 text-white"
      : "bg-cyan-600 hover:bg-cyan-700 text-white",
    calcGreen: isLight
      ? "text-emerald-600 font-semibold"
      : "text-emerald-400 font-semibold",
    calcNeutral: isLight ? "text-slate-700" : "text-slate-200",
    roundoffPos: isLight ? "text-emerald-600" : "text-emerald-400",
    roundoffNeg: isLight ? "text-red-500" : "text-red-400",
    roundoffZero: isLight ? "text-slate-400" : "text-slate-400",
    editBanner: isLight
      ? "bg-green-50 border border-green-300 text-green-700"
      : "bg-green-900/30 border border-green-700 text-green-300",
    errorBanner: isLight
      ? "bg-red-50 border border-red-300 text-red-700"
      : "bg-red-900/30 border border-red-700 text-red-300",
    thText: isLight ? "text-slate-500" : "text-slate-400",
    toPayLabel: isLight ? "text-slate-500" : "text-slate-400",
    toPayAmount: isLight ? "text-orange-600" : "text-red-400",
    dropdownBg: isLight
      ? "bg-white border border-sky-200 shadow-lg"
      : "bg-[#0b1116] border border-blue-600/50 shadow-lg",
    dropdownItem: isLight
      ? "text-slate-700 hover:bg-sky-50"
      : "text-slate-300 hover:bg-slate-700",
    dropdownActive: isLight
      ? "bg-sky-600 text-white"
      : "bg-blue-600 text-white",
    // plain label colors (no colorful accents)
    labelColor: isLight ? "#64748b" : "#94a3b8",
    labelBorder: isLight ? "#cbd5e1" : "#334155",
  };
}

/* ─────────────────────────────────────────────
   PRODUCT DROPDOWN (portal, unchanged logic)
───────────────────────────────────────────── */
function ProductDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
  onHighlightChange,
}) {
  const { isLight } = usePalette();
  const dropRef = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!visible || !anchorRef?.current) {
      setPos(null);
      return;
    }
    const el = anchorRef.current;
    const r = el.getBoundingClientRect();
    const w = Math.max(r.width, 280);
    const maxL = window.innerWidth - w - 8;
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, maxL),
      width: w,
    });
  }, [visible, items.length]);

  useEffect(() => {
    if (!dropRef.current || highlight < 0) return;
    dropRef.current
      .querySelector(`[data-hi="${highlight}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !items.length || !pos) return null;

  return ReactDOM.createPortal(
    <div
      ref={dropRef}
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: isLight ? "#fff" : "#0f1923",
        border: `1px solid ${isLight ? "#bae6fd" : "#1e3148"}`,
        borderRadius: 6,
        boxShadow: isLight
          ? "0 8px 24px rgba(0,0,0,0.12)"
          : "0 8px 24px rgba(0,0,0,0.7)",
        maxHeight: 280,
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {items.map((prod, i) => {
        const isActive = i === highlight;
        const stock = parseFloat(prod.total_pieces || 0);
        const isOut = stock <= 0;
        return (
          <div
            key={prod.store_details_id || prod.product_id || i}
            data-hi={i}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(prod);
            }}
            onMouseEnter={() => onHighlightChange(i)}
            style={{
              padding: "10px 10px",
              cursor: "pointer",
              background: isActive
                ? isLight
                  ? "#0284c7"
                  : "#1e3a5f"
                : "transparent",
              borderBottom: `1px solid ${isLight ? "#f0f9ff" : "#0d1720"}`,
              borderLeft: `3px solid ${isActive ? "#3b82f6" : "transparent"}`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    color: isActive ? "#fff" : isLight ? "#1e293b" : "#e2e8f0",
                    fontSize: 12,
                    fontWeight: 700,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {prod.name || prod.product_name}
                </div>
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: "#4ade80",
                  whiteSpace: "nowrap",
                }}
              >
                {fmtR(prod.sale_price || 0)}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                fontSize: 10,
                color: "#94a3b8",
                marginBottom: 5,
              }}
            >
              {prod.manufacturer && (
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: 3,
                    background: isLight ? "#e0f2fe" : "#0f2744",
                    color: isLight ? "#0369a1" : "#93c5fd",
                    fontWeight: 600,
                  }}
                >
                  {prod.manufacturer}
                </span>
              )}
              {prod.mrp && parseFloat(prod.mrp) > 0 && (
                <span style={{ color: "#fbbf24", fontWeight: 600 }}>
                  MRP {fmtR(prod.mrp)}
                </span>
              )}
              {prod.hsn_code && (
                <span style={{ color: "#cbd5e1", fontWeight: 500 }}>
                  HSN {prod.hsn_code}
                </span>
              )}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                fontSize: 10,
                color: "#94a3b8",
              }}
            >
              {prod.batch && (
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: 3,
                    background: "#1e3a2f",
                    color: "#86efac",
                    fontWeight: 600,
                  }}
                >
                  Batch: {prod.batch}
                </span>
              )}
              {prod.expiry && (
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: 3,
                    background: "#3f2f1f",
                    color: "#fca5a5",
                    fontWeight: 600,
                  }}
                >
                  Exp: {prod.expiry}
                </span>
              )}
              <span
                style={{
                  marginLeft: "auto",
                  fontWeight: 700,
                  color: isOut ? "#f87171" : "#4ade80",
                  padding: "2px 6px",
                  borderRadius: 3,
                  background: isOut ? "#4f1f1f" : "#1f3a1f",
                }}
              >
                {isOut
                  ? "Out of Stock"
                  : stock > 0
                    ? `Qty: ${Math.floor(stock)}`
                    : "—"}
              </span>
            </div>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

/* ─────────────────────────────────────────────
   SIMPLE DROPDOWN (portal)
───────────────────────────────────────────── */
function SimpleDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
  onHighlightChange,
  labelKey,
}) {
  const { isLight } = usePalette();
  const dropRef = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!visible || !anchorRef?.current) {
      setPos(null);
      return;
    }
    const el = anchorRef.current;
    const r = el.getBoundingClientRect();
    const w = Math.max(r.width, 160);
    const maxL = window.innerWidth - w - 8;
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, maxL),
      width: w,
    });
  }, [visible, items.length]);

  useEffect(() => {
    if (!dropRef.current || highlight < 0) return;
    dropRef.current
      .querySelector(`[data-hi="${highlight}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !items.length || !pos) return null;

  return ReactDOM.createPortal(
    <div
      ref={dropRef}
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: isLight ? "#fff" : "#0f1923",
        border: `1px solid ${isLight ? "#bae6fd" : "#1e3148"}`,
        borderRadius: 6,
        boxShadow: isLight
          ? "0 8px 24px rgba(0,0,0,0.12)"
          : "0 8px 24px rgba(0,0,0,0.7)",
        maxHeight: 220,
        overflowY: "auto",
      }}
    >
      {items.map((item, i) => {
        const isActive = i === highlight;
        const label = labelKey ? item[labelKey] : item;
        return (
          <div
            key={i}
            data-hi={i}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            onMouseEnter={() => onHighlightChange(i)}
            style={{
              padding: "8px 12px",
              cursor: "pointer",
              fontSize: 13,
              background: isActive
                ? isLight
                  ? "#0284c7"
                  : "#1e3a5f"
                : "transparent",
              color: isActive ? "#fff" : isLight ? "#1e293b" : "#e2e8f0",
              borderBottom: `1px solid ${isLight ? "#f0f9ff" : "#0d1720"}`,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const blankItem = () => ({
  _id: Date.now() + Math.random(),
  product_id: "",
  product_name: "",
  item_barcode: "",
  batch: "",
  expiry: "",
  hsn_code: "",
  uom: "",
  mrp: "",
  unit_price: "",
  discount: "0",
  disc_amount: "0",
  tax: "0",
  selling_price: "",
  cases: "1",
  pieces: "1",
  free_cases: "0",
  free_pieces: "0",
  store_details_id: "",
  supplier_id: "",
  supplier_name: "",
  manufacturer: "",
  manufacturer_id: "",
  purchase_price: "",
  _itemSearch: "",
  _items: [],
  _showItems: false,
  _itemHighlight: -1,
  mrp_on_disc: "0",
});

const COLS = [
  { key: "sno", label: "#", w: 36, type: "sno", align: "center" },
  {
    key: "product_name",
    label: "Product",
    w: 200,
    type: "item",
    align: "left",
  },
  { key: "uom", label: "UOM", w: 75, type: "text", align: "center" },
  { key: "hsn_code", label: "HSN", w: 80, type: "text", align: "center" },
  { key: "batch", label: "Batch", w: 90, type: "text", align: "center" },
  { key: "expiry", label: "Expiry", w: 110, type: "date", align: "center" },
  { key: "mrp", label: "MRP", w: 85, type: "number", align: "right" },
  { key: "unit_price", label: "Rate", w: 80, type: "number", align: "right" },
  { key: "discount", label: "Disc%", w: 65, type: "percent", align: "right" },
  { key: "disc_amount", label: "Disc₹", w: 80, type: "number", align: "right" },
  {
    key: "unit_price_disp",
    label: "Unit Price",
    w: 90,
    type: "calc_unit",
    align: "right",
  },
  { key: "tax", label: "Tax%", w: 65, type: "percent", align: "right" },
  {
    key: "price",
    label: "Price",
    w: 90,
    type: "readonly_price",
    align: "right",
  },
  {
    key: "mrp_on_disc",
    label: "AddDisc%",
    w: 75,
    type: "percent",
    align: "right",
  },

  {
    key: "selling_price",
    label: "Sale Price",
    w: 90,
    type: "number",
    align: "right",
  },
  { key: "cases", label: "Cases", w: 65, type: "number", align: "center" },
  { key: "pieces", label: "Pcs", w: 60, type: "number", align: "center" },
  {
    key: "free_cases",
    label: "F.Case",
    w: 65,
    type: "number",
    align: "center",
  },
  {
    key: "free_pieces",
    label: "F.Pcs",
    w: 60,
    type: "number",
    align: "center",
  },
  { key: "qty", label: "Qty", w: 60, type: "calc", align: "center" },
  {
    key: "subtotal",
    label: "Subtotal",
    w: 95,
    type: "calc_sub",
    align: "right",
  },
  { key: "action", label: "", w: 36, type: "action", align: "center" },
];

/* ─────────────────────────────────────────────
   HEADER FIELD — compact labelled field
   Labels are now plain gray (no color accents)
───────────────────────────────────────────── */
function HF({ label, icon: Icon, children, flex = 1, minW = 90, isLight }) {
  const labelColor = isLight ? "#64748b" : "#94a3b8";
  const borderColor = isLight ? "#cbd5e1" : "#334155";
  return (
    <div
      style={{
        flex,
        minWidth: minW,
        display: "flex",
        flexDirection: "column",
        gap: 3,
      }}
    >
      <span
        style={{
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: "0.09em",
          textTransform: "uppercase",
          color: labelColor,
          display: "flex",
          alignItems: "center",
          gap: 3,
          lineHeight: 1,
          paddingLeft: 6,
          borderLeft: `2px solid ${borderColor}`,
        }}
      >
        {Icon && <Icon size={8} />}
        {label}
      </span>
      {children}
    </div>
  );
}

/* shared input base styles */
const baseInput = (isLight, extraStyle = {}) => ({
  width: "100%",
  padding: "5px 8px",
  border: `1px solid ${isLight ? "#e2e8f0" : "#2d3a4a"}`,
  borderRadius: 5,
  fontSize: 12,
  fontWeight: 500,
  background: isLight ? "#f8fafc" : "#0d1520",
  color: isLight ? "#0f172a" : "#e2e8f0",
  outline: "none",
  transition: "border-color 0.15s, box-shadow 0.15s",
  boxSizing: "border-box",
  colorScheme: isLight ? "light" : "dark", // ✅ fixes date & select in dark mode
  ...extraStyle,
});

const baseSelect = (isLight) => ({
  ...baseInput(isLight),
  cursor: "pointer",
  appearance: "none",
  WebkitAppearance: "none",
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='${isLight ? "%2394a3b8" : "%2364748b"}'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 7px center",
  paddingRight: 22,
});

/* ═══════════════════════════════════════════════════
   MAIN SALE COMPONENT
═══════════════════════════════════════════════════ */
export default function Sale() {
  const navigate = useNavigate();
  const p = usePalette();
  const fileInputRef = useRef(null);
  const oldDataInputRef = useRef(null);

  const [customers, setCustomers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allRoutes, setAllRoutes] = useState([]);
  const [allReferBy, setAllReferBy] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [showCustomerList, setShowCustomerList] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [editingSaleId, setEditingSaleId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [successModal, setSuccessModal] = useState(null);
  const [mrpWarning, setMrpWarning] = useState(null);
  const [expiryWarning, setExpiryWarning] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notFoundAlert, setNotFoundAlert] = useState(null);
  const [searchParams] = useSearchParams();
  const transactionNumber = searchParams.get("transaction_number");

  const [referBySearch, setReferBySearch] = useState("");
  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByList, setShowReferByList] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);
  const referByAnchorRef = useRef(null);
  const customerAnchorRef = useRef(null);
  const customerDropdownRef = useRef(null);
  // const [discountRaw, setDiscountRaw] = useState("0");
  // null = loading
  const [companyGstin, setCompanyGstin] = useState("");

  // ✅ Fix — hide everything first, show only what's enabled
  const [saleSettings, setSaleSettings] = useState({
    show_refer_by: false,
    show_route: false,
    show_gender: false,
    show_age: false,
    show_vehicle_number: false,
    show_billing_address: false,
    show_shipping_address: false,
    sale_show_place_of_supply: false,
    sale_show_uom: false,
    sale_show_hsn: false,
    sale_show_batch: false,
    sale_show_expiry: false,
    sale_show_mrp: false,
    sale_show_discount: false,
    sale_show_discount_amount: false,
    sale_show_sale_price: false,
    sale_show_profit: false,
    sale_show_tax: false,
    sale_show_mrp_on_disc: false,
  });
  const _storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  })();
  const currentUserId =
    localStorage.getItem("user_id") || _storedUser?.id || "";
  const currentUserName =
    localStorage.getItem("user_name") || _storedUser?.login_name || "";
  const inputRefs = useRef({});

  const BLANK_FORM = {
    transaction_number: "",
    invoice_no: "",
    invoice_date: todayStr(),
    customer_id: "",
    supplier_id: "",
    account_name: "self",
    customer_name: "",
    customer_mobile: "",
    customer_gstin: "",
    payment_type: "Sale",
    place_of_supply: "In State",
    mobile: "",
    gstin_number: "",
    billing_address: "",
    delivery_address: "",
    route: "",
    refer_by: "",
    discount: 0,
    discount_amount: 0,
    extra_charges: 0,
    vehicle_charges: 0,
    adjustment_amount: 0,
    invoice_value: 0,
    bill_type: "Cash",
    remark: "",
    gender: "",
    age: "",
    vehicle_details: "",
  };

  const [form, setForm] = useState({ ...BLANK_FORM, items: [blankItem()] });

  const normalize = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .trim();

  const mapItem = (i) => ({
    ...blankItem(),
    product_id: i.product_id || "",
    product_name: i.product_name || i.item_name || "",
    item_barcode: i.item_barcode || i.barcode_item || "",
    batch: i.batch_number || i.batch_no || i.batch || "",
    expiry: i.exp_date || i.expiry || "",
    hsn_code: i.hsn_code || "",
    uom: i.uom || i.unit || "",
    mrp: i.mrp || "",
    unit_price: i.unit_price || "",
    discount: String(i.scheme_per ?? i.discount ?? "0"),
    disc_amount: String(
      parseFloat(i.invoice_disc_amt || i.scheme_amt || i.disc_amount || 0),
    ),
    tax: String(i.tax ?? "0"),
    mrp_on_disc: String(i.mrp_on_disc || ""),
    selling_price: i.sale_price || i.selling_price || "",
    cases: i.cases || "1",
    pieces: i.pieces || "1",
    free_cases: i.free_cases || "0",
    free_pieces: i.free_pieces || "0",
    store_details_id: i.store_details_id || "",
    supplier_id: i.supplier_id || "",
    supplier_name: i.supplier_name || "",
    manufacturer: i.manufacturer || "",
    manufacturer_id: i.manufacturer_id || "",
    purchase_price: i.purchase_price || "",
    _itemSearch: i.product_name || i.item_name || "",
  });

  const generateInvoiceNo = async () => {
    try {
      const companyRes = await axios.get(`${API_BASE}/company.php`);
      const company = companyRes.data?.data?.[0] || {};

      const startYear = company.academic_start
        ? new Date(company.academic_start).getFullYear()
        : new Date().getFullYear();

      const endYear = company.academic_end
        ? new Date(company.academic_end).getFullYear()
        : startYear + 1;

      const prefix = (company.invoice_prefix || "SAL").toUpperCase().trim();
      const yearCode = `${String(startYear).slice(2)}-${String(endYear).slice(2)}`;

      const fullPrefix = `${prefix}-${yearCode}/`;

      const res = await axios.get(
        `${API_BASE}/sale.php?auto_invoice_prefix=${encodeURIComponent(fullPrefix)}`,
      );

      console.log("Invoice API Response:", res.data); // ← Keep this for debugging

      if (res.data.status === "success" && res.data.next_invoice_no) {
        return res.data.next_invoice_no;
      }
    } catch (e) {
      console.error("Invoice gen error:", e);
    }
    return `SAL-001`;
  };
  useEffect(() => {
    const init = async () => {
      try {
        const [cr, br, pr, rt, rb, co] = await Promise.all([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
          axios.get(`${API_BASE}/get_purchased_products.php`),
          axios.get(`${API_BASE}/routes.php?action=get`),
          axios.get(`${API_BASE}/referby.php?action=get`),
          axios.get(`${API_BASE}/company.php`),
        ]);
        const customersList = cr.data;
        setCustomers(customersList);
        setBillTypes(br.data.map((i) => i.name));
        setAllProducts(
          pr.data?.data || (Array.isArray(pr.data) ? pr.data : []),
        );
        setAllRoutes(rt.data?.data || (Array.isArray(rt.data) ? rt.data : []));
        const referByList =
          rb.data?.data || (Array.isArray(rb.data) ? rb.data : []);
        setAllReferBy(referByList);
        if (co.data?.status === "success" && co.data?.data?.[0]) {
          const c = co.data.data[0];
          setSaleSettings({
            show_refer_by: c.show_refer_by !== "0" && c.show_refer_by !== 0,
            show_route: c.show_route !== "0" && c.show_route !== 0,
            show_gender: c.show_gender !== "0" && c.show_gender !== 0,
            show_age: c.show_age !== "0" && c.show_age !== 0,
            show_vehicle_number:
              c.show_vehicle_number !== "0" && c.show_vehicle_number !== 0,
            show_billing_address:
              c.show_billing_address !== "0" && c.show_billing_address !== 0,
            show_shipping_address:
              c.show_shipping_address !== "0" && c.show_shipping_address !== 0,
            sale_show_place_of_supply:
              c.sale_show_place_of_supply !== "0" &&
              c.sale_show_place_of_supply !== 0,
            sale_show_uom: c.sale_show_uom !== "0" && c.sale_show_uom !== 0,
            sale_show_hsn: c.sale_show_hsn !== "0" && c.sale_show_hsn !== 0,
            sale_show_batch:
              c.sale_show_batch !== "0" && c.sale_show_batch !== 0,
            sale_show_expiry:
              c.sale_show_expiry !== "0" && c.sale_show_expiry !== 0,
            sale_show_mrp: c.sale_show_mrp !== "0" && c.sale_show_mrp !== 0,
            sale_show_discount:
              c.sale_show_discount !== "0" && c.sale_show_discount !== 0,
            sale_show_discount_amount:
              c.sale_show_discount_amount !== "0" &&
              c.sale_show_discount_amount !== 0,
            sale_show_sale_price:
              c.sale_show_sale_price !== "0" && c.sale_show_sale_price !== 0,
            sale_show_tax: c.sale_show_tax !== "0" && c.sale_show_tax !== 0,
            sale_show_mrp_on_disc:
              c.sale_show_mrp_on_disc !== "0" && c.sale_show_mrp_on_disc !== 0,
          });
          setCompanyGstin((co.data.data[0].gstin_number || "").trim());
        }

        if (transactionNumber) {
          loadByTxn(transactionNumber, customersList);
        } else {
          const autoInv = await generateInvoiceNo();
          setForm((f) => ({ ...f, invoice_no: autoInv }));
        }
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, [transactionNumber]);

  /* ── Fix: close customer dropdown on outside click ── */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        customerAnchorRef.current &&
        !customerAnchorRef.current.contains(e.target) &&
        !(
          customerDropdownRef.current &&
          customerDropdownRef.current.contains(e.target)
        )
      ) {
        setShowCustomerList(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadByTxn = async (txn, customersList) => {
    try {
      let res;
      if (txn.startsWith("PRE-")) {
        res = await axios.get(
          `${API_BASE}/prebill.php?transaction_number=${encodeURIComponent(txn)}`,
        );
      } else {
        res = await axios.get(
          `${API_BASE}/sale.php?transaction_number=${encodeURIComponent(txn)}`,
        );
        if (res.data.status !== "success" || !res.data.data)
          res = await axios.get(
            `${API_BASE}/prebill.php?transaction_number=${encodeURIComponent(txn)}`,
          );
      }
      if (res.data.status === "success" && res.data.data) {
        const header = res.data.data.header || {};
        const items = (res.data.data.items || []).map(mapItem);
        const derivedPaymentType =
          header.payment_type && header.payment_type !== ""
            ? header.payment_type
            : header.master_data === "debit_note"
              ? "Debit Note"
              : "Sale";
        const customerId = parseInt(header.customer_id || 0);
        const resolvedList = customersList || customers;
        const matchedCustomer =
          customerId > 0
            ? resolvedList.find((c) => parseInt(c.id) === customerId)
            : null;
        const accountNameDisplay =
          customerId === 0
            ? "self"
            : matchedCustomer?.name || header.customer_name || "";
        const loadedReferBy = header.refer_by || "";
        setReferBySearch(loadedReferBy);
        setForm({
          ...BLANK_FORM,
          transaction_number: header.transaction_number || txn,
          invoice_no: header.invoice_no || "",
          invoice_date: header.invoice_date || todayStr(),
          customer_id: customerId,
          supplier_id: customerId,
          account_name: accountNameDisplay,
          customer_name: header.customer_name || "",
          customer_mobile: header.customer_mobile || "",
          customer_gstin: header.gstin_number || "",
          place_of_supply: header.place_of_supply || "",
          mobile: header.customer_mobile || "",
          gstin_number: header.gstin_number || "",
          billing_address:
            header.billing_adress || header.billing_address || "",
          delivery_address:
            header.delivery_adress || header.delivery_address || "",
          route: header.route || "",
          refer_by: loadedReferBy,
          discount: parseFloat(header.invoice_disc_per) || 0,
          discount_amount: parseFloat(header.invoice_disc_amt) || 0,
          extra_charges: parseFloat(header.invoice_additional_charges) || 0,
          vehicle_charges:
            parseFloat(
              header.invoice_vehicle_charges || header.vehicle_charges,
            ) || 0,
          adjustment_amount: parseFloat(header.adjust_amount) || 0,
          invoice_value: parseFloat(header.invoice_value) || 0,
          bill_type: (header.payment_mode || "").toString().trim(),
          remark: header.remark || "",
          payment_type: derivedPaymentType,
          gender: header.gender || "",
          age: header.age || "",
          vehicle_details: header.vehicle_details || "",
          items: items.length ? items : [blankItem()],
        });
        setEditingSaleId(header.id || header.transaction_number || null);
        // setDiscountRaw(String(parseFloat(header.invoice_disc_per) || 0));
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      console.error("loadByTxn error:", e);
    }
  };

  const updateItem = (idx, field, value) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [field]: value };
      const it = items[idx];

      const rate =
        parseFloat(field === "unit_price" ? value : it.unit_price) || 0;
      const discPer =
        parseFloat(field === "discount" ? value : it.discount) || 0;
      const taxPer = parseFloat(field === "tax" ? value : it.tax) || 0;
      // When mrp_on_disc% changes → recalc selling price from MRP
      if (field === "mrp_on_disc") {
        const rate = parseFloat(it.unit_price) || 0;
        const disc = parseFloat(it.discount) || 0;
        const tax = parseFloat(it.tax) || 0;
        const price = rate * (1 - disc / 100) * (1 + tax / 100);
        const mrpDiscPct = parseFloat(value) || 0;
        if (price > 0) {
          it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
        }
      }
      // Keep mrp_on_disc in sync when mrp changes (reset to 0%)
      if (field === "mrp") {
        it.mrp_on_disc = "0";
      }
      if (field === "unit_price") {
        // rate changed → recalc disc₹ and sale price
        it.disc_amount = parseFloat(((rate * discPer) / 100).toFixed(2));
        const price = rate * (1 - discPer / 100) * (1 + taxPer / 100);
        const mrpDiscPct = parseFloat(it.mrp_on_disc) || 0;
        it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
      } else if (field === "discount") {
        const d = parseFloat(value) || 0;
        it.disc_amount = parseFloat(((rate * d) / 100).toFixed(2));
        const price = rate * (1 - d / 100) * (1 + taxPer / 100);
        const mrpDiscPct = parseFloat(it.mrp_on_disc) || 0;
        it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
      } else if (field === "disc_amount") {
        const discAmt = parseFloat(value) || 0;
        const newDiscPer =
          rate > 0 ? parseFloat(((discAmt / rate) * 100).toFixed(2)) : 0;
        it.discount = String(newDiscPer);
        const price = rate * (1 - newDiscPer / 100) * (1 + taxPer / 100);
        const mrpDiscPct = parseFloat(it.mrp_on_disc) || 0;
        it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
      } else if (field === "tax") {
        const price = rate * (1 - discPer / 100) * (1 + taxPer / 100);
        const mrpDiscPct = parseFloat(it.mrp_on_disc) || 0;
        it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
      } else if (field === "selling_price") {
        const salePrice = parseFloat(value) || 0;
        const addDiscPct = parseFloat(it.mrp_on_disc) || 0;
        const addDiscFactor = 1 - addDiscPct / 100;

        if (salePrice > 0 && addDiscFactor > 0) {
          // Reverse: Price = SalePrice / (1 - AddDisc%)
          const price = salePrice / addDiscFactor;
          // Reverse: Price = Rate × (1 - disc%) × (1 + tax%)
          // So: Rate = Price / ((1 - disc%) × (1 + tax%))
          const discFactor = discPer < 100 ? 1 - discPer / 100 : 1;
          const taxFactor = 1 + taxPer / 100;
          const newRate = price / (discFactor * taxFactor);
          it.unit_price = newRate.toFixed(2);
          it.disc_amount = parseFloat(((newRate * discPer) / 100).toFixed(2));
        }
      }

      items[idx] = it;
      return { ...f, items };
    });
  };

  const handlePercentKeyDown = (e, idx, colKey) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const current = parseFloat(e.target.value) || 0;
      const step = 0.5; // increment by 0.5 for decimals
      const next =
        e.key === "ArrowUp"
          ? Math.min(100, parseFloat((current + step).toFixed(2)))
          : Math.max(0, parseFloat((current - step).toFixed(2)));
      updateItem(idx, colKey, String(next));
      return;
    }
    const allowed = [
      "Backspace",
      "Delete",
      "Tab",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
    ];
    if (allowed.includes(e.key)) return;
    if (/^\d$/.test(e.key)) return;
    if (e.key === "." && !e.target.value.includes(".")) return;
    e.preventDefault();
  };

  const searchItems = (idx, q) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], _itemSearch: q, product_name: q };
      return { ...f, items };
    });
    if (!q.trim()) {
      setForm((f) => {
        const items = [...f.items];
        items[idx] = {
          ...items[idx],
          _items: [],
          _showItems: false,
          _itemHighlight: -1,
        };
        return { ...f, items };
      });
      return;
    }
    const ql = q.toLowerCase();
    const filtered = allProducts
      .filter((p) => {
        const stock = parseFloat(p.total_pieces || 0);
        if (stock <= 0) return false;
        const name = (p.name || p.product_name || "").toLowerCase();
        const hsn = (p.hsn_code || "").toLowerCase();
        const batch = (p.batch || "").toLowerCase();
        const mfr = (p.manufacturer || "").toLowerCase();
        return (
          name.includes(ql) ||
          hsn.includes(ql) ||
          batch.includes(ql) ||
          mfr.includes(ql)
        );
      })
      .slice(0, 50);
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        _items: filtered,
        _showItems: filtered.length > 0,
        _itemHighlight: filtered.length > 0 ? 0 : -1,
      };
      return { ...f, items };
    });
  };

  const selectItem = (idx, item) => {
    const itemName = item.name || item.product_name || "";
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        product_id: item.product_id || item.id || "",
        product_name: itemName,
        _itemSearch: itemName,
        item_barcode: item.item_barcode || item.barcode || "",
        hsn_code: item.hsn_code || "",
        batch: item.batch || item.batch_number || "",
        expiry: item.expiry || item.exp_date || "",
        uom: item.uom || item.unit || "",
        mrp: item.mrp || "",
        unit_price: item.unit_price || "",
        tax: item.tax ? String(item.tax) : "0",
        mrp_on_disc: "0",
        selling_price: item.sale_price || item.selling_price || "",
        discount: "0",
        store_details_id: item.store_details_id || "",
        supplier_id: item.supplier_id || item.customer_id || "",
        supplier_name: item.supplier_name || "",
        manufacturer: item.manufacturer || item.brand_name || "",
        purchase_price: item.purchase_price || "",
        manufacturer_id: item.manufacturer_id || "",
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
      };
      return { ...f, items };
    });
    setTimeout(() => inputRefs.current[`${idx}-uom`]?.focus(), 50);
  };

  const handleItemKeyDown = (e, idx) => {
    const item = form.items[idx];
    if (item._showItems && item._items.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _itemHighlight: Math.min(
              items[idx]._itemHighlight + 1,
              items[idx]._items.length - 1,
            ),
          };
          return { ...f, items };
        });
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _itemHighlight: Math.max(items[idx]._itemHighlight - 1, 0),
          };
          return { ...f, items };
        });
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && item._itemHighlight >= 0) {
        const selected = item._items[item._itemHighlight];
        if (selected) {
          e.preventDefault();
          e.stopPropagation();
          selectItem(idx, selected);
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setForm((f) => {
          const items = [...f.items];
          items[idx] = { ...items[idx], _showItems: false, _itemHighlight: -1 };
          return { ...f, items };
        });
        return;
      }
    }
    handleKeyDown(e, idx, "product_name");
  };

  const setItemHighlight = (idx, hi) => {
    setForm((f) => {
      const items = [...f.items];
      if (!items[idx]) return f;
      items[idx] = { ...items[idx], _itemHighlight: hi };
      return { ...f, items };
    });
  };

  const addRow = () => {
    setForm((f) => ({ ...f, items: [...f.items, blankItem()] }));
    setTimeout(() => {
      inputRefs.current[`${form.items.length}-product_name`]?.focus();
    }, 60);
  };

  const deleteRow = (idx) => {
    setForm((f) => {
      const items = f.items.filter((_, i) => i !== idx);
      return { ...f, items: items.length ? items : [blankItem()] };
    });
  };

  const handleKeyDown = (e, rowIdx, colKey) => {
    if (["ArrowUp", "ArrowDown", "Enter", "Tab"].includes(e.key)) {
      if (form.items[rowIdx]?._showItems) return;
    }
    const ci = editableCols.indexOf(colKey);
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      if (ci < editableCols.length - 1)
        inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
      else if (rowIdx === form.items.length - 1) addRow();
      else inputRefs.current[`${rowIdx + 1}-${editableCols[0]}`]?.focus();
    } else if (e.key === "ArrowRight" && ci < editableCols.length - 1) {
      e.preventDefault();
      inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
    } else if (e.key === "ArrowLeft" && ci > 0) {
      e.preventDefault();
      inputRefs.current[`${rowIdx}-${editableCols[ci - 1]}`]?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (rowIdx < form.items.length - 1)
        inputRefs.current[`${rowIdx + 1}-${colKey}`]?.focus();
      else addRow();
    } else if (e.key === "ArrowUp" && rowIdx > 0) {
      e.preventDefault();
      inputRefs.current[`${rowIdx - 1}-${colKey}`]?.focus();
    }
  };

  /* ── Refer By ── */
  const handleReferByInput = (v) => {
    setReferBySearch(v);
    setForm((f) => ({ ...f, refer_by: v }));
    setReferByHighlight(-1);
    if (!v.trim()) {
      setFilteredReferBy([]);
      setShowReferByList(false);
      return;
    }
    const filtered = allReferBy.filter((r) =>
      (r.name || "").toLowerCase().includes(v.toLowerCase()),
    );
    setFilteredReferBy(filtered);
    setShowReferByList(filtered.length > 0);
  };
  const handleReferByFocus = () => {
    setFilteredReferBy(allReferBy);
    setShowReferByList(allReferBy.length > 0);
    setReferByHighlight(-1);
  };
  const handleReferByKey = (e) => {
    if (!showReferByList || !filteredReferBy.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setReferByHighlight((p) => Math.min(p + 1, filteredReferBy.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setReferByHighlight((p) => Math.max(p - 1, -1));
    }
    if (e.key === "Enter" && referByHighlight >= 0) {
      e.preventDefault();
      selectReferBy(filteredReferBy[referByHighlight]);
    }
    if (e.key === "Escape") setShowReferByList(false);
  };
  const selectReferBy = (r) => {
    setReferBySearch(r.name);
    setForm((f) => ({ ...f, refer_by: r.name }));
    setShowReferByList(false);
  };

  /* ── Customer ── */
  const handleCustomerInput = (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, account_name: v, customer_name: v }));
    setHighlightedIdx(-1);
    if (!v.trim()) {
      setFilteredCustomers([]);
      setShowCustomerList(false);
      return;
    }
    const filtered = customers.filter((s) =>
      (s.name || "").toLowerCase().includes(v.toLowerCase()),
    );
    setFilteredCustomers(filtered);
    setShowCustomerList(filtered.length > 0);
  };
  const handleCustomerFocus = (e) => {
    e.target.select();
    setFilteredCustomers(customers);
    setShowCustomerList(true);
    setHighlightedIdx(-1);
  };
  const handleCustomerKey = (e) => {
    if (!showCustomerList || !filteredCustomers.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        Math.min(prev + 1, filteredCustomers.length - 1),
      );
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(prev - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0)
        selectCustomer(filteredCustomers[highlightedIdx]);
    }
    if (e.key === "Escape") setShowCustomerList(false);
  };
  const selectCustomer = async (s) => {
    setForm((f) => ({
      ...f,
      account_name: s.name,
      customer_name: s.name,
      supplier_id: s.id,
      customer_id: s.id,
    }));
    setShowCustomerList(false);
    try {
      const r = await axios.get(
        `${API_BASE}/get_supplier_details.php?id=${s.id}`,
      );
      if (r.data.status === "success") {
        const d = r.data.data;
        setForm((f) => ({
          ...f,
          customer_id: d.id || d.customer_id || s.id,
          customer_mobile: d.mobile || "",
          customer_gstin: d.gstin_number || "",
          mobile: d.mobile || "",
          gstin_number: d.gstin_number || "",
          billing_address: d.billing_address || d.billing_adress || "",
          delivery_address: d.delivery_address || d.delivery_adress || "",
        }));
      }
    } catch (e) {
      console.error("Customer details error:", e);
    }
  };

  /* ── Excel upload handlers (unchanged) ── */
  const handleUploadOldData = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsExtracting(true);
    setErrorMsg("");
    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const wb = XLSX.read(evt.target.result, { type: "binary" });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(sheet, {
            defval: "",
            header: 1,
          });
          if (!rows || rows.length < 2) {
            setErrorMsg("Excel file is empty or invalid!");
            setIsExtracting(false);
            return;
          }
          const headers = rows[0].map((h) =>
            String(h || "")
              .trim()
              .toLowerCase(),
          );
          const colIndex = (headers, ...names) => {
            for (const name of names) {
              // Case-insensitive matching
              const idx = headers.findIndex((h) => {
                const h_norm = String(h || "")
                  .toLowerCase()
                  .trim();
                const name_norm = String(name || "")
                  .toLowerCase()
                  .trim();
                // Match if either contains the other
                return h_norm.includes(name_norm) || name_norm.includes(h_norm);
              });
              if (idx !== -1) return idx;
            }
            return -1;
          };
          const saleNoCol = colIndex(
            headers,
            "sale no",
            "invoice no",
            "sale",
            "invoice",
          );
          const dateCol = colIndex(
            headers,
            "date",
            "bill date",
            "invoice date",
          );
          const customerCol = colIndex(headers, "customer", "customer name");
          const mobileCol = colIndex(headers, "mobile", "phone");
          const gstinCol = colIndex(headers, "gstin", "gst");
          const itemNameCol = colIndex(
            headers,
            "item name",
            "product name",
            "item",
            "product",
          );
          const rateCol = colIndex(headers, "rate", "unit_price", "price");
          const taxCol = colIndex(headers, "tax %", "tax", "tax%");
          const qtyCol = colIndex(headers, "qty", "quantity", "pcs", "pieces");
          const casesCol = colIndex(headers, "cases");
          const batchCol = colIndex(headers, "batch", "batch no");
          const expCol = colIndex(headers, "exp", "expiry", "exp date");
          const hsnCol = colIndex(headers, "hsn", "hsn code");
          const uomCol = colIndex(headers, "uom", "unit", "unit of measure");
          const mrpCol = colIndex(headers, "mrp");
          const salePriceCol = colIndex(
            headers,
            "sale price",
            "selling price",
            "sp",
          );
          const discCol = colIndex(headers, "disc%", "discount");
          const manufacturerCol = colIndex(
            headers,
            "manufacturer",
            "brand",
            "maker",
          );
          const genderCol = colIndex(headers, "gender", "gender");
          const ageCol = colIndex(headers, "age", "age");
          const vehicleCol = colIndex(
            headers,
            "vehicle",
            "vehicle no",
            "vehicle number",
            "vehicle details",
          );
          const firstDataRow = rows[1] || [];
          const customerName =
            customerCol >= 0
              ? String(firstDataRow[customerCol] || "Walk-in Customer")
              : "Walk-in Customer";
          // const billDate =
          //   dateCol >= 0
          //     ? convertDateFormat(firstDataRow[dateCol]) || todayStr()
          //     : todayStr();
          const grouped = {};
          for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;
            const invoiceNo =
              saleNoCol >= 0 ? String(row[saleNoCol] || "").trim() : `SAL-${i}`;
            const productName =
              itemNameCol >= 0 ? String(row[itemNameCol] || "").trim() : "";
            const mobile = mobileCol >= 0 ? String(row[mobileCol] || "") : "";
            const gstin = gstinCol >= 0 ? String(row[gstinCol] || "") : "";
            const rowCustomer =
              customerCol >= 0
                ? String(row[customerCol] || customerName)
                : customerName;
            if (!productName) continue;
            if (!grouped[invoiceNo]) grouped[invoiceNo] = [];
            const taxPer = parseFloat(row[taxCol] || 0);
            const discPer = discCol >= 0 ? parseFloat(row[discCol] || 0) : 0;
            const rawSalePrice =
              salePriceCol >= 0 ? parseFloat(row[salePriceCol] || 0) : 0;
            const rawRate = parseFloat(row[rateCol] || 0);

            const salePrice =
              rawSalePrice ||
              parseFloat(
                (rawRate * (1 - discPer / 100) * (1 + taxPer / 100)).toFixed(2),
              );
            const unitPrice =
              rawRate > 0
                ? rawRate
                : rawSalePrice > 0
                  ? parseFloat(
                      (
                        rawSalePrice /
                        ((1 - discPer / 100) * (1 + taxPer / 100))
                      ).toFixed(4),
                    )
                  : 0;
            grouped[invoiceNo].push({
              _bill_date:
                dateCol >= 0
                  ? convertDateFormat(row[dateCol]) || todayStr()
                  : todayStr(),
              product_name: productName,
              customer_name: rowCustomer,
              mobile,
              gstin,
              hsn_code: hsnCol >= 0 ? String(row[hsnCol] || "") : "",
              batch_no: batchCol >= 0 ? String(row[batchCol] || "") : "",
              expiry: expCol >= 0 ? convertDateFormat(row[expCol]) : "",
              unit_price: unitPrice,
              tax: taxPer,
              discount: discPer,
              sale_price: salePrice,
              cases: parseFloat(row[casesCol] || 1),
              pieces: parseFloat(row[qtyCol] || 1),
              uom: uomCol >= 0 ? String(row[uomCol] || "") : "",
              mrp: mrpCol >= 0 ? parseFloat(row[mrpCol] || 0) : 0,
              manufacturer:
                manufacturerCol >= 0 ? String(row[manufacturerCol] || "") : "",
              gender: genderCol >= 0 ? String(row[genderCol] || "").trim() : "",
              age: ageCol >= 0 ? String(row[ageCol] || "").trim() : "",
              vehicle_details:
                vehicleCol >= 0 ? String(row[vehicleCol] || "").trim() : "",
            });
          }
          if (Object.keys(grouped).length === 0) {
            setErrorMsg("No valid products found!");
            setIsExtracting(false);
            return;
          }
          // ✅ STEP 1: Collect all unknown products
          const allUnknownProducts = new Map();
          for (const [, items] of Object.entries(grouped)) {
            for (const item of items) {
              const key = normalize(item.product_name);
              if (!allUnknownProducts.has(key)) {
                const matched = allProducts.find(
                  (p) =>
                    normalize(p.product_name || p.item_name || p.name) === key,
                );
                if (!matched) {
                  allUnknownProducts.set(key, item.product_name);
                }
              }
            }
          }

          // ✅ STEP 2: Auto-create all unknown products
          const createdProductMap = {};
          for (const [key, originalName] of allUnknownProducts.entries()) {
            try {
              const res = await axios.post(
                `${API_BASE}/products.php?action=create`,
                {
                  name: originalName.trim(),
                  shortten_name: "",
                  manufacturer: "",
                  group: "",
                  hsn_code: "",
                  shorten_remainder: 0,
                  tax: 0,
                  status: 1,
                },
              );
              if (res.data.status === "success" && res.data.id) {
                createdProductMap[key] = res.data.id;
                console.log(
                  `✅ Created product: ${originalName} (ID: ${res.data.id})`,
                );
              } else {
                console.warn(
                  `⚠️ Product creation returned no ID for: ${originalName}`,
                );
              }
            } catch (err) {
              console.warn(
                `⚠️ Could not create product "${originalName}":`,
                err.message,
              );
            }
          }

          // ✅ STEP 3: Unified product lookup (DB + newly created)
          const getProductId = (productName) => {
            const key = normalize(productName);
            const dbMatch = allProducts.find(
              (p) => normalize(p.product_name || p.item_name || p.name) === key,
            );
            if (dbMatch) {
              return dbMatch.id || dbMatch.product_id;
            }
            return createdProductMap[key] || null;
          };

          const payload = { action: "bulk_import", itemsData: [] };
          let totalItems = 0;

          // ── STEP 4: Build payload ──
          for (const [invoiceNo, items] of Object.entries(grouped)) {
            const rowCustomerName =
              items[0]?.customer_name || "Walk-in Customer";
            const matchedCustomer = customers.find(
              (c) =>
                normalize(c.account_name || c.name || "") ===
                normalize(rowCustomerName),
            );

            const mappedItems = items
              .map((item) => {
                const productId = getProductId(item.product_name);
                if (!productId) {
                  console.warn("❌ Still no ID for:", item.product_name);
                  return null;
                }
                return {
                  product_id: productId,
                  product_name: item.product_name,
                  hsn_code: item.hsn_code,
                  batch_no: item.batch_no,
                  expiry: item.expiry,
                  unit_price: item.unit_price,
                  tax: item.tax,
                  discount: item.discount,
                  sale_price: item.sale_price,
                  selling_price: item.sale_price,
                  purchase_price: 0,
                  cases: item.cases,
                  pieces: item.pieces,
                  uom: item.uom,
                  mrp: item.mrp,
                  manufacturer: item.manufacturer,
                  store_details_id: "",
                  supplier_id: matchedCustomer?.id || 0,
                  supplier_name: matchedCustomer?.name || "",
                };
              })
              .filter(Boolean);

            if (mappedItems.length === 0) continue;

            // ✅ ADD NEW FIELDS HERE
            payload.itemsData.push({
              transaction_number: `OLD-SALE-${Date.now()}-${invoiceNo
                .replace(/[^a-zA-Z0-9]/g, "")
                .substring(0, 10)}`,
              invoice_no: invoiceNo,
              bill_date: items[0]?._bill_date || todayStr(),
              customer_id:
                matchedCustomer?.id || matchedCustomer?.customer_id || 0,
              customer_name: rowCustomerName,
              customer_mobile: items[0]?.mobile || "",
              roundoff: 0,
              gstin_number: items[0]?.gstin || "",
              payment_mode: "Credit",
              master_data: "sales",
              updated_by_id: currentUserId || 1,
              updated_by_name: currentUserName || "Admin",

              // ✅ NEW FIELDS
              gender: items[0]?.gender || "",
              age: items[0]?.age || "",
              vehicle_details: items[0]?.vehicle_details || "",

              items: mappedItems,
            });
            totalItems += items.length;
          }
          const res = await axios.post(`${API_BASE}/sale.php`, payload, {
            headers: { "Content-Type": "application/json" },
          });
          if (res.data.status === "success") {
            setSuccessModal(
              `✅ SUCCESS! ${totalItems} sale items imported\n${payload.itemsData.length} invoices created`,
            );
            setTimeout(() => {
              setSuccessModal(null);
              navigate("/my-sales");
            }, 2500);
          } else {
            setErrorMsg(`Server Error: ${res.data.message}`);
          }
        } catch (err) {
          console.error("Excel processing error:", err);
          setErrorMsg(`Excel Error: ${err.message}`);
        } finally {
          setIsExtracting(false);
          e.target.value = null;
        }
      };
      reader.readAsBinaryString(file);
    } catch (err) {
      setErrorMsg("File read error: " + err.message);
      setIsExtracting(false);
    }
  };

  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        if (!rows.length) {
          setErrorMsg("Excel file is empty!");
          return;
        }
        const getFieldValue = (row, ...names) => {
          const rowKeys = Object.keys(row);
          for (const possibleName of names) {
            const normalized = possibleName.toLowerCase().trim();
            const matchingKey = rowKeys.find(
              (key) => key.toLowerCase().trim() === normalized,
            );
            if (
              matchingKey &&
              row[matchingKey] !== null &&
              row[matchingKey] !== ""
            )
              return row[matchingKey];
          }
          return "";
        };
        const firstRow = rows[0];
        const customerName = getFieldValue(
          firstRow,
          "Customer",
          "customer_name",
          "Customer Name",
          "CUSTOMER",
        );
        const invoiceNo = getFieldValue(
          firstRow,
          "Sale No",
          "invoice_no",
          "Invoice No",
          "INVOICE_NO",
          "Sale Number",
        );
        const invoiceDateRaw = getFieldValue(
          firstRow,
          "Date",
          "invoice_date",
          "Invoice Date",
          "DATE",
        );
        const invoiceDate = invoiceDateRaw
          ? convertDateFormat(invoiceDateRaw)
          : todayStr();
        const customerMobile = getFieldValue(
          firstRow,
          "Mobile",
          "mobile",
          "Customer Mobile",
          "MOBILE",
          "Phone",
        );
        const customerGstin = getFieldValue(
          firstRow,
          "Gstin",
          "gstin",
          "GSTIN",
          "GST Number",
          "GSTIN_NUMBER",
          "gst_number",
        );
        let matchedCustomer = null;
        if (customerName) {
          matchedCustomer = customers.find(
            (c) =>
              (c.name || "").toLowerCase().trim() ===
              customerName.toLowerCase().trim(),
          );
        }
        const notFoundProducts = [];
        const imported = rows.map((r, rowIndex) => {
          const excelProductName = String(
            getFieldValue(
              r,
              "Item Name",
              "product_name",
              "Product Name",
              "ITEM_NAME",
            ) || "",
          ).trim();
          const matchedProduct = allProducts.find(
            (prod) =>
              (prod.name || prod.product_name || "").toLowerCase().trim() ===
              excelProductName.toLowerCase(),
          );
          if (!matchedProduct && excelProductName)
            notFoundProducts.push({
              row: rowIndex + 1,
              name: excelProductName,
            });
          const expiryRaw = getFieldValue(
            r,
            "Exp",
            "expiry",
            "Expiry",
            "exp_date",
            "Exp Date",
            "Expiry Date",
          );
          const parsedExpiry = convertDateFormat(expiryRaw);
          const unit_price = String(
            getFieldValue(r, "Rate", "unit_price", "Price", "UNIT_PRICE") ||
              matchedProduct?.unit_price ||
              "",
          );
          const discount = String(
            getFieldValue(
              r,
              "Disc%",
              "discount",
              "Discount",
              "DISCOUNT_PERCENT",
            ) || "0",
          );
          const tax = String(
            getFieldValue(r, "Tax %", "tax", "Tax", "TAX_PERCENT", "TAX%") ||
              matchedProduct?.tax ||
              "0",
          );
          const rate = parseFloat(unit_price) || 0;
          const discPer = parseFloat(discount) || 0;
          const taxPer = parseFloat(tax) || 0;
          const sellingPriceInput = getFieldValue(
            r,
            "Sale Price",
            "selling_price",
            "Selling Price",
            "SELLING_PRICE",
          );
          const selling_price = sellingPriceInput
            ? String(sellingPriceInput)
            : matchedProduct?.sale_price
              ? String(matchedProduct.sale_price)
              : (rate * (1 - discPer / 100) * (1 + taxPer / 100)).toFixed(2);
          return {
            ...blankItem(),
            product_id: matchedProduct
              ? matchedProduct.product_id || matchedProduct.id || ""
              : "",
            product_name: excelProductName,
            _itemSearch: excelProductName,
            item_barcode: String(
              getFieldValue(r, "Barcode", "item_barcode", "BARCODE") || "",
            ),
            batch: String(
              getFieldValue(
                r,
                "Batch",
                "batch_number",
                "Batch Number",
                "BATCH_NUMBER",
              ) || "",
            ),
            expiry: parsedExpiry,
            hsn_code: String(
              getFieldValue(r, "Hsn", "HSN", "hsn_code", "HSN Code") ||
                matchedProduct?.hsn_code ||
                "",
            ).trim(),
            uom: String(
              getFieldValue(r, "UOM", "uom", "Unit", "UNIT_OF_MEASURE") ||
                matchedProduct?.uom ||
                "",
            ).trim(),
            mrp: String(
              getFieldValue(r, "MRP", "mrp", "MRP Value") ||
                matchedProduct?.mrp ||
                "",
            ),
            unit_price,
            discount,
            tax,
            selling_price,
            cases: String(
              getFieldValue(r, "Cases", "cases", "CASES") || "1",
            ).trim(),
            pieces: String(
              getFieldValue(
                r,
                "Qty",
                "pieces",
                "Quantity",
                "QTY",
                "QUANTITY",
                "Pcs",
              ) || "1",
            ).trim(),
            free_cases: String(
              getFieldValue(r, "Free Cases", "free_cases", "FREE_CASES") || "0",
            ).trim(),
            free_pieces: String(
              getFieldValue(
                r,
                "Free",
                "free_pieces",
                "Free Pieces",
                "FREE_PIECES",
              ) || "0",
            ).trim(),
            store_details_id: matchedProduct?.store_details_id || "",
            supplier_id: matchedProduct?.supplier_id || "",
            supplier_name: matchedProduct?.supplier_name || "",
            manufacturer: String(
              getFieldValue(r, "Manufacturer", "manufacturer", "Brand") ||
                matchedProduct?.manufacturer ||
                "",
            ).trim(),
            manufacturer_id: matchedProduct?.manufacturer_id || "",
            purchase_price: String(matchedProduct?.purchase_price || ""),
          };
        });
        setForm((f) => {
          const firstItemIsBlank =
            f.items.length === 1 &&
            !f.items[0].product_id &&
            !f.items[0].product_name;
          return {
            ...f,
            account_name: matchedCustomer
              ? matchedCustomer.name
              : customerName || f.account_name,
            customer_name: matchedCustomer
              ? matchedCustomer.name
              : customerName || f.customer_name,
            customer_mobile: customerMobile || f.customer_mobile,
            customer_gstin: customerGstin || f.customer_gstin,
            supplier_id: matchedCustomer ? matchedCustomer.id : f.supplier_id,
            customer_id: matchedCustomer ? matchedCustomer.id : f.customer_id,
            invoice_no: invoiceNo || f.invoice_no,
            invoice_date: invoiceDate || f.invoice_date,
            items: firstItemIsBlank ? imported : [...f.items, ...imported],
          };
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (notFoundProducts.length > 0) {
          setNotFoundAlert({
            show: true,
            count: notFoundProducts.length,
            products: notFoundProducts,
          });
        } else {
          setSuccessModal(`✅ Imported ${imported.length} items!`);
          setTimeout(() => setSuccessModal(null), 2500);
        }
      } catch (err) {
        console.error("Excel parse error:", err);
        setErrorMsg("Failed to import Excel file: " + err.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadSampleExcel = () => {
    const sampleData = [
      {
        "S.No": 1,
        "Sale No": "SAL-001",
        Date: todayStr(),
        Customer: "John Pharma",
        Mobile: "9876543210",
        Gstin: "29ABCDE1234F1Z5",
        "Item Name": "Paracetamol 500mg",
        UOM: "BOX",
        Manufacturer: "ABC Pharma Ltd",
        Hsn: "3004",
        Batch: "B001",
        Exp: "2025-12-31",
        MRP: "150",
        Rate: "80",
        "Disc%": "5",
        "Tax %": "5",
        "Sale Price": "120",
        Cases: "1",
        Qty: "10",
        "Free Cases": "0",
        Free: "2",
        // ✅ NEW FIELDS
        Gender: "Male",
        Age: "35",
        Vehicle: "AP 39 AB 1234",
        Subtotal: "=(S1*T1*R1)",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sale");
    XLSX.writeFile(wb, "sale_sample.xlsx");
    setSuccessModal("✅ Sample file downloaded!");
    setTimeout(() => setSuccessModal(null), 1500);
  };

  /* ── TOTALS ── */
  const subtotal = form.items.reduce(
    (t, i) =>
      t +
      (parseFloat(i.cases) || 0) *
        (parseFloat(i.pieces) || 0) *
        (parseFloat(i.selling_price) || 0),
    0,
  );
  const taxAmount = form.items.reduce((t, i) => {
    const unitP =
      (parseFloat(i.unit_price) || 0) *
      (1 - (parseFloat(i.discount) || 0) / 100);
    const qty = (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0);
    return t + (qty * unitP * (parseFloat(i.tax) || 0)) / 100;
  }, 0);
  const taxableAmount = form.items.reduce((t, i) => {
    const unitP =
      (parseFloat(i.unit_price) || 0) *
      (1 - (parseFloat(i.discount) || 0) / 100);
    return t + unitP * (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0);
  }, 0);
  const discountAmt = parseFloat(form.discount_amount) || 0;
  const discountPercent =
    subtotal > 0 ? parseFloat(((discountAmt / subtotal) * 100).toFixed(2)) : 0;
  const vehicleChargesAmt = parseFloat(form.vehicle_charges) || 0;
  const extraChargesAmt = parseFloat(form.extra_charges) || 0;
  const preRoundTotal =
    subtotal - discountAmt + vehicleChargesAmt + extraChargesAmt;
  const roundedTotal = Math.round(preRoundTotal);
  const roundoff = parseFloat((roundedTotal - preRoundTotal).toFixed(2));
  const total = preRoundTotal + roundoff;
  const hasVehicleDetails = form.vehicle_details.trim().length > 0;

  const handleSubmit = async () => {
    if (!form.invoice_no || !form.invoice_date) {
      setErrorMsg("Invoice No and Date are required");
      return;
    }
    const invalidItems = form.items.filter(
      (i) => i.product_name && !i.product_id,
    );
    if (invalidItems.length > 0) {
      setErrorMsg(
        `❌ ${invalidItems.length} unknown product(s) must be selected from dropdown.`,
      );
      return;
    }
    if (!form.items.some((i) => i.product_id)) {
      setErrorMsg("At least one item is required");
      return;
    }
    const itemsWithHighSalePrice = form.items.filter((i) => {
      const sp = parseFloat(i.selling_price || 0);
      const mrp = parseFloat(i.mrp || 0);
      return i.product_id && mrp > 0 && sp > mrp;
    });
    if (itemsWithHighSalePrice.length > 0) {
      setMrpWarning({ show: true, items: itemsWithHighSalePrice });
      return;
    }
    const expiredItems = form.items.filter(
      (i) => i.product_id && isExpired(i.expiry),
    );
    if (expiredItems.length > 0) {
      setExpiryWarning({ show: true, expired: expiredItems });
      return;
    }
    await performSave(false);
  };

  const handlePrebill = async () => {
    if (!form.invoice_no || !form.invoice_date) {
      setErrorMsg("Invoice No and Date are required for prebill");
      return;
    }
    const invalidItems = form.items.filter(
      (i) => i.product_name && !i.product_id,
    );
    if (invalidItems.length > 0) {
      setErrorMsg(`❌ ${invalidItems.length} unknown product(s) found.`);
      return;
    }
    if (!form.items.some((i) => i.product_id)) {
      setErrorMsg("At least one item is required");
      return;
    }
    await performSave(true);
  };

  const performSave = async (isPrebill = false) => {
    setSaving(true);
    setExpiryWarning(null);
    try {
      const masterDataVal =
        form.payment_type === "Debit Note" ? "debit_note" : "sales";
      const payload = {
        transaction_number: form.transaction_number || "",
        master_data: masterDataVal,
        payment_type: form.payment_type,
        invoice_no: form.invoice_no,
        bill_date: form.invoice_date,
        supplier_id: form.supplier_id,
        customer_id: form.customer_id,
        customer_name: form.customer_name,
        customer_mobile: form.customer_mobile,
        gstin_number: form.customer_gstin,
        place_of_supply: form.place_of_supply,
        billing_address: form.billing_address,
        delivery_address: form.delivery_address,
        route: form.route,
        refer_by: form.refer_by,
        payment_mode: form.bill_type,
        remark: form.remark,
        gender: form.gender,
        age: form.age,
        vehicle_details: form.vehicle_details,
        vehicle_charges: vehicleChargesAmt,
        updated_by_id: currentUserId,
        updated_by_name: currentUserName,
        invoice_taxable: taxableAmount.toFixed(2),
        invoice_tax_amt: taxAmount.toFixed(2),
        invoice_cgst_amt:
          form.place_of_supply === "In State"
            ? (taxAmount / 2).toFixed(2)
            : "0",
        invoice_sgst_amt:
          form.place_of_supply === "In State"
            ? (taxAmount / 2).toFixed(2)
            : "0",
        invoice_igst_amt:
          form.place_of_supply === "Out State" ? taxAmount.toFixed(2) : "0",
        invoice_disc_per: parseFloat(form.discount) || 0,
        invoice_disc_amt: parseFloat(discountAmt.toFixed(2)) || 0,
        extra_charges: parseFloat(form.extra_charges) || 0,
        adjustment_amount: parseFloat(form.adjustment_amount) || 0,
        roundoff,
        invoice_value: parseFloat(form.invoice_value) || 0,
        paid_amount: parseFloat(total.toFixed(2)),
        items: form.items
          .filter((i) => i.product_id)
          .map((i) => {
            const rate = parseFloat(i.unit_price || 0),
              discPer = parseFloat(i.discount || 0),
              taxPer = parseFloat(i.tax || 0);
            const cases = parseFloat(i.cases || 1),
              pieces = parseFloat(i.pieces || 1);
            const freeCases = parseFloat(i.free_cases || 0),
              freePcs = parseFloat(i.free_pieces || 0);
            const schemeAmt = parseFloat(((rate * discPer) / 100).toFixed(2));
            const basePrice = parseFloat(
              (rate * (1 - discPer / 100)).toFixed(2),
            );
            const salePrice = parseFloat(i.selling_price || 0);
            const paidQty = cases * pieces;
            const taxableVal = parseFloat((paidQty * basePrice).toFixed(2));
            const taxVal = parseFloat(((taxableVal * taxPer) / 100).toFixed(2));
            const subtotalV = parseFloat((paidQty * salePrice).toFixed(2));
            const purchasePrice = parseFloat(i.purchase_price || 0);
            const profitPer =
              purchasePrice > 0
                ? parseFloat(
                    (
                      ((salePrice - purchasePrice) / purchasePrice) *
                      100
                    ).toFixed(2),
                  )
                : 0;
            const profitValue = parseFloat(
              ((salePrice - purchasePrice) * paidQty).toFixed(2),
            );
            return {
              product_id: i.product_id,
              product_name: i.product_name,
              hsn_code: i.hsn_code,
              batch_no: i.batch,
              expiry: i.expiry,
              uom: i.uom,
              mrp: parseFloat(i.mrp || 0),

              mrp_on_disc: parseFloat(i.mrp_on_disc || 0),
              unit_price: rate,
              scheme_per: discPer,
              scheme_amt: parseFloat(i.disc_amount || 0) || schemeAmt,
              disc_amount: parseFloat(i.disc_amount || 0) || schemeAmt,
              invoice_disc_amt: parseFloat(i.disc_amount || 0) || schemeAmt,
              base_price: basePrice,
              tax: taxPer,
              tax_value: taxVal,
              purchase_price: purchasePrice,
              profit_per: profitPer,
              profit_value: profitValue,
              sale_price: salePrice,
              cases,
              pieces,
              free_cases: freeCases,
              free_pieces: freePcs,
              taxable_value: taxableVal,
              subtotal: subtotalV,
              store_details_id: i.store_details_id || "",
              supplier_id: i.supplier_id || 0,
              supplier_name: i.supplier_name || "",
              manufacturer: i.manufacturer || "",
              manufacturer_id: i.manufacturer_id || "",
              brand_name: i.manufacturer || "",
            };
          }),
      };
      const isEditingPrebill =
        editingSaleId && form.transaction_number?.startsWith("PRE-");
      let endpoint = `${API_BASE}/sale.php`;
      if (isPrebill || isEditingPrebill) endpoint = `${API_BASE}/prebill.php`;
      const res = await axios.post(endpoint, payload);
      if (res.data.status === "success") {
        const txnNumber =
          res.data.transaction_number ||
          form.transaction_number ||
          payload.transaction_number;
        const msg = isPrebill
          ? "Prebill updated successfully!"
          : isEditingPrebill
            ? "Sale updated successfully!"
            : res.data.message || "Sale saved successfully!";
        setSuccessModal(msg);
        setTimeout(() => {
          setSuccessModal(null);
          if (editingSaleId) {
            const fromParam = isEditingPrebill ? "my-prebills" : "my-sales";
            navigate(`/sale-invoice/${txnNumber}?print=true&from=${fromParam}`);
          } else navigate(`/sale-invoice/${txnNumber}?print=true`);
        }, 1500);
      } else setErrorMsg(res.data.message || "Save failed");
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── cell renderer ── */
  const inputCls = `${p.inputBase} ${p.inputBg}`;
  const modalBg = p.isLight ? "bg-white" : "bg-[#0b1116]";
  const visibleCols = COLS.filter((col) => {
    const map = {
      uom: saleSettings.sale_show_uom,
      hsn_code: saleSettings.sale_show_hsn,
      batch: saleSettings.sale_show_batch,
      expiry: saleSettings.sale_show_expiry,
      mrp: saleSettings.sale_show_mrp,
      discount: saleSettings.sale_show_discount,
      disc_amount: saleSettings.sale_show_discount_amount,
      unit_price_disp: true,
      tax: companyGstin ? saleSettings.sale_show_tax : false,
      mrp_on_disc: saleSettings.sale_show_mrp_on_disc,
      selling_price: saleSettings.sale_show_sale_price,
    };
    return map[col.key] !== false;
  });
  const editableCols = visibleCols
    .filter((c) =>
      ["number", "text", "item", "percent", "date"].includes(c.type),
    )
    .map((c) => c.key);
  const renderCell = (item, idx, col) => {
    if (col.type === "sno")
      return <div className={p.textSecondary}>{idx + 1}</div>;
    if (col.type === "item") {
      const anchorKey = `anchor-${idx}`;
      return (
        <div className="relative w-full">
          <input
            ref={(r) => {
              inputRefs.current[`${idx}-product_name`] = r;
              inputRefs.current[anchorKey] = r;
            }}
            type="text"
            placeholder="Search product..."
            value={item._itemSearch}
            onChange={(e) => searchItems(idx, e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData("text") || "";
              const combined = (
                item._itemSearch.slice(0, e.target.selectionStart) +
                pasted +
                item._itemSearch.slice(e.target.selectionEnd)
              ).trim();
              if (combined) {
                e.preventDefault();
                searchItems(idx, combined);
              }
            }}
            onKeyDown={(e) => handleItemKeyDown(e, idx)}
            onFocus={(e) => {
              e.target.select();
              if (item._items.length > 0) {
                setForm((f) => {
                  const items = [...f.items];
                  items[idx] = { ...items[idx], _showItems: true };
                  return { ...f, items };
                });
              }
            }}
            onBlur={() => {
              setTimeout(() => {
                setForm((f) => {
                  const items = [...f.items];
                  if (items[idx])
                    items[idx] = { ...items[idx], _showItems: false };
                  return { ...f, items };
                });
              }, 200);
            }}
            className={inputCls}
          />
          <ProductDropdown
            items={item._items}
            highlight={item._itemHighlight}
            anchorRef={{ current: inputRefs.current[anchorKey] }}
            onSelect={(prod) => selectItem(idx, prod)}
            onHighlightChange={(hi) => setItemHighlight(idx, hi)}
            visible={item._showItems && item._items.length > 0}
          />
        </div>
      );
    }
    if (col.type === "calc_unit") {
      const calc =
        (parseFloat(item.unit_price) || 0) *
        (1 - (parseFloat(item.discount) || 0) / 100);
      return <div className={p.calcGreen}>{fmtR(calc)}</div>;
    }
    if (col.type === "calc")
      return (
        <div className={p.textSecondary}>
          {(parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0)}
        </div>
      );
    if (col.type === "calc_sub") {
      const sub =
        (parseFloat(item.cases) || 0) *
        (parseFloat(item.pieces) || 0) *
        (parseFloat(item.selling_price) || 0);
      return <div className={p.calcNeutral}>{fmtR(sub)}</div>;
    }
    if (col.type === "percent")
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type="text"
          inputMode="decimal"
          value={item[col.key]}
          onChange={(e) => {
            let v = e.target.value;
            // Allow decimals
            v = v.replace(/[^0-9.]/g, "");
            const parts = v.split(".");
            const clean =
              parts.length > 2 ? parts[0] + "." + parts.slice(1).join("") : v;
            updateItem(idx, col.key, clean);
          }}
          onKeyDown={(e) => {
            handlePercentKeyDown(e, idx, col.key);
            if (!["ArrowUp", "ArrowDown"].includes(e.key))
              handleKeyDown(e, idx, col.key);
          }}
          onFocus={(e) => e.target.select()}
          className={`${inputCls} text-right`}
        />
      );
    // MRP — read-only display
    if (col.type === "readonly") {
      const val = parseFloat(item[col.key]) || 0;
      return (
        <div
          style={{
            color: p.isLight ? "#f59e0b" : "#fbbf24",
            fontWeight: 600,
            fontSize: 13,
            textAlign: "right",
            padding: "0 2px",
            userSelect: "text",
          }}
        >
          {val > 0 ? fmtR(val) : "—"}
        </div>
      );
    }

    // Price = unit_price after tax (read-only)
    if (col.type === "readonly_price") {
      const rate = parseFloat(item.unit_price) || 0;
      const discPer = parseFloat(item.discount) || 0;
      const taxPer = parseFloat(item.tax) || 0;
      const price = rate * (1 - discPer / 100) * (1 + taxPer / 100);
      return (
        <div
          style={{
            color: p.isLight ? "#0891b2" : "#22d3ee",
            fontWeight: 600,
            fontSize: 13,
            textAlign: "right",
            padding: "0 2px",
            userSelect: "text",
          }}
        >
          {price > 0 ? fmtR(price) : "—"}
        </div>
      );
    }

    // After MRP Disc = Price - (Price × mrp_on_disc%)
    if (col.type === "calc_mrp_result") {
      const rate = parseFloat(item.unit_price) || 0;
      const discPer = parseFloat(item.discount) || 0;
      const taxPer = parseFloat(item.tax) || 0;
      const price = rate * (1 - discPer / 100) * (1 + taxPer / 100);
      const mrpDiscPct = parseFloat(item.mrp_on_disc) || 0;
      const result = price * (1 - mrpDiscPct / 100);
      return (
        <div
          style={{
            color: p.isLight ? "#10b981" : "#34d399",
            fontWeight: 700,
            fontSize: 13,
            textAlign: "right",
            padding: "0 2px",
            userSelect: "text",
          }}
        >
          {result > 0 ? fmtR(result) : "—"}
        </div>
      );
    }
    if (col.type === "date") {
      const expired = isExpired(item[col.key]);
      const expiringSoon = isExpiringSoon(item[col.key]);
      return (
        <div className="relative">
          <input
            ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
            type="date"
            value={item[col.key]}
            onChange={(e) => updateItem(idx, col.key, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
            onFocus={(e) => e.target.select()}
            style={{ colorScheme: p.isLight ? "light" : "dark" }}
            className={`${inputCls} ${expired ? "border-red-500" : expiringSoon ? "border-yellow-500" : ""}`}
          />
          {expired && (
            <div
              className="absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-red-500 rounded-full"
              title="Expired"
            />
          )}
          {!expired && expiringSoon && (
            <div
              className="absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-yellow-500 rounded-full"
              title="Expiring soon"
            />
          )}
        </div>
      );
    }
    if (col.type === "number")
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type="number"
          step="any"
          value={item[col.key]}
          onChange={(e) => {
            let v = e.target.value;
            if (item[col.key] === "0" && v.length > 1 && v !== "0.")
              v = v.substring(1);
            updateItem(idx, col.key, v);
          }}
          onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
          onFocus={(e) => e.target.select()}
          className={`${inputCls} text-right`}
        />
      );
    if (col.type === "text")
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type="text"
          value={item[col.key]}
          onChange={(e) => updateItem(idx, col.key, e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
          onFocus={(e) => e.target.select()}
          className={inputCls}
        />
      );
    if (col.type === "action")
      return (
        <button
          onClick={() => deleteRow(idx)}
          className="text-red-400 hover:text-red-600 transition"
        >
          <FiTrash2 size={16} />
        </button>
      );
    return <div className={p.textPrimary}>{item[col.key]}</div>;
  };

  const iBase = () => ({
    width: "100%",
    padding: "5px 9px",
    border: `1px solid ${p.isLight ? "#e2e8f0" : "#2d3a4a"}`,
    borderRadius: 5,
    fontSize: 12,
    fontWeight: 500,
    background: p.isLight ? "#f8fafc" : "#0d1520",
    color: p.isLight ? "#0f172a" : "#e2e8f0",
    outline: "none",
    transition: "border-color 0.15s",
    boxSizing: "border-box",
    colorScheme: p.isLight ? "light" : "dark", // ✅ fixes selects & date in dark mode
  });

  const iSel = () => ({
    ...iBase(),
    cursor: "pointer",
    appearance: "none",
    WebkitAppearance: "none",
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2394a3b8'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 7px center",
    paddingRight: 22,
    colorScheme: p.isLight ? "light" : "dark",
  });

  /* section label bar — plain gray, no color */
  const SectionBar = ({ label, icon: Icon, right }) => {
    const labelColor = p.isLight ? "#64748b" : "#94a3b8";
    const borderColor = p.isLight ? "#cbd5e1" : "#334155";
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div
            style={{
              width: 2,
              height: 12,
              borderRadius: 1,
              background: borderColor,
            }}
          />
          <span
            style={{
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: "0.09em",
              textTransform: "uppercase",
              color: labelColor,
              display: "flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            {Icon && <Icon size={9} />}
            {label}
          </span>
        </div>
        {right}
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${p.pageBg} ${p.textPrimary}`}>
      <style>{`
  @keyframes fadeSlideIn { from{opacity:0;transform:translateX(-6px)} to{opacity:1;transform:translateX(0)} }
  .inv-input:focus { border-color: #94a3b8 !important; box-shadow: 0 0 0 2px rgba(148,163,184,0.18) !important; }
  .inv-input:hover:not(:focus) { border-color: #94a3b8 !important; }
  
  /* ✅ Fix select option background in dark theme */
  select option {
    background: ${p.isLight ? "#ffffff" : "#0d1520"} !important;
    color: ${p.isLight ? "#0f172a" : "#e2e8f0"} !important;
  }
  select {
    color: ${p.isLight ? "#0f172a" : "#e2e8f0"} !important;
  }
`}</style>

      <div className="p-3 flex flex-col gap-0">
        {/* Loading overlay */}
        {isExtracting && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
            <div
              className={`p-8 rounded-xl flex flex-col items-center gap-4 ${p.cardBg} shadow-2xl border-2 border-orange-500`}
            >
              <FiLoader className="text-4xl animate-spin text-orange-500" />
              <p className="font-bold text-lg">Importing Sale Data...</p>
              <p className="text-xs text-slate-500 italic">Please wait...</p>
            </div>
          </div>
        )}

        {editingSaleId && (
          <div
            className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${p.editBanner}`}
          >
            <FiAlertCircle size={13} />
            <span className="font-semibold">
              Editing{" "}
              {form.transaction_number?.startsWith("PRE-") ? "Prebill" : "Sale"}{" "}
              #{editingSaleId}
            </span>
          </div>
        )}

        {successModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div
              className={`border border-green-400 rounded-lg p-6 max-w-sm text-center shadow-xl ${modalBg}`}
            >
              <FiCheck className="text-green-500 text-4xl mx-auto mb-4" />
              <p
                className={
                  p.isLight ? "text-green-700 font-medium" : "text-green-300"
                }
              >
                {successModal}
              </p>
            </div>
          </div>
        )}

        {notFoundAlert?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-red-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-red-500 text-5xl flex-shrink-0">❌</div>
                <div>
                  <h3 className="text-red-600 font-bold text-lg">
                    Products Not Found in Stock
                  </h3>
                  <p
                    className={`text-sm mt-2 leading-relaxed ${p.textSecondary}`}
                  >
                    {notFoundAlert.count} product(s) were not found in stock.
                  </p>
                </div>
              </div>
              <div
                className={`rounded p-4 mb-5 max-h-48 overflow-y-auto ${p.isLight ? "bg-red-50 border border-red-200" : "bg-red-900/20 border border-red-700/50"}`}
              >
                <ul className="space-y-2">
                  {notFoundAlert.products?.map((prod, idx) => (
                    <li
                      key={idx}
                      className={`text-sm flex items-center gap-2 ${p.isLight ? "text-slate-700" : "text-red-100"}`}
                    >
                      <span className="text-red-500 font-bold">
                        Row {prod.row}:
                      </span>
                      <span className="font-semibold text-red-600">
                        "{prod.name}"
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => setNotFoundAlert(null)}
                className={`w-full px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnPrimary}`}
              >
                Got It! Let Me Fix It
              </button>
            </div>
          </div>
        )}

        {mrpWarning?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-amber-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-5xl flex-shrink-0">⚠️</div>
                <div>
                  <h3 className="text-amber-600 font-bold text-lg">
                    Sale Price Exceeds MRP
                  </h3>
                  <p className={`text-sm mt-2 ${p.textSecondary}`}>
                    Items have a{" "}
                    <span className="text-red-500 font-semibold">
                      sale price higher than MRP
                    </span>
                    .
                  </p>
                </div>
              </div>
              <div
                className={`rounded p-3 mb-5 max-h-40 overflow-y-auto ${p.isLight ? "bg-amber-50 border border-amber-200" : "bg-slate-900/50 border border-amber-700/30"}`}
              >
                <ul className="space-y-2">
                  {mrpWarning.items?.map((item, idx) => (
                    <li
                      key={idx}
                      className={`text-xs ${p.isLight ? "text-slate-700" : "text-amber-100"}`}
                    >
                      <div className="font-semibold">• {item.product_name}</div>
                      <div
                        className={`ml-4 mt-0.5 ${p.isLight ? "text-slate-500" : "text-amber-200/70"}`}
                      >
                        Sale:{" "}
                        <span className="text-red-500 font-bold">
                          ₹{parseFloat(item.selling_price).toFixed(2)}
                        </span>{" "}
                        / MRP:{" "}
                        <span className="text-emerald-600 font-bold">
                          ₹{parseFloat(item.mrp).toFixed(2)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => setMrpWarning(null)}
                className={`w-full px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnSecondary}`}
              >
                Go Back &amp; Fix
              </button>
            </div>
          </div>
        )}

        {expiryWarning?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-red-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-5xl flex-shrink-0">⛔</div>
                <div>
                  <h3 className="text-red-600 font-bold text-lg">
                    Expired Products Found
                  </h3>
                  <p className={`text-sm mt-2 ${p.textSecondary}`}>
                    Some items have{" "}
                    <span className="text-red-500 font-semibold">
                      already expired
                    </span>
                    . Proceed anyway?
                  </p>
                </div>
              </div>
              <div
                className={`rounded p-3 mb-5 max-h-40 overflow-y-auto ${p.isLight ? "bg-red-50 border border-red-200" : "bg-slate-900/50 border border-red-700/30"}`}
              >
                <ul className="space-y-2">
                  {expiryWarning.expired?.map((item, idx) => (
                    <li
                      key={idx}
                      className={`text-xs ${p.isLight ? "text-slate-700" : "text-red-100"}`}
                    >
                      <div className="font-semibold">• {item.product_name}</div>
                      <div
                        className={`ml-4 mt-0.5 ${p.isLight ? "text-slate-500" : "text-red-200/70"}`}
                      >
                        Expiry:{" "}
                        <span className="text-red-500 font-bold">
                          {item.expiry}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setExpiryWarning(null)}
                  className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnSecondary}`}
                >
                  Go Back
                </button>
                <button
                  onClick={() => performSave(false)}
                  disabled={saving}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded text-white text-sm font-semibold transition flex items-center justify-center gap-2"
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <FiCheck size={14} /> Proceed Anyway
                    </>
                  )}
                </button>
              </div>
              <p className={`text-center text-xs mt-3 ${p.textMuted}`}>
                ⚠️ Selling expired products may be against regulations
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${p.errorBanner}`}
          >
            <FiAlertCircle size={13} />
            {errorMsg}
            <button onClick={() => setErrorMsg("")} className="ml-auto">
              <FiX size={13} />
            </button>
          </div>
        )}

        {/* ══════════════ MAIN CARD ══════════════ */}
        <div className={`rounded-xl overflow-hidden ${p.cardBg}`}>
          {/* ═══ HEADER ═══ */}

          <div className={p.headerBg}>
            {/* Top strip: title + reset */}
            <div
              style={{
                padding: "8px 14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
                background: p.isLight
                  ? "linear-gradient(90deg,#fff7ed 0%,#fff 60%)"
                  : "linear-gradient(90deg,#1a0e00 0%,#0b1116 60%)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: p.isLight ? "#fff7ed" : "#431407",
                    border: `1.5px solid ${p.isLight ? "#fed7aa" : "#9a3412"}`,
                  }}
                >
                  <FiShoppingCart
                    size={12}
                    style={{ color: p.isLight ? "#ea580c" : "#fb923c" }}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      letterSpacing: "-0.01em",
                      color: p.isLight ? "#0f172a" : "#f1f5f9",
                      lineHeight: 1,
                    }}
                  >
                    Sale Order
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: p.isLight ? "#94a3b8" : "#64748b",
                      marginTop: 1,
                    }}
                  >
                    <span
                      style={{
                        color: p.isLight ? "#ea580c" : "#fb923c",
                        fontWeight: 700,
                      }}
                    >
                      {form.invoice_no || "New Invoice"}
                    </span>
                    {" · "}
                    {form.invoice_date || todayStr()}
                  </div>
                </div>
              </div>
              <button
                onClick={async () => {
                  const autoInv = await generateInvoiceNo();
                  setForm({
                    ...BLANK_FORM,
                    invoice_no: autoInv,
                    items: [blankItem()],
                  });
                  setEditingSaleId(null);
                  setErrorMsg("");
                  setSuccessModal(null);
                  setMrpWarning(null);
                  setExpiryWarning(null);
                  setNotFoundAlert(null);
                  setReferBySearch("");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: p.isLight ? "#f1f5f9" : "#1e293b",
                  border: `1px solid ${p.isLight ? "#e2e8f0" : "#334155"}`,
                  color: p.isLight ? "#475569" : "#94a3b8",
                }}
              >
                <FiRefreshCw size={11} /> Reset
              </button>
            </div>

            {/* ════ INVOICE DETAILS ROW ════ */}
            <div
              style={{
                padding: "10px 14px 8px",
                borderBottom: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
              }}
            >
              {/* Section label */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  marginBottom: 7,
                }}
              >
                <div
                  style={{
                    width: 2,
                    height: 12,
                    borderRadius: 1,
                    background: p.isLight ? "#cbd5e1" : "#334155",
                  }}
                />
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: p.isLight ? "#64748b" : "#94a3b8",
                  }}
                >
                  Invoice Details
                </span>
              </div>

              {/* 8-field single row grid */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px 10px",
                  alignItems: "start",
                }}
              >
                {/* 1. Customer */}
                <HF
                  label="Customer / Supplier"
                  icon={FiUser}
                  flex={1}
                  isLight={p.isLight}
                >
                  <div
                    style={{ position: "relative" }}
                    ref={customerDropdownRef}
                  >
                    <input
                      ref={customerAnchorRef}
                      type="text"
                      placeholder="Search customer…"
                      value={form.account_name}
                      onChange={handleCustomerInput}
                      onKeyDown={handleCustomerKey}
                      onFocus={handleCustomerFocus}
                      onBlur={() =>
                        setTimeout(() => setShowCustomerList(false), 200)
                      }
                      className="inv-input"
                      style={{ ...iBase() }}
                    />
                    {showCustomerList && filteredCustomers.length > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: 0,
                          right: 0,
                          zIndex: 9999,
                          background: p.isLight ? "#fff" : "#0f1923",
                          border: `1px solid ${p.isLight ? "#e2e8f0" : "#1e3148"}`,
                          borderRadius: 6,
                          boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                          maxHeight: 180,
                          overflowY: "auto",
                          marginTop: 3,
                        }}
                      >
                        {filteredCustomers.map((s, i) => (
                          <div
                            key={s.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectCustomer(s);
                            }}
                            style={{
                              padding: "6px 10px",
                              fontSize: 12,
                              cursor: "pointer",
                              background:
                                i === highlightedIdx
                                  ? p.isLight
                                    ? "#0284c7"
                                    : "#1e3a5f"
                                  : "transparent",
                              color:
                                i === highlightedIdx
                                  ? "#fff"
                                  : p.isLight
                                    ? "#0f172a"
                                    : "#e2e8f0",
                              borderBottom: `1px solid ${p.isLight ? "#f0f9ff" : "#0d1720"}`,
                            }}
                          >
                            {s.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </HF>

                {/* 2. Invoice No */}
                <HF
                  label="Invoice No *"
                  icon={FiHash}
                  flex={1}
                  isLight={p.isLight}
                >
                  <input
                    type="text"
                    value={form.invoice_no}
                    readOnly
                    onFocus={(e) => e.target.select()}
                    className="inv-input"
                    style={{
                      ...iBase(),
                      fontWeight: 700,
                      letterSpacing: "0.03em",
                      background: p.isLight ? "#f1f5f9" : "#0d1117",
                      borderColor: p.isLight ? "#cbd5e1" : "#334155",
                      color: p.isLight ? "#92400e" : "#fde68a",
                      cursor: "default",
                      userSelect: "text",
                    }}
                  />
                </HF>

                {/* 3. Invoice Date */}
                <HF label="Invoice Date *" flex={1} isLight={p.isLight}>
                  <input
                    type="date"
                    value={form.invoice_date}
                    onChange={(e) =>
                      setForm({ ...form, invoice_date: e.target.value })
                    }
                    onFocus={(e) => e.target.select()}
                    className="inv-input"
                    style={{
                      ...iBase(),
                      colorScheme: p.isLight ? "light" : "dark",
                    }}
                  />
                </HF>

                {/* 4. Place of Supply */}
                {saleSettings.sale_show_place_of_supply && (
                  <HF
                    label="Place of Supply"
                    icon={FiMapPin}
                    flex={1}
                    isLight={p.isLight}
                  >
                    <select
                      value={form.place_of_supply}
                      onChange={(e) =>
                        setForm({ ...form, place_of_supply: e.target.value })
                      }
                      className="inv-input"
                      style={{ ...iSel() }}
                    >
                      <option value="">Select…</option>
                      <option value="In State">In State</option>
                      <option value="Out State">Out State</option>
                    </select>
                  </HF>
                )}

                {/* 5. Mode */}
                <HF
                  label="Pay Mode"
                  icon={FiCreditCard}
                  flex={1}
                  isLight={p.isLight}
                >
                  <select
                    value={form.bill_type}
                    onChange={(e) =>
                      setForm({ ...form, bill_type: e.target.value })
                    }
                    className="inv-input"
                    style={{ ...iSel() }}
                  >
                    <option value="">Mode…</option>
                    {billTypes.map((bt, i) => (
                      <option key={i} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </select>
                </HF>

                {/* 6. Type */}
                <HF label="Bill Type" icon={FiTag} flex={1} isLight={p.isLight}>
                  <select
                    value={form.payment_type}
                    onChange={(e) =>
                      setForm({ ...form, payment_type: e.target.value })
                    }
                    className="inv-input"
                    style={{ ...iSel() }}
                  >
                    <option value="Sale">Sale</option>
                    <option value="Debit Note">Debit Note(Sale Return)</option>
                  </select>
                </HF>

                {/* 7. Refer By */}
                {saleSettings.show_refer_by && (
                  <HF label="Refer By / Doctor" flex={1} isLight={p.isLight}>
                    <div style={{ position: "relative" }}>
                      <input
                        ref={referByAnchorRef}
                        type="text"
                        placeholder="Search doctor…"
                        value={referBySearch}
                        onChange={(e) => handleReferByInput(e.target.value)}
                        onFocus={handleReferByFocus}
                        onKeyDown={handleReferByKey}
                        onBlur={() =>
                          setTimeout(() => setShowReferByList(false), 200)
                        }
                        className="inv-input"
                        style={{ ...iBase() }}
                      />
                      <SimpleDropdown
                        items={filteredReferBy}
                        highlight={referByHighlight}
                        anchorRef={referByAnchorRef}
                        onSelect={selectReferBy}
                        onHighlightChange={setReferByHighlight}
                        visible={showReferByList && filteredReferBy.length > 0}
                        labelKey="name"
                      />
                    </div>
                  </HF>
                )}

                {/* 8. Route */}
                {saleSettings.show_route && (
                  <HF
                    label="Route"
                    icon={FiNavigation}
                    flex={1}
                    isLight={p.isLight}
                  >
                    <select
                      value={form.route}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          route:
                            allRoutes.find((r) => r.name === e.target.value)
                              ?.name || e.target.value,
                        })
                      }
                      className="inv-input"
                      style={{ ...iSel() }}
                    >
                      <option value="">Route…</option>
                      {allRoutes.map((route) => (
                        <option key={route.id} value={route.name}>
                          {route.name}
                        </option>
                      ))}
                    </select>
                  </HF>
                )}
              </div>
            </div>
            {/* /Invoice Details */}

            {/* ════ CUSTOMER INFO + VEHICLE ════ */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: saleSettings.show_vehicle_number
                  ? "2fr 1fr"
                  : "1fr",
                gap: 0,
                borderBottom: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
              }}
            >
              {/* Customer Info */}
              <div
                style={{
                  padding: "8px 14px",
                  borderRight: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
                }}
              >
                <SectionBar label="Customer Info" icon={FiUser} />
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                    gap: "6px 10px",
                  }}
                >
                  {[
                    {
                      label: "Customer Name",
                      key: "customer_name",
                      icon: FiUser,
                    },
                    {
                      label: "Mobile",
                      key: "customer_mobile",
                      icon: FiPhone,
                    },
                    { label: "GSTIN", key: "customer_gstin", icon: FiHash },
                  ].map(({ label, key, icon: Icon }) => (
                    <HF
                      key={key}
                      label={label}
                      icon={Icon}
                      flex={1}
                      isLight={p.isLight}
                    >
                      <input
                        type="text"
                        value={form[key]}
                        onChange={(e) =>
                          setForm({ ...form, [key]: e.target.value })
                        }
                        onFocus={(e) => e.target.select()}
                        className="inv-input"
                        style={{ ...iBase() }}
                      />
                    </HF>
                  ))}
                  {saleSettings.show_gender && (
                    <HF label="Gender" flex={1} isLight={p.isLight}>
                      <select
                        value={form.gender}
                        onChange={(e) =>
                          setForm({ ...form, gender: e.target.value })
                        }
                        className="inv-input"
                        style={{ ...iSel() }}
                      >
                        <option value="">Select…</option>
                        {GENDER_OPTIONS.map((opt, i) => (
                          <option key={i} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </HF>
                  )}
                  {saleSettings.show_age && (
                    <HF label="Age" flex={1} isLight={p.isLight}>
                      <input
                        type="number"
                        value={form.age}
                        onChange={(e) =>
                          setForm({ ...form, age: e.target.value })
                        }
                        onFocus={(e) => e.target.select()}
                        className="inv-input"
                        style={{ ...iBase() }}
                      />
                    </HF>
                  )}
                </div>
              </div>

              {/* Vehicle Details */}
              {saleSettings.show_vehicle_number && (
                <div
                  style={{
                    padding: "8px 14px",
                    background: p.isLight ? "#fffdf5" : "#110d01",
                  }}
                >
                  <SectionBar
                    label="Vehicle Details"
                    icon={MdOutlineLocalShipping}
                  />
                  <HF
                    label="Vehicle No / Details"
                    icon={BsSpeedometer2}
                    flex={1}
                    isLight={p.isLight}
                  >
                    <input
                      type="text"
                      placeholder="e.g. AP 39 AB 1234"
                      value={form.vehicle_details}
                      onChange={(e) =>
                        setForm({ ...form, vehicle_details: e.target.value })
                      }
                      onFocus={(e) => e.target.select()}
                      className="inv-input"
                      style={{
                        width: "100%",
                        padding: "5px 9px",
                        border: `1.5px solid ${p.isLight ? "#fde68a" : "#78350f"}`,
                        borderRadius: 5,
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        background: p.isLight ? "#fffdf5" : "#1c1205",
                        color: p.isLight ? "#92400e" : "#fde68a",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </HF>
                  {hasVehicleDetails && (
                    <div
                      style={{
                        marginTop: 6,
                        animation: "fadeSlideIn 0.2s ease",
                      }}
                    >
                      <HF label="Vehicle Charges" flex={1} isLight={p.isLight}>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.vehicle_charges}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              vehicle_charges: parseFloat(e.target.value) || 0,
                            })
                          }
                          onFocus={(e) => e.target.select()}
                          className="inv-input"
                          style={{
                            width: "100%",
                            padding: "5px 9px",
                            border: `1px solid ${p.isLight ? "#fde68a" : "#78350f"}`,
                            borderRadius: 5,
                            fontSize: 12,
                            fontWeight: 600,
                            background: p.isLight ? "#fffbeb" : "#1c1205",
                            color: p.isLight ? "#92400e" : "#fde68a",
                            outline: "none",
                            boxSizing: "border-box",
                          }}
                        />
                      </HF>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* /Customer+Vehicle */}

            {/* ════ BILLING + SHIPPING ════ */}
            {(saleSettings.show_billing_address ||
              saleSettings.show_shipping_address) && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 0,
                }}
              >
                {saleSettings.show_billing_address && (
                  <div
                    style={{
                      padding: "8px 14px",
                      borderRight: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
                    }}
                  >
                    <SectionBar label="Billing To" icon={FiMapPin} />
                    <textarea
                      rows={2}
                      placeholder="Billing address…"
                      value={form.billing_address}
                      onChange={(e) =>
                        setForm({ ...form, billing_address: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "5px 9px",
                        border: `1px solid ${p.isLight ? "#e2e8f0" : "#2d3a4a"}`,
                        borderRadius: 5,
                        fontSize: 12,
                        background: p.isLight ? "#f8fafc" : "#0d1520",
                        color: p.isLight ? "#0f172a" : "#e2e8f0",
                        outline: "none",
                        resize: "none",
                        boxSizing: "border-box",
                        fontFamily: "inherit",
                      }}
                    />
                  </div>
                )}
                {saleSettings.show_shipping_address && (
                  <div style={{ padding: "8px 14px" }}>
                    <SectionBar
                      label="Shipping To"
                      icon={FiTruck}
                      right={
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              delivery_address: f.billing_address,
                            }))
                          }
                          style={{
                            fontSize: 9,
                            padding: "2px 8px",
                            borderRadius: 20,
                            cursor: "pointer",
                            fontWeight: 700,
                            border: `1px solid ${p.isLight ? "#cbd5e1" : "#334155"}`,
                            color: p.isLight ? "#64748b" : "#94a3b8",
                            background: "transparent",
                            letterSpacing: "0.05em",
                            textTransform: "uppercase",
                          }}
                        >
                          Same as Billing
                        </button>
                      }
                    />
                    <textarea
                      rows={2}
                      placeholder="Shipping / delivery address…"
                      value={form.delivery_address}
                      onChange={(e) =>
                        setForm({ ...form, delivery_address: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "5px 9px",
                        border: `1px solid ${p.isLight ? "#e2e8f0" : "#2d3a4a"}`,
                        borderRadius: 5,
                        fontSize: 12,
                        background: p.isLight ? "#f8fafc" : "#0d1520",
                        color: p.isLight ? "#0f172a" : "#e2e8f0",
                        outline: "none",
                        resize: "none",
                        boxSizing: "border-box",
                        fontFamily: "inherit",
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* /HEADER */}

          {/* ════ ITEMS TABLE ════ */}
          <div className={p.isLight ? "bg-white" : "bg-[#0b1116]"}>
            <div
              className={`px-3 py-2 flex items-center justify-between ${p.isLight ? "border-b border-slate-200" : "border-b border-slate-700"}`}
            >
              <span
                className={`font-semibold text-sm flex items-center gap-2 ${p.textPrimary}`}
              >
                <BsBoxSeam
                  style={{ color: p.isLight ? "#f97316" : "#fb923c" }}
                />
                Items
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={addRow}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnAdd}`}
                >
                  <FiPlus size={12} />
                  Add Row
                </button>
                {/* <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnImport}`}
                >
                  <FiDownload size={12} />
                  Import
                </button> */}
                <label className="cursor-pointer flex items-center gap-1 px-3 py-1 rounded text-xs text-white bg-red-600 hover:bg-red-700 transition">
                  <FiUploadCloud size={12} />
                  Upload Data
                  <input
                    ref={oldDataInputRef}
                    type="file"
                    accept=".xls,.xlsx,.csv"
                    className="hidden"
                    onChange={handleUploadOldData}
                    disabled={isExtracting}
                  />
                </label>
                <button
                  onClick={downloadSampleExcel}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnSample}`}
                >
                  <FiFileText size={12} />
                  Sample
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  style={{ display: "none" }}
                  onChange={handleExcelImport}
                />
              </div>
            </div>
            <div
              style={{
                maxHeight: "340px",
                overflowY: "auto",
                overflowX: "auto",
              }}
            >
              <table className="w-full text-sm" style={{ minWidth: "1400px" }}>
                <thead className={`sticky top-0 z-10 ${p.tableHeaderBg}`}>
                  <tr
                    className={
                      p.isLight
                        ? "border-b border-slate-200"
                        : "border-b border-slate-700"
                    }
                  >
                    {visibleCols.map((col) => (
                      <th
                        key={col.key}
                        style={{
                          width: col.w,
                          textAlign: col.align,
                          minWidth: col.w,
                        }}
                        className={`px-2 py-2 font-semibold text-xs uppercase ${p.thText}`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {form.items.map((item, idx) => (
                    <tr
                      key={item._id}
                      className={`${p.rowBorder} ${p.rowHover} transition`}
                    >
                      {visibleCols.map((col) => (
                        <td
                          key={`${item._id}-${col.key}`}
                          style={{
                            width: col.w,
                            textAlign: col.align,
                            minWidth: col.w,
                          }}
                          className={`px-2 py-1.5 ${p.textPrimary}`}
                        >
                          {renderCell(item, idx, col)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ════ SUMMARY ════ */}
          <div className={`px-3 py-2.5 ${p.summaryBg}`}>
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                ...(saleSettings.sale_show_tax
                  ? [
                      { label: "Taxable Amount", value: fmtR(taxableAmount) },
                      { label: "Tax Amount", value: fmtR(taxAmount) },
                    ]
                  : []),
                { label: "Sub Total", value: fmtR(subtotal) },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className={`flex-1 min-w-[100px] pr-2.5 ${p.divider}`}
                >
                  <p className={`text-xs mb-0.5 ${p.textSecondary}`}>{label}</p>
                  <p className={`text-base font-bold ${p.textPrimary}`}>
                    {value}
                  </p>
                </div>
              ))}

              {/* Discount */}
              {/* Discount — dynamic % or ₹ based on settings */}
              <div className={`flex-1 min-w-[120px] pr-2.5 ${p.divider}`}>
                {saleSettings.sale_show_discount &&
                !saleSettings.sale_show_discount_amount ? (
                  // ── Disc% only mode ─────────────────────────────────
                  <>
                    <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                      Discount %
                      {form.discount > 0
                        ? ` (₹${((subtotal * form.discount) / 100).toFixed(2)})`
                        : ""}
                    </p>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={form.discount}
                      onChange={(e) => {
                        const pct = parseFloat(e.target.value) || 0;
                        const amt = parseFloat(
                          ((subtotal * pct) / 100).toFixed(2),
                        );
                        setForm((f) => ({
                          ...f,
                          discount: pct,
                          discount_amount: amt,
                        }));
                      }}
                      onFocus={(e) => e.target.select()}
                      className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${
                        p.isLight
                          ? "bg-white border-slate-300 text-slate-800 focus:border-slate-400"
                          : "bg-[#0a0f14] border-slate-700 text-white focus:border-slate-500"
                      }`}
                    />
                  </>
                ) : (
                  // ── Disc₹ mode (default / discount_amount ON) ───────
                  <>
                    <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                      Discount ₹
                      {discountPercent > 0 ? ` (${discountPercent}%)` : ""}
                    </p>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={form.discount_amount}
                      onChange={(e) => {
                        const amt = parseFloat(e.target.value) || 0;
                        const pct =
                          subtotal > 0
                            ? parseFloat(((amt / subtotal) * 100).toFixed(2))
                            : 0;
                        setForm((f) => ({
                          ...f,
                          discount_amount: amt,
                          discount: pct,
                        }));
                      }}
                      onFocus={(e) => e.target.select()}
                      className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${
                        p.isLight
                          ? "bg-white border-slate-300 text-slate-800 focus:border-slate-400"
                          : "bg-[#0a0f14] border-slate-700 text-white focus:border-slate-500"
                      }`}
                    />
                  </>
                )}
              </div>

              {/* Additional Charges */}
              <div className={`flex-1 min-w-[120px] pr-2.5 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Additional Charges{" "}
                </p>
                <input
                  type="number"
                  placeholder="0"
                  value={form.extra_charges}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      extra_charges: parseFloat(e.target.value) || 0,
                    }))
                  }
                  onFocus={(e) => e.target.select()}
                  className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800 focus:border-slate-400" : "bg-[#0a0f14] border-slate-700 text-white focus:border-slate-500"}`}
                />
              </div>

              {/* Roundoff */}
              <div className={`flex-1 min-w-[80px] pr-2.5 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>Roundoff</p>
                <p
                  className={`text-base font-semibold ${roundoff > 0 ? p.roundoffPos : roundoff < 0 ? p.roundoffNeg : p.roundoffZero}`}
                >
                  {roundoff > 0 ? "+" : ""}
                  {roundoff.toFixed(2)}
                </p>
              </div>

              {/* To Pay + action buttons */}
              <div className="flex flex-col items-stretch min-w-[200px]">
                <p className={`text-xs mb-1 ${p.toPayLabel}`}>
                  To Pay:{" "}
                  <span className={`text-lg font-bold ml-1 ${p.toPayAmount}`}>
                    {fmtR(total)}
                  </span>
                </p>
                <div className="flex gap-1.5">
                  {editingSaleId && (
                    <button
                      onClick={() => {
                        if (form.transaction_number?.startsWith("PRE-"))
                          navigate("/my-prebills");
                        else navigate("/my-sales");
                      }}
                      className={`flex-1 px-3 py-1.5 rounded text-sm transition ${p.btnSecondary}`}
                    >
                      Cancel
                    </button>
                  )}
                  {!editingSaleId && (
                    <button
                      onClick={handlePrebill}
                      disabled={saving}
                      className={`flex-1 px-3 py-1.5 rounded text-sm font-semibold transition disabled:opacity-60 flex items-center justify-center gap-1 ${p.btnPrebill}`}
                    >
                      <FiSave size={13} />
                      {saving ? "Saving..." : "Prebill"}
                    </button>
                  )}
                  <button
                    onClick={handleSubmit}
                    disabled={saving}
                    className={`flex-1 px-4 py-1.5 rounded text-sm font-semibold transition disabled:opacity-60 ${p.btnPrimary}`}
                  >
                    {saving
                      ? "Saving..."
                      : editingSaleId
                        ? form.transaction_number?.startsWith("PRE-")
                          ? "Update Prebill"
                          : "Update Sale"
                        : "Submit Bill"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* /MAIN CARD */}
      </div>
    </div>
  );
}
