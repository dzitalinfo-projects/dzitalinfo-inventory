import React, { useState, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom";
import axios from "axios";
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
  FiPackage,
  FiUser,
  FiSave,
} from "react-icons/fi";
import { BsBoxSeam } from "react-icons/bs";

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

function ProductDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
  onHighlightChange,
}) {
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
    const el = dropRef.current.querySelector(`[data-hi="${highlight}"]`);
    el?.scrollIntoView({ block: "nearest" });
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
        background: "#0f1923",
        border: "1px solid #1e3148",
        borderRadius: 6,
        boxShadow: "0 8px 24px rgba(0,0,0,0.7)",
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
              background: isActive ? "#1e3a5f" : "transparent",
              borderBottom: "1px solid #0d1720",
              borderLeft: `3px solid ${isActive ? "#3b82f6" : "transparent"}`,
              transition: "all 0.1s ease",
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
                    color: isActive ? "#f1f5f9" : "#e2e8f0",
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
                    background: "#0f2744",
                    color: "#93c5fd",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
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
                    whiteSpace: "nowrap",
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
                    whiteSpace: "nowrap",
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
                  whiteSpace: "nowrap",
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
  {
    key: "unit_price_disp",
    label: "Unit Price",
    w: 90,
    type: "calc_unit",
    align: "right",
  },
  { key: "tax", label: "Tax%", w: 65, type: "percent", align: "right" },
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
  ["number", "text", "item", "percent", "date"].includes(c.type),
).map((c) => c.key);

