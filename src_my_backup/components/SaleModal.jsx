import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useRef } from "react";


export default function ItemModal({ open, onClose, onSave, products, item }) {
  const [form, setForm] = useState({
    product_id: "",
    product_name: "",
    mrp: "",
    unit_price: "",
    hsn_code: "",
    expiry: "",
    batch: "",
    unit: "",
    discount: "",
    discount_amount: 0,
    tax: "",
    purchase_price: 0,
    cases: "",
    pieces: "",
    free_cases: "",
    free_pieces: "",
    profit: "",
    selling_price: 0,
        base_price: 0, // <-- ADD THIS LINE
        scheme_amt: 0,      // <-- ADD THIS LINE
    profit_value: 0,    // <-- ADD THIS LINE
    s_name: "", // <-- ADD THIS LINE
    s_id: "", // <-- ADD THIS LINE

  });
const stockFetchController = useRef(null);

  const [filteredProducts, setFilteredProducts] = useState([]);
  const [showProductList, setShowProductList] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);  // ADD THIS LINE

  const [addMore, setAddMore] = useState(false);
  const [taxes, setTaxes] = useState([]);
  const [stockMap, setStockMap] = useState({});

  const resetForm = () => {
    setForm({
      product_id: "",
      product_name: "",
      mrp: "",
      unit_price: "",
      hsn_code: "",
      expiry: "",
      batch: "",
      unit: "",
      discount: "",
      discount_amount: 0,
      tax: "",
      purchase_price: 0,
      cases: "",
      pieces: "",
      free_cases: "",
      free_pieces: "",
      profit: "",
      selling_price: 0,
          base_price: 0, // <-- ADD THIS LINE
          scheme_amt: 0,      // <-- ADD THIS LINE
    profit_value: 0,    // <-- ADD THIS LINE
    s_name: "", // <-- ADD THIS LINE
    s_id: "", // <-- ADD THIS LINE

    });
  };


  // HANDLE KEYBOARD NAVIGATION FOR PRODUCTS - ADD THIS NEW FUNCTION
const handleProductKeyDown = (e) => {
  if (!showProductList || filteredProducts.length === 0) return;

  switch (e.key) {
    case "ArrowDown":
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredProducts.length - 1 ? prev + 1 : prev
      );
      break;
    case "ArrowUp":
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
      break;
    case "Enter":
      e.preventDefault();
      if (highlightedIndex >= 0) {
        selectProduct(filteredProducts[highlightedIndex]);
      }
      break;
    case "Escape":
      setShowProductList(false);
      break;
    default:
      break;
  }
};

// SELECT PRODUCT FUNCTION - ADD THIS NEW FUNCTION
const selectProduct = (product) => {
  setForm((prevForm) => ({
    ...prevForm,
    product_id: product.id,
    product_name: product.name,
    mrp: product.mrp || "",
    base_price: product.base_price || "",
tax: product.tax !== undefined && product.tax !== null ? Number(product.tax) : "",    // tax: product.tax !== undefined && product.tax !== null ? String(product.tax) : "",
    hsn_code: product.hsn_code || "",
    batch: product.batch || product.batch_number || "",      // <-- ensure batch is mapped
    expiry: product.expiry || product.exp_date || "",         // <-- ensure expiry is mapped
     unit_price: product.unit_price || "",  
    selling_price: product.sale_price || "",                   // <-- ensure unit_price is mapped
        s_name: product.customer_name || "", // <-- ADD THIS LINE
        s_id: product.customer_id || "", // <-- ADD THIS LINE

    // purchase_price: product.purchase_price || "", // <-- Fetch purchase_price                   // <-- ensure unit_price is mapped
    // add more fields if needed
  }));
  setShowProductList(false);
  setFilteredProducts([]);
  setHighlightedIndex(-1);
};

