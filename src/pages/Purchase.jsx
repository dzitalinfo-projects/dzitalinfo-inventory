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
    FiPrinter,
    FiZap,
    FiRefreshCw,
  } from "react-icons/fi";
  import { BsBoxSeam } from "react-icons/bs";
  import { useTheme } from "../context/ThemeContext";
  import PaymentSplit, { buildPayments, paymentLabel, blankPayRows } from "../components/PaymentSplit";

  // --- HELPERS ---
  const fmtR = (v) => `₹${Number(v || 0).toFixed(2)}`;
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const safeStr = (val) =>
    val != null && val !== "" ? String(parseFloat(val)) : "";

  // Remove dropdown-only fields before saving a draft
  const stripItemForDraft = (it) => {
    const {
      _items, _showItems, _itemHighlight,
      _mfrItems, _showMfr, _mfrHighlight,
      ...rest
    } = it;
    return rest;
  };

  if (typeof document !== "undefined") {
    const hideSpinnersStyle = document.createElement("style");
    hideSpinnersStyle.innerHTML = `
      input[type="number"]::-webkit-outer-spin-button,
      input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
      input[type="number"] { -moz-appearance: textfield; }
    `;
    document.head.appendChild(hideSpinnersStyle);
  }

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

  // Number input: 0 anedi placeholder ga chupistundi, leading zero (010 / 05) raadu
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

  // ── THEME PALETTE ────────────────────────────────────────────
  function usePalette() {
    const { theme } = useTheme();
    const isLight = theme === "light";
    return useMemo(
      () => ({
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
        sectionIcon: isLight ? "text-sky-500" : "text-blue-400",
        thText: isLight ? "text-slate-500" : "text-slate-400",
        toPayLabel: isLight ? "text-slate-500" : "text-slate-400",
        toPayAmount: isLight ? "text-sky-600" : "text-red-400",
      }),
      [isLight],
    );
  }

  // ── ProductDropdown ──────────────────────────────────────────
  const ProductDropdown = React.memo(function ProductDropdown({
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
              {(prod.brand_name || prod.brand) && (
                <span style={{ opacity: 0.85, fontWeight: 600 }}>
                  {" "}({prod.brand_name || prod.brand})
                </span>
              )}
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
              {prod.shortten_name && (
                <span
                  style={{
                    color: i === highlight ? "#fde68a" : "#fbbf24",
                    fontWeight: 600,
                  }}
                >
                  Code: {prod.shortten_name}
                </span>
              )}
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
  });

  // ── ManufacturerDropdown ─────────────────────────────────────
  const ManufacturerDropdown = React.memo(function ManufacturerDropdown({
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
  });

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
    imei: "",
    strips: "",
    strip_amt: "",
    tax_amount: "",
    taxable_amount: "",
    whole_sale_profit: "",
    whole_sale_price: "",
    whole_sale_price: "",
    _wsTouched: false,
  });

  const calcManualSubtotal = (taxable, tax) => {
    const t = parseFloat(taxable) || 0;
    const x = parseFloat(tax) || 0;
    if (taxable === "" && tax === "") return "";
    return (t + x).toFixed(2);
  };

  const BLANK_MANUAL = {
    taxable: "",
    tax: "",
    subtotal: "",
    roundoff: "",
    toPay: "",
  };

  const COLS = [
    { key: "sno", label: "#", w: 36, type: "sno", align: "center" },
    {
      key: "product_name",
      label: "Product",
      w: 320,
      type: "item",
      align: "left",
    },
    { key: "uom", label: "UOM", w: 75, type: "text", align: "center" },
    { key: "hsn_code", label: "HSN", w: 80, type: "text", align: "center" },
    { key: "batch", label: "Batch", w: 90, type: "text", align: "center" },
    { key: "imei", label: "IMEI", w: 130, type: "text", align: "center" },
    { key: "expiry", label: "Expiry", w: 110, type: "date", align: "center" },
    {
      key: "brand_name",
      label: "Manufacturer",
      w: 140,
      type: "manufacturer",
      align: "left",
    },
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
    { key: "tax_amount", label: "Tax₹", w: 85, type: "number", align: "right" },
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

  export default function Purchase() {
    const navigate = useNavigate();
    const p = usePalette();
    const fileInputRef = useRef(null);
    const pdfInputRef = useRef(null);
    const photoInputRef = useRef(null);
    const oldDataInputRef = useRef(null);

    const [suppliers, setSuppliers] = useState([]);
    const [allManufacturers, setAllManufacturers] = useState([]);
    const [billTypes, setBillTypes] = useState([]);
    const [filteredSuppliers, setFilteredSuppliers] = useState([]);
    const [showSupplierList, setShowSupplierList] = useState(false);
    const [highlightedIdx, setHighlightedIdx] = useState(-1);
    const [editingPurchaseId, setEditingPurchaseId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [isExtracting, setIsExtracting] = useState(false);
    const [successModal, setSuccessModal] = useState(null);
    const [printModal, setPrintModal] = useState(null);
    const [mrpWarning, setMrpWarning] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [notFoundAlert, setNotFoundAlert] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [loadingStep, setLoadingStep] = useState("Connecting...");
    const [extractionType, setExtractionType] = useState("");
    const [hasDismissedPriceAlert, setHasDismissedPriceAlert] = useState(false);
    const [showPriceWarningModal, setShowPriceWarningModal] = useState(false);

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
      show_rate: true,
      show_margin: true,
      show_cases: true,
      show_pieces: true,
      show_free_qty: true,
      show_imei: true,
      show_strips: false,
      show_strip_amt: false,
      show_tax_amount: false,
      show_taxable_amount: false,
      purchase_item_mode: true,
      whole_sale_eligible: false,
    });

    const supplierAnchorRef = useRef(null);
    const supplierDropdownRef = useRef(null);

    const allProductsRef = useRef([]);
    const productsReadyRef = useRef(false);
    const productCacheRef = useRef({});

    const parseSettings = useCallback(
      (c) => ({
        show_place_of_supply:
          c.show_place_of_supply !== "0" && c.show_place_of_supply !== 0,
        show_uom: c.show_uom !== "0" && c.show_uom !== 0,
        show_hsn: c.show_hsn !== "0" && c.show_hsn !== 0,
        show_batch: c.show_batch !== "0" && c.show_batch !== 0,
        show_expiry: c.show_expiry !== "0" && c.show_expiry !== 0,
        show_mrp: c.show_mrp !== "0" && c.show_mrp !== 0,
        show_manufacturer:
          c.show_manufacturer !== "0" && c.show_manufacturer !== 0,
        show_discount: c.show_discount !== "0" && c.show_discount !== 0,
        show_discount_amount:
          c.show_discount_amount !== "0" && c.show_discount_amount !== 0,
        show_sale_price: c.show_sale_price !== "0" && c.show_sale_price !== 0,
        show_profit: c.show_profit !== "0" && c.show_profit !== 0,
        show_tax: c.show_tax !== "0" && c.show_tax !== 0,
        show_rate: c.show_rate !== "0" && c.show_rate !== 0,
        show_margin: c.show_margin !== "0" && c.show_margin !== 0,
        show_cases: c.show_cases !== "0" && c.show_cases !== 0,
        show_pieces: c.show_pieces !== "0" && c.show_pieces !== 0,
        show_free_qty: c.show_free_qty !== "0" && c.show_free_qty !== 0,
        show_imei: c.show_imei !== "0" && c.show_imei !== 0,
        show_strips: c.show_strips !== "0" && c.show_strips !== 0,
        show_strip_amt: c.show_strip_amt !== "0" && c.show_strip_amt !== 0,
        show_tax_amount: c.show_tax_amount !== "0" && c.show_tax_amount !== 0,
        show_taxable_amount:
          c.show_taxable_amount !== "0" && c.show_taxable_amount !== 0,
        purchase_item_mode:
          c.purchase_item_mode !== "0" && c.purchase_item_mode !== 0,
        whole_sale_eligible:
          c.whole_sale_eligible === "1" || c.whole_sale_eligible === 1,
      }),
      [],
    );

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
    const inputRefs = useRef({});

    const BLANK_FORM = useMemo(
      () => ({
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
      }),
      [],
    );

    const [form, setForm] = useState(BLANK_FORM);

    // Credit Note (Purchase Return) ki eppudu items table kavali, toggle OFF ayina
    const isCreditNote = form.payment_type === "Credit Note";
    const showItemsMode = purchaseSettings.purchase_item_mode || isCreditNote;

    const [manual, setManual] = useState(BLANK_MANUAL);
    const [paymentRows, setPaymentRows] = useState(blankPayRows());

    const allManufacturersRef = useRef(allManufacturers);
    useEffect(() => {
      allManufacturersRef.current = allManufacturers;
    }, [allManufacturers]);

    const [searchParams] = useSearchParams();
    const transactionNumber = searchParams.get("transaction_number");

        // ===== AUTO DRAFT (localStorage, saves on every change) =====
    const draftKey = `draft_purchase_${currentUserId || "u"}`;
    const [draftPrompt, setDraftPrompt] = useState(null);
    const [draftReady, setDraftReady] = useState(false);
    const [lastSaved, setLastSaved] = useState("");

    useEffect(() => {
      if (pageLoading) return;
      if (transactionNumber) {
        setDraftReady(true);
        return;
      }
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const d = JSON.parse(raw);
          if (d?.form) setDraftPrompt(d);
        }
      } catch {}
      setDraftReady(true);
    }, [pageLoading]);

    useEffect(() => {
      if (!draftReady || draftPrompt) return;
      if (transactionNumber || editingPurchaseId) return;
      const hasItems = form.items.some(
        (i) => i.product_id || i.product_name?.trim(),
      );
      const hasManual = (parseFloat(manual.subtotal) || 0) > 0;
      try {
        if (!hasItems && !hasManual) {
          localStorage.removeItem(draftKey);
          setLastSaved("");
          return;
        }
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            savedAt: Date.now(),
            form: { ...form, items: form.items.map(stripItemForDraft) },
            manual,
            paymentRows,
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
    }, [form, manual, paymentRows, draftReady, draftPrompt]);

    const restoreDraft = () => {
      const d = draftPrompt;
      if (!d) return;
      const its = (d.form.items || []).map((it) => ({ ...blankItem(), ...it }));
      setForm({
        ...BLANK_FORM,
        ...d.form,
        transaction_number: "",
        items: its.length ? its : [blankItem()],
      });
      setManual(d.manual || BLANK_MANUAL);
      setPaymentRows(d.paymentRows?.length ? d.paymentRows : blankPayRows());
      setDraftPrompt(null);
    };

    const discardDraft = () => {
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      setDraftPrompt(null);
    };

    const mapItem = useCallback((i) => {
      const allProds = allProductsRef.current;
      const allMfrs = allManufacturersRef.current;

      const excelProduct = i.product_name || i["Item Name"] || "";
      const existingProductId = i.product_id || i.item_id || "";

      const matchedProduct = existingProductId
        ? allProds.find(
            (p) => String(p.product_id || p.id) === String(existingProductId),
          )
        : allProds.find(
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
          allProds.find(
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
      const matchedMfr = allMfrs.find(
        (m) =>
          (m.name && m.name.toLowerCase() === mfrName.toLowerCase()) ||
          (m.manufacturer &&
            m.manufacturer.toLowerCase() === mfrName.toLowerCase()),
      );

      const mfrId = matchedMfr?.id || matchedMfr?.manufacturer_id || "";
      const expiryFormatted = convertDateFormat(
        i.expiry || i["Exp"] || i.exp_date || "",
      );

      // Keep database/saved values as they are, without forcing calculations when fields are zero/missing
      const rateRaw = parseFloat(i.unit_price || i.rate || i["Rate"] || 0);
      const discPer = parseFloat(i.discount || i.scheme_per || i["Disc%"] || 0);
      const taxPer = parseFloat(i.tax || i["Tax %"] || 0);
      const mrpRaw = parseFloat(i.mrp || i["MRP"] || 0);
      const salePriceRaw = parseFloat(
        i.sale_price || i.selling_price || i["Sale Price"] || 0,
      );
      const buyPriceRaw = parseFloat(
        i.purchase_price || i["Buy Price"] || i.buy_price || 0,
      );
      const discAmtVal = parseFloat(
        i.disc_amount || i.invoice_disc_amt || i.scheme_amt || 0,
      );

      return {
        _id: Date.now() + Math.random(),
        product_id: productId,
        product_name: excelProduct,
        brand_id: mfrId,
        brand_name: mfrName,
        batch: i.batch || i["Batch"] || i.batch_number || i.batch_no || "",
        imei: i.imei || i["IMEI"] || "",
        strips: safeStr(i.strips || i["Strips"] || 0),
        strip_amt: safeStr(i.strip_amt || i["Strip Amt"] || 0),
        tax_amount: safeStr(i.tax_amount || i.tax_value || 0),
        expiry: expiryFormatted,
        hsn_code: hsn,
        uom: uom,
        unit_price: safeStr(rateRaw),
        discount: safeStr(discPer),
        disc_amount: safeStr(
          discAmtVal > 0 ? discAmtVal : (rateRaw * discPer) / 100,
        ),
        tax: safeStr(taxPer),
        purchase_price: safeStr(buyPriceRaw),
        profit: i.profit_per != null ? i.profit_per : (i.profit != null ? i.profit : ""),
        selling_price: safeStr(salePriceRaw),
        whole_sale_profit: parseFloat(i.whole_sale_profit) ? safeStr(i.whole_sale_profit) : "",
        whole_sale_price: parseFloat(i.whole_sale_price) > 0 ? safeStr(i.whole_sale_price) : "",
        _wsTouched:
          parseFloat(i.whole_sale_price) > 0 &&
          parseFloat(i.whole_sale_price) !== salePriceRaw,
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
    }, []);

    // ── Init — parallel load, then background products ────────
    useEffect(() => {
      const init = async () => {
        try {
          setLoadingStep("Loading data...");
          const [sr, br, mr, companyRes] = await Promise.allSettled([
            axios.get(`${API_BASE}/get_suppliers.php`),
            axios.get(`${API_BASE}/get_payment_mode.php`),
            axios.get(`${API_BASE}/manufacture.php?action=get`),
            axios.get(`${API_BASE}/company.php`),
          ]);

          if (sr.status === "fulfilled") setSuppliers(sr.value.data || []);
          if (br.status === "fulfilled")
            setBillTypes((br.value.data || []).map((i) => i.name));
          if (mr.status === "fulfilled") {
            const md = mr.value.data;
            setAllManufacturers(md?.data || (Array.isArray(md) ? md : []));
          }
          if (companyRes.status === "fulfilled") {
            const c = companyRes.value.data?.data?.[0];
            if (c) setPurchaseSettings(parseSettings(c));
          }

          if (transactionNumber) {
            setLoadingStep("Loading purchase...");
            const pr = await axios.get(`${API_BASE}/products.php?action=get`);
            const productList =
              pr.data?.data || (Array.isArray(pr.data) ? pr.data : []);
            allProductsRef.current = productList;
            productsReadyRef.current = true;
            await loadByTxn(transactionNumber);
          }
        } catch (e) {
          console.error("Init error:", e);
        } finally {
          setPageLoading(false);
          if (!productsReadyRef.current) {
            setTimeout(() => {
              axios
                .get(`${API_BASE}/products.php?action=get`)
                .then((pr) => {
                  const productList =
                    pr.data?.data || (Array.isArray(pr.data) ? pr.data : []);
                  allProductsRef.current = productList;
                  productsReadyRef.current = true;
                })
                .catch((e) => console.error("Background product load error:", e));
            }, 100);
          }
        }
      };
      init();
    }, [transactionNumber]);

    useEffect(() => {
      const handler = async () => {
        const res = await axios.get(`${API_BASE}/company.php`);
        const c = res.data?.data?.[0];
        if (c) setPurchaseSettings(parseSettings(c));
      };
      window.addEventListener("companyTypeChanged", handler);
      return () => window.removeEventListener("companyTypeChanged", handler);
    }, [parseSettings]);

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
              imei: item.imei || "",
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
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport })
          .promise;
        const {
          data: { text },
        } = await window.Tesseract.recognize(
          canvas.toDataURL("image/png"),
          "eng",
        );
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
              imei: item.imei || "",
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
        setErrorMsg("Error: " + err.message);
      } finally {
        setIsExtracting(false);
        if (e.target) e.target.value = null;
      }
    };

    const loadByTxn = useCallback(
      async (txn) => {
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

            const pays = res.data.data.payments || [];
            setPaymentRows(
              pays.length
                ? pays.map((x) => ({ mode: x.mode, amount: String(parseFloat(x.amount)) }))
                : blankPayRows(),
            );
            setManual({
              taxable: String(parseFloat(header.invoice_taxable) || 0),
              tax: String(parseFloat(header.invoice_tax_amt) || 0),
              subtotal: String(parseFloat(header.invoice_value) || 0),
              roundoff: String(parseFloat(header.adjust_amount) || 0),
              toPay: "",
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        } catch (e) {
          console.error("loadByTxn error:", e);
        }
      },
      [mapItem],
    );

    const updateItem = useCallback((idx, field, value) => {

      setForm((f) => {
        const items = [...f.items];
        const it = { ...items[idx], [field]: value };
        const rate = parseFloat(it.unit_price) || 0;
        const discPer = parseFloat(it.discount) || 0;
        const taxPer = parseFloat(it.tax) || 0;

        if (field === "mrp") {
          const mrpVal = parseFloat(value) || 0;
          if (mrpVal > 0) {
            it.selling_price = String(mrpVal);
            const buyPrice = parseFloat(it.purchase_price) || 0;
            if (buyPrice > 0)
              it.profit = parseFloat(((mrpVal / buyPrice - 1) * 100).toFixed(2));
          }
        }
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
            const sp2 = parseFloat(it.selling_price) || 0;
            if (newBuy2 > 0 && sp2 > 0)
              it.profit = parseFloat(((sp2 / newBuy2 - 1) * 100).toFixed(2));
          }
        } else if (field === "unit_price") {
          const newBuy =
            parseFloat(value) * (1 - discPer / 100) * (1 + taxPer / 100);
          it.purchase_price = parseFloat(newBuy.toFixed(2));
          const sp = parseFloat(it.selling_price) || 0;
          if (newBuy > 0 && sp > 0)
            it.profit = parseFloat(((sp / newBuy - 1) * 100).toFixed(2));
        } else if (field === "discount") {
          const d = parseFloat(value) || 0;
          const newBuy = rate * (1 - d / 100) * (1 + taxPer / 100);
          it.purchase_price = parseFloat(newBuy.toFixed(2));
          const sp = parseFloat(it.selling_price) || 0;
          if (newBuy > 0 && sp > 0)
            it.profit = parseFloat(((sp / newBuy - 1) * 100).toFixed(2));
        } else if (field === "tax") {
          const t = parseFloat(value) || 0;
          const newBuy = rate * (1 - discPer / 100) * (1 + t / 100);
          it.purchase_price = parseFloat(newBuy.toFixed(2));
          const sp = parseFloat(it.selling_price) || 0;
          if (newBuy > 0 && sp > 0)
            it.profit = parseFloat(((sp / newBuy - 1) * 100).toFixed(2));
        } else if (field === "tax_amount") {
          const qty = (parseFloat(it.cases) || 1) * (parseFloat(it.pieces) || 1);
          const basePrice = rate * (1 - discPer / 100);
          const totalTaxable = basePrice * qty;
          if (totalTaxable > 0) {
            const newTaxPer = parseFloat(
              ((parseFloat(value) / totalTaxable) * 100).toFixed(2),
            );
            it.tax = String(newTaxPer);
          }
          const newBuy =
            rate * (1 - discPer / 100) * (1 + (parseFloat(it.tax) || 0) / 100);
          it.purchase_price = parseFloat(newBuy.toFixed(2));
          const sp = parseFloat(it.selling_price) || 0;
          if (newBuy > 0 && sp > 0)
            it.profit = parseFloat(((sp / newBuy - 1) * 100).toFixed(2));
        } else if (field === "purchase_price") {
          const newBuy = parseFloat(value) || 0;
          const base = newBuy / (1 + taxPer / 100);
          it.unit_price = parseFloat((base / (1 - discPer / 100)).toFixed(2));
          it.purchase_price = parseFloat(newBuy.toFixed(2));
          const sp = parseFloat(it.selling_price) || 0;
          if (newBuy > 0 && sp > 0)
            it.profit = parseFloat(((sp / newBuy - 1) * 100).toFixed(2));
        } else if (field === "profit") {
          const newBuy = rate * (1 - discPer / 100) * (1 + taxPer / 100);
          it.selling_price = parseFloat(
            (newBuy * (1 + (parseFloat(value) || 0) / 100)).toFixed(2),
          );
        } else if (field === "selling_price") {
          const newBuy = rate * (1 - discPer / 100) * (1 + taxPer / 100);
          if (newBuy > 0)
            it.profit = parseFloat(
              ((parseFloat(value) / newBuy - 1) * 100).toFixed(2),
            );
        }

              // ── Wholesale calc ──
        const buyNow = parseFloat(it.purchase_price) || 0;
        if (field === "whole_sale_profit") {
          it._wsTouched = String(value) !== "";
          const wp = parseFloat(value) || 0;
          if (buyNow > 0)
            it.whole_sale_price = parseFloat((buyNow * (1 + wp / 100)).toFixed(2));
        } else if (field === "whole_sale_price") {
          it._wsTouched = String(value) !== "";
          const ws = parseFloat(value) || 0;
          if (buyNow > 0 && ws > 0)
            it.whole_sale_profit = parseFloat(((ws / buyNow - 1) * 100).toFixed(2));
        } else if (!it._wsTouched) {
          // user ws edit cheyyaledu: sale price & profit ni follow avutundi
          it.whole_sale_price = it.selling_price;
          it.whole_sale_profit = it.profit;
        } else if (
          ["unit_price", "discount", "tax", "tax_amount", "purchase_price", "strips", "strip_amt"].includes(field)
        ) {
          const ws = parseFloat(it.whole_sale_price) || 0;
          if (buyNow > 0 && ws > 0)
            it.whole_sale_profit = parseFloat(((ws / buyNow - 1) * 100).toFixed(2));
        }

        items[idx] = it;
        return { ...f, items };
      });
    }, []);

    const handlePercentKeyDown = useCallback(
      (e, idx, colKey) => {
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
      },
      [updateItem],
    );

    const searchItems = useCallback((idx, q) => {
      setForm((f) => {
        const items = [...f.items];
        items[idx] = {
          ...items[idx],
          _itemSearch: q,
          product_name: q,
          ...(items[idx].product_name !== q ? { product_id: "" } : {}),
        };
        return { ...f, items };
      });

      if (!q || !q.trim()) {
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

      const query = q.toLowerCase().trim();

      if (productsReadyRef.current && allProductsRef.current.length > 0) {
        const filtered = allProductsRef.current
          .filter((p) => {
            const name = (
              p.name ||
              p.item_name ||
              p.product_name ||
              ""
            ).toLowerCase();
            const shortCode = (p.shortten_name || "").toLowerCase();
            const brand = (p.brand_name || p.brand || "").toLowerCase();
            return (
              name.includes(query) ||
              shortCode.includes(query) ||
              brand.includes(query)
            );
          })
          .sort((a, b) => {
            const nameA = (
              a.name ||
              a.item_name ||
              a.product_name ||
              ""
            ).toLowerCase();
            const nameB = (
              b.name ||
              b.item_name ||
              b.product_name ||
              ""
            ).toLowerCase();
            const shortA = (a.shortten_name || "").toLowerCase();
            const shortB = (b.shortten_name || "").toLowerCase();

            const aStarts = nameA.startsWith(query) || shortA.startsWith(query);
            const bStarts = nameB.startsWith(query) || shortB.startsWith(query);

            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return nameA.localeCompare(nameB);
          })
          .slice(0, 60);

        setForm((f) => {
          const items = [...f.items];
          items[idx] = {
            ...items[idx],
            _items: filtered,
            _showItems: filtered.length > 0,
            _itemHighlight: -1,
            _notInDb: filtered.length === 0 && query.length > 0,
          };
          return { ...f, items };
        });
        return;
      }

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
    }, []);

    const selectItem = useCallback((idx, item) => {
      const itemName = item.name || item.item_name || item.product_name || "";
      const mfrName = item.manufacturer || item.brand_name || "";
      const mfrId = item.manufacturer_id || item.brand_id || "";

      const matchedMfr = allManufacturersRef.current.find(
        (m) =>
          (mfrId && String(m.id) === String(mfrId)) ||
          (mfrName && (m.name || "").toLowerCase() === mfrName.toLowerCase()),
      );

      setForm((f) => {
        const items = [...f.items];
        const curr = items[idx];
        const pickedSale =
          curr.selling_price ||
          item.selling_price ||
          item.mrp ||
          item.product_mrp ||
          "";
        items[idx] = {
          ...curr,
          product_id: item.id || item.product_id || "",
          product_name: itemName,
          _itemSearch: itemName,
          brand_name: item.brand_name || curr.brand_name || "",
          manufacturer_id: matchedMfr?.id || mfrId || curr.brand_id || "",
          _mfrSearch: matchedMfr?.name || mfrName || curr.brand_name || "",
          _mfrItems: matchedMfr ? [matchedMfr] : [],
          _showMfr: false,
          _mfrHighlight: -1,
          item_barcode:
            item.item_barcode || item.barcode || curr.item_barcode || "",
          hsn_code:
            curr._excelHsn || item.hsn_code || item.hsn || curr.hsn_code || "",
          uom: curr._excelUom || item.uom || item.unit || curr.uom || "",
          expiry:
            curr._excelExpiry ||
            item.expiry ||
            item.exp_date ||
            curr.expiry ||
            "",
          tax:
            curr.tax && curr.tax !== "0"
              ? curr.tax
              : item.tax
                ? String(item.tax)
                : "0",
          unit_price:
            curr.unit_price || item.unit_price || item.purchase_price || "",
          mrp: curr.mrp || item.mrp || item.product_mrp || "",
          discount:
            curr.discount && curr.discount !== "0"
              ? curr.discount
              : safeStr(item.scheme_per || item.discount || 0),
          purchase_price: curr.purchase_price,
          profit: curr.profit,
          selling_price: pickedSale,
          whole_sale_price: curr._wsTouched ? curr.whole_sale_price : pickedSale,
          whole_sale_profit: curr._wsTouched ? curr.whole_sale_profit : curr.profit,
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
      setTimeout(() => inputRefs.current[`${idx}-uom`]?.focus(), 50);
    }, []);

    const visibleCols = useMemo(
      () =>
        COLS.filter((col) => {
          const map = {
            uom: purchaseSettings.show_uom,
            hsn_code: purchaseSettings.show_hsn,
            batch: purchaseSettings.show_batch,
            imei: purchaseSettings.show_imei,
            expiry: purchaseSettings.show_expiry,
            mrp: purchaseSettings.show_mrp,
            brand_name: purchaseSettings.show_manufacturer,
            discount: purchaseSettings.show_discount,
            disc_amount: purchaseSettings.show_discount_amount,
            unit_price: purchaseSettings.show_rate,
            unit_price_disp: purchaseSettings.show_rate,
            tax: purchaseSettings.show_tax,
            selling_price: purchaseSettings.show_sale_price,
            profit: purchaseSettings.show_profit,
            margin: purchaseSettings.show_margin,
            cases: purchaseSettings.show_cases,
            free_cases: purchaseSettings.show_cases && purchaseSettings.show_free_qty,
            pieces: purchaseSettings.show_pieces,
            free_pieces: purchaseSettings.show_pieces && purchaseSettings.show_free_qty,
            strips: purchaseSettings.show_strips,
            strip_amt: purchaseSettings.show_strip_amt,
            tax_amount: purchaseSettings.show_tax_amount,
            taxable_amount_row: purchaseSettings.show_taxable_amount,

          };
          return col.key in map ? map[col.key] !== false : true;
        }),
      [purchaseSettings],
    );

    const editableCols = useMemo(
      () =>
        visibleCols
          .filter((c) =>
            ["number", "text", "item", "percent", "date", "manufacturer"].includes(c.type),
          )
          .flatMap((c) => [
            c.key,
            ...(purchaseSettings.whole_sale_eligible && c.key === "profit"
              ? ["whole_sale_profit"]
              : []),
            ...(purchaseSettings.whole_sale_eligible && c.key === "selling_price"
              ? ["whole_sale_price"]
              : []),
          ]),
      [visibleCols, purchaseSettings.whole_sale_eligible],
    );


    const handleItemKeyDown = useCallback(
      (e, idx) => {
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
              items[idx] = {
                ...items[idx],
                _showItems: false,
                _itemHighlight: -1,
              };
              return { ...f, items };
            });
            return;
          }
        }
        handleKeyDown(e, idx, "product_name");
      },
      [form.items, selectItem],
    );

    const addRow = useCallback(() => {
      setForm((f) => ({ ...f, items: [...f.items, blankItem()] }));
      setTimeout(
        () => inputRefs.current[`${form.items.length}-product_name`]?.focus(),
        60,
      );
    }, [form.items.length]);

    const deleteRow = useCallback((idx) => {
      setForm((f) => {
        const items = f.items.filter((_, i) => i !== idx);
        return { ...f, items: items.length ? items : [blankItem()] };
      });
    }, []);

    const searchManufacturers = useCallback((idx, q) => {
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
      const filtered = allManufacturersRef.current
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
    }, []);

    const selectManufacturer = useCallback((idx, mfr) => {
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
    }, []);

    const handleMfrKeyDown = useCallback(
      (e, idx) => {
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
      },
      [form.items, selectManufacturer],
    );

    const handleKeyDown = useCallback(
    (e, rowIdx, colKey) => {
        if (colKey === "product_name" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return;
        if (["ArrowUp", "ArrowDown", "Enter", "Tab"].includes(e.key)) {
        }
        const ci = editableCols.indexOf(colKey);
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          if (ci < editableCols.length - 1)
            inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
          else if (rowIdx === form.items.length - 1) addRow();
          else inputRefs.current[`${rowIdx + 1}-${editableCols[0]}`]?.focus();
        } else if (e.key === "ArrowRight" && ci < editableCols.length - 1) {
          const t = e.target;
          // cursor still inside the text → let it move normally
          if (t.selectionStart != null && (t.selectionStart !== t.selectionEnd || t.selectionEnd < t.value.length)) return;
          e.preventDefault();
          inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`]?.focus();
        } else if (e.key === "ArrowLeft" && ci > 0) {
          const t = e.target;
          if (t.selectionStart != null && (t.selectionStart !== t.selectionEnd || t.selectionStart > 0)) return;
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
      },
      [form.items, editableCols, addRow],
    );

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
        // raw:true keeps cell text exactly as written (dates stay as "2022-02-03")
        const wb = XLSX.read(evt.target.result, { type: "binary", raw: true });

        // Find the sheet/row that contains the real header (has "item name" or "product name")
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
                return t === "item name" || t === "product name";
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

            const headers = rows[headerRowIdx].map((h) =>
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
            // Exact match only, so "Free Cases" is not picked up as "Cases"
            const casesCol = headers.findIndex((h) => h === "cases" || h === "case");

            // Exact matches only, so "Free Cases" and "Free" are not confused with Cases / Qty
            const freeCasesCol = headers.findIndex(
              (h) => h === "free cases" || h === "free case" || h === "free_cases",
            );
            const freePiecesCol = headers.findIndex(
              (h) =>
                h === "free" ||
                h === "free pieces" ||
                h === "free pcs" ||
                h === "free qty" ||
                h === "free_pieces",
            );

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
            const imeiCol = colIndex(headers, "imei", "imei no", "imei number");

              const grouped = {};
              for (let i = headerRowIdx + 1; i < rows.length; i++) {
              const row = rows[i];
              if (!row || row.length === 0) continue;
              const invoiceNo =
                purchaseNoCol >= 0
                  ? String(row[purchaseNoCol] || "").trim()
                  : `INV-${i}`;
              const productName =
                itemNameCol >= 0 ? String(row[itemNameCol] || "").trim() : "";
              if (!productName) continue;
              if (!grouped[invoiceNo]) grouped[invoiceNo] = [];
              grouped[invoiceNo].push({
                _bill_date:
                  dateCol >= 0
                    ? convertDateFormat(row[dateCol]) || todayStr()
                    : todayStr(),
                product_name: productName,
                supplier_name:
                  supplierCol >= 0
                    ? String(row[supplierCol] || "Old Data Import").trim()
                    : "Old Data Import",
                mobile: mobileCol >= 0 ? String(row[mobileCol] || "") : "",
                gstin: gstinCol >= 0 ? String(row[gstinCol] || "") : "",
                hsn_code: hsnCol >= 0 ? String(row[hsnCol] || "") : "",
                batch_no: batchCol >= 0 ? String(row[batchCol] || "") : "",
                expiry: expCol >= 0 ? convertDateFormat(row[expCol]) : "",
                imei: imeiCol >= 0 ? String(row[imeiCol] || "") : "",
                unit_price: parseFloat(row[rateCol] || 0),
                tax: parseFloat(row[taxCol] || 0),
                purchase_price: parseFloat(
                  ((row[rateCol] || 0) * (1 + (row[taxCol] || 0) / 100)).toFixed(
                    2,
                  ),
                ),
                cases: casesCol >= 0 ? parseFloat(row[casesCol]) || 1 : 1,
                pieces: parseFloat(row[qtyCol] || 1),
                free_cases: freeCasesCol >= 0 ? parseFloat(row[freeCasesCol]) || 0 : 0,
                free_pieces: freePiecesCol >= 0 ? parseFloat(row[freePiecesCol]) || 0 : 0,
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

            const allUnknownProducts = new Map();
            for (const [, items] of Object.entries(grouped)) {
              for (const item of items) {
                const key = normalize(item.product_name);
                if (!allUnknownProducts.has(key)) {
                  const matched = allProductsRef.current.find(
                    (p) =>
                      normalize(p.product_name || p.item_name || p.name) === key,
                  );
                  if (!matched) allUnknownProducts.set(key, item.product_name);
                }
              }
            }

            const allUnknownMfrs = new Map();
            for (const [, items] of Object.entries(grouped)) {
              for (const item of items) {
                const mfrName = item.manufacturer?.trim();
                if (!mfrName) continue;
                const key = mfrName.toLowerCase();
                if (!allUnknownMfrs.has(key)) {
                  const matched = allManufacturersRef.current.find(
                    (m) => (m.name || "").toLowerCase() === key,
                  );
                  if (!matched) allUnknownMfrs.set(key, mfrName);
                }
              }
            }

            const localMfrs = [...allManufacturersRef.current];
            const createdMfrMap = {};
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
                  `Could not create manufacturer "${originalName}":`,
                  err.message,
                );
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
              const dbMatch = allProductsRef.current.find(
                (p) => normalize(p.product_name || p.item_name || p.name) === key,
              );
              if (dbMatch) return dbMatch.id || dbMatch.product_id;
              return createdProductMap[key] || null;
            };

            const getMfrId = (mfrName) => {
              if (!mfrName?.trim()) return "";
              const key = mfrName.trim().toLowerCase();
              const dbMatch = localMfrs.find(
                (m) => (m.name || "").toLowerCase() === key,
              );
              if (dbMatch) return dbMatch.id || "";
              return createdMfrMap[key] || "";
            };

            const currentSuppliers = [...suppliers];
            const payload = { action: "bulk_import", itemsData: [] };
            let totalItems = 0;

            for (const [invoiceNo, items] of Object.entries(grouped)) {
              const rowSupplierName =
                items[0]?.supplier_name || "Old Data Import";
              const rowMobile = items[0]?.mobile || "";
              const rowGstin = items[0]?.gstin || "";

              let matchedCustomer = currentSuppliers.find(
                (s) =>
                  normalize(s.account_name || s.name || s.customer_name || "") ===
                  normalize(rowSupplierName),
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
                    currentSuppliers.push({
                      id: createRes.data.id,
                      name: rowSupplierName,
                    });
                  }
                } catch (err) {
                  console.warn(
                    `Could not create supplier "${rowSupplierName}":`,
                    err.message,
                  );
                }
              }

              const mappedItems = items
                .map((item) => {
                  const productId = getProductId(item.product_name);
                  if (!productId) return null;
                  return {
                    product_id: productId,
                    product_name: item.product_name,
                    hsn_code: item.hsn_code,
                    batch_no: item.batch_no,
                    imei: item.imei || "",
                    expiry: item.expiry,
                    unit_price: item.unit_price,
                    tax: item.tax,
                    purchase_price: item.purchase_price,
                    cases: item.cases,
                    pieces: item.pieces,
                    free_cases: item.free_cases,
                    free_pieces: item.free_pieces,
                    uom: item.uom,
                    mrp: item.mrp,
                    manufacturer: item.manufacturer,
                    manufacturer_id: getMfrId(item.manufacturer),
                    selling_price: item.sale_price || 0,
                    profit: 0,
                  };
                })
                .filter(Boolean);

              if (mappedItems.length === 0) continue;

              payload.itemsData.push({
                transaction_number: `OLD-DATA-${Date.now()}-${invoiceNo.replace(/[^a-zA-Z0-9]/g, "").substring(0, 10)}`,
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
                navigate("/my-purchases");
              }, 2000);
            } else {
              setErrorMsg(`Server Error: ${res.data.message}`);
            }
          } catch (err) {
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

    const handleExcelImport = useCallback(
      (e) => {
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
                )
                  return row[matchingKey];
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
                  s.name.toLowerCase().trim() ===
                  supplierName.toLowerCase().trim(),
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
                return mapItem({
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
                  expiry: convertDateFormat(excelExpiry),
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
                  imei:
                    getFieldValue(
                      r,
                      "IMEI",
                      "imei",
                      "Imei",
                      "IMEI Number",
                      "imei_number",
                    ) || "",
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
                });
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
              setSuccessModal(`✅ Imported ${imported.length} items!`);
              setTimeout(() => setSuccessModal(null), 2500);
            }
          } catch (error) {
            setErrorMsg("Failed to import Excel file: " + error.message);
          }
        };
        reader.readAsBinaryString(file);
      },
      [suppliers, mapItem],
    );

    const downloadSampleExcel = useCallback(() => {
      const baseRow = {
        "S.No": 1,
        "Purchase No": "PUR-001",
        Date: todayStr(),
        Supplier: "Yaswanth Pharma",
        Mobile: "9876543210",
        Gstin: "29ABCDE1234F1Z5",
        "Item Name": "Paracetamol 500mg",
      };

      if (purchaseSettings.show_uom) baseRow["UOM"] = "BOX";
      if (purchaseSettings.show_manufacturer)
        baseRow["Manufacturer"] = "ABC Pharma Ltd";
      if (purchaseSettings.show_hsn) baseRow["Hsn"] = "3004";
      if (purchaseSettings.show_batch) baseRow["Batch"] = "B001";
      if (purchaseSettings.show_imei) baseRow["IMEI"] = "358043081234567";
      if (purchaseSettings.show_expiry) baseRow["Exp"] = "2025-12-31";
      if (purchaseSettings.show_mrp) baseRow["MRP"] = "150";
      if (purchaseSettings.show_rate) baseRow["Rate"] = "80";
      if (purchaseSettings.show_discount) baseRow["Disc%"] = "0";
      if (purchaseSettings.show_tax) baseRow["Tax %"] = "5";
      baseRow["Buy Price"] = "84";
      if (purchaseSettings.show_sale_price) baseRow["Selling Price"] = "120";
      if (purchaseSettings.show_cases) baseRow["Cases"] = "1";
      if (purchaseSettings.show_pieces) baseRow["Qty"] = "10";
      
      if (purchaseSettings.show_free_qty) {
        baseRow["Free Cases"] = "0";
        baseRow["Free"] = "2";
      }
      
      baseRow["Total"] = "840";

      const sampleData = [baseRow];
      const ws = XLSX.utils.json_to_sheet(sampleData);
      ws["!cols"] = Array(Object.keys(baseRow).length).fill({ wch: 14 });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Purchase");
      XLSX.writeFile(wb, "purchase_sample.xlsx");
      setSuccessModal("✅ Sample file downloaded!");
      setTimeout(() => setSuccessModal(null), 1500);
    }, [purchaseSettings]);

    const { subtotal, taxAmount, taxableAmount } = useMemo(() => {
      let sub = 0,
        tax = 0,
        taxable = 0;
      for (const i of form.items) {
        const cases = parseFloat(i.cases) || 0;
        const pieces = parseFloat(i.pieces) || 0;
        const qty = cases * pieces;
        const unitP =
          (parseFloat(i.unit_price) || 0) *
          (1 - (parseFloat(i.discount) || 0) / 100);
        const taxPer = parseFloat(i.tax) || 0;
        const purchaseP = parseFloat(i.purchase_price) || 0;
        sub += qty * purchaseP;
        tax += (qty * unitP * taxPer) / 100;
        taxable += unitP * qty;
      }
      return { subtotal: sub, taxAmount: tax, taxableAmount: taxable };
    }, [form.items]);

    const discountAmt = parseFloat(form.discount_amount) || 0;
    const discountPercent =
      subtotal > 0 ? parseFloat(((discountAmt / subtotal) * 100).toFixed(2)) : 0;
    const extraChargesAmt = parseFloat(form.extra_charges) || 0;
    const preRoundTotal = subtotal - discountAmt + extraChargesAmt;
    const total = Math.round(preRoundTotal);
    const roundoff = parseFloat((total - preRoundTotal).toFixed(2));

    const priceViolations = useMemo(
      () =>
        form.items.filter((i) => {
          const salePrice = parseFloat(i.selling_price || 0);
          const mrp = parseFloat(i.mrp || 0);
          return i.product_id && mrp > 0 && salePrice > mrp;
        }),
      [form.items],
    );

    const handleSupplierInput = useCallback(
      (e) => {
        const v = e.target.value;
        setForm((f) => ({ ...f, account_name: v, supplier_id: "", customer_id: "" }));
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
      },
      [suppliers],
    );

    const handleSupplierKey = useCallback(
      (e) => {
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
      },
      [showSupplierList, filteredSuppliers, highlightedIdx],
    );

    const selectSupplier = useCallback(async (s) => {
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
    }, []);

      // ── Manual mode totals (Item-wise Purchase OFF) ──
    const mTaxable = parseFloat(manual.taxable) || 0;
    const mTax = parseFloat(manual.tax) || 0;
    const mSubtotal = parseFloat(manual.subtotal) || 0;
    const mDiscPct = parseFloat(form.discount) || 0;
    const mDiscAmt = parseFloat(((mSubtotal * mDiscPct) / 100).toFixed(2));
    const mExtra = parseFloat(form.extra_charges) || 0;
    const mBase = mSubtotal - mDiscAmt + mExtra;
    const toPayTyped = manual.toPay !== "";
    const mRound = toPayTyped
      ? parseFloat(((parseFloat(manual.toPay) || 0) - mBase).toFixed(2))
      : parseFloat(manual.roundoff) || 0;
    const manualToPay = toPayTyped
      ? parseFloat(manual.toPay) || 0
      : parseFloat((mBase + mRound).toFixed(2));

    const payTotal = showItemsMode ? total : manualToPay;

    const handleManualSave = async () => {
      if (!form.account_name || !form.invoice_no || !form.invoice_date) {
        setErrorMsg("❌ Supplier, Invoice No, and Date are required");
        return;
      }
      if (mSubtotal <= 0) {
        setErrorMsg("❌ Please enter Sub Total");
        return;
      }
      setSaving(true);
      try {
        let supplierId = form.supplier_id;
        if (!supplierId) {
          const ex = suppliers.find(
            (s) => normalize(s.name) === normalize(form.account_name),
          );
          if (ex) supplierId = ex.id;
        }
        if (!supplierId) {
          const sres = await axios.post(`${API_BASE}/accounts.php`, {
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
          if (sres.data.status === "success" && sres.data.id) {
            supplierId = sres.data.id;
          } else {
            setErrorMsg(
              "❌ Failed to create supplier: " +
                (sres.data.message || "Unknown error"),
            );
            return;
          }
        }

        const isInState =
          (form.place_of_supply || "").toLowerCase() === "in state";

        const payload = {
          manual_mode: 1,
          transaction_number: form.transaction_number || "",
          master_data:
            form.payment_type === "Credit Note" ? "credit_note" : "purchases",
          payment_type: form.payment_type,
          invoice_no: form.invoice_no,
          bill_date: form.invoice_date,
          supplier_id: supplierId,
          customer_id: supplierId,
          customer_name: form.account_name,
          customer_mobile: form.mobile,
          gstin_number: form.gstin_number,
          place_of_supply: form.place_of_supply,
          billing_address: form.billing_address,
          delivery_address: form.delivery_address,
          payment_mode: paymentLabel(paymentRows),
          payments: buildPayments(paymentRows),
          remark: form.remark,
          updated_by_id: currentUserId,
          updated_by_name: currentUserName,
          invoice_taxable: mTaxable,
          invoice_tax_amt: mTax,
          invoice_cgst_amt: isInState ? parseFloat((mTax / 2).toFixed(2)) : 0,
          invoice_sgst_amt: isInState ? parseFloat((mTax / 2).toFixed(2)) : 0,
          invoice_igst_amt: isInState ? 0 : mTax,
          invoice_disc_per: mDiscPct,
          invoice_disc_amt: mDiscAmt,
          extra_charges: mExtra,
          roundoff: mRound,
          invoice_value: mSubtotal,
          paid_amount: manualToPay,
          items: [],
        };

        const res = await axios.post(`${API_BASE}/purchase.php`, payload);
        if (res.data.status === "success") {
          try {
            localStorage.removeItem(draftKey);
          } catch {}
          axios
            .get(`${API_BASE}/get_suppliers.php`)
            .then((r) => setSuppliers(Array.isArray(r.data) ? r.data : []))
            .catch(() => {});
          if (editingPurchaseId) {
            setSuccessModal("✅ Purchase updated successfully!");
            setTimeout(() => {
              setSuccessModal(null);
              navigate("/my-purchases");
            }, 800);
          } else {
            setSuccessModal("✅ Purchase saved successfully!");
            setTimeout(() => setSuccessModal(null), 1500);
            setForm({ ...BLANK_FORM, items: [blankItem()] });
            setPaymentRows(blankPayRows()); 
            setPaymentRows(blankPayRows());
            setManual(BLANK_MANUAL);
            setEditingPurchaseId(null);
            setErrorMsg("");
          }
        } else {
          setErrorMsg(res.data.message || "❌ Save failed");
        }
      } catch (e) {
        setErrorMsg(
          `❌ Error: ${e.response?.data?.message || e.message || "Unknown error"}`,
        );
      } finally {
        setSaving(false);
      }
    };

    const handleSubmit = async () => {

    const paidNow = buildPayments(paymentRows).reduce((s, x) => s + x.amount, 0);
      if (paidNow > payTotal + 0.01) {
        setErrorMsg(`❌ Paid amount ₹${paidNow.toFixed(2)} is more than bill total ₹${payTotal.toFixed(2)}`);
        return;
      }

      if (!showItemsMode) {
          await handleManualSave();
          return;
      }

      if (!form.account_name || !form.invoice_no || !form.invoice_date) {
        setErrorMsg("❌ Supplier, Invoice No, and Date are required");
        return;
      }
      let finalSupplierId = form.supplier_id;

      if (!finalSupplierId && form.account_name.trim()) {
        setSaving(true);
        try {
          const existingSup = suppliers.find(
            (s) => normalize(s.name) === normalize(form.account_name),
          );
          if (existingSup) {
            finalSupplierId = existingSup.id;
          } else {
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
            } else {
              setErrorMsg(
                "❌ Failed to create supplier: " +
                  (res.data.message || "Unknown error"),
              );
              setSaving(false);
              return;
            }
          }
          setForm((f) => ({
            ...f,
            supplier_id: finalSupplierId,
            customer_id: finalSupplierId,
          }));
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

      const unknownItems = form.items.filter(
        (i) => (!i.product_id || i.product_id === 0) && i.product_name?.trim(),
      );
      let updatedItems = [...form.items];

      if (unknownItems.length > 0) {
        setSaving(true);
        try {
          const createdMap = {};
          const seenNames = new Set();
          for (const item of unknownItems) {
            const normalizedKey = item.product_name.trim().toLowerCase();
            if (seenNames.has(normalizedKey)) continue;
            seenNames.add(normalizedKey);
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
            if (res.data.status === "success" && res.data.id)
              createdMap[normalizedKey] = res.data.id;
            else
              throw new Error(`Failed to create product: ${item.product_name}`);
          }
          updatedItems = form.items.map((i) => {
            const normalizedKey = i.product_name?.trim().toLowerCase();
            const newId = normalizedKey ? createdMap[normalizedKey] : null;
            if (newId && !i.product_id) return { ...i, product_id: newId, _notInDb: false };
            return i;
          });

          for (const [key, id] of Object.entries(createdMap)) {
            const name = unknownItems.find(
              (it) => it.product_name.trim().toLowerCase() === key,
            )?.product_name.trim();
            if (name) allProductsRef.current.push({ id, name, product_name: name });
          }

          setForm((f) => ({ ...f, items: updatedItems }));
        } catch (err) {
          setErrorMsg(
            "❌ Failed to create new products: " +
              (err.response?.data?.message || err.message)
          );
          setSaving(false);
          return;
        } finally {
          setSaving(false);
        }
      }

      const validationErrors = validateItems(updatedItems);
      if (validationErrors.length > 0) {
        const issues = validationErrors
          .map((x) => `• Row ${x.row}: ${x.reason}`)
          .join("\n");
        setErrorMsg(
          `❌ Cannot submit — ${validationErrors.length} product(s) not matched:\n\n${issues}`,
        );
        return;
      }

      if (priceViolations.length > 0 && !hasDismissedPriceAlert) {
        setShowPriceWarningModal(true);
        return;
      }

      await performSave(updatedItems, finalSupplierId);
    };

    const performSave = async (itemsToUse, overrideSupplierId) => {
      setSaving(true);
      const isUpdate = !!editingPurchaseId;
      const finalItems = itemsToUse || form.items;
      const supplierId = overrideSupplierId || form.supplier_id;
      const customerId = overrideSupplierId || form.customer_id;
      try {
        const masterDataVal =
          form.payment_type === "Credit Note" ? "credit_note" : "purchases";
        const itemsToSave = finalItems.filter((i) => i.product_id);
        const isInState =
          (form.place_of_supply || "").toLowerCase() === "in state";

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
          payment_mode: paymentLabel(paymentRows),
          payments: buildPayments(paymentRows),
          remark: form.remark,
          updated_by_id: currentUserId,
          updated_by_name: currentUserName,
          invoice_taxable: taxableAmount.toFixed(2),
          invoice_tax_amt: taxAmount.toFixed(2),
          invoice_cgst_amt: isInState
            ? parseFloat((taxAmount / 2).toFixed(2))
            : 0,
          invoice_sgst_amt: isInState
            ? parseFloat((taxAmount / 2).toFixed(2))
            : 0,
          invoice_igst_amt: isInState ? 0 : parseFloat(taxAmount.toFixed(2)),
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
              (parseFloat(i.purchase_price) || (basePrice * (1 + taxPer / 100))).toFixed(2)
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
              imei: i.imei || "",
              strips: parseFloat(i.strips || 0),
              strip_amt: parseFloat(i.strip_amt || 0),
              expiry: i.expiry || "",
              uom: i.uom,
              manufacturer: i._mfrSearch || i.brand_name || "",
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
              whole_sale_profit: parseFloat(i.whole_sale_profit || 0),
              whole_sale_price: parseFloat(i.whole_sale_price || 0),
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
          try {
            localStorage.removeItem(draftKey);
          } catch {}
           axios
            .get(`${API_BASE}/products.php?action=get`)
            .then((pr) => {
              allProductsRef.current =
                pr.data?.data || (Array.isArray(pr.data) ? pr.data : []);
              productsReadyRef.current = true;
            })
            .catch((e) => console.error("Product refresh error:", e));

            axios
            .get(`${API_BASE}/get_suppliers.php`)
            .then((r) => setSuppliers(Array.isArray(r.data) ? r.data : []))
            .catch(() => {});
            

          const txnNumber = res.data.transaction_number;
          if (isUpdate) {
            setSuccessModal("✅ Purchase updated successfully!");
            setTimeout(() => {
              setSuccessModal(null);
              navigate("/my-purchases");
            }, 800);
          } else {
            setPrintModal(txnNumber);
            setForm({ ...BLANK_FORM, items: [blankItem()] });
            setPaymentRows(blankPayRows()); 
            setEditingPurchaseId(null);
            setErrorMsg("");
            productCacheRef.current = {};
          }
        } else {
          setErrorMsg(res.data.message || "❌ Save failed");
        }
      } catch (e) {
        setErrorMsg(
          `❌ Error: ${e.response?.data?.message || e.message || "Unknown error"}`,
        );
      } finally {
        setSaving(false);
      }
    };

    const inputCls = `${p.inputBase} ${p.inputBg}`;
    const headerInputCls = `w-full px-3 py-2 border rounded text-sm focus:outline-none ${p.headerInputBg}`;

    const renderCell = useCallback(
      (item, idx, col) => {
              if (col.key === "profit" || col.key === "selling_price") {
          const isProfit = col.key === "profit";
          const wsKey = isProfit ? "whole_sale_profit" : "whole_sale_price";
          const wsLabel = isProfit ? "W.Profit" : "W.S.Price";
          const wsOn = purchaseSettings.whole_sale_eligible;

          return (
            <div className="flex flex-col gap-1">
              <input
                ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
                type={isProfit ? "text" : "number"}
                {...(isProfit ? { inputMode: "decimal" } : { step: "any" })}
                value={item[col.key]}
                onChange={(e) => {
                  let v = e.target.value;
                  if (isProfit) v = v.replace(/[^0-9.\-]/g, "");
                  updateItem(idx, col.key, v);
                }}
                onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
                onFocus={(e) => e.target.select()}
                className={`${inputCls} text-right`}
              />
              {wsOn && (
                <>
                  <span className={`text-[10px] font-semibold text-center ${p.textSecondary}`}>
                    {wsLabel}
                  </span>
                  <input
                    ref={(r) => (inputRefs.current[`${idx}-${wsKey}`] = r)}
                    type={isProfit ? "text" : "number"}
                    {...(isProfit ? { inputMode: "decimal" } : { step: "any" })}
                    value={item[wsKey]}
                    onChange={(e) => {
                      let v = e.target.value;
                      if (isProfit) v = v.replace(/[^0-9.\-]/g, "");
                      updateItem(idx, wsKey, v);
                    }}
                    onKeyDown={(e) => handleKeyDown(e, idx, wsKey)}
                    onFocus={(e) => e.target.select()}
                    className={`${inputCls} text-right`}
                  />
                </>
              )}
            </div>
          );
        }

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
                title={item._itemSearch}
                onChange={(e) => searchItems(idx, e.target.value)}
                onKeyDown={(e) => handleItemKeyDown(e, idx)}
                onFocus={(e) => {
                  e.target.select();
                  const q = item._itemSearch?.trim();
                  if (
                    q?.length >= 2 &&
                    productsReadyRef.current &&
                    allProductsRef.current.length > 0
                  ) {
                    const ql = q.toLowerCase();
                    const filtered = allProductsRef.current
                      .filter((p) => {
                        const name = (
                          p.name ||
                          p.item_name ||
                          p.product_name ||
                          ""
                        ).toLowerCase();
                        const shortCode = (p.shortten_name || "").toLowerCase();
                        const brand = (p.brand_name || p.brand || "").toLowerCase();
                        return (
                          name.includes(ql) ||
                          shortCode.includes(ql) ||
                          brand.includes(ql)
                        );
                      })
                      .sort((a, b) => {
                        const an = (
                          a.name ||
                          a.item_name ||
                          a.product_name ||
                          ""
                        ).toLowerCase();
                        const bn = (
                          b.name ||
                          b.item_name ||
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
                    setForm((f) => {
                      const items = [...f.items];
                      if (items[idx])
                        items[idx] = {
                          ...items[idx],
                          _items: filtered,
                          _showItems: filtered.length > 0,
                          _itemHighlight: 0,
                        };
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
                  }, 150);
                }}
                                style={
                  productMissing && item.product_name
                    ? { paddingRight: 48 }
                    : undefined
                }
                className={`${inputCls} ${notInDbClass}`}
              />
              {productMissing && item.product_name && (
                <span
                  title="New product — will be saved on Submit"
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
                if (item[col.key] === "0" && v.length > 1 && !v.startsWith("0."))
                  v = v.substring(1);
                v = v.replace(/[^0-9.]/g, "");
                const parts = v.split(".");
                const clean =
                  parts.length > 2 ? parts[0] + "." + parts.slice(1).join("") : v;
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
        if (col.key === "tax_amount") {
          const qty =
            (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
          const basePrice =
            (parseFloat(item.unit_price) || 0) *
            (1 - (parseFloat(item.discount) || 0) / 100);
          const taxPer = parseFloat(item.tax) || 0;
          const computedTaxAmt = parseFloat(
            ((qty * basePrice * taxPer) / 100).toFixed(2),
          );
          const displayVal =
            item.tax_amount !== "" ? item.tax_amount : computedTaxAmt;
          return (
            <input
              ref={(r) => (inputRefs.current[`${idx}-tax_amount`] = r)}
              type="number"
              step="any"
              value={displayVal}
              onChange={(e) => updateItem(idx, "tax_amount", e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, idx, "tax_amount")}
              onFocus={(e) => {
                const qty2 =
                  (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
                const base2 =
                  (parseFloat(item.unit_price) || 0) *
                  (1 - (parseFloat(item.discount) || 0) / 100);
                const t2 = parseFloat(item.tax) || 0;
                const live = parseFloat(((qty2 * base2 * t2) / 100).toFixed(2));
                updateItem(idx, "tax_amount", String(live));
                setTimeout(() => e.target.select(), 10);
              }}
              className={`${inputCls} text-right`}
            />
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
        if (col.type === "calc_taxable") {
          const qty =
            (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
          const basePrice =
            (parseFloat(item.unit_price) || 0) *
            (1 - (parseFloat(item.discount) || 0) / 100);
          const taxableAmt = qty * basePrice;
          return <div className={p.calcNeutral}>{fmtR(taxableAmt)}</div>;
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
        purchaseSettings.whole_sale_eligible,
        searchItems,
        handleItemKeyDown,
        selectItem,
        searchManufacturers,
        handleMfrKeyDown,
        selectManufacturer,
        updateItem,
        handlePercentKeyDown,
        handleKeyDown,
        deleteRow,
      ],
    );

    const modalBg = p.isLight ? "bg-white" : "bg-[#0b1116]";

    // ── Page loading screen ───────────────────────────────────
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
                border: `3px solid ${p.isLight ? "#bfdbfe" : "#1e3a8a"}`,
                animation: "pulse-ring 1.5s ease-out infinite",
              }}
            />
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                border: `5px solid ${p.isLight ? "#dbeafe" : "#0c1a3a"}`,
                borderTop: `5px solid ${p.isLight ? "#2563eb" : "#60a5fa"}`,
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
              <FiShoppingBag
                size={26}
                style={{ color: p.isLight ? "#2563eb" : "#60a5fa" }}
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
              Purchase Order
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
                background: p.isLight ? "#2563eb" : "#60a5fa",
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
                  background: p.isLight ? "#2563eb" : "#60a5fa",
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
        <div className="p-6 flex flex-col gap-0">
          {/* ── Extraction overlay ── */}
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

          {/* ── Price warning modal ── */}
          {showPriceWarningModal && priceViolations.length > 0 && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
              <div
                className={`border-2 border-yellow-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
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
                    onClick={() => setShowPriceWarningModal(false)}
                    className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setShowPriceWarningModal(false);
                      setHasDismissedPriceAlert(true);
                      handleSubmit();
                    }}
                    className={`flex-1 px-4 py-2.5 rounded text-sm font-semibold transition ${p.btnPrimary}`}
                  >
                    Continue Anyway
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Not found alert ── */}
          {notFoundAlert?.show && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
              <div
                className={`border-2 border-orange-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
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
                      {notFoundAlert.count} product(s) are{" "}
                      <span className="text-orange-500 font-semibold">
                        not in the database
                      </span>
                      . They will be{" "}
                      <span className="text-green-500 font-semibold">
                        automatically added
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

                    {draftPrompt && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[9999] backdrop-blur-sm">
              <div className={`border-2 border-amber-500 rounded-xl p-5 w-96 shadow-2xl ${modalBg}`}>
                <h3 className={`font-bold text-base mb-1 ${p.textPrimary}`}>
                  Unsaved bill found
                </h3>
                <p className={`text-xs mb-1 ${p.textSecondary}`}>
                  {(draftPrompt.form.items || []).filter((i) => i.product_id || i.product_name).length} item(s)
                  {draftPrompt.form.account_name ? ` · ${draftPrompt.form.account_name}` : ""}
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

          {/* ── Success modal ── */}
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

          {/* ── Print format modal ── */}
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
                  {/* A4 Invoice */}
                  <button
                    onClick={() => {
                      navigate(`/purchase-reprint/${printModal}?size=a4&print=true`);
                      setPrintModal(null);
                    }}
                    className="w-full px-4 py-3 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold text-sm transition flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <FiPrinter size={15} /> A4 Invoice
                    </span>
                    <span className="text-xs opacity-80">Standard size</span>
                  </button>

                  {/* A5 Invoice */}
                  <button
                    onClick={() => {
                      navigate(`/purchase-reprint/${printModal}?size=a5&print=true`);
                      setPrintModal(null);
                    }}
                    className="w-full px-4 py-3 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-sm transition flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <FiPrinter size={15} /> A5 Invoice
                    </span>
                    <span className="text-xs opacity-80">Half size</span>
                  </button>

                  {/* Thermal Invoice */}
                  <button
                    onClick={() => {
                      navigate(`/purchase-reprint/${printModal}?size=thermal&print=true`);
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

          {/* ── Error modal ── */}
          {errorMsg && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
              <div
                className={`border-2 border-red-500 rounded-lg p-6 max-w-md shadow-2xl ${modalBg}`}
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
            {/* ── Header ── */}
            <div className={`px-5 py-4 ${p.headerBg}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FiShoppingBag className={p.sectionIcon} />
                  <h2 className={`text-base font-bold ${p.textPrimary}`}>
                    Purchase Order
                  </h2>

                  {lastSaved && !editingPurchaseId && (
                    <span className="text-xs font-semibold text-emerald-500">
                      Draft saved {lastSaved}
                    </span>
                  )}
                  {editingPurchaseId && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${p.isLight ? "bg-green-100 text-green-700" : "bg-green-900/30 text-green-300"}`}
                    >
                      Editing #{editingPurchaseId}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      inputRefs.current = {};
                      try {
                        localStorage.removeItem(draftKey);
                      } catch {}
                      setForm({ ...BLANK_FORM, items: [blankItem()] });
                      setPaymentRows(blankPayRows()); 
                      setManual(BLANK_MANUAL);
                      setEditingPurchaseId(null);
                      setErrorMsg("");
                      setSuccessModal(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition ${p.btnSecondary}`}
                  >
                    <FiRefreshCw size={12} /> Reset
                  </button>
                  <label
                    className={`cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition ${p.btnPdf}`}
                    style={{
                    display: showItemsMode
                      ? undefined
                      : "none",
                    }}
                  >
                    <FiUploadCloud size={12} /> Auto Fill via PDF
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={handlePdfUpload}
                      disabled={isExtracting}
                    />
                  </label>
                  <label
                    className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition bg-indigo-600 hover:bg-indigo-700 text-white"
                    style={{
                      display: showItemsMode ? undefined : "none",
                    }}
                  >
                    <FiUploadCloud size={12} /> Photo Fill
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
                <div className="relative md:col-span-2" ref={supplierDropdownRef}>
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
                      Credit Note (Purchase Return)
                    </option>
                  </select>
                </div>
              </div>
            </div>

              {/* ── Items table ── */}
              <div
                className={p.isLight ? "bg-white" : "bg-[#0b1116]"}
                style={{
                  display: showItemsMode ? undefined : "none",
                }}
              >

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
                      new product(s)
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
                        className={`${p.rowBorder} ${p.rowHover} transition ${item._notInDb && item.product_name ? (p.isLight ? "bg-orange-50" : "bg-orange-900/10") : ""}`}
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


              {/* ── Manual Summary (Item-wise OFF) ── */}
              {!showItemsMode && (
                <div className={`px-5 py-4 ${p.summaryBg}`}>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                    <div>
                      <label className={p.labelText}>Taxable Amount</label>
                      <NumInput
                        placeholder="0.00"
                        value={manual.taxable}
                        onValueChange={(v) => {
                          const taxable = v ? String(v) : "";
                          setManual((m) => ({
                            ...m,
                            taxable,
                            subtotal: calcManualSubtotal(taxable, m.tax),
                          }));
                        }}
                        className={headerInputCls}
                      />
                    </div>
                    <div>
                      <label className={p.labelText}>Tax Amount</label>
                      <NumInput
                        placeholder="0.00"
                        value={manual.tax}
                        onValueChange={(v) => {
                          const tax = v ? String(v) : "";
                          setManual((m) => ({
                            ...m,
                            tax,
                            subtotal: calcManualSubtotal(m.taxable, tax),
                          }));
                        }}
                        className={headerInputCls}
                      />
                    </div>
                    <div>
                      <label className={p.labelText}>Sub Total *</label>
                      <NumInput
                        placeholder="0.00"
                        value={manual.subtotal}
                        onValueChange={(v) =>
                          setManual((m) => ({ ...m, subtotal: v ? String(v) : "" }))
                        }
                        className={headerInputCls}
                      />
                    </div>
                    <div>
                      <label className={p.labelText}>
                        Discount %{mDiscPct > 0 ? ` (₹${mDiscAmt.toFixed(2)})` : ""}
                      </label>
                      <NumInput
                        placeholder="0"
                        value={form.discount}
                        onValueChange={(v) => setForm((f) => ({ ...f, discount: v }))}
                        className={headerInputCls}
                      />
                    </div>
                    <div>
                      <label className={p.labelText}>Extra Charges</label>
                      <NumInput
                        placeholder="0"
                        value={form.extra_charges}
                        onValueChange={(v) => setForm((f) => ({ ...f, extra_charges: v }))}
                        className={headerInputCls}
                      />
                    </div>
                    <div>
                      <label className={p.labelText}>Roundoff (+ / -)</label>
                      <input
                        type="number"
                        step="any"
                        placeholder="0.00"
                        value={toPayTyped ? mRound.toFixed(2) : manual.roundoff}
                        onChange={(e) =>
                          setManual({ ...manual, roundoff: e.target.value, toPay: "" })
                        }
                        onFocus={(e) => e.target.select()}
                        className={headerInputCls}
                      />
                    </div>
                  </div>

                  {/* To Pay */}
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${p.toPayLabel}`}>To Pay: ₹</span>
                    <input
                      type="number"
                      step="any"
                      value={toPayTyped ? manual.toPay : manualToPay.toFixed(2)}
                      onChange={(e) => setManual({ ...manual, toPay: e.target.value })}
                      onFocus={(e) => e.target.select()}
                      className={`w-36 px-2 py-1.5 border rounded text-lg font-bold focus:outline-none ${p.headerInputBg} ${p.toPayAmount}`}
                    />
                  </div>

                  {/* Payment */}
                  <div className="mt-3 pt-3 border-t border-slate-200/20">
                    <p className={`text-xs mb-1.5 font-semibold ${p.textSecondary}`}>Payment</p>
                    <PaymentSplit total={payTotal} rows={paymentRows} setRows={setPaymentRows} modes={billTypes} isLight={p.isLight} />
                  </div>

                  {/* Submit - last */}
                  <div className="mt-3 flex justify-end gap-2">
                    {editingPurchaseId && (
                      <button
                        onClick={() => navigate("/my-purchases")}
                        className={`px-5 py-2 rounded text-sm transition ${p.btnSecondary}`}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      onClick={handleSubmit}
                      disabled={saving}
                      className={`px-8 py-2 rounded text-sm font-semibold transition disabled:opacity-60 ${p.btnPrimary}`}
                    >
                      {saving ? "Saving..." : editingPurchaseId ? "Update Bill" : "Submit Bill"}
                    </button>
                  </div>
                </div>
              )}
            {/* ── Summary ── */}
            <div
              className={`px-5 py-3 ${p.summaryBg}`}
              style={{
                display: showItemsMode ? undefined : "none",
              }}
            >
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
                    <>
                      <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                        Discount %
                        {form.discount > 0
                          ? ` (₹${((subtotal * form.discount) / 100).toFixed(2)})`
                          : ""}
                      </p>
                      <NumInput
                        placeholder="0.00"
                        value={form.discount}
                        onValueChange={(v) =>
                          setForm({
                            ...form,
                            discount: v,
                            discount_amount: parseFloat(((subtotal * v) / 100).toFixed(2)),
                          })
                        }
                        className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                      />
                    </>
                  ) : (
                    <>
                      <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                        Discount ₹
                        {discountPercent > 0 ? ` (${discountPercent}%)` : ""}
                      </p>
                      <NumInput
                        placeholder="0.00"
                        value={form.discount_amount}
                        onValueChange={(v) =>
                          setForm({
                            ...form,
                            discount_amount: v,
                            discount:
                              subtotal > 0
                                ? parseFloat(((v / subtotal) * 100).toFixed(2))
                                : 0,
                          })
                        }
                        className={`w-full px-2 py-1.5 border rounded text-sm focus:outline-none ${p.isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0a0f14] border-slate-700 text-white"}`}
                      />
                    </>
                  )}
                </div>

                <div className={`flex-1 min-w-[130px] pr-4 ${p.divider}`}>
                  <p className={`text-xs mb-0.5 ${p.textSecondary}`}>
                    Extra Charges
                  </p>
                  <NumInput
                    placeholder="0"
                    value={form.extra_charges}
                    onValueChange={(v) => setForm({ ...form, extra_charges: v })}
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

                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/20">
                <p className={`text-xs mb-1.5 font-semibold ${p.textSecondary}`}>Payment</p>
                <PaymentSplit total={payTotal} rows={paymentRows} setRows={setPaymentRows} modes={billTypes} isLight={p.isLight} />
              </div>

                            <div className="mt-3 flex justify-end gap-2">
                {editingPurchaseId && (
                  <button
                    onClick={() => navigate("/my-purchases")}
                    className={`px-5 py-2 rounded text-sm transition ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                )}
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className={`px-8 py-2 rounded text-sm font-semibold transition disabled:opacity-60 ${p.btnPrimary}`}
                >
                  {saving
                    ? "Saving..."
                    : editingPurchaseId
                      ? "Update Bill"
                      : "Submit Bill"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }