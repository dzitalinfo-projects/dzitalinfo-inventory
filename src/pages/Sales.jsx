import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import ReactDOM from "react-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import { getRenewalStatus } from "../utils/renewal";
import RenewalNotice from "../components/RenewalNotice";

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
  FiPrinter,
  FiZap,
} from "react-icons/fi";
import { BsBoxSeam, BsSpeedometer2 } from "react-icons/bs";
import { MdOutlineLocalShipping } from "react-icons/md";
import { useTheme } from "../context/ThemeContext";
import PaymentSplit, { buildPayments, paymentLabel, blankPayRows } from "../components/PaymentSplit";

if (typeof document !== "undefined") {
  const s = document.createElement("style");
  s.innerHTML = `
    input[type="number"]::-webkit-outer-spin-button,
    input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    input[type="number"] { -moz-appearance: textfield; }
  `;
  document.head.appendChild(s);
}

const fmtR = (v) => `₹${Number(v || 0).toFixed(2)}`;

const fmtBal = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const balColor = (v, active) => {
  if (active) return "#fff";
  const n = parseFloat(v || 0);
  if (n > 0) return "#10b981";
  if (n < 0) return "#ef4444";
  return "#94a3b8";
};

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
      return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, "0")}-${String(utc.getUTCDate()).padStart(2, "0")}`;
    }
  }
  if (dateStr instanceof Date) {
    return `${dateStr.getUTCFullYear()}-${String(dateStr.getUTCMonth() + 1).padStart(2, "0")}-${String(dateStr.getUTCDate()).padStart(2, "0")}`;
  }
  const s = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const mdy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (mdy)
    return `${mdy[3]}-${mdy[1].padStart(2, "0")}-${mdy[2].padStart(2, "0")}`;
  return "";
};

const boolFlag = (v) => v === 1 || v === "1" || v === true || v === "true";

// Remove dropdown-only fields before saving a draft
const stripItemForDraft = (it) => {
  const { _items, _showItems, _itemHighlight, _isSearching, ...rest } = it;
  return rest;
};

// ── Single source of truth for the price math ──────────────────────────────
// selling price = rate × (1 − disc%) × (1 + tax%) × (1 − addDisc%)
const calcSellingPrice = (rate, discPer, taxPer, addDiscPer = 0) => {
  const r = parseFloat(rate) || 0;
  const d = parseFloat(discPer) || 0;
  const t = parseFloat(taxPer) || 0;
  const a = parseFloat(addDiscPer) || 0;
  return r * (1 - d / 100) * (1 + t / 100) * (1 - a / 100);
};

// Apply a discount % to an item and recompute dependent fields
const applyDiscountToItem = (item, discPer) => {
  const rate = parseFloat(item.unit_price) || 0;
  const disc = parseFloat(discPer) || 0;
  return {
    ...item,
    discount: String(disc),
    disc_amount: parseFloat(((rate * disc) / 100).toFixed(2)),
    // only recompute if there is a rate; otherwise keep whatever was typed
    selling_price:
      rate > 0
        ? calcSellingPrice(rate, disc, item.tax, item.mrp_on_disc).toFixed(2)
        : item.selling_price,
  };
};

// set an exact selling price and back-calculate Rate so taxable/tax stay correct
const applyPriceToItem = (item, price) => {
  const sp = parseFloat(price) || 0;
  if (sp <= 0) return item;
  const disc = parseFloat(item.discount) || 0;
  const tax = parseFloat(item.tax) || 0;
  const addF = 1 - (parseFloat(item.mrp_on_disc) || 0) / 100;
  const discF = disc < 100 ? 1 - disc / 100 : 1;
  const rate = sp / (addF > 0 ? addF : 1) / (discF * (1 + tax / 100));
  return {
    ...item,
    selling_price: sp.toFixed(2),
    unit_price: rate.toFixed(2),
    disc_amount: parseFloat(((rate * disc) / 100).toFixed(2)),
  };
};

// re-price a row for the selected customer (wholesale or normal)
const repriceForBill = (item, isWholesale, discPct) => {
  let it = item.base_unit_price
    ? { ...item, unit_price: item.base_unit_price }
    : item;
  it = applyDiscountToItem(it, discPct);
  const ws = parseFloat(it.whole_sale_price) || 0;
  if (isWholesale && ws > 0) it = applyPriceToItem(it, ws);
  return it;
};

// Number input: shows empty instead of 0 and does not allow leading zeros (010 / 05)
const NumInput = ({ value, onValueChange, ...props }) => {
  const [txt, setTxt] = useState(value ? String(value) : "");

  useEffect(() => {
    if ((parseFloat(txt) || 0) !== (parseFloat(value) || 0)) {
      setTxt(value ? String(value) : "");
    }
  }, [value]);

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      value={txt}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        let v = e.target.value.replace(/[^0-9.]/g, "");
        const parts = v.split(".");
        if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
        if (/^0\d/.test(v)) v = v.replace(/^0+/, "") || "0";
        setTxt(v);
        onValueChange(parseFloat(v) || 0);
      }}
    />
  );
};

function usePalette() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return useMemo(() => ({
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
    labelColor: isLight ? "#64748b" : "#94a3b8",
    labelBorder: isLight ? "#cbd5e1" : "#334155",
  }), [theme]);
}

const ProductDropdown = React.memo(function ProductDropdown({
  items,
  highlight,
  anchorRefs,
  rowIdx,
  onSelect,
  visible,
  onHighlightChange,
  isSearching,
  brandMap,
  showBuyPrice,
}) {
  const { isLight } = usePalette();
  const dropRef = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!visible) {
      setPos(null);
      return;
    }
    const el = anchorRefs?.current?.[rowIdx];
    if (!el) {
      setPos(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const w = Math.min(Math.max(r.width, 520), window.innerWidth - 16);
    const maxL = window.innerWidth - w - 8;
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, maxL),
      width: w,
    });
  }, [visible, items.length, rowIdx]);

  useEffect(() => {
    if (!dropRef.current || highlight < 0) return;
    dropRef.current
      .querySelector(`[data-hi="${highlight}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !pos) return null;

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
        maxHeight: 260,
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {isSearching ? (
        <div
          style={{
            padding: "14px 12px",
            textAlign: "center",
            fontSize: 12,
            color: isLight ? "#94a3b8" : "#64748b",
          }}
        >
          🔍 Searching...
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            padding: "16px 12px",
            textAlign: "center",
            fontSize: 13,
            color: isLight ? "#94a3b8" : "#64748b",
            fontStyle: "italic",
          }}
        >
          📭 No products found
        </div>
      ) : (
        items.map((prod, i) => {
          const isActive = i === highlight;
          const hasStock =
            prod.total_pieces !== undefined && prod.total_pieces !== null;
          const stock = parseFloat(prod.total_pieces || 0);
          const isOut = hasStock && stock <= 0;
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
                padding: "8px 10px",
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
                  marginBottom: 4,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      color: isActive
                        ? "#fff"
                        : isLight
                          ? "#1e293b"
                          : "#e2e8f0",
                      fontSize: 12,
                      fontWeight: 700,
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      lineHeight: 1.3,
                    }}
                  >
                    {prod.name || prod.product_name}
                    {(() => {
                      const b =
                        prod.brand_name ||
                        prod.brand ||
                        brandMap?.[String(prod.product_id || prod.id)];
                      return b ? (
                        <span style={{ opacity: 0.85, fontWeight: 600 }}>
                          {" "}({b})
                        </span>
                      ) : null;
                    })()}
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
                  {fmtR(prod.sale_price || prod.mrp || 0)}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  flexWrap: "wrap",
                  fontSize: 10,
                  marginBottom: 3,
                }}
              >
                {prod.manufacturer && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#e0f2fe" : "#0f2744",
                      color: isLight ? "#0369a1" : "#93c5fd",
                      fontWeight: 600,
                    }}
                  >
                    {prod.manufacturer}
                  </span>
                )}
                {prod.shortten_name && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#fef3c7" : "#3f2f0a",
                      color: isLight ? "#92400e" : "#fbbf24",
                      fontWeight: 700,
                    }}
                  >
                    {prod.shortten_name}
                  </span>
                )}
                {prod.batch && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: "#1e3a2f",
                      color: "#86efac",
                      fontWeight: 600,
                    }}
                  >
                    {prod.batch}
                  </span>
                )}
                {prod.expiry && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: "#3f2f1f",
                      color: "#fca5a5",
                      fontWeight: 600,
                    }}
                  >
                    Exp: {prod.expiry}
                  </span>
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  flexWrap: "wrap",
                  fontSize: 10,
                }}
              >
                {prod.hsn_code && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#f1f5f9" : "#1e293b",
                      color: isLight ? "#475569" : "#94a3b8",
                      fontWeight: 600,
                    }}
                  >
                    HSN: {prod.hsn_code}
                  </span>
                )}
                {prod.uom && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#fdf4ff" : "#2d1657",
                      color: isLight ? "#7c3aed" : "#c4b5fd",
                      fontWeight: 600,
                    }}
                  >
                    {prod.uom}
                  </span>
                )}
                {prod.mrp > 0 && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#fffbeb" : "#27200a",
                      color: "#fbbf24",
                      fontWeight: 700,
                    }}
                  >
                    MRP: ₹{parseFloat(prod.mrp).toFixed(2)}
                  </span>
                )}
                {showBuyPrice && parseFloat(prod.purchase_price) > 0 && (
                  <span
                    style={{
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isLight ? "#f5f3ff" : "#2d1657",
                      color: isLight ? "#7c3aed" : "#c4b5fd",
                      fontWeight: 700,
                    }}
                  >
                    Buy: ₹{parseFloat(prod.purchase_price).toFixed(2)}
                  </span>
                )}
                {hasStock && (
                  <span
                    style={{
                      marginLeft: "auto",
                      fontWeight: 700,
                      color: isOut ? "#f87171" : "#4ade80",
                      padding: "1px 5px",
                      borderRadius: 3,
                      background: isOut ? "#4f1f1f" : "#1f3a1f",
                    }}
                  >
                    {isOut ? "Out of Stock" : `Qty: ${Math.floor(stock)}`}
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>,
    document.body,
  );
});

const SimpleDropdown = React.memo(function SimpleDropdown({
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
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, window.innerWidth - w - 8),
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
});

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const blankItem = (defaultDiscount = "0") => ({
  _id: Date.now() + Math.random(),
  product_id: "",
  product_name: "",
  group: "",
  item_barcode: "",
  batch: "",
  imei: "",
  expiry: "",
  hsn_code: "",
  uom: "",
  mrp: "",
  unit_price: "",
  discount: defaultDiscount,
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
  mrp_on_disc: "0",
  _itemSearch: "",
  _items: [],
  _showItems: false,
  _itemHighlight: -1,
  _isSearching: false,
  strips: "",
  strip_amt: "",
  tax_amount: "",
  base_unit_price: "",
  whole_sale_price: "",
  _notInDb: false,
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
  { key: "imei", label: "IMEI", w: 130, type: "text", align: "center" },
  { key: "expiry", label: "Expiry", w: 110, type: "date", align: "center" },
  { key: "mrp", label: "MRP", w: 85, type: "number", align: "right" },
  { key: "strips", label: "Strips", w: 70, type: "number", align: "right" },
  {
    key: "strip_amt",
    label: "Strip Amt",
    w: 85,
    type: "number",
    align: "right",
  },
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
    key: "tax_amount_row",
    label: "Tax₹",
    w: 85,
    type: "calc_tax",
    align: "right",
  },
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
    key: "purchase_price",
    label: "Buy Price",
    w: 90,
    type: "readonly_buy",
    align: "right",
  },

    {
    key: "profit_pct",
    label: "Profit%",
    w: 75,
    type: "profit_edit",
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
    key: "taxable_amount_row",
    label: "Taxable",
    w: 95,
    type: "calc_taxable",
    align: "right",
  },
  {
    key: "subtotal",
    label: "Subtotal",
    w: 95,
    type: "calc_sub",
    align: "right",
  },
  { key: "action", label: "", w: 36, type: "action", align: "center" },
];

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