useEffect(() => {
  // Cancel previous fetch if any
  if (stockFetchController.current) {
    stockFetchController.current.abort();
  }
  stockFetchController.current = new AbortController();

  const fetchStocks = async () => {
    const map = {};
    await Promise.all(
      filteredProducts.map(async (p) => {
        try {
         const res = await fetch(
  `${API_BASE}/get_stock.php?product_id=${p.id}`,
  { signal: stockFetchController.current.signal }
);
          const data = await res.json();
          map[p.id] = data.status === "success" ? data.stock : 0;
        } catch {
          map[p.id] = 0;
        }
      })
    );
    setStockMap(map);
  };

  if (filteredProducts.length > 0) {
    fetchStocks();
  } else {
    setStockMap({});
  }

  // Cleanup on unmount or next effect run
  return () => {
    if (stockFetchController.current) {
      stockFetchController.current.abort();
    }
  };
}, [filteredProducts]);


  useEffect(() => {
  if (open) {
    if (item) {
      // EDIT MODE - Load existing item data
      setForm(item);
      setAddMore(false);
    } else {
      // ADD NEW ITEM MODE - Reset to fresh form
      resetForm();
    }
  }
}, [open, item]);

  // Fetch taxes from database
  useEffect(() => {
    const fetchTaxes = async () => {
      try {
        const res = await axios.get(`${API_BASE}/get_taxes.php`);
        if (res.data.status === "success") {
          setTaxes(res.data.data || []);
        }
      } catch (err) {
        console.error("Error fetching taxes:", err);
        setTaxes([]);
      }
    };

    if (open) {
      fetchTaxes();
    }
  }, [open]);

  if (!open) return null;

  const change = (field, value) => {
    const numValue = (field === "product_name" || field === "expiry" || field === "hsn_code" || field === "batch" || field === "unit") 
      ? value 
      : (value === "" ? "" : Number(value));
    
    const updatedForm = { ...form, [field]: numValue };

    // Get current values for calculations (default to 0 if empty)
    const unitPrice = field === "unit_price" ? (numValue === "" ? 0 : numValue) : (form.unit_price === "" ? 0 : Number(form.unit_price));
    const discountPercent = field === "discount" ? (numValue === "" ? 0 : numValue) : (form.discount === "" ? 0 : Number(form.discount));
    const taxPercent = field === "tax" ? (numValue === "" ? 0 : numValue) : (form.tax === "" ? 0 : Number(form.tax));
    const pieces = field === "pieces" ? (numValue === "" ? 0 : numValue) : (form.pieces === "" ? 0 : Number(form.pieces));
    const profit = field === "profit" ? (numValue === "" ? 0 : numValue) : (form.profit === "" ? 0 : Number(form.profit));

    // ADD THIS - Calculate discount amount
    const discountAmount = (unitPrice * discountPercent) / 100;
    //updatedForm.discount_amount = parseFloat(discountAmount.toFixed(2));
updatedForm.scheme_amt = parseFloat(discountAmount.toFixed(2)); // <-- ADD THIS LINE

     // ADD THIS - Calculate base price (unit_price - discount_amount)
const basePrice = unitPrice - discountAmount;
updatedForm.base_price = parseFloat(basePrice.toFixed(2));

    // Auto-calculate Purchase Price: (Unit Price - Discount%) × (1 - Tax%)
    if (field === "unit_price" || field === "discount" || field === "tax") {
      const afterDiscount = unitPrice - (unitPrice * discountPercent) / 100;
      const purchasePrice = afterDiscount + (afterDiscount * taxPercent) / 100;  // ✅ CORRECT: Adding tax
      
      updatedForm.selling_price = parseFloat(purchasePrice.toFixed(2));

     
    }

    // Auto-calculate Selling Price: Purchase Price + (Purchase Price × Profit%)
    if (
      field === "unit_price" ||
      field === "discount" ||
      field === "tax" ||
      field === "profit"
    ) {
      const currentPurchasePrice = updatedForm.selling_price || Number(form.selling_price);
      const profitAmount = (currentPurchasePrice * profit) / 100;
      const sellingPrice = currentPurchasePrice + profitAmount;
      updatedForm.selling_price = parseFloat(sellingPrice.toFixed(2));
        updatedForm.profit_value = parseFloat(profitAmount.toFixed(2)); // <-- ADD THIS LINE

    }

    setForm(updatedForm);
  };

  // Add this function
