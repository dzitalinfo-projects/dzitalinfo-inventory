import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";

import { API_BASE } from "../config";
import { FiEdit, FiTrash, FiPlus } from "react-icons/fi";

export default function Purchase() {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [billTypes, setBillTypes] = useState([]);

  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  const [editingItemIndex, setEditingItemIndex] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  const currentUserId = localStorage.getItem("user_id");
  const itemsListRef = React.useRef(null);

  const [expandInvoice, setExpandInvoice] = useState(false);
  const [expandAccount, setExpandAccount] = useState(false);
  const [expandBilling, setExpandBilling] = useState(false);

  const [filteredProducts, setFilteredProducts] = useState([]);
  const [showProductList, setShowProductList] = useState(false);
  const [productHighlightedIndex, setProductHighlightedIndex] = useState(-1);
  const productListRef = React.useRef(null);

  const [showAddItemForm, setShowAddItemForm] = useState(false);

  // MAIN FORM
  const [form, setForm] = useState({
    invoice_no: "",
    invoice_date: "",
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
    items: [],
  });

  // NEW ROW BEING ADDED
  const [newItem, setNewItem] = useState({
    product_id: "",
    product_name: "",
    mrp: "",
    unit_price: "",
    hsn_code: "",
    expiry: "",
    batch: "",
    unit: "",
    discount: "",
    tax: "",
    purchase_price: 0,
    cases: 1,
    pieces: "",
    free_cases: "",
    free_pieces: "",
    profit: "",
    selling_price: 0,
    base_price: 0,
    scheme_amt: 0,
    profit_value: 0,
  });

  React.useEffect(() => {
    if (itemsListRef.current) {
      itemsListRef.current.scrollTop = itemsListRef.current.scrollHeight;
    }
  }, [form.items]);

  // LOAD SUPPLIERS & PRODUCTS
  // LOAD SUPPLIERS & PRODUCTS
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const supplierRes = await fetch(`${API_BASE}/get_suppliers.php`);
        const supplierData = await supplierRes.json();
        setSuppliers(supplierData || []);
      } catch (err) {
        console.error("Supplier load error", err);
        setSuppliers([]);
      }

      try {
        const billRes = await fetch(`${API_BASE}/get_payment_mode.php`);
        const billData = await billRes.json();
        setBillTypes(billData.map((i) => i.name));
      } catch (err) {
        console.error("Bill type error", err);
        setBillTypes([]);
      }

      loadPurchases();
    };

    loadInitialData();
  }, []);

  // 🔹 ADD THIS NEW FUNCTION
  const loadProductsOnDemand = async () => {
    if (products.length === 0) {
      try {
        const res = await axios.get(`${API_BASE}/get_products.php`);
        console.log("Products loaded on demand:", res.data);
        setProducts(res.data);
      } catch (err) {
        console.error("Error loading products:", err);
        setProducts([]);
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      // OPEN new item row when Space/Enter is pressed outside input fields
      if (
        (e.code === "Space" || e.key === "Enter") &&
        !showAddItemForm &&
        editingItemIndex === null
      ) {
        const activeElement = document.activeElement;
        const isInputFocused =
          activeElement.tagName === "INPUT" ||
          activeElement.tagName === "SELECT" ||
          activeElement.tagName === "TEXTAREA";

        if (!isInputFocused) {
          e.preventDefault();
          setShowAddItemForm(true);
          return;
        }
      }

      // AUTO ADD item when Enter is pressed inside the last form field
      if (e.key === "Enter" && showAddItemForm) {
        const activeElement = document.activeElement;
        const isInForm = activeElement.closest(".grid.grid-cols-13");

        if (isInForm) {
          e.preventDefault();
          addNewItem();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAddItemForm, newItem, editingItemIndex]);

  const fetchSupplierDetails = async (id) => {
    if (!id) return;

    try {
      const res = await axios.get(
        `${API_BASE}/get_supplier_details.php?id=${id}`,
      );

      if (res.data.status === "success") {
        const s = res.data.data;
        setForm((prev) => ({
          ...prev,
          supplier_id: id,
          customer_id: s.id,
          account_name: s.account_name,
          mobile: s.mobile,
          gstin_number: s.gstin_number,
          billing_address: s.billing_address,
        }));
      }
    } catch (err) {
      console.error("Fetch Supplier Error:", err);
    }
  };

  const loadPurchases = async () => {
    try {
      const res = await axios.get(`${API_BASE}/get_purchases.php`);
      if (res.data.status === "success") {
        setPurchases(res.data.data);
      }
    } catch (err) {
      console.error("Error loading purchases:", err);
    }
  };

  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const purchaseId = params.get("id");

    if (purchaseId) {
      editPurchase(purchaseId);
    }
  }, [location]);

  // CHANGE ITEM FIELD
  const changeItemField = (field, value) => {
    const numValue =
      field === "product_name" ||
      field === "expiry" ||
      field === "hsn_code" ||
      field === "batch" ||
      field === "unit"
        ? value
        : value === ""
          ? ""
          : Number(value);

    const updatedItem = { ...newItem, [field]: numValue };

    // Get current values for calculations
    const unitPrice =
      field === "unit_price"
        ? numValue === ""
          ? 0
          : numValue
        : newItem.unit_price === ""
          ? 0
          : Number(newItem.unit_price);
    const discountPercent =
      field === "discount"
        ? numValue === ""
          ? 0
          : numValue
        : newItem.discount === ""
          ? 0
          : Number(newItem.discount);
    const taxPercent =
      field === "tax"
        ? numValue === ""
          ? 0
          : numValue
        : newItem.tax === ""
          ? 0
          : Number(newItem.tax);
    const profit =
      field === "profit"
        ? numValue === ""
          ? 0
          : numValue
        : newItem.profit === ""
          ? 0
          : Number(newItem.profit);

    // Calculate discount amount
    const discountAmount = (unitPrice * discountPercent) / 100;
    updatedItem.scheme_amt = parseFloat(discountAmount.toFixed(2));

    // Calculate base price
    const basePrice = unitPrice - discountAmount;
    updatedItem.base_price = parseFloat(basePrice.toFixed(2));

    // Auto-calculate Purchase Price
    if (field === "unit_price" || field === "discount" || field === "tax") {
      const afterDiscount = unitPrice - (unitPrice * discountPercent) / 100;
      const purchasePrice = afterDiscount + (afterDiscount * taxPercent) / 100;
      updatedItem.purchase_price = parseFloat(purchasePrice.toFixed(2));
    }

    // Auto-calculate Selling Price
    if (
      field === "unit_price" ||
      field === "discount" ||
      field === "tax" ||
      field === "profit"
    ) {
      const currentPurchasePrice =
        updatedItem.purchase_price || Number(newItem.purchase_price);
      const profitAmount = (currentPurchasePrice * profit) / 100;
      const sellingPrice = currentPurchasePrice + profitAmount;
      updatedItem.selling_price = parseFloat(sellingPrice.toFixed(2));
      updatedItem.profit_value = parseFloat(profitAmount.toFixed(2));
    }

    // AUTO-SET FREE_CASES BASED ON FREE_PIECES
    if (field === "free_pieces") {
      if (numValue === "" || numValue === 0) {
        updatedItem.free_cases = 0;
      } else {
        updatedItem.free_cases = 1;
      }
    }

    setNewItem(updatedItem);
  };

  // CHANGE EDITING ITEM FIELD
  const changeEditingItemField = (field, value) => {
    const numValue =
      field === "product_name" ||
      field === "expiry" ||
      field === "hsn_code" ||
      field === "batch" ||
      field === "unit"
        ? value
        : value === ""
          ? ""
          : Number(value);

    const updated = { ...editingItem, [field]: numValue };

    const unitPrice =
      field === "unit_price"
        ? numValue === ""
          ? 0
          : numValue
        : editingItem.unit_price === ""
          ? 0
          : Number(editingItem.unit_price || 0);
    const discountPercent =
      field === "discount"
        ? numValue === ""
          ? 0
          : numValue
        : editingItem.discount === ""
          ? 0
          : Number(editingItem.discount || 0);
    const taxPercent =
      field === "tax"
        ? numValue === ""
          ? 0
          : numValue
        : editingItem.tax === ""
          ? 0
          : Number(editingItem.tax || 0);
    const profit =
      field === "profit"
        ? numValue === ""
          ? 0
          : numValue
        : editingItem.profit === ""
          ? 0
          : Number(editingItem.profit || 0);

    const discountAmount = (unitPrice * discountPercent) / 100;
    updated.scheme_amt = parseFloat(discountAmount.toFixed(2));

    const basePrice = unitPrice - discountAmount;
    updated.base_price = parseFloat(basePrice.toFixed(2));

    if (field === "unit_price" || field === "discount" || field === "tax") {
      const afterDiscount = unitPrice - (unitPrice * discountPercent) / 100;
      const purchasePrice = afterDiscount + (afterDiscount * taxPercent) / 100;
      updated.purchase_price = parseFloat(purchasePrice.toFixed(2));
    }

    if (
      field === "unit_price" ||
      field === "discount" ||
      field === "tax" ||
      field === "profit"
    ) {
      const currentPurchasePrice =
        updated.purchase_price || Number(editingItem.purchase_price || 0);
      const profitAmount = (currentPurchasePrice * profit) / 100;
      const sellingPrice = currentPurchasePrice + profitAmount;
      updated.selling_price = parseFloat(sellingPrice.toFixed(2));
      updated.profit_value = parseFloat(profitAmount.toFixed(2));
    }

    if (field === "free_pieces") {
      updated.free_cases = !numValue ? 0 : 1;
    }

    setEditingItem(updated);
  };

  // START EDIT ITEM
  const startEditItem = (index) => {
    setEditingItemIndex(index);
    setEditingItem({ ...form.items[index] });
  };

  // CANCEL EDIT ITEM
  const cancelEditItem = () => {
    setEditingItemIndex(null);
    setEditingItem(null);
  };

  // SAVE EDIT ITEM
  const saveEditItem = () => {
    if (editingItemIndex === null) return;
    const updatedItems = [...form.items];
    updatedItems[editingItemIndex] = editingItem;
    setForm({ ...form, items: updatedItems });
    cancelEditItem();
  };

  // DELETE EDIT ITEM
  const deleteEditItem = () => {
    if (editingItemIndex === null) return;
    deleteItem(editingItemIndex);
    cancelEditItem();
  };

  // ADD NEW ITEM
  const addNewItem = () => {
    const updatedItems = [...form.items, newItem];
    setForm({ ...form, items: updatedItems });

    setNewItem({
      product_id: "",
      product_name: "",
      mrp: "",
      unit_price: "",
      hsn_code: "",
      expiry: "",
      batch: "",
      unit: "",
      discount: "",
      tax: "",
      purchase_price: 0,
      cases: 1,
      pieces: "",
      free_cases: "",
      free_pieces: "",
      profit: "",
      selling_price: 0,
      base_price: 0,
      scheme_amt: 0,
      profit_value: 0,
    });

    setShowProductList(false);
    setShowAddItemForm(false);
  };

  // DELETE ITEM
  const deleteItem = (index) => {
    const updated = [...form.items];
    updated.splice(index, 1);
    setForm({ ...form, items: updated });
  };

  // EDIT PURCHASE
  const editPurchase = async (purchaseId) => {
    try {
      const res = await axios.get(
        `${API_BASE}/get_purchase_details.php?id=${purchaseId}`,
      );

      if (res.data.status === "success") {
        const purchase = res.data.data;
        setForm({
          transaction_number: purchase.transaction_number || "",
          invoice_no: purchase.invoice_no || "",
          invoice_date: purchase.invoice_date || "",
          supplier_id: purchase.supplier_id || "",
          customer_id: purchase.customer_id || "",
          account_name: purchase.account_name || "",
          place_of_supply: purchase.place_of_supply || "",
          mobile: purchase.mobile || "",
          gstin_number: purchase.gstin_number || "",
          billing_address: purchase.billing_address || "",
          delivery_address: purchase.delivery_address || "",
          discount: purchase.invoice_disc_per || 0,
          extra_charges: purchase.invoice_additional_charges || 0,
          adjustment_amount: purchase.adjustment_amount || 0,
          invoice_value: purchase.invoice_value || 0,
          bill_type: purchase.payment_mode || "",
          payment_type:
            purchase.master_data === "credit_note" ? "Credit Note" : "Purchase",
          remark: purchase.remark || "",
          items: purchase.items || [],
        });

        setEditingPurchaseId(purchaseId);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        alert("Error: " + res.data.message);
      }
    } catch (err) {
      console.error("Error details:", err);
      alert("Failed to load purchase details");
    }
  };

  // DELETE PURCHASE
  const deletePurchase = async (purchaseId) => {
    if (!window.confirm("Are you sure you want to delete this purchase?"))
      return;

    try {
      const res = await axios.post(`${API_BASE}/delete_purchase.php`, {
        id: purchaseId,
      });
      if (res.data.status === "success") {
        alert("Purchase deleted successfully!");
        loadPurchases();
      } else {
        alert("Failed to delete purchase");
      }
    } catch (err) {
      console.error("Error deleting purchase:", err);
      alert("Error deleting purchase");
    }
  };

  // CALCULATIONS
  const subtotal = form.items.reduce((t, i) => {
    const cases = parseFloat(i.cases) || 1;
    const pieces = parseFloat(i.pieces) || 0;
    const purchasePrice = parseFloat(i.purchase_price) || 0;
    return t + cases * pieces * purchasePrice;
  }, 0);

  const taxAmount = form.items.reduce((t, i) => {
    const cases = parseFloat(i.cases) || 1;
    const pieces = parseFloat(i.pieces) || 0;
    const unitPrice = parseFloat(i.unit_price) || 0;
    const discount = parseFloat(i.discount) || 0;
    const taxPercent = parseFloat(i.tax) || 0;
    const qty = cases * pieces;
    const effectiveUnitPrice = unitPrice * (1 - discount / 100);
    return t + (qty * effectiveUnitPrice * taxPercent) / 100;
  }, 0);

  const discountAmount = (subtotal * parseFloat(form.discount || 0)) / 100;
  const total = subtotal - discountAmount + Number(form.extra_charges);

  const taxableAmount = form.items.reduce((t, i) => {
    const unitPrice = parseFloat(i.unit_price) || 0;
    const discount = parseFloat(i.discount) || 0;
    const cases = parseFloat(i.cases) || 1;
    const pieces = parseFloat(i.pieces) || 0;
    const effectiveUnitPrice = unitPrice * (1 - discount / 100);
    return t + effectiveUnitPrice * cases * pieces;
  }, 0);

  // SUBMIT PURCHASE BILL
  const handleSubmit = async () => {
    let master_data = "purchases";

    if (form.payment_type === "Credit Note") {
      master_data = "credit_note";
    }

    if (
      !form.invoice_no ||
      !form.invoice_date ||
      !form.supplier_id ||
      form.items.length === 0
    ) {
      alert("Please fill all required fields and add at least one item");
      return;
    }

    const payload = {
      master_data: master_data,
      invoice_no: form.invoice_no,
      bill_date: form.invoice_date,
      supplier_id: form.supplier_id,
      customer_id: form.customer_id,
      place_of_supply: form.place_of_supply,
      invoice_tax_amt: taxAmount.toFixed(2),
      billing_address: form.billing_address,
      delivery_address: form.delivery_address,
      discount: discountAmount.toFixed(2),
      invoice_disc_per: parseFloat(form.discount) || 0,
      extra_charges: form.extra_charges,
      adjustment_amount: form.adjustment_amount,
      invoice_value: form.invoice_value,
      payment_mode: form.bill_type,
      remark: form.remark,
      paid_amount: total.toFixed(2),
      invoice_taxable: taxableAmount.toFixed(2),
      customer_mobile: form.mobile,
      customer_name: form.account_name,
      gstin_number: form.gstin_number,
      invoice_cgst_amt:
        form.place_of_supply === "In State" ? (taxAmount / 2).toFixed(2) : "0",
      invoice_sgst_amt:
        form.place_of_supply === "In State" ? (taxAmount / 2).toFixed(2) : "0",
      invoice_igst_amt:
        form.place_of_supply === "Out State" ? taxAmount.toFixed(2) : "0",
      updated_by_id: currentUserId,
      items: form.items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        expiry: i.expiry,
        batch_no: i.batch || i.batch_no,
        unit_price: i.unit_price,
        base_price: (
          parseFloat(i.unit_price || 0) -
          (parseFloat(i.unit_price || 0) * parseFloat(i.discount || 0)) / 100
        ).toFixed(2),
        scheme_per: i.discount,
        scheme_amt: (
          (parseFloat(i.unit_price || 0) * parseFloat(i.discount || 0)) /
          100
        ).toFixed(2),
        tax: i.tax,
        purchase_price: i.purchase_price,
        profit_per: i.profit,
        sale_price: i.selling_price,
        selling_price: i.selling_price,
        cases: i.cases || 1,
        pieces: i.pieces,
        free_cases: i.free_cases,
        free_pieces: i.free_pieces,
        mrp: i.mrp,
        hsn_code: i.hsn_code,
        uom: i.unit,
        discount: i.discount,
        subtotal: (
          (parseFloat(i.cases) || 1) *
          (parseFloat(i.pieces) || 0) *
          (parseFloat(i.purchase_price) || 0)
        ).toFixed(2),
      })),
    };

    if (editingPurchaseId) {
      payload.id = editingPurchaseId;
    }

    const isUpdate = editingPurchaseId ? true : false;
    const endpoint = isUpdate ? "update_purchase.php" : "purchase.php";
    const actionText = isUpdate ? "updated" : "saved";

    console.log("Sending Payload:", payload);

    try {
      const res = await axios.post(`${API_BASE}/${endpoint}`, payload);
      alert(`Purchase ${actionText} successfully!`);

      setForm({
        invoice_no: "",
        invoice_date: "",
        supplier_id: "",
        customer_id: "",
        account_name: "",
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
        items: [],
      });
      setNewItem({
        product_id: "",
        product_name: "",
        mrp: "",
        unit_price: "",
        hsn_code: "",
        expiry: "",
        batch: "",
        unit: "",
        discount: "",
        tax: "",
        purchase_price: 0,
        cases: 1,
        pieces: "",
        free_cases: "",
        free_pieces: "",
        profit: "",
        selling_price: 0,
        base_price: 0,
        scheme_amt: 0,
        profit_value: 0,
      });
      setEditingPurchaseId(null);
      loadPurchases();
    } catch (err) {
      console.error("Save Error:", err);
      alert(
        `Error ${actionText} purchase: ${err.response?.data?.message || err.message}`,
      );
    }
  };

  const handleSupplierInputChange = (e) => {
    const value = e.target.value;
    setForm({ ...form, account_name: value });
    setHighlightedIndex(-1);

    if (value.trim() === "") {
      setFilteredSuppliers([]);
      setShowSupplierList(false);
      return;
    }

    const results = suppliers.filter((supplier) =>
      supplier.name.toLowerCase().includes(value.toLowerCase()),
    );

    setFilteredSuppliers(results);
    setShowSupplierList(true);
  };

  const handleSupplierKeyDown = (e) => {
    if (!showSupplierList || filteredSuppliers.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredSuppliers.length - 1 ? prev + 1 : prev,
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0) {
          selectSupplier(filteredSuppliers[highlightedIndex]);
        }
        break;
      case "Escape":
        setShowSupplierList(false);
        break;
      default:
        break;
    }
  };

  const selectSupplier = (supplier) => {
    fetchSupplierDetails(supplier.id);
    setShowSupplierList(false);
    setHighlightedIndex(-1);
  };

  // PRODUCT SEARCH FOR NEW ITEM
  const handleProductSearch = (value) => {
    changeItemField("product_name", value);
    setProductHighlightedIndex(-1);

    if (value.trim() === "") {
      setFilteredProducts([]);
      setShowProductList(false);
      return;
    }

    const results = products.filter((product) =>
      product.name.toLowerCase().includes(value.toLowerCase()),
    );

    setFilteredProducts(results);
    setShowProductList(true);
  };
  const handleProductKeyDown = (e) => {
    if (!showProductList || filteredProducts.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setProductHighlightedIndex((prev) =>
          prev < filteredProducts.length - 1 ? prev + 1 : prev,
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setProductHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        if (productHighlightedIndex >= 0) {
          e.preventDefault();
          selectProduct(filteredProducts[productHighlightedIndex]);
        }
        break;
      case "Escape":
        setShowProductList(false);
        setProductHighlightedIndex(-1);
        break;
      default:
        break;
    }
  };

  // Auto-scroll highlighted product into view
  useEffect(() => {
    if (!productListRef.current || productHighlightedIndex < 0) return;

    const highlightedElement =
      productListRef.current.children[productHighlightedIndex];
    if (highlightedElement) {
      highlightedElement.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [productHighlightedIndex]);

  const selectProduct = (product) => {
    setNewItem((prev) => ({
      ...prev,
      product_id: product.id,
      product_name: product.name,
      hsn_code: product.hsn_code || "",
      tax: product.tax || 0,
    }));
    setShowProductList(false);
    setFilteredProducts([]);
    setProductHighlightedIndex(-1);
  };

  return (
    <div className="h-screen w-full space-y-6 overflow-hidden">
      {/* EDIT MODE BANNER */}
      {editingPurchaseId && (
        <div className="p-4 bg-green-900 border border-green-700 rounded-lg flex items-center justify-between flex-none">
          <div className="text-green-200">
            <div className="font-semibold">🔄 EDIT MODE</div>
            <div className="text-sm">
              You are editing Purchase ID: {editingPurchaseId}
            </div>
          </div>
        </div>
      )}

      {/* TOP FORM SECTION */}
      <div className="w-full flex-none">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-6">
          <div>
            <div className="relative">
              <input
                autoFocus
                type="text"
                placeholder=" "
                className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded w-full text-white focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
                value={form.account_name}
                onChange={handleSupplierInputChange}
                onKeyDown={handleSupplierKeyDown}
                autoComplete="off"
              />
              <label
                className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                  form.account_name
                    ? "top-1 text-xs text-blue-400"
                    : "top-2.5 text-slate-400"
                }`}
              >
                Search Supplier *
              </label>
              {showSupplierList && filteredSuppliers.length > 0 && (
                <div className="absolute z-50 bg-[#0b1116] border border-blue-600/50 w-full rounded mt-1 max-h-40 overflow-y-auto shadow-lg">
                  {filteredSuppliers.map((s, index) => (
                    <div
                      key={s.id}
                      className={`px-3 py-2.5 text-slate-300 cursor-pointer transition ${
                        index === highlightedIndex
                          ? "bg-blue-600 text-white"
                          : "hover:bg-slate-700"
                      }`}
                      onClick={() => selectSupplier(s)}
                    >
                      {s.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative">
            <input
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              placeholder=" "
              value={form.invoice_no}
              onChange={(e) => setForm({ ...form, invoice_no: e.target.value })}
            />
            <label
              className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                form.invoice_no
                  ? "top-1 text-xs text-blue-400"
                  : "top-2.5 text-slate-400"
              }`}
            >
              Invoice No *
            </label>
          </div>

          <div className="relative">
            <input
              type="date"
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              placeholder=" "
              value={form.invoice_date}
              onChange={(e) =>
                setForm({ ...form, invoice_date: e.target.value })
              }
            />
            <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">
              Invoice Date *
            </label>
          </div>

          <div className="relative">
            <select
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              value={form.place_of_supply}
              onChange={(e) =>
                setForm({ ...form, place_of_supply: e.target.value })
              }
            >
              <option value="" disabled hidden></option>
              <option value="In State">In State</option>
              <option value="Out State">Out State</option>
            </select>
            <label
              className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                form.place_of_supply
                  ? "top-1 text-xs text-blue-400"
                  : "top-2.5 text-slate-400"
              }`}
            >
              Place of Supply
            </label>
          </div>

          <div className="relative">
            <select
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              value={form.bill_type}
              onChange={(e) => setForm({ ...form, bill_type: e.target.value })}
            >
              <option value="" disabled hidden></option>
              {billTypes.map((bt, index) => (
                <option key={index} value={bt}>
                  {bt}
                </option>
              ))}
            </select>
            <label
              className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                form.bill_type
                  ? "top-1 text-xs text-blue-400"
                  : "top-2.5 text-slate-400"
              }`}
            >
              Bill Type
            </label>
          </div>

          <div className="relative">
            <input
              type="text"
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              placeholder=" "
              value={form.remark}
              onChange={(e) => setForm({ ...form, remark: e.target.value })}
            />
            <label
              className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                form.remark
                  ? "top-1 text-xs text-blue-400"
                  : "top-2.5 text-slate-400"
              }`}
            >
              Remark
            </label>
          </div>

          <div className="relative">
            <select
              className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
              value={form.payment_type}
              onChange={(e) =>
                setForm({ ...form, payment_type: e.target.value })
              }
            >
              <option value="" disabled hidden></option>
              <option value="Purchase">Purchase</option>
              <option value="Credit Note">Credit Note</option>
            </select>
            <label
              className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
                form.payment_type
                  ? "top-1 text-xs text-blue-400"
                  : "top-2.5 text-slate-400"
              }`}
            >
              Payment Type
            </label>
          </div>

          <input type="hidden" value={form.billing_address || ""} />
          <input type="hidden" value={form.mobile} />
          <input type="hidden" value={form.gstin_number} />
        </div>
      </div>

      {/* ITEMS TABLE SECTION */}
      <div className="w-full p-4 border border-slate-800 bg-[#0b1116] rounded-md flex flex-col flex-1 overflow-hidden">
        {/* TABLE HEADER */}
        <div className="grid grid-cols-14 gap-2 text-slate-400 text-sm border-b border-slate-700 pb-2 mb-2 font-semibold flex-none">
          <div className="col-span-2">Product</div>
          <div className="col-span-1">MRP</div>
          <div className="col-span-1">HSN</div>
          <div className="col-span-1">Exp Date</div>
          <div className="col-span-1">Batch</div>
          <div className="col-span-1">Unit Price</div>
          <div className="col-span-1">Disc %</div>
          <div className="col-span-1">Tax %</div>
          <div className="col-span-1">P. Price</div>
          <div className="col-span-1">Pieces</div>
          <div className="col-span-1">Free Pcs</div>
          <div className="col-span-1">Profit %</div>
          <div className="col-span-1">Subtotal</div>
        </div>

        {/* EXISTING ITEMS */}

        <div
          ref={itemsListRef}
          className="space-y-2 overflow-y-auto flex-1"
          style={{
            maxHeight: form.items.length > 5 ? "360px" : "none",
            overflowY: form.items.length > 5 ? "auto" : "visible",
          }}
        >
          {form.items.map((item, index) => {
            const totalQty =
              (parseFloat(item.cases) || 1) * (parseFloat(item.pieces) || 0);
            const subtotal = totalQty * (parseFloat(item.purchase_price) || 0);
            const isEditing = editingItemIndex === index;

            return (
              <div
                key={index}
                className={`grid grid-cols-14 gap-2 text-slate-200 text-base items-center bg-[#0a0f14] p-3 rounded border transition cursor-pointer ${
                  isEditing
                    ? "border-blue-500 bg-[#111820]"
                    : "border-slate-800 hover:border-slate-700"
                } group relative`}
                onClick={() => !isEditing && startEditItem(index)}
              >
                {/* Product */}
                <div className="col-span-2 truncate">
                  {isEditing ? (
                    <input
                      type="text"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.product_name || ""}
                      onChange={(e) =>
                        changeEditingItemField("product_name", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <div className="font-medium text-blue-300 text-sm">
                      {item.product_name}
                    </div>
                  )}
                </div>

                {/* MRP */}
                <div className="col-span-1 text-emerald-400 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.mrp || ""}
                      onChange={(e) =>
                        changeEditingItemField("mrp", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>₹{item.mrp}</>
                  )}
                </div>

                {/* HSN Code */}
                <div className="col-span-1 text-slate-400 text-sm">
                  {isEditing ? (
                    <input
                      type="text"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.hsn_code || ""}
                      onChange={(e) =>
                        changeEditingItemField("hsn_code", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    item.hsn_code
                  )}
                </div>

                {/* Expiry */}
                <div className="col-span-1 text-sm">
                  {isEditing ? (
                    <input
                      type="date"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.expiry || ""}
                      onChange={(e) =>
                        changeEditingItemField("expiry", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    item.expiry
                  )}
                </div>

                {/* Batch */}
                <div className="col-span-1 text-sm">
                  {isEditing ? (
                    <input
                      type="text"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.batch || ""}
                      onChange={(e) =>
                        changeEditingItemField("batch", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    item.batch
                  )}
                </div>

                {/* Unit Price */}
                <div className="col-span-1 text-sky-400 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.unit_price || ""}
                      onChange={(e) =>
                        changeEditingItemField("unit_price", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>₹{item.unit_price}</>
                  )}
                </div>

                {/* Discount % */}
                <div className="col-span-1 text-orange-400 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.discount || ""}
                      onChange={(e) =>
                        changeEditingItemField("discount", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>{item.discount}%</>
                  )}
                </div>

                {/* Tax % */}
                <div className="col-span-1 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.tax || ""}
                      onChange={(e) =>
                        changeEditingItemField("tax", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>{item.tax}%</>
                  )}
                </div>

                {/* Purchase Price */}
                <div className="col-span-1 text-emerald-400 text-sm font-semibold">
                  ₹
                  {(isEditing
                    ? editingItem.purchase_price
                    : item.purchase_price
                  ).toFixed(2)}
                </div>

                {/* Pieces */}
                <div className="col-span-1 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.pieces || ""}
                      onChange={(e) =>
                        changeEditingItemField("pieces", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    item.pieces
                  )}
                </div>

                {/* Free Pieces */}
                <div className="col-span-1 text-purple-400 text-sm font-semibold">
                  {isEditing ? (
                    <input
                      type="number"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.free_pieces || ""}
                      onChange={(e) =>
                        changeEditingItemField("free_pieces", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>
                      {item.free_pieces || 0}
                      <span className="text-xs text-slate-500 ml-1">
                        ({item.free_cases || 0})
                      </span>
                    </>
                  )}
                </div>

                {/* Profit % */}
                <div className="col-span-1 text-yellow-400 text-sm font-semibold">
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      className="bg-[#0a0f14] border border-blue-600/50 px-2 py-1 rounded w-full text-white text-sm focus:outline-none focus:border-blue-500"
                      value={editingItem.profit || ""}
                      onChange={(e) =>
                        changeEditingItemField("profit", e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditItem();
                        if (e.key === "Escape") cancelEditItem();
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>{item.profit || 0}%</>
                  )}
                </div>

                {/* Subtotal */}
                <div className="col-span-1 text-green-400 text-sm">
                  ₹{subtotal.toFixed(2)}
                </div>

                {/* Action Buttons */}
                {isEditing ? (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        saveEditItem();
                      }}
                      className="text-green-400 hover:text-green-200 hover:bg-green-900/30 p-2 rounded transition"
                      title="Save (Enter)"
                    >
                      ✓
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteEditItem();
                      }}
                      className="text-red-400 hover:text-red-200 hover:bg-red-900/30 p-2 rounded transition"
                      title="Delete"
                    >
                      <FiTrash size={16} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelEditItem();
                      }}
                      className="text-slate-400 hover:text-slate-200 hover:bg-slate-700/30 p-2 rounded transition"
                      title="Cancel (Esc)"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteItem(index);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-red-400 hover:text-red-200 hover:bg-red-900/30 p-2 rounded transition opacity-0 group-hover:opacity-100"
                  >
                    <FiTrash size={18} />
                  </button>
                )}
              </div>
            );
          })}

          {/* NEW ITEM FORM */}
          {showAddItemForm && (
            <div className="grid grid-cols-14 gap-2 bg-[#111820] p-3 rounded border border-blue-600/30 mt-4 group relative">
              {/* Product Search */}
              {/* Product Search */}
              <div className="col-span-2 relative">
                <input
                  type="text"
                  placeholder="Product"
                  value={newItem.product_name}
                  onChange={(e) => handleProductSearch(e.target.value)}
                  onKeyDown={handleProductKeyDown}
                  onFocus={loadProductsOnDemand}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                  autoFocus
                />
                {showProductList && filteredProducts.length > 0 && (
                  <div
                    ref={productListRef}
                    className="fixed z-[9999] bg-[#0b1116] border border-blue-600/50 rounded shadow-lg max-h-48 overflow-y-auto w-60 max-w-xs"
                  >
                    {filteredProducts.map((product, index) => (
                      <div
                        key={product.id}
                        onClick={() => selectProduct(product)}
                        className={`px-3 py-2 text-slate-300 cursor-pointer text-sm border-b border-slate-800 transition ${
                          index === productHighlightedIndex
                            ? "bg-blue-600 text-white"
                            : "hover:bg-slate-700"
                        }`}
                      >
                        <div className="font-medium text-blue-300">
                          {product.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          HSN: {product.hsn_code} | Tax: {product.tax}%
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* MRP */}
              <div className="col-span-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="MRP"
                  value={newItem.mrp}
                  onChange={(e) => changeItemField("mrp", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* HSN Code */}
              <div className="col-span-1">
                <input
                  type="text"
                  placeholder="HSN"
                  value={newItem.hsn_code}
                  onChange={(e) => changeItemField("hsn_code", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Expiry */}
              <div className="col-span-1">
                <input
                  type="date"
                  value={newItem.expiry}
                  onChange={(e) => changeItemField("expiry", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Batch */}
              <div className="col-span-1">
                <input
                  type="text"
                  placeholder="Batch"
                  value={newItem.batch}
                  onChange={(e) => changeItemField("batch", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Unit Price */}
              <div className="col-span-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Unit Price"
                  value={newItem.unit_price}
                  onChange={(e) =>
                    changeItemField("unit_price", e.target.value)
                  }
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Discount % */}
              <div className="col-span-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Disc %"
                  value={newItem.discount}
                  onChange={(e) => changeItemField("discount", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Tax % */}
              <div className="col-span-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Tax %"
                  value={newItem.tax}
                  onChange={(e) => changeItemField("tax", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Purchase Price (Read-only) */}
              <div className="col-span-1">
                <input
                  type="number"
                  placeholder="P. Price"
                  value={newItem.purchase_price}
                  readOnly
                  className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded w-full text-emerald-400 text-sm bg-opacity-50 font-semibold"
                />
              </div>

              {/* Pieces */}
              <div className="col-span-1">
                <input
                  type="number"
                  placeholder="Pieces"
                  value={newItem.pieces}
                  onChange={(e) => changeItemField("pieces", e.target.value)}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Free Pieces */}
              <div className="col-span-1 relative">
                <input
                  type="number"
                  placeholder="Free Pcs"
                  value={newItem.free_pieces}
                  onChange={(e) =>
                    changeItemField("free_pieces", e.target.value)
                  }
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
                {newItem.free_pieces && (
                  <div className="absolute -bottom-5 left-0 text-xs text-green-400">
                    Cases: {newItem.free_cases}
                  </div>
                )}
              </div>

              {/* Profit % */}
              <div className="col-span-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Profit %"
                  value={newItem.profit}
                  onChange={(e) => changeItemField("profit", e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addNewItem();
                    }
                  }}
                  className="bg-[#0a0f14] border border-blue-600/50 px-3 py-2 rounded w-full text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Subtotal Display */}
              <div className="col-span-1">
                <div className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-green-400 text-sm font-semibold">
                  ₹
                  {(
                    (parseFloat(newItem.cases) || 1) *
                    (parseFloat(newItem.pieces) || 0) *
                    (parseFloat(newItem.purchase_price) || 0)
                  ).toFixed(2)}
                </div>
              </div>

              {/* Delete button */}
              <button
                onClick={() => {
                  setShowAddItemForm(false);
                  setNewItem({
                    product_id: "",
                    product_name: "",
                    mrp: "",
                    unit_price: "",
                    hsn_code: "",
                    expiry: "",
                    batch: "",
                    unit: "",
                    discount: "",
                    tax: "",
                    purchase_price: 0,
                    cases: 1,
                    pieces: "",
                    free_cases: "",
                    free_pieces: "",
                    profit: "",
                    selling_price: 0,
                    base_price: 0,
                    scheme_amt: 0,
                    profit_value: 0,
                  });
                  setFilteredProducts([]);
                  setShowProductList(false);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-red-400 hover:text-red-200 hover:bg-red-900/30 p-2 rounded transition"
              >
                <FiTrash size={18} />
              </button>
            </div>
          )}
        </div>

        {/* ADD ITEM BUTTON */}
        {!showAddItemForm && (
          <div className="mt-4 flex justify-start">
            <button
              onClick={() => setShowAddItemForm(true)}
              className="bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-6 rounded-lg transition flex items-center gap-2"
            >
              <FiPlus size={18} />
              Add Item
            </button>
          </div>
        )}
      </div>

      {/* SUMMARY SECTION */}
      <div className="w-full p-4 border border-slate-800 bg-[#0b1116] rounded-lg flex-none">
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
          <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-slate-400 text-xs mb-1">Taxable Amount</div>
            <div className="text-xl font-bold text-white">
              ₹ {taxableAmount.toFixed(2)}
            </div>
          </div>

          <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-slate-400 text-xs mb-1">Tax Amount</div>
            <div className="text-xl font-bold text-white">
              ₹ {taxAmount.toFixed(2)}
            </div>
          </div>

          <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-slate-400 text-xs mb-1">Sub total</div>
            <div className="text-xl font-bold text-white">
              ₹ {subtotal.toFixed(2)}
            </div>
          </div>

          <div className="p-3 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-xs text-slate-500 mb-1">
              Amount: ₹ {discountAmount.toFixed(2)}
            </div>
            <div className="relative">
              <input
                type="number"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className="bg-[#11161c] border border-slate-700 px-2 py-1.5 rounded text-white w-full focus:border-blue-500 focus:outline-none text-sm"
                min="0"
                max="100"
              />
              <label className="text-xs text-blue-400 mt-0.5 block"></label>
            </div>
          </div>

          <div className="p-3 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-slate-400 text-xs mb-1">
              Additional Charges
            </div>
            <div className="relative">
              <input
                type="number"
                className="bg-[#11161c] border border-slate-700 px-2 py-1.5 rounded text-white w-full focus:border-blue-500 focus:outline-none text-sm"
                value={form.extra_charges}
                onChange={(e) =>
                  setForm({ ...form, extra_charges: e.target.value })
                }
                min="0"
              />
            </div>
          </div>

          <div className="p-3 border border-slate-800 bg-[#0a0f14] rounded-xl flex flex-col justify-between">
            {/* <div className="text-slate-400 text-xs mb-1">Total Amount</div> */}
            <div className="flex items-baseline gap-2">
              <span className="text-red-600 font-semibold text-sm">
                To Pay:
              </span>
              <div className="text-2xl font-bold text-white-400">
                ₹{total.toFixed(2)}
              </div>
            </div>
            <div className="flex gap-2">
              {editingPurchaseId && (
                <button
                  onClick={() => {
                    setEditingPurchaseId(null);
                    setForm({
                      invoice_no: "",
                      invoice_date: "",
                      supplier_id: "",
                      customer_id: "",
                      account_name: "",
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
                      items: [],
                    });
                  }}
                  className="bg-gray-600 hover:bg-gray-700 px-3 py-1.5 rounded text-white text-xs font-semibold transition"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={handleSubmit}
                className={`${
                  editingPurchaseId
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-blue-600 hover:bg-blue-700"
                } px-3 py-1.5 rounded text-white text-xs font-semibold transition flex-1`}
              >
                {editingPurchaseId ? "Update" : "Submit Bill"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <input type="hidden" value={newItem.cases} />
    </div>
  );
}