const TableRow = React.memo(
  function TableRow({
    item,
    idx,
    visibleCols,
    renderCell,
    rowBorder,
    rowHover,
    textPrimary,
  }) {
    return (
      <tr className={`${rowBorder} ${rowHover} transition`}>
        {visibleCols.map((col) => (
          <td
            key={`${item._id}-${col.key}`}
            style={{ width: col.w, textAlign: col.align, minWidth: col.w }}
            className={`px-2 py-1.5 ${textPrimary}`}
          >
            {renderCell(item, idx, col)}
          </td>
        ))}
      </tr>
    );
  },
  (prev, next) =>
    prev.item === next.item &&
    prev.visibleCols === next.visibleCols &&
    prev.renderCell === next.renderCell,
);
const QUOT_LABELS = {
  sno: "S.N", product_name: "Description", pieces: "Qty",
  discount: "Dis%", unit_price: "Price", subtotal: "Amount",
};
export default function Sale() {
  const navigate = useNavigate();
  const p = usePalette();
  const fileInputRef = useRef(null);
  const oldDataInputRef = useRef(null);
    /* ===== RENEWAL STATUS ===== */
  const [companyRenewal, setCompanyRenewal] = useState(null);
  const renewalInfo = useMemo(() => getRenewalStatus(companyRenewal), [companyRenewal]);
  const [showGraceNotice, setShowGraceNotice] = useState(false);

  useEffect(() => {
    if (renewalInfo.state === "grace") setShowGraceNotice(true);
  }, [renewalInfo.state]);

  useEffect(() => {
    if (renewalInfo.state === "blocked") {
      navigate("/dashboard", { replace: true, state: { renewalBlocked: true } });
    }
  }, [renewalInfo.state, navigate]);

  const [customers, setCustomers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allRoutes, setAllRoutes] = useState([]);
  const [allReferBy, setAllReferBy] = useState([]);
  const [billTypes, setBillTypes] = useState([]);

  const [pageLoading, setPageLoading] = useState(true);
  const [loadingStep, setLoadingStep] = useState("Connecting...");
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
  const [companyGstin, setCompanyGstin] = useState("");
  const [printModal, setPrintModal] = useState(null);

  const allProductsRef = useRef([]);
  const brandMapRef = useRef({});
  const productMasterRef = useRef({});
  const purchasedPriceRef = useRef({}); 
  const productsReadyRef = useRef(false);
  const productCacheRef = useRef({});
  const searchAbortRef = useRef({});
  const searchTimerRef = useRef({});

  const [referBySearch, setReferBySearch] = useState("");
  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByList, setShowReferByList] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);
  const referByAnchorRef = useRef(null);
  const customerAnchorRef = useRef(null);
  const customerDropdownRef = useRef(null);
  const [salesBySearch, setSalesBySearch] = useState("");
  const [filteredSalesBy, setFilteredSalesBy] = useState([]);
  const [showSalesByList, setShowSalesByList] = useState(false);
  const [salesByHighlight, setSalesByHighlight] = useState(-1);
  const salesByAnchorRef = useRef(null);
  const salesByIdRef = useRef("");

  const [saleSettings, setSaleSettings] = useState({
    show_refer_by: false,
    show_route: false,
    show_sales_by: false,
    show_gender: false,
    show_age: false,
    show_vehicle_number: false,
    show_billing_address: false,
    show_shipping_address: false,
    sale_show_place_of_supply: false,
    sale_show_uom: true,
    sale_show_hsn: true,
    sale_show_batch: true,
    sale_show_expiry: true,
    sale_show_mrp: true,
    sale_show_discount: true,
    sale_show_discount_amount: true,
    sale_show_sale_price: true,
    sale_show_profit: false,
    sale_show_tax: false,
    sale_show_mrp_on_disc: false,
    sale_show_imei: false,
    sale_show_rate: true,
    sale_show_margin: false,
    sale_show_cases: true,
    sale_show_pieces: true,
    sale_show_free_qty: true,
    sale_show_strips: false,
    sale_show_strip_amt: false,
    sale_show_tax_amount: false,
    sale_show_taxable_amount: false,
    show_prebill: false,
    sale_show_manufacturer: false,
    sale_show_purchase_price: false,
    purchase_item_mode: true,
    whole_sale_eligible: false,
  });

  const wsCompanyRef = useRef(false);
  wsCompanyRef.current = saleSettings.whole_sale_eligible;
  const offModeRef = useRef(false);
  offModeRef.current = !saleSettings.purchase_item_mode;

  const _storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const currentUserId =
    localStorage.getItem("user_id") || _storedUser?.id || "";
  const currentUserName =
    localStorage.getItem("user_name") || _storedUser?.login_name || "";


const roleCandidates = useMemo(() => {
  const roleKeys = [
    "role", "user_role", "role_name", "user_type", "usertype",
    "designation", "login_type", "type", "user_level", "level",
  ];
  const norm = (v) => String(v ?? "").toLowerCase().replace(/[\s_-]/g, "");
  const found = [];

  // 1) plain localStorage keys
  roleKeys.forEach((k) => {
    const v = localStorage.getItem(k);
    if (v) found.push(norm(v));
  });

  // 2) any JSON object saved in localStorage (user, userData, authUser...)
  Object.keys(localStorage).forEach((storageKey) => {
    try {
      const obj = JSON.parse(localStorage.getItem(storageKey));
      if (obj && typeof obj === "object") {
        roleKeys.forEach((k) => {
          if (obj[k]) found.push(norm(obj[k]));
        });
      }
    } catch {}
  });

  return found;
}, []);