export default function Sale() {
  const navigate = useNavigate();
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
  const [successModal, setSuccessModal] = useState(null);
  const [mrpWarning, setMrpWarning] = useState(null);
  const [expiryWarning, setExpiryWarning] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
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
    customer_id: "",
    supplier_id: "",
    account_name: "",
    customer_name: "",
    customer_mobile: "",
    customer_gstin: "",
    payment_type: "Sale",
    place_of_supply: "",
    mobile: "",
    gstin_number: "",
    billing_address: "",
    delivery_address: "",
    route: "",
    refer_by: "",
    discount: 0,
    extra_charges: 0,
    adjustment_amount: 0,
    invoice_value: 0,
    bill_type: "",
    remark: "",
    items: [blankItem()],
  };

  const [form, setForm] = useState(BLANK_FORM);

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
    tax: String(i.tax ?? "0"),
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
      const today = new Date();
      const dateStr =
        today.getFullYear().toString() +
        String(today.getMonth() + 1).padStart(2, "0") +
        String(today.getDate()).padStart(2, "0");
      const res = await axios.get(
        `${API_BASE}/sale.php?auto_invoice_date=${dateStr}`,
      );
      if (res.data.status === "success" && res.data.next_invoice_no)
        return res.data.next_invoice_no;
    } catch (e) {
      console.error("Invoice gen error:", e);
    }
    return `SAL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-001`;
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [cr, br, pr, rt, rb] = await Promise.all([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
          axios.get(`${API_BASE}/get_purchased_products.php`),
          axios.get(`${API_BASE}/routes.php?action=get`),
          axios.get(`${API_BASE}/referby.php?action=get`),
        ]);
        const customersList = cr.data;
        setCustomers(customersList);
        setBillTypes(br.data.map((i) => i.name));
        const prodList =
          pr.data?.data || (Array.isArray(pr.data) ? pr.data : []);
        setAllProducts(prodList);
        const routeList =
          rt.data?.data || (Array.isArray(rt.data) ? rt.data : []);
        setAllRoutes(routeList);
        const referList =
          rb.data?.data || (Array.isArray(rb.data) ? rb.data : []);
        setAllReferBy(referList);
        // FIX: pass customersList directly so name lookup works before state updates
        if (transactionNumber) loadByTxn(transactionNumber, customersList);
        else {
          const autoInv = await generateInvoiceNo();
          setForm((f) => ({ ...f, invoice_no: autoInv }));
        }
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, [transactionNumber]);

  // FIX: accept customersList param so name lookup is reliable even before state updates
  const loadByTxn = async (txn, customersList = []) => {
    try {
      // Try to load from prebill first (if txn starts with PRE-)
      let res;
      if (txn.startsWith("PRE-")) {
        res = await axios.get(
          `${API_BASE}/prebill.php?transaction_number=${encodeURIComponent(txn)}`,
        );
      } else {
        res = await axios.get(
          `${API_BASE}/sale.php?transaction_number=${encodeURIComponent(txn)}`,
        );
        // Fallback to prebill if not found in sales
        if (res.data.status !== "success" || !res.data.data) {
          res = await axios.get(
            `${API_BASE}/prebill.php?transaction_number=${encodeURIComponent(txn)}`,
          );
        }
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

        const supplierInfo = customersList.find(
          (c) => c.id == header.customer_id,
        );
        const supplierNameForDropdown =
          supplierInfo?.name || header.customer_name || "";

        setForm({
          ...BLANK_FORM,
          transaction_number: header.transaction_number || txn,
          invoice_no: header.invoice_no || "",
          invoice_date: header.invoice_date || todayStr(),
          customer_id: header.customer_id || "",
          supplier_id: header.customer_id || "", // ✅ prebill stores it as customer_id
          account_name: supplierNameForDropdown,
          customer_name: header.customer_name || "",
          customer_mobile: header.customer_mobile || "",
          customer_gstin: header.gstin_number || "",
          place_of_supply: header.place_of_supply || "",
          mobile: header.customer_mobile || "",
          gstin_number: header.gstin_number || "",
          billing_address:
            header.billing_adress || header.billing_address || "", // ✅ both spellings
          delivery_address:
            header.delivery_adress || header.delivery_address || "", // ✅ both spellings
          route: header.route || "",
          refer_by: header.refer_by || "",
          discount: parseFloat(header.invoice_disc_per) || 0,
          extra_charges: parseFloat(header.invoice_additional_charges) || 0,
          adjustment_amount: parseFloat(header.adjust_amount) || 0,
          invoice_value: parseFloat(header.invoice_value) || 0,
          bill_type: (header.payment_mode || "").toString().trim(),
          remark: header.remark || "",
          payment_type: derivedPaymentType,
          items: items.length ? items : [blankItem()],
        });

        // ✅ For prebill editing, use transaction_number as the edit ID
        // so it shows "Update" button instead of "Prebill/Submit Bill"
        setEditingSaleId(header.id || header.transaction_number || null);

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
      if (["unit_price", "discount", "tax"].includes(field)) {
        const rate =
          parseFloat(field === "unit_price" ? value : it.unit_price) || 0;
        const disc =
          parseFloat(field === "discount" ? value : it.discount) || 0;
        const tax = parseFloat(field === "tax" ? value : it.tax) || 0;
        items[idx].selling_price = (
          rate *
          (1 - disc / 100) *
          (1 + tax / 100)
        ).toFixed(2);
      }
      if (field === "selling_price") {
        const salePrice = parseFloat(value) || 0;
        const tax = parseFloat(it.tax) || 0;
        const disc = parseFloat(it.discount) || 0;
        const basePrice = salePrice / (1 + tax / 100);
        items[idx].unit_price = (
          disc < 100 ? basePrice / (1 - disc / 100) : basePrice
        ).toFixed(2);
      }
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
  const discountAmt = (subtotal * (parseFloat(form.discount) || 0)) / 100;
  const preRoundTotal =
    subtotal - discountAmt + Number(form.extra_charges || 0);
  const roundedTotal = Math.round(preRoundTotal);
  const roundoff = parseFloat((roundedTotal - preRoundTotal).toFixed(2));
  const total = preRoundTotal + roundoff;

  const handleCustomerInput = (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, account_name: v }));
    setHighlightedIdx(-1);
    if (!v.trim()) {
      setFilteredCustomers([]);
      setShowCustomerList(false);
      return;
    }
    setFilteredCustomers(
      customers.filter((s) =>
        (s.name || "").toLowerCase().includes(v.toLowerCase()),
      ),
    );
    setShowCustomerList(true);
  };

  const handleCustomerKey = (e) => {
    if (!showCustomerList || !filteredCustomers.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((p) => Math.min(p + 1, filteredCustomers.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((p) => Math.max(p - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIdx >= 0)
        selectCustomer(filteredCustomers[highlightedIdx]);
    }
    if (e.key === "Escape") setShowCustomerList(false);
  };

  const selectCustomer = async (s) => {
    // FIX: set both supplier_id AND customer_id immediately from s.id
    // so validation passes even if the details API call is slow/fails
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

  const handleSubmit = async () => {
    if (!form.account_name || !form.invoice_no || !form.invoice_date) {
      setErrorMsg("Customer, Invoice No, and Date are required");
      return;
    }
    if (!form.supplier_id && !form.customer_id) {
      setErrorMsg("❌ Please select a customer from the dropdown list");
      return;
    }
    const invalidItems = form.items.filter(
      (i) => i.product_name && !i.product_id,
    );
    if (invalidItems.length > 0) {
      setErrorMsg(
        `❌ All products must be selected from the dropdown. Found ${invalidItems.length} unknown product(s).`,
      );
      return;
    }
    if (!form.items.some((i) => i.product_id)) {
      setErrorMsg("At least one item is required");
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
    const expiredItems = form.items.filter(
      (i) => i.product_id && isExpired(i.expiry),
    );
    if (expiredItems.length > 0) {
      setExpiryWarning({ show: true, expired: expiredItems, expiring: [] });
      return;
    }
    await performSave(false);
  };

  const handlePrebill = async () => {
    if (!form.account_name || !form.invoice_no || !form.invoice_date) {
      setErrorMsg("Customer, Invoice No, and Date are required for prebill");
      return;
    }
    if (!form.supplier_id && !form.customer_id) {
      setErrorMsg("❌ Please select a customer from the dropdown list");
      return;
    }
    const invalidItems = form.items.filter(
      (i) => i.product_name && !i.product_id,
    );
    if (invalidItems.length > 0) {
      setErrorMsg(
        `❌ All products must be selected from the dropdown. Found ${invalidItems.length} unknown product(s).`,
      );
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
            const rate = parseFloat(i.unit_price || 0);
            const discPer = parseFloat(i.discount || 0);
            const taxPer = parseFloat(i.tax || 0);
            const cases = parseFloat(i.cases || 1);
            const pieces = parseFloat(i.pieces || 1);
            const freeCases = parseFloat(i.free_cases || 0);
            const freePcs = parseFloat(i.free_pieces || 0);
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
              taxable_value: taxableVal,
              subtotal: subtotalV,
              store_details_id: i.store_details_id || "",
              supplier_id: i.supplier_id || 0,
              supplier_name: i.supplier_name || "",
              manufacturer: i.manufacturer || "",
              manufacturer_id: i.manufacturer_id || "",
            };
          }),
      };
      // ✅ FIX: Determine endpoint based on isPrebill flag AND transaction number
      // For NEW sales: use the isPrebill parameter to decide (Prebill button vs Submit button)
      // For EDITING: check if it's a prebill transaction
      let endpoint = `${API_BASE}/sale.php`;
      const isEditingPrebill =
        editingSaleId && form.transaction_number?.startsWith("PRE-");

      // For new sales, use isPrebill parameter
      // For editing, check transaction number
      if (isPrebill || isEditingPrebill) {
        endpoint = `${API_BASE}/prebill.php`;
      }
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

        // ✅ Navigate based on whether we saved to prebill or sale
        setTimeout(() => {
          setSuccessModal(null);
          if (editingSaleId) {
            // Editing — pass from param so invoice knows where to go back
            const fromParam = isEditingPrebill ? "my-prebills" : "my-sales";
            navigate(`/sale-invoice/${txnNumber}?print=true&from=${fromParam}`);
          } else {
            // New sale — no from param, goes back to /sales
            navigate(`/sale-invoice/${txnNumber}?print=true`);
          }
        }, 1500);
      } else {
        setErrorMsg(res.data.message || "Save failed");
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  const renderCell = (item, idx, col) => {
    if (col.type === "sno") return <div>{idx + 1}</div>;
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
            className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-indigo-500 focus:outline-none"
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
      return <div className="text-emerald-400 font-semibold">{fmtR(calc)}</div>;
    }
    if (col.type === "calc")
      return (
        <div>
          {(parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0)}
        </div>
      );
    if (col.type === "calc_sub") {
      const sub =
        (parseFloat(item.cases) || 0) *
        (parseFloat(item.pieces) || 0) *
        (parseFloat(item.selling_price) || 0);
      return <div className="text-slate-200">{fmtR(sub)}</div>;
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
          className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-indigo-500 focus:outline-none text-right"
        />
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
            style={{ colorScheme: "dark" }}
            className={`w-full px-2 py-1 bg-[#0a0f14] border rounded text-white text-sm focus:outline-none ${expired ? "border-red-600 focus:border-red-500" : expiringSoon ? "border-yellow-600 focus:border-yellow-500" : "border-slate-700 focus:border-blue-500"}`}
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
          className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-indigo-500 focus:outline-none text-right"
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
          className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-indigo-500 focus:outline-none"
        />
      );
    }
    if (col.type === "action") {
      return (
        <button
          onClick={() => deleteRow(idx)}
          className="text-red-400 hover:text-red-200 transition"
          title="Delete row"
        >
          <FiTrash2 size={16} />
        </button>
      );
    }
    return <div>{item[col.key]}</div>;
  };

  return (
    <div className="min-h-screen bg-[#0a0f14] text-white">
      <div className="p-6 flex flex-col gap-0">
        {editingSaleId && (
          <div className="mb-3 p-4 bg-green-900/30 border border-green-700 rounded-lg flex items-center gap-2">
            <FiAlertCircle className="text-green-400" />
            <span className="text-green-300 font-semibold">
              Editing{" "}
              {form.transaction_number?.startsWith("PRE-") ? "Prebill" : "Sale"}{" "}
              #{editingSaleId}
            </span>
          </div>
        )}

        {successModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-[#0b1116] border border-green-700 rounded-lg p-6 max-w-sm text-center">
              <FiCheck className="text-green-400 text-4xl mx-auto mb-4" />
              <p className="text-green-300">{successModal}</p>
            </div>
          </div>
        )}

        {mrpWarning?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-[#0b1116] border-2 border-amber-600 rounded-lg p-6 max-w-md shadow-2xl">
              <div className="flex items-start gap-4 mb-5">
                <div className="text-amber-500 text-5xl flex-shrink-0">⚠️</div>
                <div>
                  <h3 className="text-amber-400 font-bold text-lg">
                    Sale Price Exceeds MRP
                  </h3>
                  <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                    One or more items have a{" "}
                    <span className="text-red-400 font-semibold">
                      sale price higher than their MRP
                    </span>
                    . This is not allowed.
                  </p>
                </div>
              </div>
              <div className="bg-slate-900/50 border border-amber-700/30 rounded p-3 mb-5 max-h-40 overflow-y-auto">
                <div className="text-amber-200 text-xs font-semibold mb-2">
                  Problematic Items:
                </div>
                <ul className="space-y-2">
                  {mrpWarning.items?.map((item, idx) => (
                    <li key={idx} className="text-amber-100 text-xs">
                      <div className="font-semibold">• {item.product_name}</div>
                      <div className="text-amber-200/70 ml-4 mt-0.5">
                        Sale Price:{" "}
                        <span className="text-red-400 font-bold">
                          ₹{parseFloat(item.selling_price).toFixed(2)}
                        </span>
                        <br />
                        MRP:{" "}
                        <span className="text-green-400 font-bold">
                          ₹{parseFloat(item.mrp).toFixed(2)}
                        </span>
                        <br />
                        <span className="text-red-300">
                          Excess: ₹
                          {(
                            parseFloat(item.selling_price) -
                            parseFloat(item.mrp)
                          ).toFixed(2)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setMrpWarning(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-semibold transition duration-200"
                >
                  Go Back & Fix
                </button>
              </div>
              <p className="text-center text-slate-400 text-xs mt-3">
                Please adjust the sale prices to be ≤ MRP
              </p>
            </div>
          </div>
        )}

        {expiryWarning?.show && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-[#0b1116] border-2 border-red-600 rounded-lg p-6 max-w-md shadow-2xl">
              <div className="flex items-start gap-4 mb-5">
                <div className="text-red-500 text-5xl flex-shrink-0">⛔</div>
                <div>
                  <h3 className="text-red-400 font-bold text-lg">
                    Expired Products Found
                  </h3>
                  <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                    One or more items have{" "}
                    <span className="text-red-400 font-semibold">
                      already expired
                    </span>
                    . Cannot proceed with sale.
                  </p>
                </div>
              </div>
              <div className="bg-slate-900/50 border border-red-700/30 rounded p-3 mb-5 max-h-40 overflow-y-auto">
                <div className="text-red-200 text-xs font-semibold mb-2">
                  Expired Items:
                </div>
                <ul className="space-y-2">
                  {expiryWarning.expired?.map((item, idx) => (
                    <li key={idx} className="text-red-100 text-xs">
                      <div className="font-semibold">• {item.product_name}</div>
                      <div className="text-red-200/70 ml-4 mt-0.5">
                        Expiry Date:{" "}
                        <span className="text-red-400 font-bold">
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
                  className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-semibold transition duration-200"
                >
                  Go Back & Remove
                </button>
              </div>
              <p className="text-center text-slate-400 text-xs mt-3">
                Please remove or update expired items
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 p-4 bg-red-900/30 border border-red-700 rounded-lg text-red-300 flex items-center gap-2">
            <FiAlertCircle /> {errorMsg}
            <button
              onClick={() => setErrorMsg("")}
              className="ml-auto text-red-400 hover:text-red-200"
            >
              <FiX />
            </button>
          </div>
        )}

        <div className="border border-slate-700 rounded-lg overflow-hidden">
          <div className="bg-[#0b1116] px-5 py-4 border-b border-slate-700">
            <div className="flex items-center gap-2 mb-3">
              <FiShoppingCart className="text-orange-400" />
              <h2 className="text-base font-bold">Sale Order</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-10 gap-3 mb-3">
              {/* Customer */}
              <div className="relative md:col-span-2">
                <label className="text-xs text-slate-400 block mb-1">
                  Customer *
                </label>
                <input
                  type="text"
                  placeholder="Search customer..."
                  value={form.account_name}
                  onChange={handleCustomerInput}
                  onKeyDown={handleCustomerKey}
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
                {showCustomerList && filteredCustomers.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-[#0b1116] border border-blue-600/50 rounded shadow-lg max-h-40 overflow-y-auto">
                    {filteredCustomers.map((s, i) => (
                      <div
                        key={s.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectCustomer(s);
                        }}
                        className={`px-3 py-2 text-sm cursor-pointer transition ${i === highlightedIdx ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-700"}`}
                      >
                        {s.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Invoice No */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Invoice No *{" "}
                  <span className="text-yellow-500/70 font-normal">(auto)</span>
                </label>
                <input
                  type="text"
                  value={form.invoice_no}
                  onChange={(e) =>
                    setForm({ ...form, invoice_no: e.target.value })
                  }
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-yellow-700/40 rounded text-white text-sm focus:border-yellow-500 focus:outline-none"
                />
              </div>

              {/* Invoice Date */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Invoice Date *
                </label>
                <input
                  type="date"
                  value={form.invoice_date}
                  onChange={(e) =>
                    setForm({ ...form, invoice_date: e.target.value })
                  }
                  onFocus={(e) => e.target.select()}
                  style={{ colorScheme: "dark" }}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Route */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Route
                </label>
                <select
                  value={form.route}
                  onChange={(e) => {
                    const selectedRoute = allRoutes.find(
                      (r) => r.name === e.target.value,
                    );
                    setForm({
                      ...form,
                      route: selectedRoute?.name || e.target.value,
                    });
                  }}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select Route...</option>
                  {allRoutes.map((route) => (
                    <option key={route.id} value={route.name}>
                      {route.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Refer By */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Refer By
                </label>
                <select
                  value={form.refer_by}
                  onChange={(e) =>
                    setForm({ ...form, refer_by: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select...</option>
                  {allReferBy.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Place of Supply */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Place of Supply
                </label>
                <select
                  value={form.place_of_supply}
                  onChange={(e) =>
                    setForm({ ...form, place_of_supply: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select...</option>
                  <option value="In State">In State</option>
                  <option value="Out State">Out State</option>
                </select>
              </div>

              {/* Mode */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Mode
                </label>
                <select
                  value={form.bill_type}
                  onChange={(e) =>
                    setForm({ ...form, bill_type: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select...</option>
                  {billTypes.map((bt, i) => (
                    <option key={i} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Type */}
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Type
                </label>
                <select
                  value={form.payment_type}
                  onChange={(e) =>
                    setForm({ ...form, payment_type: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="Sale">Sale</option>
                  <option value="Debit Note">Debit Note</option>
                </select>
              </div>
            </div>

            {/* Customer Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3 p-3 bg-slate-800/30 rounded border border-slate-700">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={form.customer_name}
                  onChange={(e) =>
                    setForm({ ...form, customer_name: e.target.value })
                  }
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Mobile
                </label>
                <input
                  type="text"
                  value={form.customer_mobile}
                  onChange={(e) =>
                    setForm({ ...form, customer_mobile: e.target.value })
                  }
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  GSTIN
                </label>
                <input
                  type="text"
                  value={form.customer_gstin}
                  onChange={(e) =>
                    setForm({ ...form, customer_gstin: e.target.value })
                  }
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Addresses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-800">
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1 mb-1">
                  <FiMapPin size={11} className="text-blue-400" /> Billing To
                </label>
                <textarea
                  rows={2}
                  placeholder="Billing address..."
                  value={form.billing_address}
                  onChange={(e) =>
                    setForm({ ...form, billing_address: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none resize-none"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1">
                    <FiTruck size={11} className="text-orange-400" /> Shipping
                    To
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        delivery_address: f.billing_address,
                      }))
                    }
                    className="text-xs text-blue-400 hover:text-blue-200 border border-blue-800/60 rounded px-2 py-0.5 transition"
                  >
                    Same as Billing
                  </button>
                </label>
                <textarea
                  rows={2}
                  placeholder="Shipping / delivery address..."
                  value={form.delivery_address}
                  onChange={(e) =>
                    setForm({ ...form, delivery_address: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-orange-500 focus:outline-none resize-none"
                />
              </div>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div className="bg-[#0b1116]">
            <div className="px-5 py-2 flex items-center justify-between border-b border-slate-700">
              <span className="font-semibold text-sm flex items-center gap-2">
                <BsBoxSeam className="text-orange-400" /> Items
              </span>
              <button
                onClick={addRow}
                className="flex items-center gap-1 px-3 py-1 bg-orange-600 hover:bg-orange-700 rounded text-xs transition"
              >
                <FiPlus size={13} /> Add Row
              </button>
            </div>
            <div
              style={{
                maxHeight: "340px",
                overflowY: "auto",
                overflowX: "auto",
              }}
            >
              <table className="w-full text-sm" style={{ minWidth: "1200px" }}>
                <thead className="sticky top-0 z-10 bg-[#0d1520]">
                  <tr className="border-b border-slate-700">
                    {COLS.map((col) => (
                      <th
                        key={col.key}
                        style={{
                          width: col.w,
                          textAlign: col.align,
                          minWidth: col.w,
                        }}
                        className="px-2 py-2 text-slate-400 font-semibold text-xs uppercase"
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
                      className="border-b border-slate-800 hover:bg-slate-800/30 transition"
                    >
                      {COLS.map((col) => (
                        <td
                          key={`${item._id}-${col.key}`}
                          style={{
                            width: col.w,
                            textAlign: col.align,
                            minWidth: col.w,
                          }}
                          className="px-2 py-1.5 text-white"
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
          <div className="bg-[#0d1520] border-t border-slate-700 px-5 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[110px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">Taxable Amount</p>
                <p className="text-base font-bold text-white">
                  {fmtR(taxableAmount)}
                </p>
              </div>
              <div className="flex-1 min-w-[100px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">Tax Amount</p>
                <p className="text-base font-bold text-white">
                  {fmtR(taxAmount)}
                </p>
              </div>
              <div className="flex-1 min-w-[100px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">Sub Total</p>
                <p className="text-base font-bold text-white">
                  {fmtR(subtotal)}
                </p>
              </div>
              <div className="flex-1 min-w-[130px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">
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
                  className="w-full px-2 py-1.5 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex-1 min-w-[130px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">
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
                  className="w-full px-2 py-1.5 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex-1 min-w-[100px] border-r border-slate-700 pr-4">
                <p className="text-slate-400 text-xs mb-0.5">Roundoff</p>
                <p
                  className={`text-base font-semibold ${roundoff > 0 ? "text-emerald-400" : roundoff < 0 ? "text-red-400" : "text-slate-400"}`}
                >
                  {roundoff > 0 ? "+" : ""}
                  {roundoff.toFixed(2)}
                </p>
              </div>
              <div className="flex flex-col items-stretch min-w-[200px]">
                <p className="text-slate-400 text-xs mb-0.5">
                  To Pay:{" "}
                  <span className="text-red-400 text-lg font-bold ml-1">
                    {fmtR(total)}
                  </span>
                </p>
                <div className="flex gap-2">
                  {editingSaleId && (
                    <button
                      onClick={() => {
                        // Navigate back to appropriate list page
                        if (form.transaction_number?.startsWith("PRE-")) {
                          navigate("/my-prebills");
                        } else {
                          navigate("/my-sales");
                        }
                      }}
                      className="flex-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm transition"
                    >
                      Cancel
                    </button>
                  )}
                  {/* ✅ Show Prebill button ONLY when creating new sale (not editing) */}
                  {!editingSaleId && (
                    <button
                      onClick={handlePrebill}
                      disabled={saving}
                      className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 rounded text-white text-sm font-semibold transition flex items-center justify-center gap-1"
                    >
                      <FiSave size={14} />
                      {saving ? "Saving..." : "Prebill"}
                    </button>
                  )}
                  <button
                    onClick={handleSubmit}
                    disabled={saving}
                    className="flex-1 px-4 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-700 rounded text-white text-sm font-semibold transition"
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
      </div>
    </div>
  );
}
