import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";
import { API_BASE } from "../config";
import {
  FiPlus,
  FiTrash2,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiPrinter,
  FiShoppingBag,
  FiSearch,
} from "react-icons/fi";
import { SiShopify } from "react-icons/si";
import { BsBoxSeam } from "react-icons/bs";

const fmtR = (v) => `₹${Number(v || 0).toFixed(2)}`;

// ── TODAY DATE HELPER ─────────────────────────────────────────────
const todayStr = () => new Date().toISOString().slice(0, 10);

// ── BLANK ITEM ROW ────────────────────────────────────────────────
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
  mrp: "",
  unit_price: "",
  discount: "0",
  tax: "0",
  purchase_price: "",
  profit: "",
  selling_price: "",
  cases: "1",
  pieces: "1",
  free_cases: "0",
  free_pieces: "0",
  offer_on: "0",
  offer_to: "0",
  offer_eligible: "0",
  // search state
  _itemSearch: "",
  _items: [],
  _showItems: false,
  _itemHighlight: -1,
});

// ── COLUMNS CONFIG ──────────────────────────────────────────────────
const COLS = [
  { key: "sno", label: "#", w: 36, type: "sno", align: "center" },
  {
    key: "product_name",
    label: "Product",
    w: 220,
    type: "item",
    align: "left",
  },
  { key: "hsn_code", label: "HSN", w: 80, type: "text", align: "center" },
  { key: "unit_price", label: "Rate", w: 80, type: "number", align: "right" },
  { key: "discount", label: "Disc%", w: 65, type: "number", align: "right" },
  {
    key: "unit_price_disp",
    label: "Unit Price",
    w: 90,
    type: "calc_unit",
    align: "right",
  },
  { key: "tax", label: "Tax%", w: 65, type: "number", align: "right" },
  {
    key: "purchase_price",
    label: "Buy Price",
    w: 90,
    type: "number",
    align: "right",
  },
  { key: "profit", label: "Profit%", w: 70, type: "number", align: "right" },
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

export default function Purchase() {
  const [suppliers, setSuppliers] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [successModal, setSuccessModal] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchParams] = useSearchParams();
  const transactionNumber = searchParams.get("transaction_number");
  const currentUserId = localStorage.getItem("user_id");
  const tableRef = useRef(null);
  const inputRefs = useRef({});

  // ── DEFAULT FORM ───────────────────────────────────────────────────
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

  // ── MAP ITEM FROM API ───────────────────────────────────────────────
  const mapItem = (i) => {
    const brandName = i.brand_name || i.brand || "";
    const brandId = i.brand_id || "";
    const itemName = i.product_name || i.item_name || "";
    const disc = i.scheme_per || i.discount || "0";
    const tax = i.tax_percent ?? i.tax ?? "0";
    const profit = i.profit_per || i.profit || "";
    const saleP = i.sale_price || i.selling_price || "";
    const rate = i.unit_price || "";
    const buyP = i.purchase_price || "";

    return {
      ...blankItem(),
      product_id: i.product_id || "",
      product_name: itemName,
      brand_id: brandId,
      brand_name: brandName,
      item_barcode: i.item_barcode || i.barcode_item || "",
      batch: i.batch_no || i.batch_number || i.batch || "",
      expiry: i.expiry || i.exp_date || "",
      hsn_code: i.hsn_code || "",
      uom: i.uom || i.unit || "",
      mrp: i.mrp || "",
      unit_price: rate,
      discount: disc,
      tax: tax,
      purchase_price: buyP,
      profit: profit,
      selling_price: saleP,
      cases: i.cases || "1",
      pieces: i.pieces || "1",
      free_cases: i.free_cases || "0",
      free_pieces: i.free_pieces || "0",
      offer_on: i.offer_on || "0",
      offer_to: i.offer_to || "0",
      offer_eligible: i.offer_eligible || "0",
      _itemSearch: itemName,
    };
  };

  // ── INIT ────────────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      try {
        const [sr, br] = await Promise.all([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/get_payment_mode.php`),
        ]);
        setSuppliers(sr.data);
        setBillTypes(br.data.map((i) => i.name));
        if (transactionNumber) loadByTxn(transactionNumber);
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, [transactionNumber]);

  // ── LOAD BY TRANSACTION NUMBER ──────────────────────────────────────
  const loadByTxn = async (txn) => {
    try {
      const res = await axios.get(
        `${API_BASE}/get_purchases.php?transaction_number=${encodeURIComponent(txn)}`,
      );
      if (res.data.status === "success" && res.data.data) {
        const p = res.data.data;
        let items = [];
        let details = null;

        try {
          const ir = await axios.get(
            `${API_BASE}/get_purchase_details.php?transaction_number=${encodeURIComponent(txn)}`,
          );
          if (ir.data.status === "success") {
            details = ir.data.data?.header || null;
            const raw = ir.data.data?.items || [];
            if (raw.length) items = raw.map(mapItem);
          }
          if (!items.length && p.id) {
            const ir2 = await axios.get(
              `${API_BASE}/get_purchase_details.php?id=${p.id}`,
            );
            if (ir2.data.status === "success") {
              details = ir2.data.data?.header || null;
              const raw2 = ir2.data.data?.items || [];
              if (raw2.length) items = raw2.map(mapItem);
            }
          }
        } catch (e) {
          console.error("Items fetch error:", e);
        }

        const d = details || {};

        setForm({
          ...BLANK_FORM,
          transaction_number: p.transaction_number,
          invoice_no: p.invoice_no || "",
          invoice_date: p.invoice_date || todayStr(),
          supplier_id: p.customer_id || d.customer_id || "",
          customer_id: p.customer_id || d.customer_id || "",
          account_name:
            p.customer_name || d.customer_name || p.account_name || "",
          place_of_supply: p.place_of_supply || d.place_of_supply || "",
          mobile: p.customer_mobile || d.customer_mobile || "",
          gstin_number: p.gstin_number || d.gstin_number || "",
          billing_address: p.billing_address || d.billing_address || "",
          delivery_address: p.delivery_address || d.delivery_address || "",
          discount: p.invoice_disc_per || 0,
          extra_charges: p.invoice_additional_charges || 0,
          adjustment_amount: p.adjustment_amount || 0,
          invoice_value: p.invoice_value || 0,
          bill_type: (p.payment_mode || p.bill_type || "").toString().trim(),
          remark: p.remark || "",
          items: items.length ? items : [blankItem()],
        });
        setEditingPurchaseId(p.id);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      console.error("loadByTxn error:", e);
    }
  };

  // ── UPDATE ITEM (Price chain) ───────────────────────────────────────
  const updateItem = (idx, field, value) => {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [field]: value };
      const it = items[idx];

      const rate =
        parseFloat(field === "unit_price" ? value : it.unit_price) || 0;
      const disc = parseFloat(field === "discount" ? value : it.discount) || 0;
      const tax = parseFloat(field === "tax" ? value : it.tax) || 0;
      const profit = parseFloat(field === "profit" ? value : it.profit) || 0;

      if (["unit_price", "discount", "tax", "profit"].includes(field)) {
        const unitP = rate * (1 - disc / 100);
        const buyP = unitP * (1 + tax / 100);
        const saleP = buyP * (1 + profit / 100);
        items[idx].purchase_price = buyP.toFixed(2);
        items[idx].selling_price = saleP.toFixed(2);
      }
      return { ...f, items };
    });
  };

  // ── ITEM SEARCH (no brand filter) ────────────────────────────────────
  const searchItems = async (idx, q) => {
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
    try {
      const url = `${API_BASE}/items.php?search=${encodeURIComponent(q)}`;
      const r = await axios.get(url);
      const list = Array.isArray(r.data) ? r.data : r.data.data || [];
      setForm((f) => {
        const items = [...f.items];
        items[idx] = {
          ...items[idx],
          _items: list,
          _showItems: list.length > 0,
          _itemHighlight: -1,
        };
        return { ...f, items };
      });
    } catch (e) {
      console.error("Item search error:", e);
    }
  };

  const selectItem = (idx, item) => {
    const itemName = item.item_name || item.name || item.product_name || "";
    setForm((f) => {
      const items = [...f.items];
      items[idx] = {
        ...items[idx],
        product_id: item.id || item.product_id || "",
        product_name: itemName,
        _itemSearch: itemName,
        brand_id: item.brand_id || "",
        brand_name: item.brand_name || "",
        item_barcode: item.item_barcode || item.barcode || "",
        hsn_code: item.hsn_code || "",
        mrp: item.mrp || "",
        unit_price: item.unit_price || item.purchase_price || "",
        selling_price: item.sale_price || item.selling_price || "",
        uom: item.uom || item.unit || "",
        _items: [],
        _showItems: false,
        _itemHighlight: -1,
      };
      return { ...f, items };
    });
    setTimeout(() => {
      const ref = inputRefs.current[`${idx}-unit_price`];
      if (ref) ref.focus();
    }, 50);
  };

  // ── ITEM KEYBOARD HANDLER ───────────────────────────────────────────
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
      if (e.key === "Enter" || e.key === "Tab") {
        if (item._itemHighlight >= 0 && item._items[item._itemHighlight]) {
          e.preventDefault();
          selectItem(idx, item._items[item._itemHighlight]);
          return;
        }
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
  };

  // ── ADD ROW ─────────────────────────────────────────────────────────
  const addRow = () => {
    setForm((f) => ({ ...f, items: [...f.items, blankItem()] }));
    setTimeout(() => {
      const newIdx = form.items.length;
      const ref = inputRefs.current[`${newIdx}-product_name`];
      if (ref) ref.focus();
    }, 60);
  };

  // ── DELETE ROW ──────────────────────────────────────────────────────
  const deleteRow = (idx) => {
    setForm((f) => {
      const items = f.items.filter((_, i) => i !== idx);
      return { ...f, items: items.length ? items : [blankItem()] };
    });
  };

  // ── KEYBOARD NAVIGATION (Excel style) ───────────────────────────────
  const editableCols = COLS.filter(
    (c) => !["sno", "calc", "calc_sub", "action"].includes(c.type),
  ).map((c) => c.key);

  const handleKeyDown = (e, rowIdx, colKey) => {
    if (["ArrowUp", "ArrowDown", "Enter", "Tab"].includes(e.key)) {
      const drop = form.items[rowIdx];
      if (drop && drop._showItems) return;
    }
    const ci = editableCols.indexOf(colKey);
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      if (ci < editableCols.length - 1) {
        const next = inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`];
        if (next) next.focus();
      } else {
        if (rowIdx === form.items.length - 1) addRow();
        else {
          const next = inputRefs.current[`${rowIdx + 1}-${editableCols[0]}`];
          if (next) next.focus();
        }
      }
    } else if (e.key === "ArrowRight" && ci < editableCols.length - 1) {
      e.preventDefault();
      const next = inputRefs.current[`${rowIdx}-${editableCols[ci + 1]}`];
      if (next) next.focus();
    } else if (e.key === "ArrowLeft" && ci > 0) {
      e.preventDefault();
      const prev = inputRefs.current[`${rowIdx}-${editableCols[ci - 1]}`];
      if (prev) prev.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (rowIdx < form.items.length - 1) {
        const next = inputRefs.current[`${rowIdx + 1}-${colKey}`];
        if (next) next.focus();
      } else addRow();
    } else if (e.key === "ArrowUp" && rowIdx > 0) {
      e.preventDefault();
      const prev = inputRefs.current[`${rowIdx - 1}-${colKey}`];
      if (prev) prev.focus();
    }
  };

  // ── TOTALS ──────────────────────────────────────────────────────────
  const subtotal = form.items.reduce(
    (t, i) =>
      t +
      (parseFloat(i.cases) || 0) *
        (parseFloat(i.pieces) || 0) *
        (parseFloat(i.purchase_price) || 0),
    0,
  );

  const taxAmount = form.items.reduce((t, i) => {
    const rate = parseFloat(i.unit_price) || 0;
    const disc = parseFloat(i.discount) || 0;
    const tax = parseFloat(i.tax) || 0;
    const qty = (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0);
    const unitP = rate * (1 - disc / 100);
    return t + (qty * unitP * tax) / 100;
  }, 0);

  const taxableAmount = form.items.reduce((t, i) => {
    const rate = parseFloat(i.unit_price) || 0;
    const disc = parseFloat(i.discount) || 0;
    const unitP = rate * (1 - disc / 100);
    return t + unitP * (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0);
  }, 0);

  const discountAmt = (subtotal * parseFloat(form.discount || 0)) / 100;
  const total = subtotal - discountAmt + Number(form.extra_charges || 0);

  // ── SUPPLIER SEARCH ─────────────────────────────────────────────────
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

  // ── SAVE/SUBMIT ─────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!form.account_name || !form.invoice_no || !form.invoice_date) {
      setErrorMsg("Supplier, Invoice No, and Date are required");
      return;
    }
    if (!form.items.some((i) => i.product_id)) {
      setErrorMsg("At least one item is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        master_data:
          form.payment_type === "Credit Note" ? "credit_note" : "purchases",
        transaction_number: form.transaction_number || "",
        invoice_no: form.invoice_no,
        bill_date: form.invoice_date,
        supplier_id: form.supplier_id,
        customer_id: form.customer_id,
        place_of_supply: form.place_of_supply,
        invoice_tax_amt: taxAmount.toFixed(2),
        billing_address: form.billing_address,
        delivery_address: form.delivery_address,
        discount: discountAmt.toFixed(2),
        invoice_disc_per: parseFloat(form.discount) || 0,
        extra_charges: form.extra_charges || 0,
        adjustment_amount: form.adjustment_amount || 0,
        invoice_value: form.invoice_value || 0,
        payment_mode: form.bill_type,
        remark: form.remark,
        paid_amount: total.toFixed(2),
        invoice_taxable: taxableAmount.toFixed(2),
        customer_mobile: form.mobile,
        customer_name: form.account_name,
        gstin_number: form.gstin_number,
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
        updated_by_id: currentUserId,
        items: form.items.map((i) => ({
          product_id: i.product_id,
          product_name: i.product_name,
          brand_id: i.brand_id,
          brand_name: i.brand_name,
          expiry: i.expiry,
          batch_no: i.batch,
          unit_price: i.unit_price,
          base_price: (
            parseFloat(i.unit_price || 0) *
            (1 - parseFloat(i.discount || 0) / 100)
          ).toFixed(2),
          scheme_per: i.discount,
          scheme_amt: (
            (parseFloat(i.unit_price || 0) * parseFloat(i.discount || 0)) /
            100
          ).toFixed(2),
          tax: i.tax,
          tax_percent: i.tax,
          purchase_price: i.purchase_price,
          profit_per: i.profit,
          sale_price: i.selling_price,
          selling_price: i.selling_price,
          cases: i.cases || 1,
          pieces: i.pieces || 1,
          free_cases: i.free_cases || 0,
          free_pieces: i.free_pieces || 0,
          mrp: i.mrp,
          hsn_code: i.hsn_code,
          uom: i.uom,
          item_barcode: i.item_barcode,
          subtotal: (
            (parseFloat(i.cases) || 1) *
            (parseFloat(i.pieces) || 1) *
            (parseFloat(i.purchase_price) || 0)
          ).toFixed(2),
        })),
      };

      if (editingPurchaseId) payload.id = editingPurchaseId;

      const endpoint = editingPurchaseId
        ? "update_purchase.php"
        : "purchase.php";
      const res = await axios.post(`${API_BASE}/${endpoint}`, payload);

      if (res.data.status === "success") {
        setSuccessModal("Purchase saved successfully!");
        setTimeout(() => {
          setForm(BLANK_FORM);
          setEditingPurchaseId(null);
          setSuccessModal(null);
        }, 1500);
      } else {
        setErrorMsg(res.data.message || "Save failed");
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message);
      console.error("Save error:", e);
    } finally {
      setSaving(false);
    }
  };

  // ── RENDER CELL ─────────────────────────────────────────────────────
  const renderCell = (item, idx, col) => {
    if (col.type === "sno") return <div>{idx + 1}</div>;

    if (col.type === "item") {
      return (
        <div className="relative w-full">
          <input
            ref={(r) => (inputRefs.current[`${idx}-product_name`] = r)}
            type="text"
            placeholder="Search product..."
            value={item._itemSearch}
            onChange={(e) => searchItems(idx, e.target.value)}
            onKeyDown={(e) => handleItemKeyDown(e, idx)}
            className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
          />
          {item._showItems && item._items.length > 0 && (
            <div className="absolute z-50 w-full mt-1 bg-[#0b1116] border border-blue-600/50 rounded shadow-lg max-h-40 overflow-y-auto">
              {item._items.map((prod, i) => (
                <div
                  key={prod.id}
                  onClick={() => selectItem(idx, prod)}
                  className={`px-2 py-1.5 text-sm cursor-pointer transition ${
                    i === item._itemHighlight
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <span className="font-medium">
                    {prod.item_name || prod.name}
                  </span>
                  {prod.brand_name && (
                    <span className="ml-2 text-xs text-slate-400">
                      ({prod.brand_name})
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (col.type === "calc_unit") {
      const rate = parseFloat(item.unit_price) || 0;
      const disc = parseFloat(item.discount) || 0;
      const calc = rate * (1 - disc / 100);
      return <div className="text-emerald-400 font-semibold">{fmtR(calc)}</div>;
    }

    if (col.type === "calc") {
      const qty =
        (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
      return <div>{qty}</div>;
    }

    if (col.type === "calc_sub") {
      const sub =
        (parseFloat(item.cases) || 0) *
        (parseFloat(item.pieces) || 0) *
        (parseFloat(item.purchase_price) || 0);
      return <div className="text-slate-200">{fmtR(sub)}</div>;
    }

    if (col.type === "number" || col.type === "text") {
      return (
        <input
          ref={(r) => (inputRefs.current[`${idx}-${col.key}`] = r)}
          type={col.type === "number" ? "number" : "text"}
          step="0.01"
          value={item[col.key]}
          onChange={(e) => updateItem(idx, col.key, e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, idx, col.key)}
          className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none text-right"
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
      <div className="p-6 space-y-6">
        {/* EDIT MODE BANNER */}
        {editingPurchaseId && (
          <div className="p-4 bg-green-900/30 border border-green-700 rounded-lg flex items-center gap-2">
            <FiAlertCircle className="text-green-400" />
            <div className="text-green-300">
              <div className="font-semibold">
                Editing Purchase #{editingPurchaseId}
              </div>
            </div>
          </div>
        )}

        {/* SUCCESS MODAL */}
        {successModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-[#0b1116] border border-green-700 rounded-lg p-6 max-w-sm text-center">
              <FiCheck className="text-green-400 text-4xl mx-auto mb-4" />
              <p className="text-green-300">{successModal}</p>
            </div>
          </div>
        )}

        {/* ERROR MSG */}
        {errorMsg && (
          <div className="p-4 bg-red-900/30 border border-red-700 rounded-lg text-red-300 flex items-center gap-2">
            <FiAlertCircle />
            {errorMsg}
            <button
              onClick={() => setErrorMsg("")}
              className="ml-auto text-red-400 hover:text-red-200"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* ── TOP FORM — single row ───────────────────────────────────── */}
        <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FiShoppingBag className="text-blue-400" />
            Purchase Order
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-8 gap-3">
            {/* Supplier — wider */}
            <div className="relative md:col-span-2">
              <label className="text-xs text-slate-400 block mb-1">
                Supplier *
              </label>
              <input
                type="text"
                placeholder="Search supplier..."
                value={form.account_name}
                onChange={handleSupplierInput}
                onKeyDown={handleSupplierKey}
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
              />
              {showSupplierList && filteredSuppliers.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-[#0b1116] border border-blue-600/50 rounded shadow-lg max-h-40 overflow-y-auto">
                  {filteredSuppliers.map((s, i) => (
                    <div
                      key={s.id}
                      onClick={() => selectSupplier(s)}
                      className={`px-3 py-2 text-sm cursor-pointer transition ${
                        i === highlightedIdx
                          ? "bg-blue-600 text-white"
                          : "text-slate-300 hover:bg-slate-700"
                      }`}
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
                Invoice No *
              </label>
              <input
                type="text"
                value={form.invoice_no}
                onChange={(e) =>
                  setForm({ ...form, invoice_no: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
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
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
              />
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

            {/* Mobile */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Mobile
              </label>
              <input
                type="text"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* GSTIN */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">GSTIN</label>
              <input
                type="text"
                value={form.gstin_number}
                onChange={(e) =>
                  setForm({ ...form, gstin_number: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Bill Type */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Bill Type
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

            {/* Remark */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Remark
              </label>
              <input
                type="text"
                value={form.remark}
                onChange={(e) => setForm({ ...form, remark: e.target.value })}
                className="w-full px-3 py-2 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-6 overflow-x-auto">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <BsBoxSeam className="text-blue-400" />
              Items
            </h3>
            <button
              onClick={addRow}
              className="flex items-center gap-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition"
            >
              <FiPlus size={14} />
              Add Row
            </button>
          </div>

          <div ref={tableRef} style={{ maxWidth: "100%", overflowX: "auto" }}>
            <table className="w-full text-sm">
              <thead>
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
                    className="border-b border-slate-700 hover:bg-slate-800/30 transition"
                  >
                    {COLS.map((col) => (
                      <td
                        key={`${item._id}-${col.key}`}
                        style={{
                          width: col.w,
                          textAlign: col.align,
                          minWidth: col.w,
                        }}
                        className="px-2 py-2 text-white"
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

        {/* SUMMARY */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">Taxable Amount</p>
            <p className="text-2xl font-bold text-white">
              {fmtR(taxableAmount)}
            </p>
          </div>
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">Tax Amount</p>
            <p className="text-2xl font-bold text-white">{fmtR(taxAmount)}</p>
          </div>
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">Subtotal</p>
            <p className="text-2xl font-bold text-white">{fmtR(subtotal)}</p>
          </div>
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">
              Discount ({form.discount}%)
            </p>
            <input
              type="number"
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none mb-2"
            />
            <p className="text-red-400 font-semibold">{fmtR(discountAmt)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">Extra Charges</p>
            <input
              type="number"
              value={form.extra_charges}
              onChange={(e) =>
                setForm({ ...form, extra_charges: e.target.value })
              }
              className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="bg-[#0b1116] border border-slate-800 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">Adjustment</p>
            <input
              type="number"
              value={form.adjustment_amount}
              onChange={(e) =>
                setForm({ ...form, adjustment_amount: e.target.value })
              }
              className="w-full px-2 py-1 bg-[#0a0f14] border border-slate-700 rounded text-white text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="bg-green-900/20 border border-green-700 rounded-lg p-4">
            <p className="text-slate-400 text-xs mb-1">TOTAL TO PAY</p>
            <p className="text-3xl font-bold text-green-400">{fmtR(total)}</p>
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex gap-3 justify-end">
          {editingPurchaseId && (
            <button
              onClick={() => {
                setForm(BLANK_FORM);
                setEditingPurchaseId(null);
              }}
              className="px-6 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white transition"
            >
              Cancel Edit
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 rounded text-white transition font-semibold flex items-center gap-2"
          >
            {saving ? "Saving..." : editingPurchaseId ? "Update" : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