const isAdmin =
  roleCandidates.some((r) =>
    ["admin", "superadmin", "administrator"].includes(r),
  ) || String(currentUserName).toLowerCase().trim() === "admin";

  const canSeePurchase = isAdmin && saleSettings.sale_show_purchase_price;
  const purchaseUnlocked = true;
  const inputRefs = useRef({});
  const anchorRefs = useRef({});
  const [searchParams] = useSearchParams();
  const transactionNumber = searchParams.get("transaction_number");
  
  const fromOrder = searchParams.get("from_order");
  const fromQuotation = searchParams.get("from_quotation");
  const [convertQuotationNo, setConvertQuotationNo] = useState(null);
  const [convertOrderNo, setConvertOrderNo] = useState(null);
  const [orderToConvert, setOrderToConvert] = useState(null);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const orderAppliedRef = useRef(false);

  const BLANK_FORM = useMemo(
    () => ({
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
      sales_by_id: "",
      sales_by_name: "",
      refer_by: "",
       discount: 0,
      discount_amount: 0,
      discount_src: "amt",
      extra_charges: 0,
      vehicle_charges: 0,
      adjustment_amount: 0,
      invoice_value: 0,
      bill_type: "Cash",
      remark: "",
      gender: "",
      age: "",
      vehicle_details: "",
      eligible_discount_percentage: 0,
      whole_sale_eligible: 0,
    }),
    [],
  );

  const [items, setItems] = useState([blankItem("0")]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [form, setForm] = useState({ ...BLANK_FORM });
  salesByIdRef.current = form.sales_by_id;
  const [paymentRows, setPaymentRows] = useState(blankPayRows());
    // ===== AUTO DRAFT (localStorage, saves on every change) =====
  const draftKey = `draft_sale_${currentUserId || "u"}`;
  const [draftPrompt, setDraftPrompt] = useState(null);
  const [draftReady, setDraftReady] = useState(false);
  const [lastSaved, setLastSaved] = useState("");

  // After page load: check if an unsaved draft exists
  useEffect(() => {
    if (pageLoading) return;
    if (transactionNumber || fromOrder || fromQuotation) {
      setDraftReady(true);
      return;
    }
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d?.items?.length) setDraftPrompt(d);
      }
    } catch {}
    setDraftReady(true);
  }, [pageLoading]);

  // Save on every change (new bills only)
  useEffect(() => {
    if (!draftReady || draftPrompt) return;
    if (transactionNumber || fromOrder || fromQuotation || editingSaleId) return;
    const real = items.filter((i) => i.product_id || i.product_name?.trim());
    try {
      if (!real.length) {
        localStorage.removeItem(draftKey);
        setLastSaved("");
        return;
      }
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          savedAt: Date.now(),
          form,
          items: items.map(stripItemForDraft),
          paymentRows,
          referBySearch,
          salesBySearch,
        }),
      );
      setLastSaved(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    } catch {}
  }, [items, form, paymentRows, referBySearch, salesBySearch, draftReady, draftPrompt]);

  const restoreDraft = () => {
    const d = draftPrompt;
    if (!d) return;
    // keep the freshly generated invoice number, restore everything else
    setForm((f) => ({
      ...BLANK_FORM,
      ...d.form,
      transaction_number: "",
      invoice_no: f.invoice_no,
    }));
    setItems(d.items.map((it) => ({ ...blankItem("0"), ...it })));
    setPaymentRows(d.paymentRows?.length ? d.paymentRows : blankPayRows());
    setReferBySearch(d.referBySearch || "");
    setSalesBySearch(d.salesBySearch || "");
    setDraftPrompt(null);
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setDraftPrompt(null);
  };
  const normalize = useCallback(
    (str) =>
      String(str || "")
        .toLowerCase()
        .replace(/\s+/g, "")
        .trim(),
    [],
  );

  const mapItem = useCallback(
    (i, defaultDisc = "0") => ({
      ...blankItem(defaultDisc),
      product_id: i.product_id || "",
      product_name: i.product_name || i.item_name || "",
      group: i.group || i.group_name || "",
      item_barcode: i.item_barcode || i.barcode_item || "",
      batch: i.batch_number || i.batch_no || i.batch || "",
      imei: i.imei || "",
      expiry: i.exp_date || i.expiry || "",
      hsn_code: i.hsn_code || "",
      uom: i.uom || i.unit || "",
      mrp: i.mrp || "",
      unit_price: i.unit_price || "",
      discount: String(i.scheme_per ?? i.discount ?? defaultDisc),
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
      brand_name: i.brand_name || i.brand || "",
      manufacturer_id: i.manufacturer_id || "",
      purchase_price: i.purchase_price || "",
      _itemSearch: i.product_name || i.item_name || "",
    }),
    [],
  );

  const generateInvoiceNo = useCallback(async () => {
    try {
      const companyRes = await axios.get(`${API_BASE}/company.php`);
      const company = companyRes.data?.data?.[0] || {};
      const prefix = (company.invoice_prefix || "SAL").toUpperCase().trim();
      const startYear = company.academic_start
        ? new Date(company.academic_start).getFullYear()
        : new Date().getFullYear();
      const endYear = company.academic_end
        ? new Date(company.academic_end).getFullYear()
        : startYear + 1;
      const fullPrefix = `${prefix}-${String(startYear).slice(2)}-${String(endYear).slice(2)}/`;
      const res = await axios.get(
        `${API_BASE}/sale.php?auto_invoice_prefix=${encodeURIComponent(fullPrefix)}`,
      );
      if (res.data.status === "success" && res.data.next_invoice_no)
        return res.data.next_invoice_no;
    } catch (e) {
      console.error("Invoice gen error:", e);
    }
    return `SAL-001`;
  }, []);

  useEffect(() => {
    const init = async () => {
      let itemMode = true;
      try {
        setLoadingStep("Loading data...");
        const [cr, br, rt, rb, co] = await Promise.allSettled([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
          axios.get(`${API_BASE}/routes.php?action=get`),
          axios.get(`${API_BASE}/referby.php?action=get`),
          axios.get(`${API_BASE}/company.php`),
        ]);

        let customersList = [];
        if (cr.status === "fulfilled") {
          customersList = cr.value.data || [];
          setCustomers(customersList);
        }
        if (br.status === "fulfilled")
          setBillTypes((br.value.data || []).map((i) => i.name));
        if (rt.status === "fulfilled") {
          const rd = rt.value.data;
          setAllRoutes(rd?.data || (Array.isArray(rd) ? rd : []));
        }
        if (rb.status === "fulfilled") {
          const rbd = rb.value.data;
          setAllReferBy(rbd?.data || (Array.isArray(rbd) ? rbd : []));
        }
        if (co.status === "fulfilled") {
          const coData = co.value.data;
          const c =
            coData?.data?.[0] ||
            (Array.isArray(coData) ? coData[0] : null) ||
            coData ||
            {};
          if (c && Object.keys(c).length > 0) {
            setCompanyRenewal(c);
            setSaleSettings({
              show_refer_by: boolFlag(c.show_refer_by),
              show_route: boolFlag(c.show_route),
              show_sales_by: boolFlag(c.show_sales_by),
              show_gender: boolFlag(c.show_gender),
              show_age: boolFlag(c.show_age),
              show_vehicle_number: boolFlag(c.show_vehicle_number),
              show_billing_address: boolFlag(c.show_billing_address),
              show_shipping_address: boolFlag(c.show_shipping_address),
              sale_show_place_of_supply: boolFlag(c.sale_show_place_of_supply),
              sale_show_uom: boolFlag(c.sale_show_uom),
              sale_show_hsn: boolFlag(c.sale_show_hsn),
              sale_show_batch: boolFlag(c.sale_show_batch),
              sale_show_imei: boolFlag(c.sale_show_imei),
              sale_show_expiry: boolFlag(c.sale_show_expiry),
              sale_show_mrp: boolFlag(c.sale_show_mrp),
              sale_show_discount: boolFlag(c.sale_show_discount),
              sale_show_discount_amount: boolFlag(c.sale_show_discount_amount),
              sale_show_sale_price: boolFlag(c.sale_show_sale_price),
              sale_show_profit: boolFlag(c.sale_show_profit),
              sale_show_tax: boolFlag(c.sale_show_tax),
              sale_show_mrp_on_disc: boolFlag(c.sale_show_mrp_on_disc),
              sale_show_rate: boolFlag(c.sale_show_rate),
              sale_show_margin: boolFlag(c.sale_show_margin),
              sale_show_cases: boolFlag(c.sale_show_cases),
              sale_show_pieces: boolFlag(c.sale_show_pieces),
              sale_show_free_qty: boolFlag(c.sale_show_free_qty),
              sale_show_strips: boolFlag(c.sale_show_strips),
              sale_show_strip_amt: boolFlag(c.sale_show_strip_amt),
              sale_show_tax_amount: boolFlag(c.sale_show_tax_amount),
              sale_show_taxable_amount: boolFlag(c.sale_show_taxable_amount),
              show_prebill: boolFlag(c.show_prebill),
              sale_show_manufacturer: boolFlag(c.sale_show_manufacturer),
              sale_show_purchase_price: boolFlag(c.sale_show_purchase_price),
              purchase_item_mode:
                c.purchase_item_mode !== "0" && c.purchase_item_mode !== 0,
              whole_sale_eligible:
                c.whole_sale_eligible === "1" || c.whole_sale_eligible === 1,
            });
            itemMode =
              c.purchase_item_mode !== "0" && c.purchase_item_mode !== 0;
            setCompanyGstin((c.gstin_number || "").trim());
          }
        }

        if (transactionNumber) {
          setLoadingStep("Loading sale...");
          await loadByTxn(transactionNumber, customersList);
        } else {
          setLoadingStep("Generating invoice...");
          const autoInv = await generateInvoiceNo();
          setForm((f) => ({ ...f, invoice_no: autoInv }));
        }

                if (fromOrder && !transactionNumber) {
          setLoadingStep("Loading order...");
          await loadOrderForConversion(fromOrder, customersList);
        }
        // Quotation conversion works only when item-wise purchase is OFF
        if (!itemMode && fromQuotation && !transactionNumber && !fromOrder) {
          setLoadingStep("Loading quotation...");
          await loadQuotationForConversion(fromQuotation, customersList);
        }
      } catch (e) {
        console.error("Init error:", e);
      } finally {
        setPageLoading(false);
        setTimeout(() => {
          axios
            .get(
              itemMode
                ? `${API_BASE}/get_purchased_products.php`
                : `${API_BASE}/products.php?action=get`,
            )
            .then((pr) => {
              const pd = pr.data;
              let productList = [];
              if (Array.isArray(pd)) productList = pd;
              else if (pd?.data && Array.isArray(pd.data))
                productList = pd.data;
              if (!itemMode)
                productList = productList.filter(
                  (x) => String(x.status) !== "0",
                );
              allProductsRef.current = productList;
              setAllProducts(productList);
              productsReadyRef.current = true;
                setProductsLoaded(true);

                if (!itemMode) {
                  axios
                    .get(`${API_BASE}/get_purchased_products.php`)
                    .then((r) => {
                      const arr = Array.isArray(r.data) ? r.data : r.data?.data || [];
                      const m = {};
                      arr.forEach((x) => {
                        const pid = String(x.product_id || x.id);
                        const sp = parseFloat(x.sale_price) || 0;
                        if (sp > 0 && !m[pid]) m[pid] = { sale_price: sp, mrp: x.mrp };
                      });
                      purchasedPriceRef.current = m;
                    })
                    .catch(() => {});
                }
              setProductsLoaded(true);
            })
            .catch((e) => console.error("Background product load error:", e));
        }, 100);
      }
    };
    init();
  }, [transactionNumber]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        customerAnchorRef.current &&
        !customerAnchorRef.current.contains(e.target) &&
        !(
          customerDropdownRef.current &&
          customerDropdownRef.current.contains(e.target)
        )
      )
        setShowCustomerList(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
  axios
    .get(`${API_BASE}/products.php?action=get`)
    .then((r) => {
      const list = r.data?.data || [];
      const m = {};
      const master = {};
      list.forEach((p) => {
        if (p.brand_name) m[String(p.id)] = p.brand_name;
        master[String(p.id)] = { sale_price: p.sale_price, mrp: p.mrp };
      });
      brandMapRef.current = m;
      productMasterRef.current = master;
    })
    .catch(() => {});
}, []);

  const loadByTxn = useCallback(
    async (txn, customersList) => {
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
          const loadedItems = (res.data.data.items || []).map((i) =>
            mapItem(i, String(header.invoice_disc_per || "0")),
          );
          const derivedPaymentType =
            header.payment_type && header.payment_type !== ""
              ? header.payment_type
              : header.master_data === "debit_note"
                ? "Debit Note"
                : "Sale";
          const customerId = parseInt(header.customer_id || 0);
          const resolvedList = customersList || [];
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
          setSalesBySearch(header.sales_by_name || "");
          setForm({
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
            sales_by_id: header.sales_by_id || "",
            sales_by_name: header.sales_by_name || "",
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
            eligible_discount_percentage:
              matchedCustomer?.eligible_discount_percentage || 0,
            whole_sale_eligible:
              Number(matchedCustomer?.whole_sale_eligible) === 1 ? 1 : 0,
          });
          setItems(loadedItems.length ? loadedItems : [blankItem("0")]);

          const pays = res.data.data.payments || [];
            setPaymentRows(
              pays.length
                ? pays.map((x) => ({ mode: x.mode, amount: String(parseFloat(x.amount)) }))
                : blankPayRows(),
            );
          setEditingSaleId(header.id || header.transaction_number || null);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (e) {
        console.error("loadByTxn error:", e);
      }
    },
    [mapItem],
  );

    // Load a quotation (prebill) as a NEW sale so it can be converted
  const loadQuotationForConversion = useCallback(
    async (quotNo, customersList) => {
      try {
        await loadByTxn(quotNo, customersList);
        const newInvoiceNo = await generateInvoiceNo();
        setEditingSaleId(null);
        setForm((f) => ({
          ...f,
          transaction_number: "",
          invoice_no: newInvoiceNo,
          invoice_date: todayStr(),
          payment_type: "Sale",
        }));
        setConvertQuotationNo(quotNo);
      } catch (e) {
        setErrorMsg(e.message || "Failed to load quotation");
      }
    },
    [loadByTxn, generateInvoiceNo],
  );

  const updateItem = useCallback((idx, field, value) => {
    setItems((prev) => {
      const newItems = [...prev];
      const it = { ...newItems[idx], [field]: value };
      const rate =
        parseFloat(field === "unit_price" ? value : it.unit_price) || 0;
      const discPer =
        parseFloat(field === "discount" ? value : it.discount) || 0;
      const taxPer = parseFloat(field === "tax" ? value : it.tax) || 0;

      if (field === "mrp_on_disc") {
        const price =
          (parseFloat(it.unit_price) || 0) *
          (1 - (parseFloat(it.discount) || 0) / 100) *
          (1 + (parseFloat(it.tax) || 0) / 100);
        const mrpDiscPct = parseFloat(value) || 0;
        if (price > 0)
          it.selling_price = (price * (1 - mrpDiscPct / 100)).toFixed(2);
      }
      if (field === "mrp") it.mrp_on_disc = "0";

      if (field === "strips" || field === "strip_amt") {
        const strips = parseFloat(field === "strips" ? value : it.strips) || 0;
        const stripAmt =
          parseFloat(field === "strip_amt" ? value : it.strip_amt) || 0;
        if (strips > 0 && stripAmt > 0) {
          const computedRate = parseFloat((stripAmt / strips).toFixed(2));
          it.unit_price = String(computedRate);
          const discPer2 = parseFloat(it.discount) || 0;
          const taxPer2 = parseFloat(it.tax) || 0;
          const newBuy2 =
            computedRate * (1 - discPer2 / 100) * (1 + taxPer2 / 100);
          it.purchase_price = parseFloat(newBuy2.toFixed(2));
          // keep selling price in sync with the new rate
          it.selling_price = calcSellingPrice(
            computedRate,
            it.discount,
            it.tax,
            it.mrp_on_disc,
          ).toFixed(2);
          const sp2 = parseFloat(it.selling_price) || 0;
          if (newBuy2 > 0 && sp2 > 0)
            it.profit = parseFloat(((sp2 / newBuy2 - 1) * 100).toFixed(2));
        }
      }
      if (field === "unit_price") {
        it.disc_amount = parseFloat(((rate * discPer) / 100).toFixed(2));
        it.selling_price = calcSellingPrice(
          rate,
          discPer,
          taxPer,
          it.mrp_on_disc,
        ).toFixed(2);
      } else if (field === "discount") {
        const d = Math.min(parseFloat(value) || 0, 100);
        it.disc_amount = parseFloat(((rate * d) / 100).toFixed(2));
        it.selling_price = calcSellingPrice(
          rate,
          d,
          taxPer,
          it.mrp_on_disc,
        ).toFixed(2);
      } else if (field === "disc_amount") {
        const discAmt = parseFloat(value) || 0;
        const newDiscPer =
          rate > 0 ? parseFloat(((discAmt / rate) * 100).toFixed(2)) : 0;
        it.discount = String(newDiscPer);
        it.selling_price = calcSellingPrice(
          rate,
          newDiscPer,
          taxPer,
          it.mrp_on_disc,
        ).toFixed(2);
      } else if (field === "tax") {
        it.selling_price = calcSellingPrice(
          rate,
          discPer,
          taxPer,
          it.mrp_on_disc,
        ).toFixed(2);
      } else if (field === "selling_price") {
        const salePrice = parseFloat(value) || 0;
        const addDiscFactor = 1 - (parseFloat(it.mrp_on_disc) || 0) / 100;
        if (salePrice > 0 && addDiscFactor > 0) {
          const price = salePrice / addDiscFactor;
          const discFactor = discPer < 100 ? 1 - discPer / 100 : 1;
          const newRate = price / (discFactor * (1 + taxPer / 100));
          it.unit_price = newRate.toFixed(2);
          it.disc_amount = parseFloat(((newRate * discPer) / 100).toFixed(2));
        }
      } else if (field === "tax_amount") {
        const qty = (parseFloat(it.cases) || 1) * (parseFloat(it.pieces) || 1);
        const basePrice = rate * (1 - discPer / 100);
        const totalTaxable = basePrice * qty;
        if (totalTaxable > 0) {
          const newTaxPer = parseFloat(
            ((parseFloat(value) / totalTaxable) * 100).toFixed(2),
          );
          it.tax = String(newTaxPer);
          const price = rate * (1 - discPer / 100) * (1 + newTaxPer / 100);
          it.selling_price = (
            price *
            (1 - (parseFloat(it.mrp_on_disc) || 0) / 100)
          ).toFixed(2);
        }
      }
      newItems[idx] = it;
      return newItems;
    });
  }, []);

  const handlePercentKeyDown = useCallback(
    (e, idx, colKey) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const current = parseFloat(e.target.value) || 0;
        const next =
          e.key === "ArrowUp"
            ? Math.min(100, parseFloat((current + 0.5).toFixed(2)))
            : Math.max(0, parseFloat((current - 0.5).toFixed(2)));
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
    },
    [updateItem],
  );

  const searchItems = useCallback((idx, q) => {
    setItems((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      next[idx] = {
        ...next[idx],
        _itemSearch: q,
        product_name: q,
        ...(next[idx].product_name !== q ? { product_id: "" } : {}),
      };
      return next;
    });

    if (!q || q.trim().length < 3) {
      setItems((prev) => {
        const next = [...prev];
        if (!next[idx]) return prev;
        next[idx] = {
          ...next[idx],
          _items: [],
          _showItems: false,
          _itemHighlight: -1,
          _isSearching: false,
        };
        return next;
      });
      return;
    }

    const ql = q.trim().toLowerCase();

    if (productsReadyRef.current && allProductsRef.current.length > 0) {
      const filtered = allProductsRef.current
        .filter((prod) => {
          const name = (prod.name || prod.product_name || "").toLowerCase();
          const shortCode = (prod.shortten_name || "").toLowerCase();
          const brand = (prod.brand_name || prod.brand || "").toLowerCase();
          return (
            name.includes(ql) ||
            shortCode.includes(ql) ||
            brand.includes(ql)
          );
        })
        .sort((a, b) => {
          const an = (a.name || a.product_name || "").toLowerCase();
          const bn = (b.name || b.product_name || "").toLowerCase();
          const as = (a.shortten_name || "").toLowerCase();
          const bs = (b.shortten_name || "").toLowerCase();

          const aStarts = an.startsWith(ql) || as.startsWith(ql);
          const bStarts = bn.startsWith(ql) || bs.startsWith(ql);

          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
          return an.localeCompare(bn);
        })
        .slice(0, 60);

      setItems((prev) => {
        const next = [...prev];
        if (!next[idx]) return prev;
        next[idx] = {
          ...next[idx],
          _items: filtered,
          _showItems: filtered.length > 0,
          _itemHighlight: filtered.length > 0 ? 0 : -1,
          _isSearching: false,
        };
        return next;
      });
      return;
    }

    if (searchTimerRef.current[idx]) {
      clearTimeout(searchTimerRef.current[idx]);
      delete searchTimerRef.current[idx];
    }

    const cacheKey = ql;
    if (productCacheRef.current[cacheKey]) {
      const cached = productCacheRef.current[cacheKey];
      setItems((prev) => {
        const next = [...prev];
        if (!next[idx]) return prev;
        next[idx] = {
          ...next[idx],
          _items: cached,
          _showItems: cached.length > 0,
          _itemHighlight: cached.length > 0 ? 0 : -1,
          _isSearching: false,
        };
        return next;
      });
      return;
    }

    setItems((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      next[idx] = {
        ...next[idx],
        _showItems: true,
        _isSearching: true,
        _items: [],
      };
      return next;
    });

    searchTimerRef.current[idx] = setTimeout(async () => {
      if (searchAbortRef.current[idx]) {
        try {
          searchAbortRef.current[idx].abort();
        } catch (_) {}
      }
      searchAbortRef.current[idx] = new AbortController();
      try {
        const res = await axios.get(
          `${API_BASE}/get_purchased_products.php?search=${encodeURIComponent(ql)}`,
          { signal: searchAbortRef.current[idx].signal },
        );
        const pd = res.data;
        let productList = [];
        if (Array.isArray(pd)) productList = pd;
        else if (pd?.data && Array.isArray(pd.data)) productList = pd.data;

        const sorted = productList
          .sort((a, b) => {
            const an = (a.name || a.product_name || "").toLowerCase();
            const bn = (b.name || b.product_name || "").toLowerCase();
            const as = (a.shortten_name || "").toLowerCase();
            const bs = (b.shortten_name || "").toLowerCase();

            const aStarts = an.startsWith(ql) || as.startsWith(ql);
            const bStarts = bn.startsWith(ql) || bs.startsWith(ql);

            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return an.localeCompare(bn);
          })
          .slice(0, 60);

        productCacheRef.current[cacheKey] = sorted;

        setItems((prev) => {
          const next = [...prev];
          if (!next[idx]) return prev;
          if (next[idx]._itemSearch.trim().toLowerCase() !== ql) return prev;
          next[idx] = {
            ...next[idx],
            _items: sorted,
            _showItems: true,
            _itemHighlight: sorted.length > 0 ? 0 : -1,
            _isSearching: false,
          };
          return next;
        });
      } catch (err) {
        if (err.name === "CanceledError" || err.name === "AbortError") return;
        setItems((prev) => {
          const next = [...prev];
          if (!next[idx]) return prev;
          next[idx] = { ...next[idx], _isSearching: false, _showItems: false };
          return next;
        });
      }
    }, 250);
  }, []);

  const selectItem = useCallback(
  (idx, item) => {
    const itemName = item.name || item.product_name || "";
    const defaultDisc = String(form.eligible_discount_percentage || "0");
    const offMode = !saleSettings.purchase_item_mode;
    setItems((prev) => {
      const next = [...prev];
      const discPer = parseFloat(defaultDisc) || 0;
      const taxPer = parseFloat(item.tax || 0);
      let rate = parseFloat(item.unit_price || item.purchase_price || 0);

      // OFF mode: price comes from products.sale_price (fallback MRP)
      if (offMode) {
        const pid = String(item.product_id || item.id);
        const master = productMasterRef.current[pid] || {};
        const baseSale =
          parseFloat(item.sale_price) ||                         // master price
          parseFloat(purchasedPriceRef.current[pid]?.sale_price) || // purchase-batch price (same as ON mode)
          parseFloat(master.sale_price) ||
          parseFloat(item.mrp) ||                                 // last fallback
          0;
        rate = baseSale > 0 ? baseSale / (1 + taxPer / 100) : 0;
      }

      // ON mode: use product master sale price (e.g. 60) if it exists
      const masterSale =
        parseFloat(productMasterRef.current[String(item.product_id || item.id)]?.sale_price) || 0;
      const useMaster = false;
      if (useMaster) {
        rate = masterSale / (1 + taxPer / 100);
      }

      const discAmt = parseFloat(((rate * discPer) / 100).toFixed(2));

      const storedSale = useMaster
        ? masterSale
        : parseFloat(item.sale_price || item.selling_price || 0);
      const computed = calcSellingPrice(rate, discPer, taxPer, 0);
      const finalSellingPrice =
        discPer > 0 || !storedSale ? computed.toFixed(2) : String(storedSale);

      const rateStr = rate > 0 ? rate.toFixed(2) : "";
      const unitPriceVal = (offMode || useMaster)
        ? rateStr
        : item.unit_price || item.purchase_price || rateStr;

      next[idx] = {
        ...next[idx],
        product_id: item.product_id || item.id || "",
        product_name: itemName,
        group: item.group || item.group_name || "",
        _itemSearch: itemName,
        item_barcode: item.item_barcode || item.barcode || "",
        hsn_code: item.hsn_code || "",
        batch: item.batch || item.batch_number || "",
        imei: item.imei || next[idx].imei || "",
        expiry: item.expiry || item.exp_date || "",
        uom: item.uom || item.unit || "",
        mrp: item.mrp || productMasterRef.current[String(item.product_id || item.id)]?.mrp || "",
        unit_price: unitPriceVal,
        tax: item.tax ? String(item.tax) : "0",
        mrp_on_disc: "0",
        selling_price: finalSellingPrice,
        discount: defaultDisc,
        disc_amount: discAmt,
        store_details_id: item.store_details_id || "",
        supplier_id: item.supplier_id || item.customer_id || "",
        supplier_name: item.supplier_name || "",
        manufacturer: item.manufacturer || "",
        brand_name: item.brand_name || item.brand || "",
        purchase_price: offMode ? "" : item.purchase_price || "",
        base_unit_price: String(unitPriceVal),
        whole_sale_price:
          parseFloat(item.whole_sale_price) > 0 ? String(item.whole_sale_price) : "",
        manufacturer_id: item.manufacturer_id || "",
        _notInDb: false,
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
        _isSearching: false,
      };

      const wsP = parseFloat(item.whole_sale_price) || 0;
      const wsBill =
        saleSettings.whole_sale_eligible && Number(form.whole_sale_eligible) === 1;
      if (wsBill && wsP > 0) next[idx] = applyPriceToItem(next[idx], wsP);

      return next;
    });
    setTimeout(() => inputRefs.current[`${idx}-uom`]?.focus(), 50);
  },
  [form.eligible_discount_percentage, form.whole_sale_eligible, saleSettings.purchase_item_mode, saleSettings.whole_sale_eligible],
);

  // ── Fill sale items from the order being converted ──
  useEffect(() => {
    if (!orderToConvert || !productsLoaded || orderAppliedRef.current) return;
    const rows = orderToConvert.items || [];
    if (!rows.length) return;
    orderAppliedRef.current = true;

    const list = allProductsRef.current;
    const defaultDisc = String(form.eligible_discount_percentage || "0");
    const expOf = (p) => {
      const e = p.expiry || p.exp_date || "";
      return e && e !== "0000-00-00" ? e : "9999-12-31";
    };

    setItems(rows.map(() => blankItem(defaultDisc)));

    const notInStock = [];
    rows.forEach((oi, idx) => {
      const matches = list.filter(
        (p) => String(p.product_id || p.id) === String(oi.product_id),
      );
      let pick = null;
      if (matches.length) {
        const inStock = matches.filter(
          (p) =>
            parseFloat(p.total_pieces ?? 1) > 0 && !isExpired(p.expiry || p.exp_date),
        );
        const pool = inStock.length ? inStock : matches;
        pick = [...pool].sort((a, b) => expOf(a).localeCompare(expOf(b)))[0];
      }
      if (pick) {
        selectItem(idx, pick);
      } else {
        notInStock.push(oi.product_name);
        setItems((prev) => {
          const n = [...prev];
          if (n[idx])
            n[idx] = {
              ...n[idx],
              product_id: oi.product_id,
              product_name: oi.product_name,
              _itemSearch: oi.product_name,
            };
          return n;
        });
      }
      updateItem(idx, "cases", String(parseFloat(oi.cases) || 1));
      updateItem(idx, "pieces", String(parseFloat(oi.pieces) || 1));
    });

    if (notInStock.length)
      setErrorMsg(
        `Not found in stock list (enter rate manually): ${notInStock.join(", ")}`,
      );
  }, [orderToConvert, productsLoaded]);

