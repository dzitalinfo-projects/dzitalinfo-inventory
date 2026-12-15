import React, { useState, useEffect, useRef } from "react";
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
  FiShoppingBag,
  FiDownload,
  FiFileText,
  FiUploadCloud,
  FiLoader,
} from "react-icons/fi";
import { BsBoxSeam } from "react-icons/bs";
import { useTheme } from "../context/ThemeContext";

// --- HELPERS ---
const fmtR = (v) => `₹${Number(v || 0).toFixed(2)}`;
const todayStr = () => new Date().toISOString().slice(0, 10);
const safeStr = (val) =>
  val != null && val !== "" ? String(parseFloat(val)) : "";

const hideSpinnersStyle = document.createElement("style");
hideSpinnersStyle.innerHTML = `
  input[type="number"]::-webkit-outer-spin-button,
  input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  input[type="number"] { -moz-appearance: textfield; }
`;
if (typeof document !== "") document.head.appendChild(hideSpinnersStyle);

// ✅ VALIDATION HELPER - Expiry date is OPTIONAL
const validateItems = (items) => {
  const errors = [];
  items.forEach((item, idx) => {
    if (!item.product_name && !item._itemSearch) return;
    if (!item.product_id || item.product_id === "" || item.product_id === 0) {
      errors.push({
        row: idx + 1,
        product_name: item.product_name || item._itemSearch || "Unknown",
        reason: `"${item.product_name || item._itemSearch}" is not found in database.`,
      });
    }
  });
  return errors;
};

// ✅ FIXED: Convert dates to YYYY-MM-DD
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
    const month = mdy[1].padStart(2, "0");
    const day = mdy[2].padStart(2, "0");
    const year = mdy[3];
    return `${year}-${month}-${day}`;
  }

  return "";
};

// ── THEME PALETTE HELPER ─────────────────────────────────────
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
      : "bg-[#0a0f14] border-slate-700 text-white focus:border-blue-500",
    inputBase: "w-full px-2 py-1 border rounded text-sm focus:outline-none",
    headerInputBg: isLight
      ? "bg-slate-50 border-slate-300 text-slate-800 focus:border-sky-500 placeholder:text-slate-400"
      : "bg-[#0a0f14] border-slate-700 text-white focus:border-blue-500",
    textPrimary: isLight ? "text-slate-800" : "text-white",
    textSecondary: isLight ? "text-slate-500" : "text-slate-400",
    textMuted: isLight ? "text-slate-400" : "text-slate-400",
    labelText: isLight
      ? "text-xs text-slate-500 block mb-1"
      : "text-xs text-slate-400 block mb-1",
    divider: isLight
      ? "border-r border-slate-200"
      : "border-r border-slate-700",
    dropdownBg: isLight
      ? "bg-white border border-sky-200 shadow-lg"
      : "bg-[#0b1116] border border-blue-600/50 shadow-lg",
    dropdownItem: isLight
      ? "text-slate-700 hover:bg-sky-50"
      : "text-slate-300 hover:bg-slate-700",
    dropdownActive: isLight
      ? "bg-sky-600 text-white"
      : "bg-blue-600 text-white",
    btnPrimary: isLight
      ? "bg-sky-600 hover:bg-sky-700 text-white"
      : "bg-blue-600 hover:bg-blue-700 text-white",
    btnSecondary: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    btnAdd: isLight
      ? "bg-sky-500 hover:bg-sky-600 text-white"
      : "bg-blue-600 hover:bg-blue-700 text-white",
    btnImport: isLight
      ? "bg-orange-500 hover:bg-orange-600 text-white"
      : "bg-orange-600 hover:bg-orange-700 text-white",
    btnSample: isLight
      ? "bg-cyan-500 hover:bg-cyan-600 text-white"
      : "bg-cyan-600 hover:bg-cyan-700 text-white",
    btnPdf: isLight
      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
      : "bg-emerald-700 hover:bg-emerald-800 text-white",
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
    sectionIcon: isLight ? "text-sky-500" : "text-blue-400",
    thText: isLight ? "text-slate-500" : "text-slate-400",
    toPayLabel: isLight ? "text-slate-500" : "text-slate-400",
    toPayAmount: isLight ? "text-sky-600" : "text-red-400",
  };
}

function ProductDropdown({ items, highlight, anchorRef, onSelect, visible }) {
  const { isLight } = usePalette();
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (!visible || !anchorRef?.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX,
      width: Math.max(rect.width, 280),
    });
  }, [visible, items, anchorRef]);

  if (!visible || !items.length) return null;

  return ReactDOM.createPortal(
    <div
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: isLight ? "#fff" : "#0b1116",
        border: `1px solid ${isLight ? "#bae6fd" : "rgba(59,130,246,0.5)"}`,
        borderRadius: 6,
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        maxHeight: 260,
        overflowY: "auto",
      }}
    >
      {items.map((prod, i) => (
        <div
          key={prod.id || i}
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(prod);
          }}
          style={{
            padding: "7px 10px",
            cursor: "pointer",
            background:
              i === highlight
                ? isLight
                  ? "#0284c7"
                  : "#2563eb"
                : "transparent",
            borderBottom: `1px solid ${isLight ? "#f0f9ff" : "rgba(255,255,255,0.05)"}`,
          }}
        >
          <div
            style={{
              color: i === highlight ? "#fff" : isLight ? "#1e293b" : "#fff",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {prod.name || prod.item_name || prod.product_name}
          </div>
          <div
            style={{
              color: i === highlight ? "#e0f2fe" : "#94a3b8",
              fontSize: 11,
              display: "flex",
              gap: 10,
              marginTop: 2,
            }}
          >
            {prod.manufacturer && <span>{prod.manufacturer}</span>}
            {prod.hsn_code && <span>HSN: {prod.hsn_code}</span>}
            {prod.tax != null && prod.tax !== "" && (
              <span>Tax: {prod.tax}%</span>
            )}
            {prod.mrp != null && prod.mrp !== "" && prod.mrp != 0 && (
              <span
                style={{
                  color: i === highlight ? "#bbf7d0" : "#10b981",
                  fontWeight: 600,
                }}
              >
                MRP: ₹{prod.mrp}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>,
    document.body,
  );
}

function ManufacturerDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
}) {
  const { isLight } = usePalette();
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (!visible || !anchorRef?.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX,
      width: Math.max(rect.width, 200),
    });
  }, [visible, items, anchorRef]);

  if (!visible || !items.length) return null;

  return ReactDOM.createPortal(
    <div
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: isLight ? "#fff" : "#0b1116",
        border: `1px solid ${isLight ? "#bae6fd" : "rgba(59,130,246,0.5)"}`,
        borderRadius: 6,
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        maxHeight: 260,
        overflowY: "auto",
      }}
    >
      {items.map((mfr, i) => (
        <div
          key={mfr.id || i}
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(mfr);
          }}
          style={{
            padding: "8px 12px",
            cursor: "pointer",
            background:
              i === highlight
                ? isLight
                  ? "#0284c7"
                  : "#2563eb"
                : "transparent",
            borderBottom: `1px solid ${isLight ? "#f0f9ff" : "rgba(255,255,255,0.05)"}`,
            color: i === highlight ? "#fff" : isLight ? "#334155" : "#e2e8f0",
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          {mfr.name}
        </div>
      ))}
    </div>,
    document.body,
  );
}