const fetchStock = async (productId) => {
  try {
const res = await fetch(`${API_BASE}/get_stock.php?product_id=${productId}`);
    const data = await res.json();
    if (data.status === "success") {
      return data.stock;
    }
    return 0;
  } catch {
    return 0;
  }
};


  

  // Validation function to check if form has required data
  const isFormValid = () => {
    return form.product_id && form.unit_price && form.cases;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-4xl bg-[#0b1116] border border-slate-700 rounded-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-white mb-6">
          {item ? "Edit Item" : "Add Item"}
        </h2>

        <div className="grid grid-cols-3 gap-4 mb-6">

          {/* PRODUCT SEARCH AUTOCOMPLETE */}
                   {/* PRODUCT SEARCH AUTOCOMPLETE */}
 <div className="relative col-span-3 mb-2">
              <input 
              autoFocus
              type="text"
              placeholder=" "
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded w-full text-white focus:border-blue-500 focus:outline-none transition pt-5 pb-2"
              value={form.product_name}
              onChange={(e) => {
                const value = e.target.value;
                change("product_name", value);
                setHighlightedIndex(-1);

                if (value.trim() === "") {
                  setFilteredProducts([]);
                  setShowProductList(false);
                  return;
                }

                const results = products.filter((product) =>
                  product.name.toLowerCase().includes(value.toLowerCase())
                );

                setFilteredProducts(results);
                setShowProductList(true);
              }}
              onKeyDown={handleProductKeyDown}
              onFocus={() => {
                if (form.product_name.trim() !== "") {
                  setShowProductList(true);
                }
              }}
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.product_name 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Products
            </label>
            {showProductList && filteredProducts.length > 0 && (
              <div className="absolute z-50 bg-[#0b1116] border border-blue-600/50 w-full rounded mt-1 max-h-40 overflow-y-auto shadow-lg">
                {filteredProducts.map((product, index) => (
  <div
    key={product.id}
    className={`px-3 py-2.5 text-slate-300 cursor-pointer transition ${
      index === highlightedIndex
        ? "bg-blue-600 text-white"
        : "hover:bg-slate-700"
    }`}
    onMouseDown={(e) => {
      e.preventDefault();
      e.stopPropagation();
      selectProduct(product);
    }}
    onMouseEnter={() => setHighlightedIndex(index)}
  >
    <div className="font-semibold">{product.name}</div>
    <div className="text-xs text-slate-400 flex gap-2">
      <span>MRP: ₹{product.mrp}</span>
      <span>Supplier: {product.customer_name}</span>
      <span>Sid: {product.customer_id}</span>
      <span>Batch: {product.batch || product.batch_number || "N/A"}</span>
      <span>P.Price: ₹{product.purchase_price || product.p_price || "N/A"}</span>
      {/* <span>Stock:{product.total_pieces}</span> */}
      <span>Stock: {stockMap[product.id] ?? "..."}</span>
    </div>
  </div>
))}
              </div>
            )}
          </div>

          {/* MRP */}
                   {/* MRP */}
          <div className="relative">
            <input
              type="number"
              placeholder=" "
              value={form.mrp}
              onChange={(e) => change("mrp", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.mrp 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              ₹MRP
            </label>
          </div>

          {/* HSN CODE */}
                    {/* HSN CODE */}
          <div className="relative">
            <input
              type="text"
              placeholder=" "
              value={form.hsn_code}
              onChange={(e) => change("hsn_code", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.hsn_code 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              HSN
            </label>
          </div>

          {/* EXP DATE */}
                    {/* EXP DATE */}
                   {/* EXP DATE */}
          <div className="relative">
            <input
              type="date"
              value={form.expiry}
              onChange={(e) => change("expiry", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-6 pb-2 cursor-pointer hover:border-blue-500/50 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-input-placeholder]:text-transparent"
            />
            <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">
              📅 Exp. Date
            </label>
          </div>

          {/* BATCH */}
                    {/* BATCH */}
          <div className="relative">
            <input
              type="text"
              placeholder=" "
              value={form.batch}
              onChange={(e) => change("batch", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.batch 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Batch
            </label>
          </div>

                   {/* UNIT PRICE (Input for calculation) */}
          <div className="relative">
            <input
              type="number"
              step="0.01"
              placeholder=" "
              // value={form.unit_price || ""}
               value={
    form.unit_price !== "" && form.unit_price !== null && !isNaN(form.unit_price)
      ? Number(form.unit_price).toFixed(2)
      : ""
  }
              onChange={(e) => change("unit_price", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.unit_price 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              ₹ Unit Price
            </label>
          </div>

          {/* DISC */}
                   {/* DISC */}
          <div className="relative">
            <input
              type="number"
              step="0.01"
              placeholder=" "
              value={form.discount}
              onChange={(e) => change("discount", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.discount 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Disc %
            </label>
          </div>

          {/* TAX */}
                    {/* TAX */}
          <div className="relative">
            <select
              value={form.tax}
              onChange={(e) => change("tax", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2 appearance-none"
            >
              <option value=""></option>
              {taxes.map((taxItem) => (
                <option key={taxItem.id} value={String(taxItem.tax)}>
                  {taxItem.tax}%
                </option>
              ))}
            </select>
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.tax 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Tax %
            </label>
          </div>

          {/* PURCHASE */}
                   {/* PURCHASE PRICE */}
                    {/* PURCHASE PRICE */}
          <div className="relative">
            <input
              type="number"
              step="0.01"
              placeholder=" "
              value={form.selling_price}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2 bg-opacity-50"
              readOnly
            />
            <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">
              ₹ Selling Price
            </label>
          </div>

          {/* CASES */}
                    {/* CASES */}
          <div className="relative">
            <input
              type="number"
              placeholder=" "
              value={form.cases}
              onChange={(e) => change("cases", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.cases 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Cases
            </label>
          </div>

          {/* PIECES */}
                    {/* PIECES PER CASE */}
          <div className="relative">
            <input
              type="number"
              placeholder=" "
              value={form.pieces}
              onChange={(e) => change("pieces", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.pieces 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Pieces
            </label>
          </div>

          {/* FREE CASES */}
                    {/* FREE CASES */}
          <div className="relative">
            <input
              type="number"
              placeholder=" "
              value={form.free_cases}
              onChange={(e) => change("free_cases", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.free_cases 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              F.Cases
            </label>
          </div>

          {/* FREE PIECES */}
                   {/* FREE PIECES */}
          <div className="relative">
            <input
              type="number"
              placeholder=" "
              value={form.free_pieces}
              onChange={(e) => change("free_pieces", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.free_pieces 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              F.Pieces
            </label>
          </div>

          


          {/* SUBTOTAL */}
          <div className="relative">
            <input
              type="number"
              step="0.01"
              placeholder=" "
              // value={form.purchase_price && form.pieces ? parseFloat((form.purchase_price * form.pieces).toFixed(2)) : ""}
                            value={form.selling_price && form.pieces && form.cases ? parseFloat((form.selling_price * form.pieces * form.cases).toFixed(2)) : ""}

              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2 bg-opacity-50"
              readOnly
            />
            <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">
              ₹ Subtotal
            </label>
          </div>



          <div className="relative">
  <input
    type="hidden"
    placeholder=" "
    value={form.s_name}
    onChange={(e) => change("s_name", e.target.value)}
    className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
    readOnly // <-- Make it read-only since it's autofilled
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.s_name 
      ? "top-1 text-xs text-blue-400" 
      : "top-2.5 text-slate-400"
  }`}>
   
  </label>
</div>



<div className="relative">
  <input
    type="hidden"
    placeholder=" "
    value={form.s_id}
    onChange={(e) => change("s_id", e.target.value)}
    className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
    readOnly // Make it read-only since it's autofilled
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.s_id 
      ? "top-1 text-xs text-blue-400" 
      : "top-2.5 text-slate-400"
  }`}>
   
  </label>
</div>

          {/* PROFIT */}
                    {/* PROFIT */}
          {/* <div className="relative">
            <input
              type="number"
              step="0.01"
              placeholder=" "
              value={form.profit}
              onChange={(e) => change("profit", e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 rounded px-3 py-2 w-full text-white focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-500/20 transition duration-200 pt-5 pb-2"
            />
            <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
              form.profit 
                ? "top-1 text-xs text-blue-400" 
                : "top-2.5 text-slate-400"
            }`}>
              Profit %
            </label>
          </div> */}

          

        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={() => {
              setAddMore(false);
              resetForm();
              onClose();
            }}
            className="px-4 py-2 border border-slate-600 rounded text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(form);
              if (addMore) {
                resetForm();
              }
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {addMore ? "Save & Add More" : item ? "Update" : "Save"}
          </button>
          
        </div>
      </div>
    </div>
  );
}