// Item-wise Purchase OFF → only these columns are allowed
const OFF_MODE_KEYS = [
  "sno", "product_name", "hsn_code", "mrp", "unit_price",
  "tax", "selling_price", "pieces", "subtotal", "action",
];

const visibleCols = useMemo(
  () =>
    COLS.filter((col) => {
      // ── OFF mode only: remove every extra column ──
      if (!saleSettings.purchase_item_mode) {
        const allowed =
          OFF_MODE_KEYS.includes(col.key) ||
          (col.key === "purchase_price" && canSeePurchase && purchaseUnlocked);
        if (!allowed) return false;
      }

      // ── ON mode: original logic, unchanged ──
      const map = {
        uom: saleSettings.sale_show_uom,
        hsn_code: saleSettings.sale_show_hsn,
        batch: saleSettings.sale_show_batch,
        imei: saleSettings.sale_show_imei,
        expiry: saleSettings.sale_show_expiry,
        mrp: saleSettings.sale_show_mrp,
        discount: !saleSettings.purchase_item_mode || saleSettings.sale_show_discount,
        disc_amount: !saleSettings.purchase_item_mode || saleSettings.sale_show_discount_amount,
        unit_price: saleSettings.sale_show_rate,
        unit_price_disp: true,
        tax: companyGstin ? saleSettings.sale_show_tax : false,
        mrp_on_disc: saleSettings.sale_show_mrp_on_disc,
        selling_price: saleSettings.sale_show_sale_price,
        cases: saleSettings.sale_show_cases,
        free_cases: saleSettings.sale_show_cases && saleSettings.sale_show_free_qty,
        pieces: saleSettings.sale_show_pieces,
        free_pieces: saleSettings.sale_show_pieces && saleSettings.sale_show_free_qty,
        strips: saleSettings.sale_show_strips,
        strip_amt: saleSettings.sale_show_strip_amt,
        tax_amount_row: saleSettings.sale_show_tax_amount,
        taxable_amount_row: saleSettings.sale_show_taxable_amount,
        purchase_price: canSeePurchase && purchaseUnlocked,
        profit_pct: canSeePurchase && purchaseUnlocked && saleSettings.sale_show_profit,
      };
      return col.key in map ? map[col.key] !== false : true;
    }),
  [saleSettings, companyGstin, isAdmin, purchaseUnlocked, canSeePurchase],
);

  const editableCols = useMemo(
    () =>
      visibleCols
        .filter((c) =>
          ["number", "text", "item", "percent", "date", "profit_edit"].includes(c.type),
        )
        .map((c) => c.key),
    [visibleCols],
  );

  const handleKeyDown = useCallback(
    (e, rowIdx, colKey) => {
      if (["ArrowUp", "ArrowDown", "Enter", "Tab"].includes(e.key)) {
        if (itemsRef.current[rowIdx]?._showItems) return;
      }
      const ci = editableCols.indexOf(colKey);
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (ci < editableCols.length - 1)
          inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
        else if (rowIdx === itemsRef.current.length - 1) addRow();
        else inputRefs.current[`${rowIdx + 1}-${editableCols[0]}`]?.focus();
      } else if (e.key === "ArrowRight" && ci < editableCols.length - 1) {
        e.preventDefault();
        inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
      } else if (e.key === "ArrowLeft" && ci > 0) {
        e.preventDefault();
        inputRefs.current[`${rowIdx}-${editableCols[ci - 1]}`]?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (rowIdx < itemsRef.current.length - 1)
          inputRefs.current[`${rowIdx + 1}-${colKey}`]?.focus();
        else addRow();
      } else if (e.key === "ArrowUp" && rowIdx > 0) {
        e.preventDefault();
        inputRefs.current[`${rowIdx - 1}-${colKey}`]?.focus();
      }
    },
    [editableCols],
  );

  const handleItemKeyDown = useCallback(
    (e, idx) => {
      const item = itemsRef.current[idx];
      if (item?._showItems && item._items.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          e.stopPropagation();
          setItems((prev) => {
            const n = [...prev];
            n[idx] = {
              ...n[idx],
              _itemHighlight: Math.min(
                n[idx]._itemHighlight + 1,
                n[idx]._items.length - 1,
              ),
            };
            return n;
          });
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          setItems((prev) => {
            const n = [...prev];
            n[idx] = {
              ...n[idx],
              _itemHighlight: Math.max(n[idx]._itemHighlight - 1, 0),
            };
            return n;
          });
          return;
        }
        if (
          (e.key === "Enter" || e.key === "Tab") &&
          item._itemHighlight >= 0
        ) {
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
          setItems((prev) => {
            const n = [...prev];
            n[idx] = { ...n[idx], _showItems: false, _itemHighlight: -1 };
            return n;
          });
          return;
        }
      }
      handleKeyDown(e, idx, "product_name");
    },
    [selectItem, handleKeyDown],
  );

  const setItemHighlight = useCallback((idx, hi) => {
    setItems((prev) => {
      const n = [...prev];
      if (!n[idx]) return prev;
      n[idx] = { ...n[idx], _itemHighlight: hi };
      return n;
    });
  }, []);

  const addRow = useCallback(() => {
    setItems((prev) => {
      const defaultDisc = String(form.eligible_discount_percentage || "0");
      const next = [...prev, blankItem(defaultDisc)];
      setTimeout(
        () => inputRefs.current[`${prev.length}-product_name`]?.focus(),
        60,
      );
      return next;
    });
  }, [form.eligible_discount_percentage]);

  const deleteRow = useCallback((idx) => {
    setItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length ? next : [blankItem("0")];
    });
  }, []);

  const handleReferByInput = useCallback(
    (v) => {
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
    },
    [allReferBy],
  );

  const handleReferByFocus = useCallback(() => {
    setFilteredReferBy(allReferBy);
    setShowReferByList(allReferBy.length > 0);
    setReferByHighlight(-1);
  }, [allReferBy]);

  const handleReferByKey = useCallback(
    (e) => {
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
    },
    [showReferByList, filteredReferBy, referByHighlight],
  );

  const selectReferBy = useCallback((r) => {
    setReferBySearch(r.name);
    setForm((f) => ({ ...f, refer_by: r.name }));
    setShowReferByList(false);
  }, []);

  const selectSalesBy = useCallback((s) => {
  setSalesBySearch(s.name);
  setForm((f) => ({ ...f, sales_by_id: s.id, sales_by_name: s.name }));
  setShowSalesByList(false);
}, []);

const handleSalesByInput = useCallback(
  (v) => {
    setSalesBySearch(v);
    setForm((f) => ({ ...f, sales_by_id: "", sales_by_name: "" }));
    setSalesByHighlight(-1);
    const filtered = v.trim()
      ? customers.filter((c) =>
          (c.name || "").toLowerCase().includes(v.toLowerCase()),
        )
      : customers;
    setFilteredSalesBy(filtered);
    setShowSalesByList(filtered.length > 0);
  },
  [customers],
);

const handleSalesByFocus = useCallback(
  (e) => {
    e.target.select();
    setFilteredSalesBy(customers);
    setShowSalesByList(customers.length > 0);
    setSalesByHighlight(-1);
  },
  [customers],
);