const blankItem = () => ({
  _id: Date.now() + Math.random(),
  product_id: "",
  product_name: "",
  group: "",
  brand_id: "",
  brand_name: "",
  item_barcode: "",
  batch: "",
  expiry: "",
  hsn_code: "",
  uom: "",
  unit_price: "",
  discount: "0",
  disc_amount: "0",
  tax: "0",
  purchase_price: "",
  profit: "",
  selling_price: "",
  mrp: "",
  cases: "1",
  pieces: "1",
  free_cases: "0",
  free_pieces: "0",
  offer_on: "0",
  offer_to: "0",
  offer_eligible: "0",
  _itemSearch: "",
  _items: [],
  _showItems: false,
  _itemHighlight: -1,
  manufacturer_id: "",
  _mfrSearch: "",
  _mfrItems: [],
  _showMfr: false,
  _mfrHighlight: -1,
  _excelUom: "",
  _excelHsn: "",
  _excelExpiry: "",
  _isExcelData: false,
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
  { key: "expiry", label: "Expiry", w: 110, type: "date", align: "center" },
  {
    key: "brand_name",
    label: "Manufacturer",
    w: 140,
    type: "manufacturer",
    align: "left",
  },
  { key: "mrp", label: "MRP", w: 85, type: "number", align: "right" },
  { key: "unit_price", label: "Rate", w: 80, type: "number", align: "right" },
  { key: "discount", label: "Disc%", w: 65, type: "percent", align: "right" },
  {
    key: "disc_amount",
    label: "Disc₹",
    w: 80,
    type: "number",
    align: "right",
  },
  {
    key: "unit_price_disp",
    label: "Unit Price",
    w: 90,
    type: "calc_unit",
    align: "right",
  },
  { key: "tax", label: "Tax%", w: 65, type: "percent", align: "right" },
  {
    key: "purchase_price",
    label: "Buy Price",
    w: 90,
    type: "number",
    align: "right",
  },
  {
    key: "margin",
    label: "Margin",
    w: 85,
    type: "calc_margin",
    align: "right",
  },
  { key: "profit", label: "Profit%", w: 70, type: "percent", align: "right" },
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

// ✅ Dynamic editableCols based on VISIBLE columns only

export default function Purchase() {
  const navigate = useNavigate();
  const p = usePalette();
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const oldDataInputRef = useRef(null);
  const [suppliers, setSuppliers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allManufacturers, setAllManufacturers] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [successModal, setSuccessModal] = useState(null);
  const [mrpWarning, setMrpWarning] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notFoundAlert, setNotFoundAlert] = useState(null);
  const [searchParams] = useSearchParams();
  const transactionNumber = searchParams.get("transaction_number");
  const [extractionType, setExtractionType] = useState("");
  const [hasDismissedPriceAlert, setHasDismissedPriceAlert] = useState(false);
  const [purchaseSettings, setPurchaseSettings] = useState({
    show_place_of_supply: true,
    show_uom: true,
    show_hsn: true,
    show_batch: true,
    show_expiry: true,
    show_mrp: true,
    show_manufacturer: true,
    show_discount: true,
    show_discount_amount: true,
    show_sale_price: true,
    show_profit: true,
    show_tax: true,
  });
  const supplierAnchorRef = useRef(null);
  const supplierDropdownRef = useRef(null);

  const parseSettings = (c) => ({
    show_place_of_supply:
      c.show_place_of_supply !== "0" && c.show_place_of_supply !== 0,
    show_uom: c.show_uom !== "0" && c.show_uom !== 0,
    show_hsn: c.show_hsn !== "0" && c.show_hsn !== 0,
    show_batch: c.show_batch !== "0" && c.show_batch !== 0,
    show_expiry: c.show_expiry !== "0" && c.show_expiry !== 0,
    show_mrp: c.show_mrp !== "0" && c.show_mrp !== 0,
    show_manufacturer: c.show_manufacturer !== "0" && c.show_manufacturer !== 0,
    show_discount: c.show_discount !== "0" && c.show_discount !== 0,
    show_discount_amount:
      c.show_discount_amount !== "0" && c.show_discount_amount !== 0,
    show_sale_price: c.show_sale_price !== "0" && c.show_sale_price !== 0,
    show_profit: c.show_profit !== "0" && c.show_profit !== 0,
    show_tax: c.show_tax !== "0" && c.show_tax !== 0,
  });
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        supplierAnchorRef.current &&
        !supplierAnchorRef.current.contains(e.target) &&
        !(
          supplierDropdownRef.current &&
          supplierDropdownRef.current.contains(e.target)
        )
      ) {
        setShowSupplierList(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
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
    supplier_id: "",
    account_name: "",
    payment_type: "Purchase",
    place_of_supply: "In State",
    mobile: "",
    gstin_number: "",
    billing_address: "",
    delivery_address: "",
    discount: 0,
    discount_amount: 0,
    extra_charges: 0,
    adjustment_amount: 0,
    invoice_value: 0,
    bill_type: "Cash",
    remark: "",
    customer_id: "",
    items: [blankItem()],
  };

  const [form, setForm] = useState(BLANK_FORM);

  const mapItem = (i) => {
    const excelProduct = i.product_name || i["Item Name"] || "";
    const existingProductId = i.product_id || i.item_id || "";

    const matchedProduct = existingProductId
      ? allProducts.find(
          (p) => String(p.product_id || p.id) === String(existingProductId),
        )
      : allProducts.find(
          (p) =>
            (p.product_name &&
              p.product_name.toLowerCase().trim() ===
                excelProduct.toLowerCase().trim()) ||
            (p.item_name &&
              p.item_name.toLowerCase().trim() ===
                excelProduct.toLowerCase().trim()) ||
            (p.name &&
              p.name.toLowerCase().trim() ===
                excelProduct.toLowerCase().trim()),
        ) ||
        allProducts.find(
          (p) =>
            (p.product_name &&
              p.product_name
                .toLowerCase()
                .includes(excelProduct.toLowerCase())) ||
            (p.item_name &&
              p.item_name.toLowerCase().includes(excelProduct.toLowerCase())) ||
            (p.name &&
              p.name.toLowerCase().includes(excelProduct.toLowerCase())),
        );

    const productId =
      existingProductId ||
      matchedProduct?.product_id ||
      matchedProduct?.id ||
      "";
    const hsn = matchedProduct?.hsn_code || i.hsn_code || i["Hsn"] || "";
    const uom = matchedProduct?.uom || i.uom || i["UOM"] || "";

    const mfrName = i.brand_name || i.manufacturer || i["Manufacturer"] || "";
    const matchedMfr = allManufacturers.find(
      (m) =>
        (m.name && m.name.toLowerCase() === mfrName.toLowerCase()) ||
        (m.manufacturer &&
          m.manufacturer.toLowerCase() === mfrName.toLowerCase()),
    );

    const mfrId = matchedMfr?.id || matchedMfr?.manufacturer_id || "";

    const expiryRaw = i.expiry || i["Exp"] || i.exp_date || "";
    const expiryFormatted = convertDateFormat(expiryRaw);

    const rateRaw = parseFloat(i.unit_price || i["Rate"] || i.rate || 0);
    const discPer = parseFloat(
      i.discount ||
        i["Disc%"] ||
        i.invoice_disc_per ||
        i.scheme_per ||
        i.item_disc_per ||
        // ← ADD THIS
        0,
    );
    const taxPer = parseFloat(i.tax || i["Tax %"] || 0);
    const mrpRaw = parseFloat(i.mrp || i["MRP"] || 0);
    const salePriceRaw = parseFloat(
      i.sale_price || // DB field name (store_details)
        i.selling_price ||
        i["Sale Price"] ||
        i["Selling Price"] ||
        0,
    );
    const buyPriceRaw = parseFloat(i.purchase_price || i["Buy Price"] || 0);

    let rate = rateRaw;
    let buyPrice = buyPriceRaw;
    let salePrice = salePriceRaw;

    if (rate <= 0 && buyPrice > 0) {
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((buyPrice / divisor).toFixed(2)) : 0;
    }

    if (rate <= 0 && salePrice > 0) {
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((salePrice / divisor).toFixed(2)) : 0;
    }

    if (rate <= 0 && mrpRaw > 0) {
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((mrpRaw / divisor).toFixed(2)) : 0;
    }

    const basePrice = rate * (1 - discPer / 100);
    const computedBuyPrice = parseFloat(
      (basePrice * (1 + taxPer / 100)).toFixed(2),
    );

    buyPrice = buyPriceRaw > 0 ? buyPriceRaw : computedBuyPrice;

    let calculatedProfit = 0;
    if (salePrice > 0 && buyPrice > 0) {
      calculatedProfit = parseFloat(
        ((salePrice / buyPrice - 1) * 100).toFixed(2),
      );
    }

    if (salePrice <= 0) salePrice = buyPrice;

    return {
      _id: Date.now() + Math.random(),
      product_id: productId,
      product_name: excelProduct,
      brand_id: mfrId,
      brand_name: mfrName,
      batch: i.batch || i["Batch"] || "",
      expiry: expiryFormatted,
      hsn_code: hsn,
      uom: uom,
      unit_price: safeStr(rate),
      discount: safeStr(discPer),
      disc_amount: safeStr(
        parseFloat(i.invoice_disc_amt || i.scheme_amt || 0) > 0
          ? parseFloat(i.invoice_disc_amt || i.scheme_amt || 0)
          : parseFloat(((rate * discPer) / 100).toFixed(2)),
      ),
      tax: safeStr(taxPer),
      purchase_price: safeStr(buyPrice),
      profit: calculatedProfit,
      selling_price: safeStr(salePrice),
      mrp: safeStr(mrpRaw),
      cases: safeStr(i.cases || i["Cases"] || 1),
      pieces: safeStr(i.pieces || i["Pcs"] || i["Qty"] || i["Pieces"] || 1),
      free_cases: safeStr(i.free_cases || i["Free Cases"] || 0),
      free_pieces: safeStr(i.free_pieces || i["Free Pieces"] || 0),
      _itemSearch: excelProduct,
      _items: matchedProduct ? [matchedProduct] : [],
      _showItems: false,
      _itemHighlight: -1,
      manufacturer_id: mfrId,
      _mfrSearch: mfrName,
      _mfrItems: matchedMfr ? [matchedMfr] : [],
      _showMfr: false,
      _mfrHighlight: -1,
      _excelUom: uom,
      _excelHsn: hsn,
      _excelExpiry: expiryFormatted,
      _isExcelData: true,
      _notInDb: !productId,
      group: i.group || "",
    };
  };
  useEffect(() => {
    const handler = async () => {
      const res = await axios.get(`${API_BASE}/company.php`);
      const c = res.data?.data?.[0];
      if (c) setPurchaseSettings(parseSettings(c));
    };
    window.addEventListener("companyTypeChanged", handler);
    return () => window.removeEventListener("companyTypeChanged", handler);
  }, []);
  useEffect(() => {
    const init = async () => {
      try {
        const [sr, br, pr, mr, companyRes] = await Promise.all([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
          axios.get(`${API_BASE}/products.php?action=get`),
          axios.get(`${API_BASE}/manufacture.php?action=get`),
          axios.get(`${API_BASE}/company.php`),
        ]);
        const companyData = companyRes.data?.data?.[0];
        if (companyData) setPurchaseSettings(parseSettings(companyData));
        setSuppliers(sr.data);
        setBillTypes(br.data.map((i) => i.name));
        setAllProducts(
          pr.data?.data || (Array.isArray(pr.data) ? pr.data : []),
        );
        setAllManufacturers(
          mr.data?.data || (Array.isArray(mr.data) ? mr.data : []),
        );
        if (transactionNumber) loadByTxn(transactionNumber);
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, [transactionNumber]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setExtractionType("photo");
    setIsExtracting(true);
    setErrorMsg("");

    try {
      const reader = new FileReader();
      const base64Promise = new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64Image = await base64Promise;

      const res = await axios.post(`${API_BASE}/extract_purchase_photo.php`, {
        image_base64: base64Image,
      });

      if (res.data.status === "success" && res.data.items) {
        const extractedRows = res.data.items.map((item, index) => {
          const baseMapped = mapItem(item);
          return {
            ...baseMapped,
            _id: `photo-${Date.now()}-${index}`,
            product_name: item.product_name,
            _itemSearch: item.product_name,
            pieces: item.pieces || "1",
            free_pieces: item.free_pieces || "0",
            unit_price: item.unit_price || "0",
            mrp: item.mrp || "0",
            hsn_code: item.hsn_code || "",
            batch: item.batch || "",
            expiry: item.expiry || "",
            uom: item.uom || "",
            tax: item.tax || "5",
            product_id: baseMapped.product_id || item.product_id || "1",
            _notInDb: !(baseMapped.product_id || item.product_id),
          };
        });

        setForm((prev) => ({
          ...prev,
          invoice_no: res.data.header?.invoice_no || prev.invoice_no,
          invoice_date: res.data.header?.invoice_date || prev.invoice_date,
          items: extractedRows.length ? extractedRows : [blankItem()],
        }));

        setSuccessModal(`✅ Photo parsed: ${extractedRows.length} items!`);
        setTimeout(() => setSuccessModal(null), 1500);
      } else {
        setErrorMsg(res.data.message || "No items found in Photo.");
      }
    } catch (err) {
      console.error("Photo error:", err);
      setErrorMsg(
        "Photo Error: " + (err.response?.data?.message || err.message),
      );
    } finally {
      setIsExtracting(false);
      if (e.target) e.target.value = null;
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setHasDismissedPriceAlert(false);
    setExtractionType("pdf");
    setIsExtracting(true);
    setErrorMsg("");

    try {
      if (!window.pdfjsLib) {
        const s1 = document.createElement("script");
        s1.src =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
        document.head.appendChild(s1);
        await new Promise((resolve) => (s1.onload = resolve));
      }
      if (!window.Tesseract) {
        const s2 = document.createElement("script");
        s2.src = "https://unpkg.com/tesseract.js@v4.0.1/dist/tesseract.min.js";
        document.head.appendChild(s2);
        await new Promise((resolve) => (s2.onload = resolve));
      }

      const pdfjsLib = window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const page = await pdf.getPage(1);
      const viewport = page.getViewport({ scale: 2.0 });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport: viewport }).promise;
      const imageData = canvas.toDataURL("image/png");

      const {
        data: { text },
      } = await window.Tesseract.recognize(imageData, "eng");

      const res = await axios.post(`${API_BASE}/extract_purchase_pdf.php`, {
        raw_text: text,
      });

      if (res.data.status === "success" && res.data.items) {
        const extractedRows = res.data.items.map((item, index) => {
          const baseMapped = mapItem(item);
          return {
            ...baseMapped,
            _id: `pdf-${Date.now()}-${index}`,
            product_name: item.product_name,
            _itemSearch: item.product_name,
            pieces: item.pieces || "0",
            unit_price: item.unit_price || "0",
            mrp: item.mrp || "0",
            uom: item.uom || "",
            batch: item.batch || "",
            expiry: item.expiry || "",
            product_id: baseMapped.product_id || item.product_id || "",
            hsn_code: item.hsn_code || "",
          };
        });

        setForm((prev) => ({
          ...prev,
          invoice_no: res.data.header?.invoice_no || prev.invoice_no,
          invoice_date: res.data.header?.invoice_date || prev.invoice_date,
          items: extractedRows.length ? extractedRows : [blankItem()],
        }));

        setSuccessModal(`✅ Extracted ${extractedRows.length} items!`);
        setTimeout(() => setSuccessModal(null), 1500);
      } else {
        setErrorMsg(res.data.message || "No items found in PDF.");
      }
    } catch (err) {
      console.error("Extraction error:", err);
      setErrorMsg("Error: " + err.message);
    } finally {
      setIsExtracting(false);
      if (e.target) e.target.value = null;
    }
  };

  const loadByTxn = async (txn) => {
    try {
      const res = await axios.get(
        `${API_BASE}/purchase.php?transaction_number=${encodeURIComponent(txn)}`,
      );
      if (res.data.status === "success" && res.data.data) {
        const header = res.data.data.header || {};
        const items = (res.data.data.items || []).map(mapItem);
        const derivedPaymentType =
          header.payment_type && header.payment_type !== ""
            ? header.payment_type
            : header.master_data === "credit_note"
              ? "Credit Note"
              : "Purchase";
        setForm({
          ...BLANK_FORM,
          transaction_number: header.transaction_number || txn,
          invoice_no: header.invoice_no || "",
          invoice_date: header.invoice_date || todayStr(),
          supplier_id: header.customer_id || "",
          customer_id: header.customer_id || "",
          account_name: header.customer_name || "",
          place_of_supply: header.place_of_supply || "",
          mobile: header.customer_mobile || "",
          gstin_number: header.gstin_number || "",
          billing_address: header.billing_adress || "",
          delivery_address: header.delivery_adress || "",
          discount: parseFloat(header.invoice_disc_per) || 0,
          discount_amount: parseFloat(header.invoice_disc_amt) || 0,
          extra_charges: parseFloat(header.invoice_additional_charges) || 0,
          adjustment_amount: parseFloat(header.adjust_amount) || 0,
          invoice_value: parseFloat(header.invoice_value) || 0,
          bill_type: (header.payment_mode || "").toString().trim(),
          remark: header.remark || "",
          payment_type: derivedPaymentType,
          items: items.length ? items : [blankItem()],
        });
        setEditingPurchaseId(header.id || null);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      console.error("loadByTxn error:", e);
    }
  };

  const updateItem = (idx, field, value) => {
    setForm((f) => {
      const items = [...f.items];
      // ── For percent fields, store raw string while typing so "10." isn't
      //    truncated to 10 mid-entry. Calculations use parseFloat which handles this.
      const it = { ...items[idx], [field]: value };
      if (!purchaseSettings.show_tax) it.tax = "0";
      const rate = parseFloat(it.unit_price) || 0;
      const discPer = parseFloat(it.discount) || 0;
      const taxPer = parseFloat(it.tax) || 0;
      const profitPer = parseFloat(it.profit) || 0;

      // Only recalculate derived fields — don't coerce the typed field itself
      if (field === "mrp") {
        // ✅ Auto-fill selling_price with MRP value
        const mrpVal = parseFloat(value) || 0;
        if (mrpVal > 0) {
          it.selling_price = String(mrpVal);
          // Also recalc profit% if purchase_price exists
          const buyPrice = parseFloat(it.purchase_price) || 0;
          if (buyPrice > 0) {
            it.profit = parseFloat(((mrpVal / buyPrice - 1) * 100).toFixed(2));
          }
        }
      } else if (field === "unit_price") {
        const newBase = parseFloat(value) * (1 - discPer / 100);
        const newBuy = newBase * (1 + taxPer / 100);
        it.purchase_price = parseFloat(newBuy.toFixed(2));
        // ✅ Don't touch selling_price, just recalc profit%
        const existingSalePrice = parseFloat(it.selling_price) || 0;
        if (newBuy > 0 && existingSalePrice > 0) {
          it.profit = parseFloat(
            ((existingSalePrice / newBuy - 1) * 100).toFixed(2),
          );
        }
      } else if (field === "discount") {
        const d = parseFloat(value) || 0;
        const newBase = rate * (1 - d / 100);
        const newBuy = newBase * (1 + taxPer / 100);
        it.purchase_price = parseFloat(newBuy.toFixed(2));
        // ✅ Don't touch selling_price, just recalc profit%
        const existingSalePrice = parseFloat(it.selling_price) || 0;
        if (newBuy > 0 && existingSalePrice > 0) {
          it.profit = parseFloat(
            ((existingSalePrice / newBuy - 1) * 100).toFixed(2),
          );
        }
      } else if (field === "tax") {
        const t = parseFloat(value) || 0;
        const newBase = rate * (1 - discPer / 100);
        const newBuy = newBase * (1 + t / 100);
        it.purchase_price = parseFloat(newBuy.toFixed(2));
        // ✅ Don't touch selling_price, just recalc profit%
        const existingSalePrice = parseFloat(it.selling_price) || 0;
        if (newBuy > 0 && existingSalePrice > 0) {
          it.profit = parseFloat(
            ((existingSalePrice / newBuy - 1) * 100).toFixed(2),
          );
        }
      } else if (field === "purchase_price") {
        const newBuy = parseFloat(value) || 0;
        const base = newBuy / (1 + taxPer / 100);
        const calcRate = base / (1 - discPer / 100);
        it.unit_price = parseFloat(calcRate.toFixed(2));
        it.purchase_price = parseFloat(newBuy.toFixed(2));
        // ✅ Don't touch selling_price, just recalc profit%
        const existingSalePrice = parseFloat(it.selling_price) || 0;
        if (newBuy > 0 && existingSalePrice > 0) {
          it.profit = parseFloat(
            ((existingSalePrice / newBuy - 1) * 100).toFixed(2),
          );
        }
      } else if (field === "profit") {
        const newBase = rate * (1 - discPer / 100);
        const newBuy = newBase * (1 + taxPer / 100);
        // ✅ Profit% change DOES update sale price
        it.selling_price = parseFloat(
          (newBuy * (1 + (parseFloat(value) || 0) / 100)).toFixed(2),
        );
      } else if (field === "selling_price") {
        const newBase = rate * (1 - discPer / 100);
        const newBuy = newBase * (1 + taxPer / 100);
        if (newBuy > 0) {
          it.profit = parseFloat(
            ((parseFloat(value) / newBuy - 1) * 100).toFixed(2),
          );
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
      const step = e.shiftKey ? 1 : 0.5;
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
        const name = (
          p.name ||
          p.item_name ||
          p.product_name ||
          ""
        ).toLowerCase();
        const hsn = (p.hsn_code || "").toLowerCase();
        const mfr = (p.manufacturer || "").toLowerCase();
        return name.includes(ql) || hsn.includes(ql) || mfr.includes(ql);
      })
      .slice(0, 30);
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        _items: filtered,
        _showItems: filtered.length > 0,
        _itemHighlight: -1,
        // Mark as not in DB if user typed something but no match found yet
        _notInDb: filtered.length === 0 && q.trim().length > 0,
        product_id: filtered.length === 0 ? "" : items[idx].product_id,
      };
      return { ...f, items };
    });
  };

  const selectItem = (idx, item) => {
    const itemName = item.name || item.item_name || item.product_name || "";

    // Find manufacturer from allManufacturers using brand_id or name
    const mfrName = item.manufacturer || item.brand_name || "";
    const mfrId = item.manufacturer_id || item.brand_id || "";

    // Try to find full manufacturer object for better matching
    const matchedMfr = allManufacturers.find(
      (m) =>
        (mfrId && String(m.id) === String(mfrId)) ||
        (mfrName && (m.name || "").toLowerCase() === mfrName.toLowerCase()),
    );

    setForm((f) => {
      const items = [...f.items];
      const currentItem = items[idx];

      const useExcelUom =
        currentItem._excelUom || item.uom || item.unit || currentItem.uom || "";
      const useExcelHsn =
        currentItem._excelHsn ||
        item.hsn_code ||
        item.hsn ||
        currentItem.hsn_code ||
        "";
      const useExcelExpiry =
        currentItem._excelExpiry ||
        item.expiry ||
        item.exp_date ||
        currentItem.expiry ||
        "";

      const resolvedMfrName =
        matchedMfr?.name || mfrName || currentItem.brand_name || "";
      const resolvedMfrId =
        matchedMfr?.id || mfrId || currentItem.brand_id || "";

      items[idx] = {
        ...items[idx],
        product_id: item.id || item.product_id || "",
        product_name: itemName,
        _itemSearch: itemName,

        brand_name: item.brand_name || currentItem.brand_name || "", // product's brand from DB
        manufacturer_id: resolvedMfrId,
        _mfrSearch: resolvedMfrName, // ← THIS auto-fills the manufacturer field
        _mfrItems: matchedMfr ? [matchedMfr] : [],
        _showMfr: false,
        _mfrHighlight: -1,
        item_barcode:
          item.item_barcode || item.barcode || currentItem.item_barcode || "",
        hsn_code: useExcelHsn,
        uom: useExcelUom,
        expiry: useExcelExpiry || currentItem.expiry || "",
        tax:
          currentItem.tax && currentItem.tax !== "0"
            ? currentItem.tax
            : item.tax
              ? String(item.tax)
              : "0",
        unit_price:
          currentItem.unit_price ||
          item.unit_price ||
          item.purchase_price ||
          "",
        mrp: currentItem.mrp || item.mrp || item.product_mrp || "",
        discount:
          currentItem.discount && currentItem.discount !== "0"
            ? currentItem.discount
            : safeStr(item.scheme_per || item.discount || 0),
        purchase_price: currentItem.purchase_price,
        profit: currentItem.profit,
        selling_price:
          currentItem.selling_price ||
          item.selling_price ||
          item.mrp ||
          item.product_mrp ||
          "",
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
        _excelUom: "",
        _excelHsn: "",
        _excelExpiry: "",
        _notInDb: false,
        group: item.group || item.group_id || "",
      };
      return { ...f, items };
    });
    setTimeout(() => {
      inputRefs.current[`${idx}-uom`]?.focus();
    }, 50);
  };

  const handleItemKeyDown = (e, idx) => {
    const item = form.items[idx];
    if (item._showItems && item._items.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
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
        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _itemHighlight: Math.max(items[idx]._itemHighlight - 1, -1),
          };
          return { ...f, items };
        });
        return;
      }
      if (
        (e.key === "Enter" || e.key === "Tab") &&
        item._itemHighlight >= 0 &&
        item._items[item._itemHighlight]
      ) {
        e.preventDefault();
        selectItem(idx, item._items[item._itemHighlight]);
        return;
      }
      if (e.key === "Escape") {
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

  const searchManufacturers = (idx, q) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], _mfrSearch: q, brand_name: q };
      return { ...f, items };
    });
    if (!q.trim()) {
      setForm((f) => {
        const items = [...f.items];
        items[idx] = {
          ...items[idx],
          _mfrItems: [],
          _showMfr: false,
          _mfrHighlight: -1,
        };
        return { ...f, items };
      });
      return;
    }
    const ql = q.toLowerCase();
    const filtered = allManufacturers
      .filter((m) => (m.name || "").toLowerCase().includes(ql))
      .slice(0, 20);
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        _mfrItems: filtered,
        _showMfr: filtered.length > 0,
        _mfrHighlight: -1,
      };
      return { ...f, items };
    });
  };

  const selectManufacturer = (idx, mfr) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        manufacturer_id: mfr.id || "",
        brand_name: mfr.name || "",
        _mfrSearch: mfr.name || "",
        _mfrItems: [],
        _showMfr: false,
        _mfrHighlight: -1,
      };
      return { ...f, items };
    });
  };

  const handleMfrKeyDown = (e, idx) => {
    const item = form.items[idx];
    if (item._showMfr && item._mfrItems.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _mfrHighlight: Math.min(
              items[idx]._mfrHighlight + 1,
              items[idx]._mfrItems.length - 1,
            ),
          };
          return { ...f, items };
        });
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _mfrHighlight: Math.max(items[idx]._mfrHighlight - 1, -1),
          };
          return { ...f, items };
        });
        return;
      }
      if (
        (e.key === "Enter" || e.key === "Tab") &&
        item._mfrHighlight >= 0 &&
        item._mfrItems[item._mfrHighlight]
      ) {
        e.preventDefault();
        selectManufacturer(idx, item._mfrItems[item._mfrHighlight]);
        return;
      }
      if (e.key === "Escape") {
        setForm((f) => {
          const items = [...f.items];
          items[idx] = { ...items[idx], _showMfr: false, _mfrHighlight: -1 };
          return { ...f, items };
        });
        return;
      }
    }
    handleKeyDown(e, idx, "brand_name");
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

  const normalize = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .trim();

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
          const sheetName = wb.SheetNames[0];
          const sheet = wb.Sheets[sheetName];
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
              const idx = headers.findIndex(
                (h) => h.includes(name.toLowerCase()) || name.includes(h),
              );
              if (idx !== -1) return idx;
            }
            return -1;
          };

          const purchaseNoCol = colIndex(
            headers,
            "purchase no",
            "invoice no",
            "purchase",
            "invoice",
          );
          const dateCol = colIndex(
            headers,
            "date",
            "bill date",
            "invoice date",
          );
          const supplierCol = colIndex(
            headers,
            "supplier",
            "supplier name",
            "customer",
          );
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
            "selling price",
            "sale price",
            "sp",
          );
          const manufacturerCol = colIndex(
            headers,
            "manufacturer",
            "brand",
            "maker",
          );

          // const firstDataRow = rows[1] || [];
          // const billDate =
          //   dateCol >= 0
          //     ? convertDateFormat(firstDataRow[dateCol]) || todayStr()
          //     : todayStr();

          const grouped = {};
          for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;

            const invoiceNo =
              purchaseNoCol >= 0
                ? String(row[purchaseNoCol] || "").trim()
                : `INV-${i}`;
            const productName =
              itemNameCol >= 0 ? String(row[itemNameCol] || "").trim() : "";

            // ✅ Read supplier from EACH row, not just first row
            const rowSupplier =
              supplierCol >= 0
                ? String(row[supplierCol] || "Old Data Import").trim()
                : "Old Data Import";
            const mobile = mobileCol >= 0 ? String(row[mobileCol] || "") : "";
            const gstin = gstinCol >= 0 ? String(row[gstinCol] || "") : "";

            if (!productName) continue;
            const rowDate =
              dateCol >= 0
                ? convertDateFormat(row[dateCol]) || todayStr()
                : todayStr();
            if (!grouped[invoiceNo]) grouped[invoiceNo] = [];

            grouped[invoiceNo].push({
              _bill_date:
                dateCol >= 0
                  ? convertDateFormat(row[dateCol]) || todayStr()
                  : todayStr(),
              product_name: productName,
              supplier_name: rowSupplier, // ✅ each row's own supplier
              mobile,
              gstin,
              hsn_code: hsnCol >= 0 ? String(row[hsnCol] || "") : "",
              batch_no: batchCol >= 0 ? String(row[batchCol] || "") : "",
              expiry: expCol >= 0 ? convertDateFormat(row[expCol]) : "",
              unit_price: parseFloat(row[rateCol] || 0),
              tax: parseFloat(row[taxCol] || 0),
              purchase_price: parseFloat(
                ((row[rateCol] || 0) * (1 + (row[taxCol] || 0) / 100)).toFixed(
                  2,
                ),
              ),
              cases: parseFloat(row[casesCol] || 1),
              pieces: parseFloat(row[qtyCol] || 1),
              uom: uomCol >= 0 ? String(row[uomCol] || "") : "",
              mrp: mrpCol >= 0 ? parseFloat(row[mrpCol] || 0) : 0,
              sale_price:
                salePriceCol >= 0 ? parseFloat(row[salePriceCol] || 0) : 0,
              manufacturer:
                manufacturerCol >= 0 ? String(row[manufacturerCol] || "") : "",
            });
          }

          if (Object.keys(grouped).length === 0) {
            setErrorMsg("No valid products found! Check column names.");
            setIsExtracting(false);
            return;
          }

          const payload = { action: "bulk_import", itemsData: [] };
          let totalItems = 0;

          // ✅ STEP 1: Collect all unknown products across ALL invoices first
          const allUnknownProducts = new Map(); // lowercase name -> original name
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
          // ✅ STEP 1b: Collect & auto-create unknown manufacturers
          const allUnknownMfrs = new Map(); // lowercase name -> original name
          for (const [, items] of Object.entries(grouped)) {
            for (const item of items) {
              const mfrName = item.manufacturer?.trim();
              if (!mfrName) continue;
              const key = mfrName.toLowerCase();
              if (!allUnknownMfrs.has(key)) {
                const matched = allManufacturers.find(
                  (m) => (m.name || "").toLowerCase() === key,
                );
                if (!matched) allUnknownMfrs.set(key, mfrName);
              }
            }
          }

          // ✅ Local mutable copy so we can look up newly created ones in same pass
          const localMfrs = [...allManufacturers];
          const createdMfrMap = {}; // lowercase name -> new manufacturer id

          for (const [key, originalName] of allUnknownMfrs.entries()) {
            try {
              const res = await axios.post(
                `${API_BASE}/manufacture.php?action=create`,
                { name: originalName },
              );
              if (res.data.status === "success" && res.data.id) {
                createdMfrMap[key] = res.data.id;
                localMfrs.push({ id: res.data.id, name: originalName });
              }
            } catch (err) {
              console.warn(
                `⚠️ Could not create manufacturer "${originalName}":`,
                err.message,
              );
            }
          }

          // ✅ STEP 2: Auto-create all unknown products in one pass
          const createdProductMap = {}; // lowercase name -> new product_id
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
              }
            } catch (err) {
              console.warn(
                `⚠️ Could not create product "${originalName}":`,
                err.message,
              );
            }
          }

          // ✅ STEP 3: Build a unified product lookup (DB + newly created)
          const getProductId = (productName) => {
            const key = normalize(productName);
            const dbMatch = allProducts.find(
              (p) => normalize(p.product_name || p.item_name || p.name) === key,
            );
            if (dbMatch) return dbMatch.id || dbMatch.product_id;
            return createdProductMap[key] || null;
          };
          // ✅ STEP 3b: Build manufacturer lookup (DB + newly created)
          const getMfrId = (mfrName) => {
            if (!mfrName?.trim()) return "";
            const key = mfrName.trim().toLowerCase();
            const dbMatch = localMfrs.find(
              (m) => (m.name || "").toLowerCase() === key,
            );
            if (dbMatch) return dbMatch.id || "";
            return createdMfrMap[key] || "";
          };
          // ✅ STEP 4: Now build payload - every product has an ID
          for (const [invoiceNo, items] of Object.entries(grouped)) {
            const rowSupplierName =
              items[0]?.supplier_name || "Old Data Import";
            const rowMobile = items[0]?.mobile || "";
            const rowGstin = items[0]?.gstin || "";

            // Match or auto-create supplier
            let matchedCustomer =
              suppliers.find(
                (s) =>
                  normalize(
                    s.account_name || s.name || s.customer_name || "",
                  ) === normalize(rowSupplierName),
              ) ||
              suppliers.find((s) =>
                normalize(
                  s.account_name || s.name || s.customer_name || "",
                ).includes(normalize(rowSupplierName).substring(0, 10)),
              );

            let supplierId =
              matchedCustomer?.id || matchedCustomer?.customer_id || 0;

            if (!supplierId && rowSupplierName !== "Old Data Import") {
              try {
                const createRes = await axios.post(`${API_BASE}/accounts.php`, {
                  account_name: rowSupplierName,
                  mobile_number: rowMobile,
                  gstin: rowGstin,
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
                if (createRes.data.status === "success" && createRes.data.id) {
                  supplierId = createRes.data.id;
                  suppliers.push({
                    id: createRes.data.id,
                    account_name: rowSupplierName,
                    name: rowSupplierName,
                    mobile_number: rowMobile,
                    gstin: rowGstin,
                  });
                }
              } catch (err) {
                console.warn(
                  `⚠️ Could not create supplier "${rowSupplierName}":`,
                  err.message,
                );
              }
            }

            // ✅ Map items - now EVERY product has an ID (DB or newly created)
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
                  purchase_price: item.purchase_price,
                  cases: item.cases,
                  pieces: item.pieces,
                  uom: item.uom,
                  mrp: item.mrp,
                  manufacturer: item.manufacturer,
                  manufacturer_id: getMfrId(item.manufacturer),
                  selling_price: item.sale_price || 0,
                  profit: 0,
                };
              })
              .filter(Boolean);

            if (mappedItems.length === 0) {
              console.warn("❌ Skipped invoice (no valid items):", invoiceNo);
              continue;
            }

            payload.itemsData.push({
              transaction_number: `OLD-DATA-${Date.now()}-${invoiceNo
                .replace(/[^a-zA-Z0-9]/g, "")
                .substring(0, 10)}`,
              invoice_no: invoiceNo,
              bill_date: items[0]?._bill_date || todayStr(),
              customer_id: supplierId,
              customer_name: rowSupplierName,
              customer_mobile: rowMobile,
              roundoff: 0,
              gstin_number: rowGstin,
              payment_mode: "Credit",
              master_data: "purchases",
              updated_by_id: currentUserId || 1,
              updated_by_name: currentUserName || "Admin",
              items: mappedItems,
            });

            totalItems += items.length;
          }
          const res = await axios.post(`${API_BASE}/purchase.php`, payload, {
            headers: { "Content-Type": "application/json" },
          });

          if (res.data.status === "success") {
            setSuccessModal(
              `✅ SUCCESS! ${totalItems} items imported\n${payload.itemsData.length} invoices created`,
            );
            setTimeout(() => {
              setSuccessModal(null);
              navigate("/my-purchases"); // ✅ redirect after import
            }, 2000);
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

  const handleImportFile = (file) => {
    setIsExtracting(true);
    setErrorMsg("");

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        const data = XLSX.utils.sheet_to_json(sheet, {
          defval: "",
          blankrows: false,
          raw: false,
          dateNF: "yyyy-mm-dd",
        });

        if (!data || data.length === 0) {
          setErrorMsg("No data found in Excel");
          setIsExtracting(false);
          return;
        }

        const validItems = data
          .filter((row) => row["Item Name"] || row.product_name)
          .map(mapItem)
          .filter(
            (item) =>
              item.product_id &&
              item.product_id !== "" &&
              item.product_id !== 0,
          );

        if (validItems.length === 0) {
          setErrorMsg("No valid items found in Excel");
          setIsExtracting(false);
          return;
        }

        setForm((prev) => ({
          ...prev,
          items: validItems,
          invoice_date: todayStr(),
        }));

        setSuccessModal({
          title: "✅ Import Successful",
          message: `${validItems.length} items imported successfully`,
        });
      } catch (err) {
        console.error("Import error:", err);
        setErrorMsg("Import failed: " + err.message);
      } finally {
        setIsExtracting(false);
        fileInputRef.current.value = "";
      }
    };

    reader.onerror = () => {
      setErrorMsg("Failed to read file");
      setIsExtracting(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const sheetName = wb.SheetNames[0];
        const sheet = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        if (!rows.length) {
          setErrorMsg("Excel file is empty!");
          return;
        }

        const getFieldValue = (row, ...possibleNames) => {
          const rowKeys = Object.keys(row);
          for (const possibleName of possibleNames) {
            const normalized = possibleName.toLowerCase().trim();
            const matchingKey = rowKeys.find(
              (key) => key.toLowerCase().trim() === normalized,
            );
            if (
              matchingKey &&
              row[matchingKey] !== null &&
              row[matchingKey] !== ""
            ) {
              return row[matchingKey];
            }
          }
          return "";
        };

        const firstRow = rows[0];

        const supplierName = getFieldValue(
          firstRow,
          "Supplier",
          "supplier_name",
          "SUPPLIER",
          "Supplier Name",
        );

        const invoiceNo = getFieldValue(
          firstRow,
          "Purchase No",
          "invoice_no",
          "Invoice No",
          "INVOICE_NO",
          "Purchase Number",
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

        let matchedSupplier = null;
        if (supplierName) {
          matchedSupplier = suppliers.find(
            (s) =>
              s.name.toLowerCase().trim() === supplierName.toLowerCase().trim(),
          );
        }

        const imported = rows
          .filter((r) => {
            const productName = getFieldValue(
              r,
              "Item Name",
              "product_name",
              "Product Name",
              "ITEM_NAME",
              "item_name",
            );
            return productName && String(productName).trim() !== "";
          })
          .map((r) => {
            const productName = getFieldValue(
              r,
              "Item Name",
              "product_name",
              "Product Name",
              "ITEM_NAME",
              "item_name",
            );
            const excelExpiry = getFieldValue(
              r,
              "Exp",
              "expiry",
              "Expiry",
              "exp_date",
              "Exp Date",
              "EXP_DATE",
              "Expiry Date",
            );

            const parsedExpiry = convertDateFormat(excelExpiry);

            const itemData = {
              product_name: productName,
              item_barcode: getFieldValue(
                r,
                "Barcode",
                "item_barcode",
                "BARCODE",
              ),
              batch: getFieldValue(
                r,
                "Batch",
                "batch_number",
                "Batch Number",
                "BATCH_NUMBER",
              ),
              expiry: parsedExpiry,
              hsn_code: getFieldValue(
                r,
                "Hsn",
                "HSN",
                "hsn_code",
                "HSN_CODE",
                "HSN Code",
              ),
              uom: getFieldValue(r, "UOM", "uom", "Unit", "UNIT_OF_MEASURE"),
              mrp: getFieldValue(r, "MRP", "mrp", "MRP Value", "MRP_VALUE"),
              unit_price: getFieldValue(
                r,
                "Rate",
                "unit_price",
                "Price",
                "UNIT_PRICE",
                "rate",
              ),
              discount:
                getFieldValue(
                  r,
                  "Disc%",
                  "discount",
                  "Discount",
                  "DISCOUNT_PERCENT",
                ) || "0",
              tax:
                getFieldValue(
                  r,
                  "Tax %",
                  "tax",
                  "Tax",
                  "TAX_PERCENT",
                  "TAX%",
                ) || "0",
              purchase_price: getFieldValue(
                r,
                "Buy Price",
                "purchase_price",
                "Purchase Price",
                "BUY_PRICE",
              ),
              selling_price: getFieldValue(
                r,
                "Selling Price",
                "sale_price",
                "Selling Price",
                "SELLING_PRICE",
                "Sale Price",
              ),
              manufacturer: getFieldValue(
                r,
                "Manufacturer",
                "brand_name",
                "Brand",
                "MANUFACTURER",
                "Maker",
              ),
              cases: getFieldValue(r, "Cases", "cases", "CASES") || "1",
              pieces:
                getFieldValue(
                  r,
                  "Qty",
                  "pieces",
                  "Quantity",
                  "QTY",
                  "QUANTITY",
                ) || "1",
              free_cases:
                getFieldValue(r, "Free Cases", "free_cases", "FREE_CASES") ||
                "0",
              free_pieces:
                getFieldValue(
                  r,
                  "Free",
                  "free_pieces",
                  "Free Pieces",
                  "FREE_PIECES",
                ) || "0",
            };

            return mapItem(itemData);
          });

        const notFound = imported.filter((x) => x._notInDb);

        setForm((f) => {
          const firstItemIsBlank =
            f.items.length === 1 &&
            !f.items[0].product_id &&
            !f.items[0].product_name;
          return {
            ...f,
            account_name: matchedSupplier
              ? matchedSupplier.name
              : supplierName || f.account_name,
            supplier_id: matchedSupplier ? matchedSupplier.id : f.supplier_id,
            invoice_no: invoiceNo || f.invoice_no,
            invoice_date: invoiceDate || f.invoice_date,
            items: firstItemIsBlank ? imported : [...f.items, ...imported],
          };
        });

        if (fileInputRef.current) fileInputRef.current.value = "";

        if (notFound.length > 0) {
          setNotFoundAlert({
            show: true,
            count: notFound.length,
            products: notFound.map((x, i) => ({
              row: i + 1,
              name: x.product_name,
            })),
          });
        } else {
          setSuccessModal(
            `✅ Imported ${imported.length} items + Auto-filled Supplier & Invoice!`,
          );
          setTimeout(() => setSuccessModal(null), 2500);
        }
      } catch (error) {
        console.error("Import error:", error);
        setErrorMsg("Failed to import Excel file: " + error.message);
      }
    };

    reader.readAsBinaryString(file);
  };

  const downloadSampleExcel = () => {
    const sampleData = [
      {
        "S.No": 1,
        "Purchase No": "PUR-001",
        Date: todayStr(),
        Supplier: "Yaswanth Pharma",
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
        "Tax %": "5",
        "Buy Price": "84",
        "Selling Price": "120",
        Qty: "10",
        Free: "2",
        Total: "840",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 12 },
      { wch: 20 },
      { wch: 12 },
      { wch: 16 },
      { wch: 25 },
      { wch: 8 },
      { wch: 18 },
      { wch: 8 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 8 },
      { wch: 12 },
      { wch: 14 },
      { wch: 8 },
      { wch: 8 },
      { wch: 10 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchase");
    XLSX.writeFile(wb, "purchase_sample.xlsx");
    setSuccessModal("✅ Sample file downloaded with all columns!");
    setTimeout(() => setSuccessModal(null), 1500);
  };

  const subtotal = form.items.reduce(
    (t, i) =>
      t +
      (parseFloat(i.cases) || 0) *
        (parseFloat(i.pieces) || 0) *
        (parseFloat(i.purchase_price) || 0),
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
  // AFTER
  // User enters flat ₹ amount directly
  const discountAmt = parseFloat(form.discount_amount) || 0;
  // Auto-calculate percentage from amount (for storing in DB)
  const discountPercent =
    subtotal > 0 ? parseFloat(((discountAmt / subtotal) * 100).toFixed(2)) : 0;
  const extraChargesAmt = parseFloat(form.extra_charges) || 0;
  const preRoundTotal = subtotal - discountAmt + extraChargesAmt;
  const total = Math.round(preRoundTotal);
  const roundoff = parseFloat((total - preRoundTotal).toFixed(2));

  const handleSupplierInput = (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, account_name: v }));
    setHighlightedIdx(-1);
    if (!v.trim()) {
      setFilteredSuppliers([]);
      setShowSupplierList(false);
      return;
    }
    setFilteredSuppliers(
      suppliers.filter((s) =>
        (s.name || "").toLowerCase().includes(v.toLowerCase()),
      ),
    );
    setShowSupplierList(true);
  };

  const handleSupplierKey = (e) => {
    if (!showSupplierList || !filteredSuppliers.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((p) => Math.min(p + 1, filteredSuppliers.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((p) => Math.max(p - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0)
        selectSupplier(filteredSuppliers[highlightedIdx]);
    }
    if (e.key === "Escape") setShowSupplierList(false);
  };

  const selectSupplier = async (s) => {
    setForm((f) => ({ ...f, account_name: s.name, supplier_id: s.id }));
    setShowSupplierList(false);
    try {
      const r = await axios.get(
        `${API_BASE}/get_supplier_details.php?id=${s.id}`,
      );
      if (r.data.status === "success") {
        const d = r.data.data;
        setForm((f) => ({
          ...f,
          customer_id: d.id || d.customer_id || "",
          mobile: d.mobile || "",
          gstin_number: d.gstin_number || "",
          billing_address: d.billing_address || d.billing_adress || "",
          delivery_address: d.delivery_address || d.delivery_adress || "",
        }));
      }
    } catch (e) {
      console.error("Supplier details error:", e);
    }
  };

  // ── ✅ MAIN SUBMIT — Auto-creates unknown products then saves purchase ──
  const handleSubmit = async () => {
    if (!form.account_name || !form.invoice_no || !form.invoice_date) {
      setErrorMsg("❌ Supplier, Invoice No, and Date are required");
      return;
    }
    let finalSupplierId = form.supplier_id;

    if (!finalSupplierId && form.account_name.trim()) {
      setSaving(true);
      try {
        const res = await axios.post(`${API_BASE}/accounts.php`, {
          account_name: form.account_name.trim(),
          mobile_number: form.mobile || "",
          gstin: form.gstin_number || "",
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

        if (res.data.status === "success" && res.data.id) {
          finalSupplierId = res.data.id;
          // Update form state so the rest of the submit flow uses the new ID
          setForm((f) => ({
            ...f,
            supplier_id: finalSupplierId,
            customer_id: finalSupplierId,
          }));
        } else {
          setErrorMsg(
            "❌ Failed to create supplier: " +
              (res.data.message || "Unknown error"),
          );
          setSaving(false);
          return;
        }
      } catch (err) {
        setErrorMsg("❌ Failed to create supplier: " + err.message);
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    } else if (!finalSupplierId) {
      setErrorMsg("❌ Please enter a supplier name");
      return;
    }
    // ── Step 1: Find all items that are not in DB ─────────────────────────
    const unknownItems = form.items.filter(
      (i) => i._notInDb && i.product_name?.trim(),
    );

    let updatedItems = [...form.items];

    if (unknownItems.length > 0) {
      setSaving(true);
      try {
        // ── Step 2: Deduplicate by lowercase name before making API calls ──
        // This prevents "Xtream" and "XTREAM" from creating two separate products
        const createdMap = {}; // lowercase name -> new product_id
        const seenNames = new Set(); // track already-processed lowercase names

        for (const item of unknownItems) {
          const normalizedKey = item.product_name.trim().toLowerCase();

          // Skip if we already processed this name (case-insensitive)
          if (seenNames.has(normalizedKey)) continue;
          seenNames.add(normalizedKey);

          // ── Step 3: Create each unique unknown product in products table ─
          const res = await axios.post(
            `${API_BASE}/products.php?action=create`,
            {
              name: item.product_name.trim(),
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
            // Store by lowercase key so all case variants map to same ID
            createdMap[normalizedKey] = res.data.id;
          } else {
            throw new Error(
              `Failed to create product: ${item.product_name} — ${res.data.message || "Unknown error"}`,
            );
          }
        }

        // ── Step 4: Patch updated product IDs into items array ────────────
        // Uses lowercase comparison so "XTREAM" and "xtream" both get same ID
        updatedItems = form.items.map((i) => {
          const normalizedKey = i.product_name?.trim().toLowerCase();
          const newId = normalizedKey ? createdMap[normalizedKey] : null;
          if (newId) {
            return { ...i, product_id: newId, _notInDb: false };
          }
          return i;
        });

        // ── Step 5: Update form state with new IDs ────────────────────────
        setForm((f) => ({ ...f, items: updatedItems }));
      } catch (err) {
        setErrorMsg("❌ Failed to create new products: " + err.message);
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    }

    // ── Step 6: Validate — all items should have product_id now ──────────
    const validationErrors = validateItems(updatedItems);
    if (validationErrors.length > 0) {
      const issues = validationErrors
        .map((x) => `• Row ${x.row}: ${x.reason}`)
        .join("\n");
      setErrorMsg(
        `❌ Cannot submit — ${validationErrors.length} product(s) not matched in database:\n\n${issues}`,
      );
      return;
    }

    // ── Step 7: MRP check ─────────────────────────────────────────────────
    const itemsWithHighSalePrice = updatedItems.filter((i) => {
      const salePrice = parseFloat(i.selling_price || 0);
      const mrp = parseFloat(i.mrp || 0);
      return i.product_id && mrp > 0 && salePrice > mrp;
    });
    if (itemsWithHighSalePrice.length > 0) {
      setMrpWarning({ show: true, items: itemsWithHighSalePrice });
      return;
    }

    // ── Step 8: Save purchase with updated items ──────────────────────────
    await performSave(updatedItems, finalSupplierId);
  };

  const priceViolations = form.items.filter((i) => {
    const salePrice = parseFloat(i.selling_price || 0);
    const mrp = parseFloat(i.mrp || 0);
    return i.product_id && mrp > 0 && salePrice > mrp;
  });

  if (priceViolations.length > 0 && !hasDismissedPriceAlert) {
    return (
      <div className={`min-h-screen ${p.pageBg}`}>
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div
            className={`border-2 border-yellow-500 rounded-lg p-6 max-w-md shadow-2xl ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}
          >
            <div className="flex items-start gap-4 mb-5">
              <div className="text-yellow-500 text-5xl flex-shrink-0">⚠️</div>
              <div>
                <h3 className="text-yellow-600 font-bold text-lg">
                  Price Warning
                </h3>
                <p
                  className={`text-sm mt-2 leading-relaxed ${p.textSecondary}`}
                >
                  The following items have a{" "}
                  <span className="font-semibold text-yellow-600">
                    sale price higher than MRP
                  </span>
                  . Do you want to continue?
                </p>
              </div>
            </div>
            <div
              className={`rounded p-4 mb-5 max-h-48 overflow-y-auto ${p.isLight ? "bg-yellow-50 border border-yellow-200" : "bg-yellow-900/20 border border-yellow-700/50"}`}
            >
              <ul className="space-y-2">
                {priceViolations.map((item, idx) => (
                  <li
                    key={idx}
                    className={`text-sm ${p.isLight ? "text-slate-700" : "text-yellow-100"}`}
                  >
                    <span className="text-yellow-600 font-bold">
                      {item.product_name}:
                    </span>{" "}
                    Sale {fmtR(item.selling_price)} &gt; MRP {fmtR(item.mrp)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setHasDismissedPriceAlert(false)}
                className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnSecondary}`}
              >
                Cancel
              </button>
              <button
                onClick={() => setHasDismissedPriceAlert(true)}
                className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnPrimary}`}
              >
                Continue Anyway
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── performSave now accepts updatedItems to avoid stale state ──────────
  const performSave = async (itemsToUse, overrideSupplierId) => {
    setSaving(true);
    const isUpdate = !!editingPurchaseId;
    // Use passed items (with new product IDs) or fall back to form.items
    const finalItems = itemsToUse || form.items;
    const supplierId = overrideSupplierId || form.supplier_id;
    const customerId = overrideSupplierId || form.customer_id;
    try {
      const masterDataVal =
        form.payment_type === "Credit Note" ? "credit_note" : "purchases";
      const itemsToSave = finalItems.filter((i) => i.product_id);
      const isInState =
        (form.place_of_supply || "").toLowerCase() === "in state";
      const cgstAmt = isInState ? parseFloat((taxAmount / 2).toFixed(2)) : 0;
      const sgstAmt = isInState ? parseFloat((taxAmount / 2).toFixed(2)) : 0;
      const igstAmt = isInState ? 0 : parseFloat(taxAmount.toFixed(2));
      const payload = {
        transaction_number: form.transaction_number || "",
        master_data: masterDataVal,
        payment_type: form.payment_type,
        invoice_no: form.invoice_no,
        bill_date: form.invoice_date,
        supplier_id: supplierId,
        customer_id: customerId,
        customer_name: form.account_name,
        customer_mobile: form.mobile,
        gstin_number: form.gstin_number,
        place_of_supply: form.place_of_supply,
        billing_address: form.billing_address,
        delivery_address: form.delivery_address,
        payment_mode: form.bill_type,
        remark: form.remark,
        updated_by_id: currentUserId,
        updated_by_name: currentUserName,
        invoice_taxable: taxableAmount.toFixed(2),
        invoice_tax_amt: taxAmount.toFixed(2),
        invoice_cgst_amt: cgstAmt, // ✅ NOW CALCULATED
        invoice_sgst_amt: sgstAmt, // ✅ NOW CALCULATED
        invoice_igst_amt: igstAmt,

        invoice_disc_per: discountPercent,
        invoice_disc_amt: parseFloat(discountAmt.toFixed(2)) || 0,
        extra_charges: parseFloat(form.extra_charges) || 0,
        adjustment_amount: parseFloat(form.adjustment_amount) || 0,
        roundoff,
        invoice_value: parseFloat(form.invoice_value) || 0,
        paid_amount: parseFloat(total.toFixed(2)),
        items: itemsToSave.map((i) => {
          const rate = parseFloat(i.unit_price || 0);
          const discPer = parseFloat(i.discount || 0);
          const taxPer = parseFloat(i.tax || 0);
          const profitPer = parseFloat(i.profit || 0);
          const basePrice = parseFloat((rate * (1 - discPer / 100)).toFixed(2));
          const purchasePrice = parseFloat(
            (basePrice * (1 + taxPer / 100)).toFixed(2),
          );
          const salePrice =
            parseFloat(i.selling_price || 0) ||
            parseFloat((purchasePrice * (1 + profitPer / 100)).toFixed(2));
          const qty = (parseFloat(i.cases) || 1) * (parseFloat(i.pieces) || 1);
          return {
            product_id: i.product_id,
            product_name: i.product_name,
            hsn_code: i.hsn_code,
            batch_no: i.batch,
            expiry: i.expiry || "",
            uom: i.uom,
            manufacturer: i._mfrSearch || i.brand_name || "", // what user selected in Manufacturer column
            brand_name: i.brand_name || "",
            group: i.group || "",
            mrp: parseFloat(i.mrp || 0),
            unit_price: rate,
            scheme_per: discPer,
            invoice_disc_amt: parseFloat(
              (
                parseFloat(i.disc_amount || 0) ||
                (rate * parseFloat(i.discount || 0)) / 100
              ).toFixed(2),
            ),
            base_price: basePrice,
            tax: taxPer,
            purchase_price: purchasePrice,
            profit_per: profitPer,
            sale_price: salePrice,
            cases: i.cases,
            pieces: i.pieces,
            free_cases: i.free_cases,
            free_pieces: i.free_pieces,
            taxable_value: (qty * basePrice).toFixed(2),
            subtotal: (qty * purchasePrice).toFixed(2),
          };
        }),
      };

      const res = await axios.post(`${API_BASE}/purchase.php`, payload);

      if (res.data.status === "success") {
        setSuccessModal("✅ Purchase saved successfully!");
        setTimeout(() => {
          setSuccessModal(null);
          if (isUpdate) navigate("/my-purchases");
          else {
            setForm({ ...BLANK_FORM, items: [blankItem()] });
            navigate(
              `/purchase-invoice/${res.data.transaction_number}?print=true`,
            );
          }
        }, 1500);
      } else {
        setErrorMsg(
          res.data.message ||
            "❌ Save failed - Please check the data and try again",
        );
      }
    } catch (e) {
      setErrorMsg(
        `❌ Error: ${e.response?.data?.message || e.message || "Unknown error occurred"}`,
      );
    } finally {
      setSaving(false);
    }
  };

  const inputCls = `${p.inputBase} ${p.inputBg}`;
  const headerInputCls = `w-full px-3 py-2 border rounded text-sm focus:outline-none ${p.headerInputBg}`;
  const GST_COLS = ["tax"];
  const visibleCols = COLS.filter((col) => {
    const map = {
      uom: purchaseSettings.show_uom,
      hsn_code: purchaseSettings.show_hsn,
      batch: purchaseSettings.show_batch,
      expiry: purchaseSettings.show_expiry,
      mrp: purchaseSettings.show_mrp,
      brand_name: purchaseSettings.show_manufacturer,
      discount: purchaseSettings.show_discount,
      disc_amount: purchaseSettings.show_discount_amount,
      unit_price_disp: true,
      tax: purchaseSettings.show_tax,
      selling_price: purchaseSettings.show_sale_price,
      profit: purchaseSettings.show_profit,
    };
    return map[col.key] !== false;
  });
  const editableCols = visibleCols
    .filter((c) =>
      ["number", "text", "item", "percent", "date", "manufacturer"].includes(
        c.type,
      ),
    )
    .map((c) => c.key);
  const renderCell = (item, idx, col) => {
    if (col.type === "sno")
      return <div className={p.textSecondary}>{idx + 1}</div>;

    if (col.type === "item") {
      const anchorKey = `anchor-${idx}`;
      const productMissing = !item.product_id || item.product_id === "";
      const notInDbClass =
        productMissing && item.product_name
          ? p.isLight
            ? "border-orange-400 bg-orange-50"
            : "border-orange-500 bg-orange-900/20"
          : "";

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
            onKeyDown={(e) => handleItemKeyDown(e, idx)}
            onFocus={(e) => e.target.select()}
            onBlur={() => {
              setTimeout(() => {
                setForm((f) => {
                  const items = [...f.items];
                  if (items[idx])
                    items[idx] = { ...items[idx], _showItems: false };
                  return { ...f, items };
                });
              }, 150);
            }}
            className={`${inputCls} ${notInDbClass}`}
          />
          {/* ✅ Show NEW badge for unknown products */}
          {productMissing && item.product_name && (
            <span
              title="New product — will be saved to Products table on Submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 text-xs font-bold px-1 rounded bg-orange-500 text-white"
            >
              NEW
            </span>
          )}
          <ProductDropdown
            items={item._items}
            highlight={item._itemHighlight}
            anchorRef={{ current: inputRefs.current[anchorKey] }}
            onSelect={(prod) => selectItem(idx, prod)}
            visible={item._showItems && item._items.length > 0}
          />
        </div>
      );
    }

    if (col.type === "manufacturer") {
      const anchorKey = `anchor-mfr-${idx}`;
      return (
        <div className="relative w-full">
          <input
            ref={(r) => {
              inputRefs.current[`${idx}-brand_name`] = r;
              inputRefs.current[anchorKey] = r;
            }}
            type="text"
            placeholder="Search manufacturer..."
            value={item._mfrSearch}
            onChange={(e) => searchManufacturers(idx, e.target.value)}
            onKeyDown={(e) => handleMfrKeyDown(e, idx)}
            onFocus={(e) => e.target.select()}
            onBlur={() => {
              setTimeout(() => {
                setForm((f) => {
                  const items = [...f.items];
                  if (items[idx])
                    items[idx] = { ...items[idx], _showMfr: false };
                  return { ...f, items };
                });
              }, 150);
            }}
            className={inputCls}
          />
          <ManufacturerDropdown
            items={item._mfrItems}
            highlight={item._mfrHighlight}
            anchorRef={{ current: inputRefs.current[anchorKey] }}
            onSelect={(mfr) => selectManufacturer(idx, mfr)}
            visible={item._showMfr && item._mfrItems.length > 0}
          />
        </div>
      );
    }

    if (col.type === "calc_unit")
      return (
        <div className={p.calcGreen}>
          {fmtR(
            (parseFloat(item.unit_price) || 0) *
              (1 - (parseFloat(item.discount) || 0) / 100),
          )}
        </div>
      );
    if (col.type === "calc_margin") {
      const buyPrice = parseFloat(item.purchase_price) || 0;
      const mrp = parseFloat(item.mrp) || 0;
      if (mrp <= 0 || buyPrice <= 0)
        return <div className={p.textMuted}>—</div>;
      const margin = ((mrp - buyPrice) / mrp) * 100;
      const color =
        margin >= 20 ? "#10b981" : margin >= 10 ? "#f59e0b" : "#ef4444";
      return (
        <div style={{ color }} className="font-semibold text-right">
          {margin.toFixed(1)}%
        </div>
      );
    }

    if (col.type === "calc")
      return (
        <div className={p.textSecondary}>
          {(parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0)}
        </div>
      );
    if (col.type === "calc_sub")
      return (
        <div className={p.calcNeutral}>
          {fmtR(
            (parseFloat(item.cases) || 0) *
              (parseFloat(item.pieces) || 0) *
              (parseFloat(item.purchase_price) || 0),
          )}
        </div>
      );
    if (col.type === "percent")
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type="text"
          inputMode="decimal"
          value={item[col.key]}
          onChange={(e) => {
            let v = e.target.value;
            // Strip leading zero only when typing a non-decimal digit after "0"
            if (item[col.key] === "0" && v.length > 1 && !v.startsWith("0."))
              v = v.substring(1);
            v = v.replace(/[^0-9.]/g, "");
            // Prevent multiple decimal points
            const parts = v.split(".");
            const clean =
              parts.length > 2 ? parts[0] + "." + parts.slice(1).join("") : v;
            // Limit to 2 decimal places
            const dotIdx = clean.indexOf(".");
            const trimmed = dotIdx >= 0 ? clean.slice(0, dotIdx + 3) : clean;
            updateItem(idx, col.key, trimmed);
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

    if (col.type === "date")
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type="date"
          value={item[col.key]}
          onChange={(e) => updateItem(idx, col.key, e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
          onFocus={(e) => e.target.select()}
          style={{ colorScheme: p.isLight ? "light" : "dark" }}
          className={inputCls}
        />
      );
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

  return (
    <div className={`min-h-screen ${p.pageBg} ${p.textPrimary}`}>
      <div className="p-6 flex flex-col gap-0">
        {isExtracting && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
            <div
              className={`p-8 rounded-xl flex flex-col items-center gap-4 ${p.cardBg} shadow-2xl border-2 ${extractionType === "pdf" ? "border-blue-500" : "border-indigo-500"}`}
            >
              <FiLoader
                className={`text-4xl animate-spin ${extractionType === "pdf" ? "text-blue-500" : "text-indigo-500"}`}
              />
              <p className="font-bold text-lg">
                {extractionType === "pdf"
                  ? "Analyzing PDF Invoice..."
                  : "Reading Photo with AI..."}
              </p>
              <p className="text-xs text-slate-500 italic">
                Please wait, processing your data...
              </p>
            </div>
          </div>
        )}

        {notFoundAlert?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-orange-500 rounded-lg p-6 max-w-md shadow-2xl ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-orange-500 text-5xl flex-shrink-0">⚠️</div>
                <div>
                  <h3 className="text-orange-600 font-bold text-lg">
                    New Products Detected
                  </h3>
                  <p
                    className={`text-sm mt-2 leading-relaxed ${p.textSecondary}`}
                  >
                    {notFoundAlert.count} product(s) from your file are{" "}
                    <span className="text-orange-500 font-semibold">
                      not in the database
                    </span>
                    . They will be{" "}
                    <span className="text-green-500 font-semibold">
                      automatically added to Products
                    </span>{" "}
                    when you click Submit Bill.
                  </p>
                </div>
              </div>
              <div
                className={`rounded p-4 mb-5 max-h-48 overflow-y-auto ${p.isLight ? "bg-orange-50 border border-orange-200" : "bg-orange-900/20 border border-orange-700/50"}`}
              >
                <ul className="space-y-2">
                  {notFoundAlert.products?.map((prod, idx) => (
                    <li
                      key={idx}
                      className={`text-sm ${p.isLight ? "text-slate-700" : "text-orange-100"}`}
                    >
                      <span className="text-orange-500 font-bold">
                        Row {prod.row}:
                      </span>{" "}
                      "{prod.name}"
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => setNotFoundAlert(null)}
                className={`w-full px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnPrimary}`}
              >
                Got It! Continue Filling
              </button>
            </div>
          </div>
        )}

        {successModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div
              className={`border rounded-lg p-6 max-w-sm text-center ${p.isLight ? "bg-white border-green-300 shadow-xl" : "bg-[#0b1116] border-green-700"}`}
            >
              <FiCheck className="text-green-500 text-4xl mx-auto mb-4" />
              <p
                className={
                  p.isLight ? "text-green-700 font-medium" : "text-green-300"
                }
              >
                {typeof successModal === "object"
                  ? successModal.message
                  : successModal}
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div
              className={`border-2 border-red-500 rounded-lg p-6 max-w-md shadow-2xl ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-red-500 text-5xl flex-shrink-0">❌</div>
                <div className="flex-1">
                  <h3 className="text-red-600 font-bold text-lg">
                    Submission Error
                  </h3>
                  <p
                    className={`text-sm mt-3 leading-relaxed whitespace-pre-wrap ${p.textSecondary}`}
                  >
                    {errorMsg}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setErrorMsg("")}
                className={`w-full px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnPrimary}`}
              >
                Got It, Try Again
              </button>
            </div>
          </div>
        )}

        <div className={`rounded-lg overflow-hidden ${p.cardBg}`}>
          <div className={`px-5 py-4 ${p.headerBg}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FiShoppingBag className={p.sectionIcon} />
                <h2 className={`text-base font-bold ${p.textPrimary}`}>
                  Purchase Order
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setForm({ ...BLANK_FORM, items: [blankItem()] });
                    setEditingPurchaseId(null);
                    setErrorMsg("");
                    setSuccessModal(null);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  title="Reset form to start fresh"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition ${p.btnSecondary} hover:opacity-80`}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Refresh
                </button>
                <label
                  className={`cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition ${p.btnPdf}`}
                >
                  <FiUploadCloud /> Auto Fill via PDF
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={handlePdfUpload}
                    disabled={isExtracting}
                  />
                </label>
                <label className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition bg-indigo-600 hover:bg-indigo-700 text-white">
                  <FiUploadCloud /> Photo Fill
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={isExtracting}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-10 gap-3">
              <div className="relative md:col-span-2">
                <label className={p.labelText}>Supplier *</label>
                <input
                  ref={supplierAnchorRef}
                  type="text"
                  placeholder="Search supplier..."
                  value={form.account_name}
                  onChange={handleSupplierInput}
                  onKeyDown={handleSupplierKey}
                  onFocus={(e) => e.target.select()}
                  className={headerInputCls}
                />
                {showSupplierList && filteredSuppliers.length > 0 && (
                  <div
                    className={`absolute z-50 w-full mt-1 rounded shadow-lg max-h-40 overflow-y-auto ${p.dropdownBg}`}
                  >
                    {filteredSuppliers.map((s, i) => (
                      <div
                        key={s.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectSupplier(s);
                        }}
                        className={`px-3 py-2 text-sm cursor-pointer transition ${i === highlightedIdx ? p.dropdownActive : p.dropdownItem}`}
                      >
                        {s.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className={p.labelText}>Invoice No *</label>
                <input
                  type="text"
                  value={form.invoice_no}
                  onChange={(e) =>
                    setForm({ ...form, invoice_no: e.target.value })
                  }
                  className={headerInputCls}
                />
              </div>
              <div>
                <label className={p.labelText}>Invoice Date *</label>
                <input
                  type="date"
                  value={form.invoice_date}
                  onChange={(e) =>
                    setForm({ ...form, invoice_date: e.target.value })
                  }
                  style={{ colorScheme: p.isLight ? "light" : "dark" }}
                  className={headerInputCls}
                />
              </div>
              {purchaseSettings.show_place_of_supply && (
                <div>
                  <label className={p.labelText}>Place of Supply</label>
                  <select
                    value={form.place_of_supply}
                    onChange={(e) =>
                      setForm({ ...form, place_of_supply: e.target.value })
                    }
                    className={headerInputCls}
                  >
                    <option value="">Select...</option>
                    <option value="In State">In State</option>
                    <option value="Out State">Out State</option>
                  </select>
                </div>
              )}
              <div>
                <label className={p.labelText}>Mode</label>
                <select
                  value={form.bill_type}
                  onChange={(e) =>
                    setForm({ ...form, bill_type: e.target.value })
                  }
                  className={headerInputCls}
                >
                  <option value="">Select...</option>
                  {billTypes.map((bt, i) => (
                    <option key={i} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={p.labelText}>Remark</label>
                <input
                  type="text"
                  value={form.remark}
                  onChange={(e) => setForm({ ...form, remark: e.target.value })}
                  className={headerInputCls}
                />
              </div>
              <div>
                <label className={p.labelText}>Type</label>
                <select
                  value={form.payment_type}
                  onChange={(e) =>
                    setForm({ ...form, payment_type: e.target.value })
                  }
                  className={headerInputCls}
                >
                  <option value="Purchase">Purchase</option>
                  <option value="Credit Note">
                    Credit Note(Purchase Return)
                  </option>
                </select>
              </div>
            </div>
          </div>

          <div className={p.isLight ? "bg-white" : "bg-[#0b1116]"}>
            <div
              className={`px-5 py-2 flex items-center justify-between ${p.isLight ? "border-b border-slate-200" : "border-b border-slate-700"}`}
            >
              <span
                className={`font-semibold text-sm flex items-center gap-2 ${p.textPrimary}`}
              >
                <BsBoxSeam className={p.sectionIcon} /> Items
                {form.items.filter((i) => i._notInDb && i.product_name).length >
                  0 && (
                  <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-orange-500 text-white">
                    {
                      form.items.filter((i) => i._notInDb && i.product_name)
                        .length
                    }{" "}
                    new product(s) will be saved
                  </span>
                )}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={addRow}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnAdd}`}
                >
                  <FiPlus size={13} /> Add Row
                </button>
                {/* <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnImport}`}
                >
                  <FiDownload size={13} /> Import
                </button> */}
                <label className="cursor-pointer flex items-center gap-1 px-3 py-1 rounded text-xs transition text-white bg-red-600 hover:bg-red-700">
                  <FiUploadCloud size={13} /> Upload Data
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
                  <FiFileText size={13} /> Sample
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
                      className={`${p.rowBorder} ${p.rowHover} transition ${
                        item._notInDb && item.product_name
                          ? p.isLight
                            ? "bg-orange-50"
                            : "bg-orange-900/10"
                          : ""
                      }`}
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

          <div className={`px-5 py-3 ${p.summaryBg}`}>
            <div className="flex flex-wrap items-center gap-3">
              {[
                ...(purchaseSettings.show_tax
                  ? [
                      { label: "Taxable Amount", value: fmtR(taxableAmount) },
                      { label: "Tax Amount", value: fmtR(taxAmount) },
                    ]
                  : []),
                { label: "Sub Total", value: fmtR(subtotal) },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className={`flex-1 min-w-[110px] pr-4 ${p.divider}`}
                >
                  <p className={`text-xs mb-0.5 ${p.textSecondary}`}>{label}</p>
                  <p className={`text-base font-bold ${p.textPrimary}`}>
                    {value}
                  </p>
                </div>
              ))}

              <div className={`flex-1 min-w-[130px] pr-4 ${p.divider}`}>
                {purchaseSettings.show_discount &&
                !purchaseSettings.show_discount_amount ? (
                  // ── Disc% mode ──────────────────────────────────────────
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
                        const v = parseFloat(e.target.value) || 0;
                        const amt = parseFloat(
                          ((subtotal * v) / 100).toFixed(2),
                        );
                        setForm({ ...form, discount: v, discount_amount: amt });
                      }}
                      className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                    />
                  </>
                ) : (
                  // ── Disc₹ mode (default) ────────────────────────────────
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
                        const v = parseFloat(e.target.value) || 0;
                        const pct =
                          subtotal > 0
                            ? parseFloat(((v / subtotal) * 100).toFixed(2))
                            : 0;
                        setForm({ ...form, discount_amount: v, discount: pct });
                      }}
                      className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                    />
                  </>
                )}
              </div>
              <div className={`flex-1 min-w-[130px] pr-4 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Extra Charges
                </p>
                <input
                  type="number"
                  value={form.extra_charges}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      extra_charges: parseFloat(e.target.value) || 0,
                    })
                  }
                  className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                />
              </div>
              <div className={`flex-1 min-w-[100px] pr-4 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>Roundoff</p>
                <p
                  className={`text-base font-semibold ${roundoff >= 0 ? p.roundoffPos : p.roundoffNeg}`}
                >
                  {roundoff >= 0 ? "+" : ""}
                  {roundoff.toFixed(2)}
                </p>
              </div>
              <div className="flex flex-col items-stretch min-w-[160px]">
                <p className={`text-xs mb-0.5 ${p.toPayLabel}`}>
                  To Pay:{" "}
                  <span className={`text-lg font-bold ml-1 ${p.toPayAmount}`}>
                    {fmtR(total)}
                  </span>
                </p>
                <div className="flex gap-2">
                  {editingPurchaseId && (
                    <button
                      onClick={() => navigate("/my-purchases")}
                      className={`flex-1 px-3 py-1.5 rounded text-sm transition ${p.btnSecondary}`}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    onClick={handleSubmit}
                    disabled={saving}
                    className={`flex-1 px-4 py-1.5 rounded text-sm font-semibold transition disabled:opacity-60 ${p.btnPrimary}`}
                  >
                    {saving ? "Saving..." : "Submit Bill"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
