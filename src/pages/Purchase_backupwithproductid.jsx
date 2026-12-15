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
  brand_id: "",
  brand_name: "",
  item_barcode: "",
  batch: "",
  expiry: "",
  hsn_code: "",
  uom: "",
  unit_price: "",
  discount: "0",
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

const editableCols = COLS.filter((c) =>
  ["number", "text", "item", "percent", "date", "manufacturer"].includes(
    c.type,
  ),
).map((c) => c.key);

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
    extra_charges: 0,
    adjustment_amount: 0,
    invoice_value: 0,
    bill_type: "",
    remark: "",
    customer_id: "",
    items: [blankItem()],
  };

  const [form, setForm] = useState(BLANK_FORM);

  const mapItem = (i) => {
    const excelProduct = i.product_name || i["Item Name"] || "";

    // ✅ If product_id already exists (from DB load), use it directly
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

    // ✅ Use existing product_id from DB, or matched product's id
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

    // ── Parse all incoming values ──────────────────────────────────────────
    const rateRaw = parseFloat(i.unit_price || i["Rate"] || i.rate || 0);
    const discPer = parseFloat(i.discount || i["Disc%"] || i.scheme_per || 0);
    const taxPer = parseFloat(i.tax || i["Tax %"] || 0);
    const mrpRaw = parseFloat(i.mrp || i["MRP"] || 0);
    const salePriceRaw = parseFloat(
      i.selling_price || i["Sale Price"] || i["Selling Price"] || 0,
    );
    const buyPriceRaw = parseFloat(i.purchase_price || i["Buy Price"] || 0);

    // ── Back-calculate Rate (unit_price) when it is missing ───────────────
    // Priority: explicit Rate > back-calc from Buy Price > back-calc from Sale Price > back-calc from MRP
    let rate = rateRaw;
    let buyPrice = buyPriceRaw;
    let salePrice = salePriceRaw;

    if (rate <= 0 && buyPrice > 0) {
      // Buy Price = Rate × (1 - disc%) × (1 + tax%)  →  Rate = BuyPrice / ((1-disc%)×(1+tax%))
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((buyPrice / divisor).toFixed(2)) : 0;
    }

    if (rate <= 0 && salePrice > 0) {
      // Assume 0% profit margin: Sale Price ≈ Buy Price = Rate × (1-disc%) × (1+tax%)
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((salePrice / divisor).toFixed(2)) : 0;
    }

    if (rate <= 0 && mrpRaw > 0) {
      // Last resort: back-calc from MRP (MRP is typically Sale Price ceiling)
      const divisor = (1 - discPer / 100) * (1 + taxPer / 100);
      rate = divisor > 0 ? parseFloat((mrpRaw / divisor).toFixed(2)) : 0;
    }

    // ── Now compute Buy Price & Sale Price from the resolved Rate ─────────
    const basePrice = rate * (1 - discPer / 100); // after item discount
    const computedBuyPrice = parseFloat(
      (basePrice * (1 + taxPer / 100)).toFixed(2),
    );

    // Use explicit buyPrice if given, else computed
    buyPrice = buyPriceRaw > 0 ? buyPriceRaw : computedBuyPrice;

    // ── Profit % ──────────────────────────────────────────────────────────
    let calculatedProfit = 0;
    if (salePrice > 0 && buyPrice > 0) {
      calculatedProfit = parseFloat(
        ((salePrice / buyPrice - 1) * 100).toFixed(2),
      );
    }

    // If no explicit sale price, keep sale price = buy price (0% profit)
    if (salePrice <= 0) salePrice = buyPrice;

    return {
      _id: Date.now() + Math.random(),
      product_id: productId,
      product_name: excelProduct,
      brand_id: mfrId,
      brand_name: mfrName,
      item_barcode: i.item_barcode || i["Barcode"] || "",
      batch: i.batch || i["Batch"] || "",
      expiry: expiryFormatted,
      hsn_code: hsn,
      uom: uom,
      unit_price: safeStr(rate),
      discount: safeStr(discPer),
      tax: safeStr(taxPer),
      purchase_price: safeStr(buyPrice),
      profit: calculatedProfit,
      selling_price: safeStr(salePrice),
      mrp: safeStr(mrpRaw),
      cases: safeStr(i.cases || i["Cases"] || 1),
      pieces: safeStr(i.pieces || i["Pcs"] || i["Qty"] || i["Pieces"] || 1),
      free_cases: safeStr(i.free_cases || i["Free Cases"] || 0),
      free_pieces: safeStr(i.free_pieces || i["Free Pieces"] || 0),
      offer_on: safeStr(i.offer_on || 0),
      offer_to: safeStr(i.offer_to || 0),
      offer_eligible: safeStr(i.offer_eligible || 0),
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
    };
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [sr, br, pr, mr] = await Promise.all([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
          axios.get(`${API_BASE}/products.php?action=get`),
          axios.get(`${API_BASE}/manufacturers.php?action=get`),
        ]);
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
      const it = { ...items[idx], [field]: value };
      const rate = parseFloat(it.unit_price) || 0;
      const discPer = parseFloat(it.discount) || 0;
      const taxPer = parseFloat(it.tax) || 0;
      const profitPer = parseFloat(it.profit) || 0;

      if (field === "unit_price") {
        it.unit_price = parseFloat(value) || 0;
        const newBasePrice = parseFloat(value) * (1 - discPer / 100);
        const newBuyPrice = newBasePrice * (1 + taxPer / 100);
        it.purchase_price = parseFloat(newBuyPrice.toFixed(2));
        it.selling_price = parseFloat(
          (newBuyPrice * (1 + profitPer / 100)).toFixed(2),
        );
      } else if (field === "discount") {
        it.discount = parseFloat(value) || 0;
        const newBasePrice = rate * (1 - parseFloat(value) / 100);
        const newBuyPrice = newBasePrice * (1 + taxPer / 100);
        it.purchase_price = parseFloat(newBuyPrice.toFixed(2));
        it.selling_price = parseFloat(
          (newBuyPrice * (1 + profitPer / 100)).toFixed(2),
        );
      } else if (field === "tax") {
        it.tax = parseFloat(value) || 0;
        const newBasePrice = rate * (1 - discPer / 100);
        const newBuyPrice = newBasePrice * (1 + parseFloat(value) / 100);
        it.purchase_price = parseFloat(newBuyPrice.toFixed(2));
        it.selling_price = parseFloat(
          (newBuyPrice * (1 + profitPer / 100)).toFixed(2),
        );
      } else if (field === "purchase_price") {
        const newBuyPrice = parseFloat(value) || 0;
        const basePriceAfterTax = newBuyPrice / (1 + taxPer / 100);
        const calculatedRate = basePriceAfterTax / (1 - discPer / 100);
        it.unit_price = parseFloat(calculatedRate.toFixed(2));
        it.purchase_price = parseFloat(newBuyPrice.toFixed(2));
        it.selling_price = parseFloat(
          (newBuyPrice * (1 + profitPer / 100)).toFixed(2),
        );
      } else if (field === "profit") {
        it.profit = parseFloat(value) || 0;
        const newBasePrice = rate * (1 - discPer / 100);
        const newBuyPrice = newBasePrice * (1 + taxPer / 100);
        it.selling_price = parseFloat(
          (newBuyPrice * (1 + parseFloat(value) / 100)).toFixed(2),
        );
      } else if (field === "selling_price") {
        it.selling_price = parseFloat(value) || 0;
        const newBasePrice = rate * (1 - discPer / 100);
        const newBuyPrice = newBasePrice * (1 + taxPer / 100);
        if (newBuyPrice > 0) {
          const newProfit = (parseFloat(value) / newBuyPrice - 1) * 100;
          it.profit = parseFloat(newProfit.toFixed(2));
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
      const next =
        e.key === "ArrowUp"
          ? Math.min(100, Math.floor(current) + 1)
          : Math.max(0, Math.ceil(current) - 1);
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
      };
      return { ...f, items };
    });
  };

  const selectItem = (idx, item) => {
    const itemName = item.name || item.item_name || item.product_name || "";
    setForm((f) => {
      const items = [...f.items];
      const currentItem = items[idx];

      // ✅ Preserve EVERYTHING from current row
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

      items[idx] = {
        ...items[idx], // ✅ Keep EVERYTHING first
        // Only update product-specific info
        product_id: item.id || item.product_id || "",
        product_name: itemName,
        _itemSearch: itemName,
        brand_id: item.brand_id || currentItem.brand_id || "",
        brand_name:
          item.brand_name || item.manufacturer || currentItem.brand_name || "",
        item_barcode:
          item.item_barcode || item.barcode || currentItem.item_barcode || "",
        hsn_code: useExcelHsn,
        uom: useExcelUom,
        expiry: useExcelExpiry || currentItem.expiry || "",
        // ✅ KEEP existing values if they were already entered
        tax:
          currentItem.tax && currentItem.tax !== "0"
            ? currentItem.tax
            : item.tax
              ? String(item.tax)
              : "0",
        unit_price:
          currentItem.unit_price ||
          safeStr(item.unit_price || item.purchase_price),
        mrp: currentItem.mrp || safeStr(item.mrp),
        discount: currentItem.discount, // ✅ Keep discount
        purchase_price: currentItem.purchase_price, // ✅ Keep purchase price
        profit: currentItem.profit, // ✅ Keep profit
        selling_price: currentItem.selling_price, // ✅ Keep selling price
        // Close dropdowns
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
        _excelUom: "",
        _excelHsn: "",
        _excelExpiry: "",
        _notInDb: false,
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

  // ✅ SINGLE, CLEAN handleUploadOldData — duplicate removed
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

          const firstDataRow = rows[1] || [];
          const supplierName =
            supplierCol >= 0
              ? String(firstDataRow[supplierCol] || "Old Data Import")
              : "Old Data Import";
          const billDate =
            dateCol >= 0
              ? convertDateFormat(firstDataRow[dateCol]) || todayStr()
              : todayStr();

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
            const mobile = mobileCol >= 0 ? String(row[mobileCol] || "") : "";
            const gstin = gstinCol >= 0 ? String(row[gstinCol] || "") : "";

            if (!productName) continue;

            if (!grouped[invoiceNo]) grouped[invoiceNo] = [];

            grouped[invoiceNo].push({
              product_name: productName,
              supplier_name: supplierName,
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

          for (const [invoiceNo, items] of Object.entries(grouped)) {
            const rowSupplierName =
              items[0]?.supplier_name || "Old Data Import";
            const matchedCustomer = suppliers.find(
              (s) =>
                normalize(s.account_name || s.name || "") ===
                normalize(rowSupplierName),
            );

            const mappedItems = items
              .map((item) => {
                const matchedProduct = allProducts.find(
                  (p) =>
                    normalize(p.product_name || p.item_name || p.name) ===
                    normalize(item.product_name),
                );

                if (!matchedProduct) {
                  console.warn("❌ Skipped:", item.product_name);
                  return null;
                }

                return {
                  product_id: matchedProduct.id || matchedProduct.product_id,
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
                  selling_price: item.sale_price || 0,
                  profit: 0,
                };
              })
              .filter(Boolean);

            if (mappedItems.length === 0) {
              console.warn("❌ Skipped invoice:", invoiceNo);
              continue;
            }

            payload.itemsData.push({
              transaction_number: `OLD-DATA-${Date.now()}-${invoiceNo.replace(/[^a-zA-Z0-9]/g, "").substring(0, 10)}`,
              invoice_no: invoiceNo,
              bill_date: billDate,
              customer_id:
                matchedCustomer?.id || matchedCustomer?.customer_id || 0,
              customer_name: rowSupplierName,
              customer_mobile: items[0]?.mobile || "",
              roundoff: 0,
              gstin_number: items[0]?.gstin || "",
              payment_mode: "Credit",
              master_data: "purchases",
              updated_by_id: currentUserId || 1,
              updated_by_name: currentUserName || "Admin",
              items: mappedItems,
            });

            totalItems += items.length;
          }

          console.log(
            "Sending payload:",
            payload.itemsData.length,
            "invoices,",
            totalItems,
            "items",
          );

          const res = await axios.post(`${API_BASE}/purchase.php`, payload, {
            headers: { "Content-Type": "application/json" },
          });

          if (res.data.status === "success") {
            setSuccessModal(
              `✅ SUCCESS! ${totalItems} items imported\n${payload.itemsData.length} invoices created`,
            );
            setTimeout(() => setSuccessModal(null), 2500);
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

        // REPLACE WITH:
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
  const discountAmt = (subtotal * (parseFloat(form.discount) || 0)) / 100;
  const preRoundTotal =
    subtotal - discountAmt + Number(form.extra_charges || 0);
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

  const handleSubmit = async () => {
    if (!form.account_name || !form.invoice_no || !form.invoice_date) {
      setErrorMsg("❌ Supplier, Invoice No, and Date are required");
      return;
    }
    if (!form.supplier_id) {
      setErrorMsg("❌ Please select a supplier from the dropdown list");
      return;
    }

    const validationErrors = validateItems(form.items);
    if (validationErrors.length > 0) {
      const issues = validationErrors
        .map((x) => `• Row ${x.row}: ${x.reason}`)
        .join("\n");
      setErrorMsg(
        `❌ Cannot submit — ${validationErrors.length} product(s) not matched in database:\n\n${issues}`,
      );
      return;
    }

    const itemsWithHighSalePrice = form.items.filter((i) => {
      const salePrice = parseFloat(i.selling_price || 0);
      const mrp = parseFloat(i.mrp || 0);
      return i.product_id && mrp > 0 && salePrice > mrp;
    });

    if (itemsWithHighSalePrice.length > 0) {
      setMrpWarning({ show: true, items: itemsWithHighSalePrice });
      return;
    }

    await performSave();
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

  const performSave = async () => {
    setSaving(true);
    const isUpdate = !!editingPurchaseId;
    try {
      const masterDataVal =
        form.payment_type === "Credit Note" ? "credit_note" : "purchases";
      const itemsToSave = form.items.filter((i) => i.product_id);

      const payload = {
        transaction_number: form.transaction_number || "",
        master_data: masterDataVal,
        payment_type: form.payment_type,
        invoice_no: form.invoice_no,
        bill_date: form.invoice_date,
        supplier_id: form.supplier_id,
        customer_id: form.customer_id,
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
        invoice_disc_per: parseFloat(form.discount) || 0,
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
          const salePrice = parseFloat(
            (purchasePrice * (1 + profitPer / 100)).toFixed(2),
          );
          const qty = (parseFloat(i.cases) || 1) * (parseFloat(i.pieces) || 1);
          return {
            product_id: i.product_id,
            product_name: i.product_name,
            hsn_code: i.hsn_code,
            batch_no: i.batch,
            expiry: i.expiry || "",
            uom: i.uom,
            manufacturer: i.brand_name || "",
            mrp: parseFloat(i.mrp || 0),
            unit_price: rate,
            scheme_per: discPer,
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

  const renderCell = (item, idx, col) => {
    if (col.type === "sno")
      return <div className={p.textSecondary}>{idx + 1}</div>;

    if (col.type === "item") {
      const anchorKey = `anchor-${idx}`;
      const productMissing = !item.product_id || item.product_id === "";
      const notInDbClass =
        productMissing && item.product_name
          ? p.isLight
            ? "border-red-400 bg-red-50"
            : "border-red-500 bg-red-900/20"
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
          {productMissing && item.product_name && (
            <span className="absolute right-1 top-1/2 -translate-y-1/2 text-red-500 text-xs">
              ⚠️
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
            if (item[col.key] === "0" && v.length > 1) v = v.substring(1);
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
              className={`border-2 border-red-500 rounded-lg p-6 max-w-md shadow-2xl ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-red-500 text-5xl flex-shrink-0">❌</div>
                <div>
                  <h3 className="text-red-600 font-bold text-lg">
                    Products Not Found in Database
                  </h3>
                  <p
                    className={`text-sm mt-2 leading-relaxed ${p.textSecondary}`}
                  >
                    {notFoundAlert.count} product(s) from your file{" "}
                    <span className="text-red-500 font-semibold">
                      were not found
                    </span>{" "}
                    in your Products database.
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
                      className={`text-sm ${p.isLight ? "text-slate-700" : "text-red-100"}`}
                    >
                      <span className="text-red-500 font-bold">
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
                Got It! Let Me Fix It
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
                  <option value="Credit Note">Credit Note</option>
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
              </span>
              <div className="flex gap-2">
                <button
                  onClick={addRow}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnAdd}`}
                >
                  <FiPlus size={13} /> Add Row
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnImport}`}
                >
                  <FiDownload size={13} /> Import
                </button>
                <label className="cursor-pointer flex items-center gap-1 px-3 py-1 rounded text-xs transition text-white bg-red-600 hover:bg-red-700">
                  <FiUploadCloud size={13} /> Upload Old Data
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
                    {COLS.map((col) => (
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
                      className={`${p.rowBorder} ${p.rowHover} transition ${item._notInDb ? (p.isLight ? "bg-red-50" : "bg-red-900/10") : ""}`}
                    >
                      {COLS.map((col) => (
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
                { label: "Taxable Amount", value: fmtR(taxableAmount) },
                { label: "Tax Amount", value: fmtR(taxAmount) },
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
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Discount Amt: {fmtR(discountAmt)}
                </p>
                <input
                  type="number"
                  value={form.discount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      discount: parseFloat(e.target.value) || 0,
                    })
                  }
                  className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                />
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