const handleSalesByKey = useCallback(
  (e) => {
    if (!showSalesByList || !filteredSalesBy.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSalesByHighlight((p) => Math.min(p + 1, filteredSalesBy.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSalesByHighlight((p) => Math.max(p - 1, -1));
    }
    if (e.key === "Enter" && salesByHighlight >= 0) {
      e.preventDefault();
      selectSalesBy(filteredSalesBy[salesByHighlight]);
    }
    if (e.key === "Escape") setShowSalesByList(false);
  },
  [showSalesByList, filteredSalesBy, salesByHighlight, selectSalesBy],
);

  const handleCustomerInput = useCallback(
    (e) => {
      const v = e.target.value;
      setForm((f) => ({ ...f, account_name: v, customer_name: v, customer_id: "", supplier_id: "" }));
      setHighlightedIdx(-1);
      if (!v.trim()) {
        setFilteredCustomers([]);
        setShowCustomerList(false);
        setForm((f) => ({
          ...f,
          whole_sale_eligible: 0,
          eligible_discount_percentage: 0,
        }));
        setItems((prev) => prev.map((item) => repriceForBill(item, false, 0)));
        return;
      } 
      const filtered = customers.filter((s) =>
        (s.name || "").toLowerCase().includes(v.toLowerCase()),
      );
      setFilteredCustomers(filtered);
      setShowCustomerList(filtered.length > 0);
    },
    [customers],
  );

  const handleCustomerFocus = useCallback(
    (e) => {
      e.target.select();
      setFilteredCustomers(customers);
      setShowCustomerList(true);
      setHighlightedIdx(-1);
    },
    [customers],
  );

  const handleCustomerKey = useCallback(
    (e) => {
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
    },
    [showCustomerList, filteredCustomers, highlightedIdx],
  );

  const selectCustomer = useCallback(async (s) => {
    const discPct = parseFloat(s.eligible_discount_percentage || 0) || 0;
    const wsBill =
      wsCompanyRef.current && Number(s.whole_sale_eligible) === 1;
    setForm((f) => ({
      ...f,
      account_name: s.name,
      customer_name: s.name,
      supplier_id: s.id,
      customer_id: s.id,
      eligible_discount_percentage: discPct,
      whole_sale_eligible: Number(s.whole_sale_eligible) === 1 ? 1 : 0,
    }));
    setShowCustomerList(false);

    setItems((prev) => prev.map((item) => repriceForBill(item, wsBill, discPct)));

    try {
      const r = await axios.get(
        `${API_BASE}/get_supplier_details.php?id=${s.id}`,
      );
      if (r.data.status === "success") {
        const d = r.data.data;
        const detailedDisc =
          parseFloat(d.eligible_discount_percentage ?? discPct) || 0;
        setForm((f) => ({
          ...f,
          customer_id: d.id || d.customer_id || s.id,
          customer_mobile: d.mobile || "",
          customer_gstin: d.gstin_number || "",
          mobile: d.mobile || "",
          gstin_number: d.gstin_number || "",
          billing_address: d.billing_address || d.billing_adress || "",
          delivery_address: d.delivery_address || d.delivery_adress || "",
          eligible_discount_percentage: detailedDisc,
        }));

        if (detailedDisc !== discPct) {
          setItems((prev) =>
            prev.map((item) =>repriceForBill(item, wsBill, detailedDisc)),
          );
        }
      }
    } catch (e) {
      console.error("Customer details error:", e);
    }
  }, []);

  const loadOrderForConversion = useCallback(
    async (orderNo, customersList) => {
      try {
        const r = await axios.get(
          `${API_BASE}/orders.php?action=get_one&order_number=${encodeURIComponent(orderNo)}`,
        );
        if (r.data.status !== "success") {
          setErrorMsg(r.data.message || "Order not found");
          return;
        }
        const { header, items: its } = r.data.data;
        if (header.status === "Converted") {
          setErrorMsg(`Order ${orderNo} is already converted to a sale.`);
          return;
        }
        const cid = parseInt(header.customer_id || 0);
        const cust =
          cid > 0
            ? (customersList || []).find((c) => parseInt(c.id) === cid)
            : null;
        if (cust) {
          await selectCustomer(cust);
        } else {
          setForm((f) => ({
            ...f,
            account_name: header.customer || "",
            customer_name: header.customer || "",
          }));
        }
        setForm((f) => ({
          ...f,
          route: header.route || f.route,
          remark: `Order: ${header.order_number}${
            header.order_remarks ? " - " + header.order_remarks : ""
          }`,
        }));
        setConvertOrderNo(header.order_number);
        setOrderToConvert({ items: its || [] });
      } catch (e) {
        setErrorMsg(e.response?.data?.message || e.message || "Failed to load order");
      }
    },
    [selectCustomer],
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (t, i) =>
          t +
          (parseFloat(i.cases) || 0) *
            (parseFloat(i.pieces) || 0) *
            (parseFloat(i.selling_price) || 0),
        0,
      ),
    [items],
  );

  const taxAmount = useMemo(
    () =>
      items.reduce((t, i) => {
        const unitP =
          (parseFloat(i.unit_price) || 0) *
          (1 - (parseFloat(i.discount) || 0) / 100);
        const qty = (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0);
        return t + (qty * unitP * (parseFloat(i.tax) || 0)) / 100;
      }, 0),
    [items],
  );

  const taxableAmount = useMemo(
    () =>
      items.reduce((t, i) => {
        const unitP =
          (parseFloat(i.unit_price) || 0) *
          (1 - (parseFloat(i.discount) || 0) / 100);
        return (
          t + unitP * (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0)
        );
      }, 0),
    [items],
  );

  // Discount: whichever box the user typed in (%, or ₹) is the source
  const discountAmt =
    form.discount_src === "pct"
      ? parseFloat((((parseFloat(form.discount) || 0) * subtotal) / 100).toFixed(2))
      : parseFloat(form.discount_amount) || 0;
  const discountPercent =
    form.discount_src === "pct"
      ? parseFloat(form.discount) || 0
      : subtotal > 0
        ? parseFloat(((discountAmt / subtotal) * 100).toFixed(2))
        : 0;

  const vehicleChargesAmt = parseFloat(form.vehicle_charges) || 0;
  const extraChargesAmt = parseFloat(form.extra_charges) || 0;
  const preRoundTotal = useMemo(
    () => subtotal - discountAmt + vehicleChargesAmt + extraChargesAmt,
    [subtotal, discountAmt, vehicleChargesAmt, extraChargesAmt],
  );
  const roundedTotal = Math.round(preRoundTotal);
  const roundoff = parseFloat((roundedTotal - preRoundTotal).toFixed(2));
  const total = preRoundTotal + roundoff;
  const hasVehicleDetails = form.vehicle_details.trim().length > 0;

  const handleUploadOldData = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsExtracting(true);
    setErrorMsg("");
    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const wb = XLSX.read(evt.target.result, { type: "binary", raw: true });

          // Find the sheet/row that contains the real header ("item name" / "product name")
          let rows = [];
          let headerRowIdx = -1;
          for (const sheetName of wb.SheetNames) {
            const allRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
              defval: "",
              header: 1,
              raw: true,
            });
            const idx = allRows.findIndex(
              (r) =>
                Array.isArray(r) &&
                r.some((c) => {
                  const t = String(c || "").trim().toLowerCase();
                  return t === "item name" || t === "product name" || t === "stock item";
                }),
            );
            if (idx !== -1) {
              rows = allRows;
              headerRowIdx = idx;
              break;
            }
          }

          if (headerRowIdx === -1 || rows.length < headerRowIdx + 2) {
            setErrorMsg("Excel file is empty or invalid! 'Item Name' column not found.");
            setIsExtracting(false);
            return;
          }

          const HEADER_ALIAS = {
            "stock item": "item name",
            invoice: "sale no",
            "sale date": "date",
            "sales price": "sale price",
            "free qty": "free",
          };
          const headers = rows[headerRowIdx].map((h) => {
            const t = String(h || "").trim().toLowerCase();
            return HEADER_ALIAS[t] || t;
          });
          const colIndex = (hdrs, ...names) => {
            for (const name of names) {
              const idx = hdrs.findIndex((h) => {
                const hn = String(h || "")
                  .toLowerCase()
                  .trim();
                const nn = String(name || "")
                  .toLowerCase()
                  .trim();
                return hn.includes(nn) || nn.includes(hn);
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
          const rateCol = headers.findIndex((h) =>
            ["rate", "unit_price", "unit price", "price"].includes(h),
          );
          const taxCol = colIndex(headers, "tax %", "tax", "tax%");
          const qtyCol = colIndex(headers, "qty", "quantity", "pcs", "pieces");
          const casesCol = headers.findIndex((h) => h === "cases" || h === "case");
          const batchCol = colIndex(headers, "batch", "batch no");
          const imeiCol = colIndex(
            headers,
            "imei",
            "imei number",
            "serial no",
            "serial number",
          );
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
          const manufacturerCol = colIndex(headers, "manufacturer", "maker");
          const genderCol = colIndex(headers, "gender");
          const ageCol = colIndex(headers, "age");
          const vehicleCol = colIndex(
            headers,
            "vehicle",
            "vehicle no",
            "vehicle number",
            "vehicle details",
          );
          const referByCol = colIndex(
            headers,
            "refer by",
            "referby",
            "doctor",
            "referred by",
          );
          const routeCol = colIndex(headers, "route", "route name");
          const billingAddrCol = colIndex(
            headers,
            "billing address",
            "billing addr",
            "bill address",
          );
          const shippingAddrCol = colIndex(
            headers,
            "shipping address",
            "delivery address",
            "ship address",
            "shipping addr",
          );
          const grouped = {};
          for (let i = headerRowIdx + 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;
            const invoiceNo =
              saleNoCol >= 0 ? String(row[saleNoCol] || "").trim() : `SAL-${i}`;
            const productName =
              itemNameCol >= 0 ? String(row[itemNameCol] || "").trim() : "";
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
              customer_name:
                customerCol >= 0
                  ? String(row[customerCol] || "Walk-in Customer")
                  : "Walk-in Customer",
              mobile: mobileCol >= 0 ? String(row[mobileCol] || "") : "",
              gstin: gstinCol >= 0 ? String(row[gstinCol] || "") : "",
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
              billing_address:
                billingAddrCol >= 0
                  ? String(row[billingAddrCol] || "").trim()
                  : "",
              shipping_address:
                shippingAddrCol >= 0
                  ? String(row[shippingAddrCol] || "").trim()
                  : "",
              refer_by:
                referByCol >= 0 ? String(row[referByCol] || "").trim() : "",
              route: routeCol >= 0 ? String(row[routeCol] || "").trim() : "",
            });
          }
          if (Object.keys(grouped).length === 0) {
            setErrorMsg("No valid products found!");
            setIsExtracting(false);
            return;
          }

          const allUnknownProducts = new Map();
          for (const [, its] of Object.entries(grouped)) {
            for (const item of its) {
              const key = normalize(item.product_name);
              if (!allUnknownProducts.has(key)) {
                const matched = allProducts.find(
                  (prod) =>
                    normalize(
                      prod.product_name || prod.item_name || prod.name,
                    ) === key,
                );
                if (!matched) allUnknownProducts.set(key, item.product_name);
              }
            }
          }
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
              if (res.data.status === "success" && res.data.id)
                createdProductMap[key] = res.data.id;
            } catch (err) {
              console.warn(
                `Could not create product "${originalName}":`,
                err.message,
              );
            }
          }
          const getProductId = (productName) => {
            const key = normalize(productName);
            const dbMatch = allProducts.find(
              (prod) =>
                normalize(prod.product_name || prod.item_name || prod.name) ===
                key,
            );
            if (dbMatch) return dbMatch.id || dbMatch.product_id;
            return createdProductMap[key] || null;
          };
          const payload = { action: "bulk_import", itemsData: [] };
          let totalItems = 0;
          for (const [invoiceNo, its] of Object.entries(grouped)) {
            const rowCustomerName = its[0]?.customer_name || "Walk-in Customer";
            const matchedCustomer = customers.find(
              (c) =>
                normalize(c.account_name || c.name || "") ===
                normalize(rowCustomerName),
            );
            const mappedItems = its
              .map((item) => {
                const productId = getProductId(item.product_name);
                if (!productId) return null;
                const discPer = parseFloat(item.discount) || 0;
                const taxPer = parseFloat(item.tax) || 0;
                const unitPrice = parseFloat(item.unit_price) || 0;
                const salePrice = parseFloat(item.sale_price) || 0;
                const schemeAmt = parseFloat(
                  ((unitPrice * discPer) / 100).toFixed(2),
                );
                const basePrice = parseFloat(
                  (unitPrice * (1 - discPer / 100)).toFixed(2),
                );
                return {
                  product_id: productId,
                  product_name: item.product_name,
                  hsn_code: item.hsn_code,
                  batch_no: item.batch_no,
                  imei: item.imei || "",
                  expiry: item.expiry,
                  unit_price: unitPrice,
                  tax: taxPer,
                  discount: discPer,
                  disc_amount: schemeAmt,
                  scheme_per: discPer,
                  scheme_amt: schemeAmt,
                  invoice_disc_amt: schemeAmt,
                  base_price: basePrice,
                  sale_price: salePrice,
                  selling_price: salePrice,
                  purchase_price: 0,
                  profit_per: 0,
                  profit_value: 0,
                  cases: item.cases,
                  pieces: item.pieces,
                  free_cases: 0,
                  free_pieces: 0,
                  uom: item.uom,
                  mrp: item.mrp,
                  mrp_on_disc: 0,
                  manufacturer: item.manufacturer || "",
                  brand_name: item.brand_name || "",
                  store_details_id: "",
                  supplier_id: matchedCustomer?.id || 0,
                  supplier_name: matchedCustomer?.name || "",
                };
              })
              .filter(Boolean);
            if (mappedItems.length === 0) continue;
            payload.itemsData.push({
              transaction_number: `OLD-SALE-${Date.now()}-${invoiceNo.replace(/[^a-zA-Z0-9]/g, "").substring(0, 10)}`,
              invoice_no: invoiceNo,
              bill_date: its[0]?._bill_date || todayStr(),
              customer_id:
                matchedCustomer?.id || matchedCustomer?.customer_id || 0,
              customer_name: rowCustomerName,
              customer_mobile: its[0]?.mobile || "",
              roundoff: 0,
              gstin_number: its[0]?.gstin || "",
              payment_mode: "Credit",
              master_data: "sales",
              place_of_supply: "In State",
              updated_by_id: currentUserId || 1,
              updated_by_name: currentUserName || "Admin",
              gender: its[0]?.gender || "",
              age: its[0]?.age || "",
              vehicle_details: its[0]?.vehicle_details || "",
              vehicle_charges: 0,
              refer_by: its[0]?.refer_by || "",
              route: its[0]?.route || "",
              billing_address: its[0]?.billing_address || "",
              shipping_address: its[0]?.shipping_address || "",
              items: mappedItems,
            });
            totalItems += its.length;
          }
          if (payload.itemsData.length === 0) {
            setErrorMsg("No valid items found to import. Check product IDs.");
            setIsExtracting(false);
            return;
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
          } else setErrorMsg(`Server Error: ${res.data.message}`);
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
        if (customerName)
          matchedCustomer = customers.find(
            (c) =>
              (c.name || "").toLowerCase().trim() ===
              customerName.toLowerCase().trim(),
          );
        const notFoundProducts = [];
        const imported = rows.map((r, rowIndex) => {
          const excelProductName = String(
            getFieldValue(
              r,
              "Item Name",
              "product_name",
              "Product Name",
              "ITEM_NAME",
              "item_name",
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
            ) ||
              form.eligible_discount_percentage ||
              "0",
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
            ...blankItem(discount),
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
            imei: String(
              getFieldValue(r, "IMEI", "imei", "IMEI Number", "Serial No") ||
                "",
            ),
            expiry: convertDateFormat(expiryRaw),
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
        setForm((f) => ({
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
        }));
        setItems((prev) => {
          const firstItemIsBlank =
            prev.length === 1 && !prev[0].product_id && !prev[0].product_name;
          return firstItemIsBlank ? imported : [...prev, ...imported];
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (notFoundProducts.length > 0)
          setNotFoundAlert({
            show: true,
            count: notFoundProducts.length,
            products: notFoundProducts,
          });
        else {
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
    const row = { "S.No": 1 };

    row["Sale No"] = "SAL-001";
    row["Date"] = todayStr();
    row["Customer"] = "John Pharma";
    row["Mobile"] = "9876543210";
    row["Gstin"] = "29ABCDE1234F1Z5";

    row["Item Name"] = "Paracetamol 500mg";

    if (saleSettings.sale_show_uom) row["UOM"] = "BOX";
    row["Manufacturer"] = "ABC Pharma Ltd";
    if (saleSettings.sale_show_hsn) row["Hsn"] = "3004";
    if (saleSettings.sale_show_batch) row["Batch"] = "B001";
    if (saleSettings.sale_show_imei) row["IMEI"] = "123456789012345";
    if (saleSettings.sale_show_expiry) row["Exp"] = "2025-12-31";
    if (saleSettings.sale_show_mrp) row["MRP"] = "150";
    if (saleSettings.sale_show_rate) row["Rate"] = "80";
    if (saleSettings.sale_show_discount) row["Disc%"] = "5";
    if (saleSettings.sale_show_discount_amount) row["Disc Amount"] = "4";
    if (saleSettings.sale_show_tax) row["Tax %"] = "5";
    if (saleSettings.sale_show_mrp_on_disc) row["AddDisc%"] = "0";
    if (saleSettings.sale_show_sale_price) row["Sale Price"] = "120";
    if (saleSettings.sale_show_cases) row["Cases"] = "1";
    if (saleSettings.sale_show_pieces) row["Qty"] = "10";

    if (saleSettings.sale_show_free_qty) {
      row["Free Cases"] = "0";
      row["Free"] = "2";
    }

    if (saleSettings.show_gender) row["Gender"] = "Male";
    if (saleSettings.show_age) row["Age"] = "35";
    if (saleSettings.show_vehicle_number) row["Vehicle"] = "AP 39 AB 1234";
    if (saleSettings.show_refer_by) row["Refer By"] = "Dr. Smith";
    if (saleSettings.show_route) row["Route"] = "Route A";
    if (saleSettings.show_billing_address)
      row["Billing Address"] = "123 Main St";
    if (saleSettings.show_shipping_address)
      row["Shipping Address"] = "456 Park Ave";

    const ws = XLSX.utils.json_to_sheet([row]);

    const colWidths = Object.keys(row).map((k) => ({
      wch: Math.max(k.length, String(row[k]).length) + 2,
    }));
    ws["!cols"] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sale");
    XLSX.writeFile(wb, "sale_sample.xlsx");

    setSuccessModal("✅ Sample file downloaded!");
    setTimeout(() => setSuccessModal(null), 1500);
  };

  const ensureNewProducts = async () => {
  const list = allProductsRef.current;
  const created = {};
  const next = [...items];
  setSaving(true);
  try {
    for (let i = 0; i < next.length; i++) {
      const it = next[i];
      if (it.product_id || !it.product_name?.trim()) continue;
      const key = normalize(it.product_name);
      let pid = created[key];
      if (!pid) {
        const m = list.find(
          (p) => normalize(p.name || p.product_name) === key,
        );
        if (m) pid = m.product_id || m.id;
      }
      if (!pid) {
        const res = await axios.post(`${API_BASE}/products.php?action=create`, {
          name: it.product_name.trim(),
          shortten_name: "",
          manufacturer: "",
          group: "",
          hsn_code: it.hsn_code || "",
          shorten_remainder: 0,
          tax: it.tax || 0,
          status: 1,
          mrp: it.mrp || "",
          sale_price: (() => {
            const b =
              (parseFloat(it.unit_price) || 0) *
              (1 + (parseFloat(it.tax) || 0) / 100);
            return b > 0 ? b.toFixed(2) : it.selling_price || "";
          })(),
        });
        if (res.data.status === "success" && res.data.id) {
          pid = res.data.id;
          created[key] = pid;
          list.push({
            id: pid,
            name: it.product_name.trim(),
            product_name: it.product_name.trim(),
            tax: it.tax || 0,
            mrp: it.mrp || 0,
            sale_price: it.selling_price || 0,
            hsn_code: it.hsn_code || "",
          });
        } else {
          throw new Error(`Failed to create product: ${it.product_name}`);
        }
      }
      next[i] = { ...it, product_id: pid, _notInDb: false };
    }
    setItems(next);
    return next;
  } catch (e) {
    setErrorMsg("❌ " + e.message);
    return null;
  } finally {
    setSaving(false);
  }
};

  const handleSubmit = async () => {
    if (!form.invoice_no || !form.invoice_date) {
      setErrorMsg("Invoice No and Date are required");
      return;
    }
    const paidNow = buildPayments(paymentRows).reduce((s, x) => s + x.amount, 0);
    if (paidNow > total + 0.01) {
      setErrorMsg(`Paid amount ₹${paidNow.toFixed(2)} is more than bill total ₹${total.toFixed(2)}`);
      return;
    }
    if (!items.some((i) => i.product_id || i.product_name?.trim())) {
      setErrorMsg("At least one item is required");
      return;
    }

    const resolved = await ensureNewProducts();
    if (!resolved) return;
    const workItems = resolved;

    const itemsWithHighSalePrice = workItems.filter((i) => {
      const sp = parseFloat(i.selling_price || 0);
      const mrp = parseFloat(i.mrp || 0);
      return i.product_id && mrp > 0 && sp > mrp;
    });
    const itemsBelowCost = workItems.filter((i) => {
      const sp = parseFloat(i.selling_price || 0);
      const bp = parseFloat(i.purchase_price || 0);
      return i.product_id && bp > 0 && sp > 0 && sp < bp;
    });
    if (itemsWithHighSalePrice.length > 0 || itemsBelowCost.length > 0) {
      setMrpWarning({ show: true, items: itemsWithHighSalePrice, costItems: itemsBelowCost });
      return;
    }
    const expiredItems = workItems.filter((i) => i.product_id && isExpired(i.expiry));
    if (expiredItems.length > 0) {
      setExpiryWarning({ show: true, expired: expiredItems });
      return;
    }
    await performSave(false, workItems);
  };

  const handlePrebill = async () => {
    if (!form.invoice_no || !form.invoice_date) {
      setErrorMsg("Invoice No and Date are required for prebill");
      return;
    }
    if (!items.some((i) => i.product_id || i.product_name?.trim())) {
      setErrorMsg("At least one item is required");
      return;
    }
    const resolved = await ensureNewProducts();
    if (!resolved) return;
    const workItems = resolved;
    await performSave(true, workItems);
  };

  const performSave = async (isPrebill = false, itemsOverride = null) => {
    setSaving(true);
    setExpiryWarning(null);
    const saleItems = itemsOverride || items;
    try {
            // new customer typed -> save in Accounts (or reuse same-name account)
      let custId = form.customer_id;
      const typedName = (form.account_name || "").trim();
      if (typedName && typedName.toLowerCase() !== "self" && !(parseInt(custId) > 0)) {
        const found = customers.find((c) => normalize(c.name) === normalize(typedName));
        if (found) {
          custId = found.id;
        } else {
          const cr = await axios.post(`${API_BASE}/accounts.php`, {
            account_name: typedName,
            mobile_number: form.customer_mobile || "",
            gstin: form.customer_gstin || "",
            status: "Active",
            other_reg_number: "",
            state: "",
            address: "",
            city: "",
            debit_amount: "0",
            credit_amount: "0",
            bank_name: "",
            acc_number: "",
            ifsc_code: "",
            routes: "",
            drug_license: "",
          });
          if (cr.data.status === "success" && cr.data.id) custId = cr.data.id;
          else throw new Error(cr.data.message || "Failed to create customer");
        }
        setForm((f) => ({ ...f, customer_id: custId, supplier_id: custId }));
      }
      const masterDataVal =
        form.payment_type === "Debit Note" ? "debit_note" : "sales";
      const payload = {
        transaction_number: form.transaction_number || "",
        master_data: masterDataVal,
        payment_type: form.payment_type,
        invoice_no: form.invoice_no,
        bill_date: form.invoice_date,
        supplier_id: custId,
        customer_id: custId,
        customer_name: form.customer_name,
        customer_mobile: form.customer_mobile,
        gstin_number: form.customer_gstin,
        place_of_supply: form.place_of_supply,
        billing_address: form.billing_address,
        delivery_address: form.delivery_address,
        route: form.route,
        ...(saleSettings.show_sales_by
          ? {
              sales_by_id: form.sales_by_id || 0,
              sales_by_name: form.sales_by_name || "",
            }
          : {}),
        refer_by: form.refer_by,
        payment_mode: paymentLabel(paymentRows),
        payments: buildPayments(paymentRows),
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
        invoice_disc_per: discountPercent,
        invoice_disc_amt: parseFloat(discountAmt.toFixed(2)) || 0,
        extra_charges: parseFloat(form.extra_charges) || 0,
        adjustment_amount: parseFloat(form.adjustment_amount) || 0,
        roundoff,
        invoice_value: parseFloat(form.invoice_value) || 0,
        paid_amount: parseFloat(total.toFixed(2)),
        items: saleItems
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
              group: i.group || "",
              hsn_code: i.hsn_code,
              batch_no: i.batch,
              imei: i.imei || "",
              strips: parseFloat(i.strips || 0),
              strip_amt: parseFloat(i.strip_amt || 0),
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
              brand_name: i.brand_name || "",
            };
          }),
      };
      const isEditingPrebill =
        editingSaleId && form.transaction_number?.startsWith("PRE-");
      let endpoint = `${API_BASE}/sale.php`;
      if (isPrebill || isEditingPrebill) endpoint = `${API_BASE}/prebill.php`;
      const res = await axios.post(endpoint, payload);
      if (res.data.status === "success") {
        try {
          localStorage.removeItem(draftKey);
        } catch {}
        const txnNumber =
          res.data.transaction_number || form.transaction_number;

        if (isPrebill) {
          setSuccessModal(saleSettings.purchase_item_mode ? "Prebill saved successfully!" : "Quotation Bill saved successfully!");
          setTimeout(() => {
            setSuccessModal(null);
            navigate("/my-prebills");
          }, 1500);
        } else {
        if (renewalInfo.state === "grace") setShowGraceNotice(true);
          setPrintModal(txnNumber);

                    if (convertQuotationNo) {
            try {
              await axios.post(`${API_BASE}/prebill.php`, {
                action: "mark_converted",
                transaction_number: convertQuotationNo,
                sale_transaction_number: txnNumber,
              });
            } catch (e) {
              console.error("mark_converted failed:", e);
            }
            setConvertQuotationNo(null);
            navigate("/sales", { replace: true });
          }

          if (convertOrderNo) {
            axios
              .post(`${API_BASE}/orders.php?action=mark_converted`, {
                order_number: convertOrderNo,
                sale_transaction_number: txnNumber,
              })
              .catch((e) => console.error("mark_converted failed:", e));
            setConvertOrderNo(null);
            setOrderToConvert(null);
            navigate("/sales", { replace: true });
          }
             axios
            .get(`${API_BASE}/get_suppliers.php`)
            .then((r) => setCustomers(Array.isArray(r.data) ? r.data : []))
            .catch(() => {});

            axios
            .get(
              saleSettings.purchase_item_mode
                ? `${API_BASE}/get_purchased_products.php`
                : `${API_BASE}/products.php?action=get`,
            )
            .then((pr) => {
              const pd = pr.data;
              let list = Array.isArray(pd) ? pd : pd?.data || [];
              if (!saleSettings.purchase_item_mode)
                list = list.filter((x) => String(x.status) !== "0");
              allProductsRef.current = list;
              setAllProducts(list);
            })
            .catch(() => {});

          axios
            .get(
              saleSettings.purchase_item_mode
                ? `${API_BASE}/get_purchased_products.php`
                : `${API_BASE}/products.php?action=get`,
            )
            .then((pr) => {
              const pd = pr.data;
              let list = Array.isArray(pd) ? pd : pd?.data || [];
              if (!saleSettings.purchase_item_mode)
                list = list.filter((x) => String(x.status) !== "0");
              allProductsRef.current = list;
              setAllProducts(list);
            })
            .catch(() => {});

          if (!editingSaleId) {
            try {
              const newInvoiceNo = await generateInvoiceNo();
              const defaultDisc = String(
                form.eligible_discount_percentage || "0",
              );
              setForm({
                ...BLANK_FORM,
                invoice_no: newInvoiceNo,
                invoice_date: todayStr(),
              });
              setItems([blankItem(defaultDisc)]);
              setPaymentRows(blankPayRows());
              setEditingSaleId(null);
              setConvertOrderNo(null);
              setOrderToConvert(null);
              setReferBySearch("");
              setSalesBySearch("");
              setErrorMsg("");
              productCacheRef.current = {};
            } catch (e) {
              console.error("Failed to generate new invoice", e);
            }
          }
        }
      } else {
        setErrorMsg(res.data.message || "Save failed");
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  const iBase = useCallback(
    () => ({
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
      colorScheme: p.isLight ? "light" : "dark",
    }),
    [p.isLight],
  );

  const iSel = useCallback(
    () => ({
      ...iBase(),
      cursor: "pointer",
      appearance: "none",
      WebkitAppearance: "none",
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2394a3b8'/%3E%3C/svg%3E")`,
      backgroundRepeat: "no-repeat",
      backgroundPosition: "right 7px center",
      paddingRight: 22,
      colorScheme: p.isLight ? "light" : "dark",
    }),
    [iBase, p.isLight],
  );

  const inputCls = `${p.inputBase} ${p.inputBg}`;
  const sumCls = `w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800 focus:border-slate-400" : "bg-[#0a0f14] border-slate-700 text-white focus:border-slate-500"}`;

  const renderCell = useCallback(
    (item, idx, col) => {
      if (col.type === "sno")
        return <div className={p.textSecondary}>{idx + 1}</div>;

      if (col.type === "item") {
        return (
          <div className="relative w-full">
            <input
              ref={(r) => {
                inputRefs.current[`${idx}-product_name`] = r;
                anchorRefs.current[idx] = r;
              }}
              type="text"
              placeholder="Type 3+ chars to search..."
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
                const q = item._itemSearch?.trim();
                if (q?.length >= 3) {
                  if (
                    productsReadyRef.current &&
                    allProductsRef.current.length > 0
                  ) {
                    const ql = q.toLowerCase();
                    const filtered = allProductsRef.current
                      .filter((prod) => {
                        const name = (
                          prod.name ||
                          prod.product_name ||
                          ""
                        ).toLowerCase();
                        const shortCode = (
                          prod.shortten_name || ""
                        ).toLowerCase();
                        const brand = (
                          prod.brand_name ||
                          prod.brand ||
                          ""
                        ).toLowerCase();
                        return (
                          name.includes(ql) ||
                          shortCode.includes(ql) ||
                          brand.includes(ql)
                        );
                      })
                      .sort((a, b) => {
                        const an = (
                          a.name ||
                          a.product_name ||
                          ""
                        ).toLowerCase();
                        const bn = (
                          b.name ||
                          b.product_name ||
                          ""
                        ).toLowerCase();
                        const as = (a.shortten_name || "").toLowerCase();
                        const bs = (b.shortten_name || "").toLowerCase();

                        const aStarts = an.startsWith(ql) || as.startsWith(ql);
                        const bStarts = bn.startsWith(ql) || bs.startsWith(ql);

                        if (aStarts && !bStarts) return -1;
                        if (!aStarts && bStarts) return 1;
                        return an.localeCompare(bn);
                      })
                      .slice(0, 60);
                    setItems((prev) => {
                      const n = [...prev];
                      if (!n[idx]) return prev;
                      n[idx] = {
                        ...n[idx],
                        _items: filtered,
                        _showItems: filtered.length > 0,
                        _itemHighlight: 0,
                        _isSearching: false,
                      };
                      return n;
                    });
                  } else {
                    searchItems(idx, q);
                  }
                }
              }}
              onBlur={() =>
                setTimeout(
                  () =>
                    setItems((prev) => {
                      const n = [...prev];
                      if (n[idx]) n[idx] = { ...n[idx], _showItems: false };
                      return n;
                    }),
                  200,
                )
              }
              className={inputCls}
            />

            {item.product_name && !item.product_id && (
              <span
                title="New product, will be saved on Submit"
                className="absolute right-1 top-1/2 -translate-y-1/2 text-xs font-bold px-1 rounded bg-orange-500 text-white"
              >
                NEW
              </span>
            )}

            <ProductDropdown
              items={item._items}
              highlight={item._itemHighlight}
              anchorRefs={anchorRefs}
              rowIdx={idx}
              onSelect={(prod) => selectItem(idx, prod)}
              onHighlightChange={(hi) => setItemHighlight(idx, hi)}
              visible={item._showItems}
              isSearching={item._isSearching}
              brandMap={brandMapRef.current}
              showBuyPrice={saleSettings.sale_show_purchase_price}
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
      if (col.type === "calc_taxable") {
        const taxable =
          (parseFloat(item.cases) || 0) *
          (parseFloat(item.pieces) || 0) *
          (parseFloat(item.unit_price) || 0) *
          (1 - (parseFloat(item.discount) || 0) / 100);
        return <div className={p.calcNeutral}>{fmtR(taxable)}</div>;
      }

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
              let v = e.target.value.replace(/[^0-9.]/g, "");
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

              if (col.type === "readonly_buy") {
        const bp = parseFloat(item.purchase_price) || 0;
        return (
          <div
            style={{
              color: p.isLight ? "#7c3aed" : "#c4b5fd",
              fontWeight: 600,
              fontSize: 13,
              textAlign: "right",
            }}
          >
            {bp > 0 ? fmtR(bp) : "—"}
          </div>
        );
      }

            if (col.type === "profit_edit") {
        const bp = parseFloat(item.purchase_price) || 0;
        const sp = parseFloat(item.selling_price) || 0;
        const shown =
          item._profitTyping !== undefined
            ? item._profitTyping
            : bp > 0 && sp > 0
              ? ((sp / bp - 1) * 100).toFixed(2)
              : "";
        return (
          <input
            ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
            type="text"
            inputMode="decimal"
            value={shown}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.\-]/g, "");
              setItems((prev) => {
                const n = [...prev];
                if (n[idx]) n[idx] = { ...n[idx], _profitTyping: v };
                return n;
              });
              const num = parseFloat(v);
              if (bp > 0 && !isNaN(num))
                updateItem(idx, "selling_price", (bp * (1 + num / 100)).toFixed(2));
            }}
            onBlur={() =>
              setItems((prev) => {
                const n = [...prev];
                if (n[idx]) n[idx] = { ...n[idx], _profitTyping: undefined };
                return n;
              })
            }
            onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
            onFocus={(e) => e.target.select()}
            className={`${inputCls} text-right`}
          />
        );
      }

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
            }}
          >
            {price > 0 ? fmtR(price) : "—"}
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

      if (col.type === "number") {
        let warnCls = "";
        if (col.key === "selling_price" && item.product_id) {
          const sp = parseFloat(item.selling_price) || 0;
          const mrp = parseFloat(item.mrp) || 0;
          const bp = parseFloat(item.purchase_price) || 0;
          if (sp > 0 && mrp > 0 && sp > mrp)
            warnCls = "!border-red-500 !text-red-500";
          else if (sp > 0 && bp > 0 && sp < bp)
            warnCls = "!border-amber-500 !text-amber-500";
        }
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
            className={`${inputCls} text-right ${warnCls}`}
          />
        );
      }
           if (col.key === "tax_amount_row") {
        const qty =
          (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
        const base =
          (parseFloat(item.unit_price) || 0) *
          (1 - (parseFloat(item.discount) || 0) / 100);
        const computed = (
          (qty * base * (parseFloat(item.tax) || 0)) /
          100
        ).toFixed(2);
        const shown =
          item._taxTyping !== undefined ? item._taxTyping : computed;
        return (
          <input
            ref={(r) => (inputRefs.current[`${idx}-tax_amount_row`] = r)}
            type="text"
            inputMode="decimal"
            value={shown}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.]/g, "");
              setItems((prev) => {
                const n = [...prev];
                if (n[idx]) n[idx] = { ...n[idx], _taxTyping: v };
                return n;
              });
              if (v !== "" && v !== ".") updateItem(idx, "tax_amount", v);
            }}
            onBlur={() =>
              setItems((prev) => {
                const n = [...prev];
                if (n[idx]) n[idx] = { ...n[idx], _taxTyping: undefined };
                return n;
              })
            }
            onKeyDown={(e) => handleKeyDown(e, idx, "tax_amount_row")}
            onFocus={(e) => e.target.select()}
            className={`${inputCls} text-right`}
          />
        );
      }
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
    },
    [
      p,
      inputCls,
      saleSettings.purchase_item_mode,
      searchItems,
      handleItemKeyDown,
      selectItem,
      setItemHighlight,
      updateItem,
      handlePercentKeyDown,
      handleKeyDown,
      deleteRow,
      saleSettings.sale_show_purchase_price,
    ],
  );

  const SectionBar = useCallback(
    ({ label, icon: Icon, right }) => {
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
    },
    [p.isLight],
  );

  const modalBg = p.isLight ? "bg-white" : "bg-[#0b1116]";
  if (renewalInfo.state === "blocked") return null;
  if (pageLoading) {
    return (
      <div
        className={`min-h-screen ${p.pageBg} flex flex-col items-center justify-center gap-6`}
      >
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes bounce { 0%,80%,100%{transform:translateY(0);opacity:0.4} 40%{transform:translateY(-10px);opacity:1} }
          @keyframes pulse-ring { 0%{transform:scale(0.8);opacity:1} 100%{transform:scale(1.4);opacity:0} }
          @keyframes progressBar { 0%{width:0%;margin-left:0} 50%{width:70%;margin-left:0} 100%{width:0%;margin-left:100%} }
        `}</style>
        <div style={{ position: "relative", width: 80, height: 80 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `3px solid ${p.isLight ? "#fed7aa" : "#9a3412"}`,
              animation: "pulse-ring 1.5s ease-out infinite",
            }}
          />
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              border: `5px solid ${p.isLight ? "#ffedd5" : "#1c0d02"}`,
              borderTop: `5px solid ${p.isLight ? "#ea580c" : "#fb923c"}`,
              animation: "spin 0.9s linear infinite",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FiShoppingCart
              size={26}
              style={{ color: p.isLight ? "#ea580c" : "#fb923c" }}
            />
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <p
            style={{
              fontSize: 17,
              fontWeight: 800,
              color: p.isLight ? "#0f172a" : "#f1f5f9",
              marginBottom: 6,
            }}
          >
            Sale Order
          </p>
          <p
            style={{
              fontSize: 13,
              color: p.isLight ? "#64748b" : "#94a3b8",
              fontWeight: 500,
            }}
          >
            {loadingStep}
          </p>
        </div>
        <div
          style={{
            width: 200,
            height: 4,
            borderRadius: 2,
            background: p.isLight ? "#e2e8f0" : "#1e293b",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              borderRadius: 2,
              background: p.isLight ? "#ea580c" : "#fb923c",
              animation: "progressBar 2s ease-in-out infinite",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: p.isLight ? "#ea580c" : "#fb923c",
                animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${p.pageBg} ${p.textPrimary}`}>
      {renewalInfo.state === "grace" && showGraceNotice && (
        <RenewalNotice
          info={renewalInfo}
          company={companyRenewal}
          closeLabel="OK, Continue"
          onClose={() => setShowGraceNotice(false)}
        />
      )}
      <style>{`
        @keyframes fadeSlideIn { from{opacity:0;transform:translateX(-6px)} to{opacity:1;transform:translateX(0)} }
        .inv-input:focus { border-color: #94a3b8 !important; box-shadow: 0 0 0 2px rgba(148,163,184,0.18) !important; }
        .inv-input:hover:not(:focus) { border-color: #94a3b8 !important; }
        select option { background: ${p.isLight ? "#ffffff" : "#0d1520"} !important; color: ${p.isLight ? "#0f172a" : "#e2e8f0"} !important; }
        select { color: ${p.isLight ? "#0f172a" : "#e2e8f0"} !important; }
      `}</style>

      <div className="p-3 flex flex-col gap-0">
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

                {convertQuotationNo && !editingSaleId && (
          <div
            className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${p.editBanner}`}
          >
            <FiAlertCircle size={13} />
            <span className="font-semibold">
              Converting Quotation #{convertQuotationNo} to Sale
            </span>
          </div>
        )}

        {convertOrderNo && !editingSaleId && (
          <div
            className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${p.editBanner}`}
          >
            <FiAlertCircle size={13} />
            <span className="font-semibold">
              Converting Order #{convertOrderNo} to Sale
            </span>
          </div>
        )}

        {editingSaleId && (
          <div
            className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${p.editBanner}`}
          >
            <FiAlertCircle size={13} />
            <span className="font-semibold">
              Editing{" "}
{form.transaction_number?.startsWith("PRE-") ? (saleSettings.purchase_item_mode ? "Prebill" : "Quotation Bill") : "Sale"}{" "}
              #{editingSaleId}
            </span>
          </div>
        )}



                {draftPrompt && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[9999] backdrop-blur-sm">
            <div className={`border-2 border-amber-500 rounded-xl p-5 w-96 shadow-2xl ${modalBg}`}>
              <h3 className={`font-bold text-base mb-1 ${p.textPrimary}`}>
                Unsaved bill found
              </h3>
              <p className={`text-xs mb-1 ${p.textSecondary}`}>
                {draftPrompt.items.filter((i) => i.product_id || i.product_name).length} item(s)
                {draftPrompt.form?.account_name ? ` · ${draftPrompt.form.account_name}` : ""}
              </p>
              <p className={`text-xs mb-4 ${p.textSecondary}`}>
                Last saved: {new Date(draftPrompt.savedAt).toLocaleString()}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={restoreDraft}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 rounded text-sm"
                >
                  Restore
                </button>
                <button
                  type="button"
                  onClick={discardDraft}
                  className={`flex-1 py-2 rounded text-sm font-medium ${p.btnSecondary}`}
                >
                  Discard
                </button>
              </div>
            </div>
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

 
        {printModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-emerald-500 rounded-xl p-6 w-80 shadow-2xl ${modalBg}`}
            >
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <FiCheck size={20} className="text-emerald-500" />
                </div>
                <div>
                  <h3 className={`font-bold text-base ${p.textPrimary}`}>
                    Bill Saved!
                  </h3>
                  <p className={`text-xs mt-0.5 ${p.textSecondary}`}>
                    Choose invoice format to print
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 mb-4">
                <button
                  onClick={() => {
                  navigate(`/reprint/${printModal}?size=a4&print=true`);
                    setPrintModal(null);
                  }}
                  className="w-full px-4 py-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FiPrinter size={15} /> A4 Invoice
                  </span>
                  <span className="text-xs opacity-80">Standard size</span>
                </button>

                <button
                  onClick={() => {
                  navigate(`/reprint/${printModal}?size=a5&print=true`);
                    setPrintModal(null);
                  }}
                  className="w-full px-4 py-3 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold text-sm transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FiFileText size={15} /> A5 Invoice
                  </span>
                  <span className="text-xs opacity-80">Half page</span>
                </button>

                <button
                  onClick={() => {
                  navigate(`/reprint/${printModal}?size=thermal&print=true`);
                    setPrintModal(null);
                  }}
                  className="w-full px-4 py-3 rounded-lg bg-violet-500 hover:bg-violet-600 text-white font-semibold text-sm transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FiZap size={15} /> Thermal
                  </span>
                  <span className="text-xs opacity-80">POS receipt</span>
                </button>
              </div>

              <button
                onClick={() => setPrintModal(null)}
                className={`w-full px-4 py-2 rounded-lg text-sm font-medium transition ${p.btnSecondary}`}
              >
                Skip — Close
              </button>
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
              <div className="flex items-start gap-4 mb-4">
                <div className="text-5xl flex-shrink-0">⚠️</div>
                <div>
                  <h3 className="text-amber-600 font-bold text-lg">
                    Price Warning
                  </h3>
                  <p className={`text-sm mt-1 ${p.textSecondary}`}>
                    Please review these items before saving.
                  </p>
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto mb-5 flex flex-col gap-3">
                {mrpWarning.items?.length > 0 && (
                  <div
                    className={`rounded p-3 ${p.isLight ? "bg-amber-50 border border-amber-200" : "bg-slate-900/50 border border-amber-700/30"}`}
                  >
                    <p className="text-xs font-bold text-red-500 mb-2">
                      Sale price is above MRP
                    </p>
                    {mrpWarning.items.map((item, idx) => (
                      <div
                        key={idx}
                        className={`text-xs mb-1 ${p.isLight ? "text-slate-700" : "text-amber-100"}`}
                      >
                        • <b>{item.product_name}</b> — Sale{" "}
                        <span className="text-red-500 font-bold">
                          ₹{parseFloat(item.selling_price).toFixed(2)}
                        </span>{" "}
                        / MRP{" "}
                        <span className="text-emerald-600 font-bold">
                          ₹{parseFloat(item.mrp).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {mrpWarning.costItems?.length > 0 && (
                  <div
                    className={`rounded p-3 ${p.isLight ? "bg-red-50 border border-red-200" : "bg-slate-900/50 border border-red-700/30"}`}
                  >
                    <p className="text-xs font-bold text-red-500 mb-2">
                      Sale price is below purchase price (loss)
                    </p>
                    {mrpWarning.costItems.map((item, idx) => (
                      <div
                        key={idx}
                        className={`text-xs mb-1 ${p.isLight ? "text-slate-700" : "text-red-100"}`}
                      >
                        • <b>{item.product_name}</b> — Sale{" "}
                        <span className="text-red-500 font-bold">
                          ₹{parseFloat(item.selling_price).toFixed(2)}
                        </span>
                        {canSeePurchase && purchaseUnlocked && (
                          <>
                            {" "}
                            / Buy{" "}
                            <span className="text-emerald-600 font-bold">
                              ₹{parseFloat(item.purchase_price).toFixed(2)}
                            </span>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setMrpWarning(null)}
                  className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnSecondary}`}
                >
                  Go Back &amp; Fix
                </button>
                <button
                  onClick={async () => {
                    setMrpWarning(null);
                    const expiredItems = items.filter(
                      (i) => i.product_id && isExpired(i.expiry),
                    );
                    if (expiredItems.length > 0) {
                      setExpiryWarning({ show: true, expired: expiredItems });
                    } else {
                      await performSave(false);
                    }
                  }}
                  disabled={saving}
                  className="flex-1 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded text-white text-sm font-semibold transition flex items-center justify-center gap-2"
                >
                  <FiCheck size={14} /> Proceed Anyway
                </button>
              </div>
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

        <div className={`rounded-xl overflow-hidden ${p.cardBg}`}>
          <div className={p.headerBg}>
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
                    {lastSaved && !editingSaleId && (
                      <span style={{ marginLeft: 8, color: "#10b981", fontWeight: 600 }}>
                        · Draft saved {lastSaved}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={async () => {
                  try {
                    localStorage.removeItem(draftKey);
                  } catch {}
                  const autoInv = await generateInvoiceNo();
                  setForm({
                    ...BLANK_FORM,
                    invoice_no: autoInv,
                    invoice_date: todayStr(),
                  });
                  setItems([blankItem("0")]);
                  setPaymentRows(blankPayRows());
                  setEditingSaleId(null);
                  setConvertOrderNo(null);
                  setOrderToConvert(null);
                  setReferBySearch("");
                  setSalesBySearch("");
                  setErrorMsg("");
                  productCacheRef.current = {};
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

            <div
              style={{
                padding: "10px 14px 8px",
                borderBottom: `1px solid ${p.isLight ? "#f1f5f9" : "#1e2d3d"}`,
              }}
            >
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
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px 10px",
                  alignItems: "start",
                }}
              >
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
                            <span
                              style={{
                                marginLeft: 6,
                                fontWeight: 600,
                                color: balColor(s.closing_balance, i === highlightedIdx),
                              }}
                            >
                              ({fmtBal(s.closing_balance)})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </HF>

                <HF
                  label="Invoice No *"
                  icon={FiHash}
                  flex={1}
                  isLight={p.isLight}
                >
                  <input
                    type="text"
                    value={form.invoice_no}
                    onChange={(e) =>
                      setForm({ ...form, invoice_no: e.target.value })
                    }
                    onFocus={(e) => e.target.select()}
                    className="inv-input"
                    style={{
                      ...iBase(),
                      fontWeight: 700,
                      letterSpacing: "0.03em",
                      background: p.isLight ? "#f1f5f9" : "#0d1117",
                      borderColor: p.isLight ? "#cbd5e1" : "#334155",
                      color: p.isLight ? "#92400e" : "#fde68a",
                    }}
                  />
                </HF>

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


                {saleSettings.show_sales_by && (
                  <HF label="Sales By" icon={FiUser} flex={1} isLight={p.isLight}>
                    <div style={{ position: "relative" }}>
                      <input
                        ref={salesByAnchorRef}
                        type="text"
                        placeholder="Search sales person…"
                        value={salesBySearch}
                        onChange={(e) => handleSalesByInput(e.target.value)}
                        onFocus={handleSalesByFocus}
                        onKeyDown={handleSalesByKey}
                        onBlur={() =>
                          setTimeout(() => {
                            setShowSalesByList(false);
                            if (!salesByIdRef.current) setSalesBySearch("");
                          }, 200)
                        }
                        className="inv-input"
                        style={{ ...iBase() }}
                      />
                      <SimpleDropdown
                        items={filteredSalesBy}
                        highlight={salesByHighlight}
                        anchorRef={salesByAnchorRef}
                        onSelect={selectSalesBy}
                        onHighlightChange={setSalesByHighlight}
                        visible={showSalesByList && filteredSalesBy.length > 0}
                        labelKey="name"
                      />
                    </div>
                  </HF>
                )}
              </div>
            </div>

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
                    { label: "Mobile", key: "customer_mobile", icon: FiPhone },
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
                  <FiPlus size={12} /> Add Row
                </button>
                <label className="cursor-pointer flex items-center gap-1 px-3 py-1 rounded text-xs text-white bg-red-600 hover:bg-red-700 transition">
                  <FiUploadCloud size={12} /> Upload Data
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
                  <FiFileText size={12} /> Sample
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
                  {items.map((item, idx) => (
                    <TableRow
                      key={item._id}
                      item={item}
                      idx={idx}
                      visibleCols={visibleCols}
                      renderCell={renderCell}
                      rowBorder={p.rowBorder}
                      rowHover={p.rowHover}
                      textPrimary={p.textPrimary}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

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

              <div className={`flex-1 min-w-[190px] pr-2.5 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Discount (% / ₹)
                </p>
                <div className="flex gap-1.5">
                  <NumInput
                    placeholder="%"
                    value={discountPercent}
                    onValueChange={(pct) =>
                      setForm((f) => ({ ...f, discount: pct, discount_src: "pct" }))
                    }
                    className={sumCls}
                  />
                  <NumInput
                    placeholder="₹"
                    value={discountAmt}
                    onValueChange={(amt) =>
                      setForm((f) => ({ ...f, discount_amount: amt, discount_src: "amt" }))
                    }
                    className={sumCls}
                  />
                </div>
              </div>

              <div className={`flex-1 min-w-[120px] pr-2.5 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Additional Charges
                </p>
                <NumInput
                  placeholder="0"
                  value={form.extra_charges}
                  onValueChange={(v) => setForm((f) => ({ ...f, extra_charges: v }))}
                  className={sumCls}
                />
              </div>
                 
              <div className={`flex-1 min-w-[80px] pr-2.5 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>Roundoff</p>
                <p
                  className={`text-base font-semibold ${roundoff > 0 ? p.roundoffPos : roundoff < 0 ? p.roundoffNeg : p.roundoffZero}`}
                >
                  {roundoff > 0 ? "+" : ""}
                  {roundoff.toFixed(2)}
                </p>
              </div>

              <div className="flex flex-col items-stretch min-w-[200px]">
                <p className={`text-xs mb-1 ${p.toPayLabel}`}>
                  To Pay:{" "}
                  <span className={`text-lg font-bold ml-1 ${p.toPayAmount}`}>
                    {fmtR(total)}
                  </span>
                </p>

              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200/20">
              <p className={`text-xs mb-1.5 font-semibold ${p.textSecondary}`}>Payment</p>
              <PaymentSplit total={total} rows={paymentRows} setRows={setPaymentRows} modes={billTypes} isLight={p.isLight} />
            </div>
                        <div className="mt-3 flex justify-end gap-2">
              {(editingSaleId || convertQuotationNo) && (
                <button
                  onClick={() => {
                    if (convertQuotationNo || form.transaction_number?.startsWith("PRE-"))
                      navigate("/my-prebills");
                    else navigate("/my-sales");
                  }}
                  className={`px-5 py-2 rounded text-sm transition ${p.btnSecondary}`}
                >
                  Cancel
                </button>
              )}
              {!editingSaleId && !convertQuotationNo && saleSettings.show_prebill && (
                <button
                  onClick={handlePrebill}
                  disabled={saving}
                  className={`px-6 py-2 rounded text-sm font-semibold transition disabled:opacity-60 flex items-center justify-center gap-1 ${p.btnPrebill}`}
                >
                  <FiSave size={13} />
                  {saving ? "Saving..." : saleSettings.purchase_item_mode ? "Prebill" : "Quotation"}
                </button>
              )}
              <button
                onClick={handleSubmit}
                disabled={saving}
                className={`px-8 py-2 rounded text-sm font-semibold transition disabled:opacity-60 ${p.btnPrimary}`}
              >
                {saving
                  ? "Saving..."
                  : editingSaleId
                    ? form.transaction_number?.startsWith("PRE-")
                      ? (saleSettings.purchase_item_mode ? "Update Prebill" : "Update Quotation Bill")
                      : "Update Sale"
                    : "Submit Bill"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}