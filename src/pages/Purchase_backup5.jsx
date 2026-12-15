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
} from "react-icons/fi";
import { BsBoxSeam } from "react-icons/bs";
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
const safeStr = (val) =>
  val != null && val !== "" ? String(parseFloat(val)) : "";

// ✅ VALIDATION HELPER - Check if items have product_id
const validateItems = (items) => {
  const errors = [];

  items.forEach((item, idx) => {
    // Skip completely empty rows
    if (!item.product_name && !item._itemSearch) return;

    // Must have a product_id matched from DB
    if (!item.product_id || item.product_id === "" || item.product_id === 0) {
      errors.push({
        row: idx + 1,
        product_name: item.product_name || item._itemSearch || "Unknown",
        reason: `"${item.product_name || item._itemSearch}" is not found in Products database. Please add this product first or select from dropdown.`,
      });
    }
  });

  return errors;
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
  }, [visible, items]);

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
  }, [visible, items]);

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
  _notInDb: false, // ✅ flag for unmatched Excel rows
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

  const [suppliers, setSuppliers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allManufacturers, setAllManufacturers] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [successModal, setSuccessModal] = useState(null);
  const [mrpWarning, setMrpWarning] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notFoundAlert, setNotFoundAlert] = useState(null); // ✅ Popup alert for unmatched products
  const [searchParams] = useSearchParams();
  const transactionNumber = searchParams.get("transaction_number");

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
    place_of_supply: "",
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

  const mapItem = (i) => ({
    ...blankItem(),
    product_id: i.product_id || "",
    product_name: i.product_name || i.item_name || "",
    brand_id: i.brand_id || "",
    brand_name: i.brand_name || i.manufacturer || "",
    manufacturer_id: i.manufacturer_id || "",
    item_barcode: i.item_barcode || i.barcode_item || "",
    batch: i.batch_number || i.batch_no || i.batch || "",
    expiry: i.exp_date || i.expiry || "",
    hsn_code: i.hsn_code || "",
    uom: i.uom || i.unit || "",
    unit_price: safeStr(i.unit_price),
    discount: String(i.invoice_disc_per ?? i.scheme_per ?? i.discount ?? "0"),
    tax: String(i.tax ?? "0"),
    purchase_price: safeStr(i.purchase_price),
    profit: String(i.profit_per ?? i.profit ?? ""),
    selling_price: safeStr(i.sale_price || i.selling_price),
    mrp: safeStr(i.mrp),
    cases: i.cases || "1",
    pieces: i.pieces || "1",
    free_cases: i.free_cases || "0",
    free_pieces: i.free_pieces || "0",
    _itemSearch: i.product_name || i.item_name || "",
    _mfrSearch: i.brand_name || i.manufacturer || "",
    _excelUom: i._excelUom || "",
    _excelHsn: i._excelHsn || "",
    _excelExpiry: i._excelExpiry || "",
  });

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

      const useExcelUom = currentItem._excelUom
        ? currentItem._excelUom
        : item.uom || item.unit || "";
      const useExcelHsn = currentItem._excelHsn
        ? currentItem._excelHsn
        : item.hsn_code || item.hsn || "";
      const useExcelExpiry = currentItem._excelExpiry
        ? currentItem._excelExpiry
        : item.expiry || item.exp_date || item.expiry_date || "";

      items[idx] = {
        ...items[idx],
        product_id: item.id || item.product_id || "",
        product_name: itemName,
        _itemSearch: itemName,
        brand_id: item.brand_id || "",
        brand_name: item.brand_name || item.manufacturer || "",
        item_barcode: item.item_barcode || item.barcode || "",
        hsn_code: useExcelHsn,
        unit_price: safeStr(item.unit_price || item.purchase_price),
        selling_price: safeStr(item.sale_price || item.selling_price),
        mrp: safeStr(item.mrp),
        uom: useExcelUom,
        expiry: useExcelExpiry,
        tax: item.tax ? String(item.tax) : "0",
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
        _excelUom: "",
        _excelHsn: "",
        _excelExpiry: "",
        _notInDb: false, // ✅ clear warning flag when manually selected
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

  // ✅ FIXED EXCEL IMPORT - AUTO-MATCH product_id from allProducts
  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
        });

        const fmtDate = (v) => {
          if (!v) return "";
          if (typeof v === "number")
            return new Date((v - 25569) * 86400 * 1000)
              .toISOString()
              .split("T")[0];
          return String(v).trim();
        };

        const notFoundProducts = [];

        const imported = rows.map((r, rowIndex) => {
          const excelUom = String(r.uom || r.unit || "").trim();
          const excelHsn = String(r.hsn_code || r.hsn || "").trim();
          const excelExpiry = fmtDate(
            r.exp_date || r.expiry || r.expiry_date || "",
          );
          const excelProductName = String(r.product_name || "").trim();

          // ✅ AUTO-MATCH: find product in allProducts by name (case-insensitive)
          const matchedProduct = allProducts.find(
            (prod) =>
              (prod.name || prod.item_name || prod.product_name || "")
                .toLowerCase()
                .trim() === excelProductName.toLowerCase(),
          );

          if (!matchedProduct && excelProductName) {
            notFoundProducts.push({
              row: rowIndex + 1,
              name: excelProductName,
            });
          }

          const item = {
            ...blankItem(),
            // ✅ Set product_id if matched, else empty
            product_id: matchedProduct
              ? matchedProduct.id || matchedProduct.product_id || ""
              : "",
            product_name: excelProductName,
            item_barcode: String(r.item_barcode || "").trim(),
            batch: String(
              r.batch_number || r.batch || r.batch_num || "",
            ).trim(),
            expiry: excelExpiry,
            mrp: safeStr(r.mrp),
            unit_price: safeStr(r.unit_price),
            tax: String(r.tax ?? matchedProduct?.tax ?? "0").trim(),
            discount: String(r.discount || "0").trim(),
            profit: String(r.profit || "").trim(),
            hsn_code: excelHsn || matchedProduct?.hsn_code || "",
            uom: excelUom || matchedProduct?.uom || matchedProduct?.unit || "",
            brand_name: String(r.manufacturer || "").trim(),
            cases: String(r.cases || "1").trim(),
            pieces: String(r.pieces || "1").trim(),
            free_cases: String(r.free_cases || "0").trim(),
            free_pieces: String(r.free_pieces || "0").trim(),
            _itemSearch: excelProductName,
            _mfrSearch: String(r.manufacturer || "").trim(),
            _excelUom: excelUom,
            _excelHsn: excelHsn,
            _excelExpiry: excelExpiry,
            _isExcelData: true,
            // ✅ Flag unmatched rows so we can highlight them red
            _notInDb: !matchedProduct && !!excelProductName,
          };

          const rate = parseFloat(item.unit_price) || 0;
          const discPer = parseFloat(item.discount) || 0;
          const taxPer = parseFloat(item.tax) || 0;
          const profitPer = parseFloat(item.profit) || 0;
          const basePrice = rate * (1 - discPer / 100);
          const buyPrice = basePrice * (1 + taxPer / 100);
          const salePrice = buyPrice * (1 + profitPer / 100);
          item.purchase_price = parseFloat(buyPrice.toFixed(2));
          item.selling_price = parseFloat(salePrice.toFixed(2));

          return item;
        });

        setForm((f) => ({ ...f, items: [...f.items, ...imported] }));

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        // ✅ SHOW POPUP ALERT IF PRODUCTS NOT FOUND
        if (notFoundProducts.length > 0) {
          setNotFoundAlert({
            show: true,
            count: notFoundProducts.length,
            products: notFoundProducts,
          });
        } else {
          setErrorMsg("");
          setSuccessModal(
            `✅ Imported ${imported.length} items! All products matched successfully.`,
          );
          setTimeout(() => setSuccessModal(null), 2000);
        }
      } catch (error) {
        console.error("Excel parse error:", error);
        setErrorMsg("Failed to import Excel file");
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadSampleExcel = () => {
    const sampleData = [
      {
        product_name: "",
        unit_price: "",
        tax: "",
        discount: "",
        profit: "",
        mrp: "",
        batch_number: "",
        exp_date: "",
        hsn_code: "",
        uom: "",
        manufacturer: "",
        cases: "",
        pieces: "",
        free_cases: "",
        free_pieces: "",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Items");
    XLSX.writeFile(wb, "purchase_sample.xlsx");

    setSuccessModal("✅ Sample file downloaded!");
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
  const roundedTotal = Math.round(preRoundTotal);
  const roundoff = parseFloat((roundedTotal - preRoundTotal).toFixed(2));
  const total = preRoundTotal + roundoff;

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

    // ✅ Validate all items have product_id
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

  const performSave = async () => {
    setSaving(true);
    const isUpdate = !!editingPurchaseId;
    try {
      const masterDataVal =
        form.payment_type === "Credit Note" ? "credit_note" : "purchases";

      // ✅ Only save items that have product_id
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
        items: itemsToSave.map((i) => {
          const rate = parseFloat(i.unit_price || 0);
          const discPer = parseFloat(i.discount || 0);
          const taxPer = parseFloat(i.tax || 0);
          const profitPer = parseFloat(i.profit || 0);
          const cases = parseFloat(i.cases || 1);
          const pieces = parseFloat(i.pieces || 1);
          const freeCases = parseFloat(i.free_cases || 0);
          const freePcs = parseFloat(i.free_pieces || 0);
          const freeQty =
            freeCases === 0 && freePcs > 0 ? freePcs : freeCases * freePcs;
          const schemeAmt = parseFloat(((rate * discPer) / 100).toFixed(2));
          const basePrice = parseFloat((rate * (1 - discPer / 100)).toFixed(2));
          const purchasePrice = parseFloat(
            (basePrice * (1 + taxPer / 100)).toFixed(2),
          );
          const profitValue = parseFloat(
            ((purchasePrice * profitPer) / 100).toFixed(2),
          );
          const salePrice = parseFloat(
            (purchasePrice * (1 + profitPer / 100)).toFixed(2),
          );
          const paidQty = cases * pieces;
          const taxableVal = parseFloat((paidQty * basePrice).toFixed(2));
          const taxVal = parseFloat(((taxableVal * taxPer) / 100).toFixed(2));
          const subtotalVal = parseFloat((paidQty * purchasePrice).toFixed(2));

          return {
            product_id: i.product_id,
            product_name: i.product_name,
            hsn_code: i.hsn_code || i._excelHsn || "",
            batch_no: i.batch,
            expiry: i.expiry || i._excelExpiry || "",
            uom: i.uom || i._excelUom || "",
            manufacturer: i.brand_name || "",
            manufacturer_id: i.manufacturer_id || "",
            mrp: parseFloat(i.mrp || 0),
            group: "",
            unit_price: rate,
            scheme_per: discPer,
            scheme_amt: schemeAmt,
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
            free_qty: freeQty,
            taxable_value: taxableVal,
            subtotal: subtotalVal,
          };
        }),
      };

      const res = await axios.post(`${API_BASE}/purchase.php`, payload);
      if (res.data.status === "success") {
        const txnNumber =
          res.data.transaction_number ||
          form.transaction_number ||
          payload.transaction_number;
        setSuccessModal(res.data.message || "✅ Purchase saved successfully!");
        setTimeout(() => {
          setSuccessModal(null);
          if (isUpdate) navigate("/my-purchases");
          else {
            setForm({ ...BLANK_FORM, items: [blankItem()] });
            setEditingPurchaseId(null);
            navigate(`/purchase-invoice/${txnNumber}?print=true`);
          }
        }, 1500);
      } else {
        setErrorMsg(res.data.message || "❌ Save failed");
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message);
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
      // ✅ Red border + background for unmatched Excel rows
      const notInDbClass = item._notInDb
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
            title={
              item._notInDb
                ? `"${item.product_name}" not found in Products database. Please select from dropdown.`
                : ""
            }
          />
          {/* ✅ Small warning icon for unmatched rows */}
          {item._notInDb && (
            <span
              className="absolute right-1 top-1/2 -translate-y-1/2 text-red-500 text-xs"
              title="Product not in database"
            >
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
        (parseFloat(item.purchase_price) || 0);
      return <div className={p.calcNeutral}>{fmtR(sub)}</div>;
    }
    if (col.type === "percent") {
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
    }
    if (col.type === "date") {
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
    }
    if (col.type === "number") {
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
    }
    if (col.type === "text") {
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
    }
    if (col.type === "action") {
      return (
        <button
          onClick={() => deleteRow(idx)}
          className="text-red-400 hover:text-red-600 transition"
          title="Delete row"
        >
          <FiTrash2 size={16} />
        </button>
      );
    }
    return <div className={p.textPrimary}>{item[col.key]}</div>;
  };

  return (
    <div className={`min-h-screen ${p.pageBg} ${p.textPrimary}`}>
      <div className="p-6 flex flex-col gap-0">
        {editingPurchaseId && (
          <div
            className={`mb-3 p-4 rounded-lg flex items-center gap-2 ${p.editBanner}`}
          >
            <FiAlertCircle />
            <span className="font-semibold">
              Editing Purchase #{editingPurchaseId}
            </span>
          </div>
        )}

        {/* ✅ PRODUCTS NOT FOUND POPUP ALERT */}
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
                    {notFoundAlert.count} product(s) from your Excel file{" "}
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
                <div className="text-red-600 text-xs font-bold mb-3 uppercase">
                  Missing Products:
                </div>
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

              <div
                className={`rounded p-3 mb-5 ${p.isLight ? "bg-blue-50 border border-blue-200" : "bg-blue-900/20 border border-blue-700/30"}`}
              >
                <p
                  className={`text-xs ${p.isLight ? "text-blue-700" : "text-blue-200"}`}
                >
                  <strong>What to do:</strong> Add these products to your
                  Products master first, then import the Excel file again. Or
                  manually select the correct product from the dropdown for each
                  red highlighted row.
                </p>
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

        {/* SUCCESS MODAL */}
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
                {successModal}
              </p>
            </div>
          </div>
        )}

        {/* MRP WARNING MODAL */}
        {mrpWarning?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div
              className={`border-2 border-amber-500 rounded-lg p-6 max-w-md shadow-2xl ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="text-amber-500 text-5xl flex-shrink-0">⚠️</div>
                <div>
                  <h3 className="text-amber-600 font-bold text-lg">
                    Sale Price Exceeds MRP
                  </h3>
                  <p
                    className={`text-sm mt-2 leading-relaxed ${p.textSecondary}`}
                  >
                    One or more items have a{" "}
                    <span className="text-red-500 font-semibold">
                      sale price higher than their MRP
                    </span>
                    . This is not allowed.
                  </p>
                </div>
              </div>
              <div
                className={`rounded p-3 mb-5 max-h-40 overflow-y-auto ${p.isLight ? "bg-amber-50 border border-amber-200" : "bg-slate-900/50 border border-amber-700/30"}`}
              >
                <div className="text-amber-600 text-xs font-semibold mb-2">
                  Problematic Items:
                </div>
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
                        Sale Price:{" "}
                        <span className="text-red-500 font-bold">
                          ₹{parseFloat(item.selling_price).toFixed(2)}
                        </span>
                        <br />
                        MRP:{" "}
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
                Go Back & Fix
              </button>
              <p className={`text-center text-xs mt-3 ${p.textMuted}`}>
                Please adjust the sale prices to be ≤ MRP
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            className={`mb-3 p-4 rounded-lg flex items-start gap-2 ${p.errorBanner}`}
          >
            <FiAlertCircle className="mt-0.5 flex-shrink-0" />
            <div className="flex-1 whitespace-pre-line text-sm">{errorMsg}</div>
            <button
              onClick={() => setErrorMsg("")}
              className="ml-auto flex-shrink-0"
            >
              <FiX />
            </button>
          </div>
        )}

        <div className={`rounded-lg overflow-hidden ${p.cardBg}`}>
          {/* TOP FORM */}
          <div className={`px-5 py-4 ${p.headerBg}`}>
            <div className="flex items-center gap-2 mb-3">
              <FiShoppingBag className={p.sectionIcon} />
              <h2 className={`text-base font-bold ${p.textPrimary}`}>
                Purchase Order
              </h2>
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
                  onFocus={(e) => e.target.select()}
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
                  onFocus={(e) => e.target.select()}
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
                  onFocus={(e) => e.target.select()}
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

          {/* ITEMS TABLE */}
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
                  title="Add a new row"
                >
                  <FiPlus size={13} /> Add Row
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnImport}`}
                  title="Import Excel file to auto-fill items"
                >
                  <FiDownload size={13} /> Import
                </button>
                <button
                  onClick={downloadSampleExcel}
                  className={`flex items-center gap-1 px-3 py-1 rounded text-xs transition ${p.btnSample}`}
                  title="Download sample Excel template"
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
                      className={`${p.rowBorder} ${p.rowHover} transition ${
                        // ✅ Highlight entire row red if product not in DB
                        item._notInDb
                          ? p.isLight
                            ? "bg-red-50"
                            : "bg-red-900/10"
                          : ""
                      }`}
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

          {/* SUMMARY BAR */}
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
                  placeholder="Discount %"
                  value={form.discount}
                  onChange={(e) => {
                    let v = e.target.value;
                    if (form.discount === 0 && v.length > 1 && v !== "0.")
                      v = v.substring(1);
                    setForm({ ...form, discount: parseFloat(v) || 0 });
                  }}
                  onFocus={(e) => e.target.select()}
                  className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800 focus:border-sky-500" : "bg-[#0a0f14] border-slate-700 text-white focus:border-blue-500"}`}
                />
              </div>
              <div className={`flex-1 min-w-[130px] pr-4 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                  Additional Charges
                </p>
                <input
                  type="number"
                  placeholder="0"
                  value={form.extra_charges}
                  onChange={(e) => {
                    let v = e.target.value;
                    if (form.extra_charges === 0 && v.length > 1 && v !== "0.")
                      v = v.substring(1);
                    setForm({ ...form, extra_charges: parseFloat(v) || 0 });
                  }}
                  onFocus={(e) => e.target.select()}
                  className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800 focus:border-sky-500" : "bg-[#0a0f14] border-slate-700 text-white focus:border-blue-500"}`}
                />
              </div>
              <div className={`flex-1 min-w-[100px] pr-4 ${p.divider}`}>
                <p className={`text-xs mb-0.5 ${p.textSecondary}`}>Roundoff</p>
                <p
                  className={`text-base font-semibold ${roundoff > 0 ? p.roundoffPos : roundoff < 0 ? p.roundoffNeg : p.roundoffZero}`}
                >
                  {roundoff > 0 ? "+" : ""}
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
                    {saving
                      ? "Saving..."
                      : editingPurchaseId
                        ? "Update"
                        : "Submit Bill"}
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
