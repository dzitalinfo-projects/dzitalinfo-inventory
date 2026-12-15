import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom"; //for editing existing purchase

import { API_BASE } from "../config";
import SaleModal from "../components/SaleModal";
import { FiEdit, FiTrash } from "react-icons/fi";


export default function Sale() {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [billTypes, setBillTypes] = useState([]);

  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1); // ADD THIS LINE

  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);

  // ADD THIS NEW LINE - GET CURRENT USER ID
  const currentUserId = localStorage.getItem('user_id');
const itemsListRef = React.useRef(null);

  const [expandInvoice, setExpandInvoice] = useState(false);  // ADD THIS LINE
const [expandAccount, setExpandAccount] = useState(false);  // Optional: for Account card
const [expandBilling, setExpandBilling] = useState(false);  // Optional: for Billing card

  // MAIN FORM
  const [form, setForm] = useState({
    invoice_no: "",
    invoice_date: "",
    supplier_id: "",
    account_name: "",
      payment_type: "Sale", // <-- Add this line with default value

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
        customer_id: "",  //  - Store account ID

    items: [],
  });




    React.useEffect(() => {
    if (itemsListRef.current) {
      itemsListRef.current.scrollTop = itemsListRef.current.scrollHeight;
    }
  }, [form.items]);

  // LOAD SUPPLIERS & PRODUCTS
  useEffect(() => {
    console.log("Fetching from API_BASE:", API_BASE);

    axios
      .get(`${API_BASE}/get_suppliers.php`)
      .then((r) => {
        console.log("Suppliers loaded:", r.data);
        setSuppliers(r.data);
      })
      .catch((err) => {
        console.error(
          "Error loading suppliers:",
          err.response?.status,
          err.response?.data || err.message
        );
        setSuppliers([]);
      });

    axios
      .get(`${API_BASE}/get_purchased_products.php`)
      .then((r) => {
        console.log("Products loaded:", r.data);
        setProducts(r.data);
      })
      .catch((err) => {
        console.error(
          "Error loading products:",
          err.response?.status,
          err.response?.data || err.message
        );
        setProducts([]);
      });


      //for bill types
  axios
  .get(`${API_BASE}/get_payment_mode.php`)
  .then((r) => {
    console.log("Payment Mode Types loaded:", r.data);
    // Extract only the names from the response
    const names = r.data.map((item) => item.name);
    setBillTypes(names);
  })
  .catch((err) => {
    console.error("Error loading payment mode types:", err);
    setBillTypes([]);
  });

    // Load purchases
    loadPurchases();
  }, []);

  // -----------------------------
  // FETCH SUPPLIER DETAILS (Common Function)
  // -----------------------------
  const fetchSupplierDetails = async (id) => {
    if (!id) return;

    try {
      const res = await axios.get(
        `${API_BASE}/get_supplier_details.php?id=${id}`
      );

      if (res.data.status === "success") {
        const s = res.data.data;
        setForm((prev) => ({
          ...prev,
          supplier_id: id,
          customer_id: s.id,  // ADD THIS LINE - Store account table ID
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

  // LOAD ALL PURCHASES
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

// AUTO-LOAD PURCHASE IF ID IS IN URL
const location = useLocation();
useEffect(() => {
  const params = new URLSearchParams(location.search);
  const purchaseId = params.get("id");

  if (purchaseId) {
    editPurchase(purchaseId); // LOAD AUTOMATICALLY
  }
}, [location]);





  // ADD ITEM
  const openAddModal = () => {
    setEditIndex(null);  // This ensures item prop will be null
    setModalOpen(true);
  };

  // EDIT ITEM
  const openEditModal = (index) => {
    setEditIndex(index);
    setModalOpen(true);
  };

  // SAVE ITEM FROM MODAL
  const saveItem = (itemData) => {
    let updated = [...form.items];
    if (editIndex === null) updated.push(itemData);
    else updated[editIndex] = itemData;

    setForm({ ...form, items: updated });
    setModalOpen(false);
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
        `${API_BASE}/get_purchase_details.php?id=${purchaseId}`
      );
      if (res.data.status === "success") {
        const purchase = res.data.data;
        setForm({
            transaction_number: purchase.transaction_number, // <-- ADD THIS LINE

          invoice_no: purchase.invoice_no,
          invoice_date: purchase.invoice_date,
          supplier_id: purchase.supplier_id || "",
          customer_id: purchase.customer_id || "",  // ADD THIS LINE
          account_name: purchase.account_name || "",
          place_of_supply: purchase.place_of_supply || "",
          mobile: purchase.mobile || "",
  gstin_number: purchase.gstin_number || purchase.gstin || purchase.gst_no || "",
          billing_address: purchase.billing_address || "",
          delivery_address: purchase.delivery_address || "",
          discount: purchase.invoice_disc_amt || 0,
          extra_charges: purchase.invoice_additional_charges || 0,
          adjustment_amount: purchase.adjustment_amount || 0,
          invoice_value: purchase.invoice_value || 0,
  bill_type: purchase.bill_type || purchase.payment_mode || "",
          remark: purchase.remark || "",
items: (purchase.items || []).map(item => ({
  ...item,
  s_id: item.s_id || purchase.supplier_id,
  s_name: item.s_name || purchase.account_name
})),        });
        setEditingPurchaseId(purchaseId);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      console.error("Error loading purchase:", err);
      alert("Failed to load sale details");
    }
  };

  // DELETE PURCHASE
  const deletePurchase = async (purchaseId) => {
    if (!window.confirm("Are you sure you want to delete this purchase?")) return;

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

// CALCULATIONS - Fixed to handle new structure
  const subtotal = form.items.reduce((t, i) => {
    const cases = parseFloat(i.cases) || 0;
    const pieces = parseFloat(i.pieces) || 0;
    const sellingPrice = parseFloat(i.selling_price) || 0;
    return t + (cases * pieces * sellingPrice);
  }, 0);
  
// ...existing code...

// const taxAmount = form.items.reduce((t, i) => {
//   const cases = parseFloat(i.cases) || 0;
//   const pieces = parseFloat(i.pieces) || 0;
//   const unitPrice = parseFloat(i.unit_price) || 0;
//   const discount = parseFloat(i.discount) || 0;
//   const taxPercent = parseFloat(i.tax) || 0;
//   const qty = cases * pieces;
//   const effectiveUnitPrice = unitPrice - discount;
//   return t + ((qty * effectiveUnitPrice * taxPercent) / 100);
// }, 0);


const taxAmount = form.items.reduce((t, i) => {
  const cases = parseFloat(i.cases) || 0;
  const pieces = parseFloat(i.pieces) || 0;
  const unitPrice = parseFloat(i.unit_price) || 0;
  const discount = parseFloat(i.discount) || 0;
  const taxPercent = parseFloat(i.tax) || 0;
  const qty = cases * pieces;
const effectiveUnitPrice = unitPrice * (1 - (discount / 100));
  return t + ((qty * effectiveUnitPrice * taxPercent) / 100);
}, 0);

// ...existing code...

  // Calculate discount as percentage
  const discountAmount = (subtotal * parseFloat(form.discount || 0)) / 100;

  const total =
    subtotal  - discountAmount + Number(form.extra_charges);


    
// Add this calculation above the return statement, near subtotal/taxAmount:
// ...existing code...

const taxableAmount = form.items.reduce((t, i) => {
  const unitPrice = parseFloat(i.unit_price) || 0;
  const discount = parseFloat(i.discount) || 0;
  const cases = parseFloat(i.cases) || 0;
  const pieces = parseFloat(i.pieces) || 0;
  const effectiveUnitPrice = unitPrice * (1 - discount / 100);
  return t + (effectiveUnitPrice * cases * pieces);
}, 0);

// ...existing code...

  // SUBMIT PURCHASE BILL (CREATE OR UPDATE)
  const handleSubmit = async () => {


    // Map payment_type to master_data value
// let master_data = "";
// if (form.payment_type === "Sale") {
//   master_data = "sales";
// } else if (form.payment_type === "Debit Note") {
//   master_data = "debit_note";
// }

let master_data = "sales"; // DEFAULT

if (form.payment_type === "Debit Note") {
  master_data = "debit_note";
}

    // Validate required fields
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
      master_data: master_data, // ADD THIS LINE
      invoice_no: form.invoice_no,
      bill_date: form.invoice_date,
      supplier_id: form.supplier_id,
      customer_id: form.customer_id,  // ADD THIS LINE
      place_of_supply: form.place_of_supply,
          invoice_tax_amt: taxAmount.toFixed(2),   // TAX AMOUNT - ADD THIS LINE

      billing_address: form.billing_address,
      delivery_address: form.delivery_address,
      //discount: form.discount,
    discount: discountAmount.toFixed(2),  // CHANGED: Send calculated amount instead of percentage
  invoice_disc_per: parseFloat(form.discount) || 0,  // ADD THIS LINE - DISCOUNT PERCENTAGE

      extra_charges: form.extra_charges,
      adjustment_amount: form.adjustment_amount,
      invoice_value: form.invoice_value,
        // bill_type: form.bill_type,  // Add after supplier_id
          payment_mode: form.bill_type,  // ADD THIS LINE - Same value for transactions_list

      remark: form.remark,

      // ADD THESE NEW FIELDS FOR transactions_list
    paid_amount: total.toFixed(2),           // Total to Pay
    invoice_taxable: taxableAmount.toFixed(2),    // Sub total
    invoice_tax_amt: taxAmount.toFixed(2),   // TAX AMOUNT - ADD THIS LINE

    customer_mobile: form.mobile,  // CHANGED FROM: mobile
      customer_name: form.account_name,  // ADD THIS LINE
      gstin_number: form.gstin_number,  // ADD THIS LINE


        // ADD THESE THREE NEW LINES - CALCULATE TAX SPLIT BASED ON PLACE OF SUPPLY
      invoice_cgst_amt: form.place_of_supply === "In State" ? (taxAmount / 2).toFixed(2) : "0",
      invoice_sgst_amt: form.place_of_supply === "In State" ? (taxAmount / 2).toFixed(2) : "0",
      invoice_igst_amt: form.place_of_supply === "Out State" ? taxAmount.toFixed(2) : "0",

// ADD THIS NEW LINE - CURRENT USER ID
      updated_by_id: currentUserId,



      items: form.items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        batch_no: i.batch,
        expiry: i.expiry,

        s_id: i.s_id, // ADD THIS LINE
        s_name: i.s_name, // ADD THIS LINE
        unit_price: i.unit_price,
    base_price: (parseFloat(i.unit_price || 0) - ((parseFloat(i.unit_price || 0) * parseFloat(i.discount || 0)) / 100)).toFixed(2), // CORRECTED

    scheme_per: i.discount, // discount is actually scheme_per (percentage)
    scheme_amt: ((parseFloat(i.unit_price || 0) * parseFloat(i.discount || 0)) / 100).toFixed(2), // CORRECTED
    
        tax_percent: i.tax,
        tax: i.tax,
        purchase_price: i.purchase_price,
        profit_per: i.profit,
        sale_price: i.selling_price,
        selling_price: i.selling_price,
        cases: i.cases,
        pieces: i.pieces,
        free_cases: i.free_cases,
        free_pieces: i.free_pieces,
        mrp: i.mrp,
        hsn_code: i.hsn_code,
        unit: i.unit,
        discount: i.discount,
// ...existing code...
subtotal: ((parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0) * (parseFloat(i.selling_price) || 0)).toFixed(2),
// ...existing code...
        
      })),
    };

    // // If editing, add the ID to payload
    // if (editingPurchaseId) {
    //   payload.id = editingPurchaseId;
    // }


    // If editing, add the transaction_number to payload
if (editingPurchaseId && form.transaction_number) {
  payload.transaction_number = form.transaction_number; // <-- ADD THIS LINE
  payload.id = editingPurchaseId; // (optional, for reference)
}
    const isUpdate = editingPurchaseId ? true : false;
    const endpoint = isUpdate ? "update_sale.php" : "sale.php";
    const actionText = isUpdate ? "updated" : "saved";

    console.log("Sending Payload:", payload);
    console.log("POST URL:", `${API_BASE}/${endpoint}`);
    console.log("Is Update:", isUpdate);

    try {
      const res = await axios.post(`${API_BASE}/${endpoint}`, payload);
      alert(`Sale ${actionText} successfully!`);
      console.log("Success Response:", res.data);

      

      // Reset form after successful save/update
      setForm({
        invoice_no: "",
        invoice_date: "",
        supplier_id: "",
        customer_id: "",  // ADD THIS LINE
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
          bill_type: "",  // Add after supplier_id
        remark: "",
        items: [],
      });
      setEditingPurchaseId(null);

      // Reload purchases table
      loadPurchases();
    } catch (err) {
      console.error("Save Error Status:", err.response?.status);
      console.error("Save Error Data:", err.response?.data);
      console.error("Save Error Message:", err.message);
      alert(
        `Error ${actionText} purchase (${err.response?.status}): ${err.response?.data?.message || err.message}`
      );
    }
  };

  // SUPPLIER SEARCH AUTOCOMPLETE - UPDATED
  const handleSupplierInputChange = (e) => {
    const value = e.target.value;
    setForm({ ...form, account_name: value });
    setHighlightedIndex(-1); // RESET HIGHLIGHT

    if (value.trim() === "") {
      setFilteredSuppliers([]);
      setShowSupplierList(false);
      return;
    }

    const results = suppliers.filter((supplier) =>
      supplier.name.toLowerCase().includes(value.toLowerCase())
    );

    setFilteredSuppliers(results);
    setShowSupplierList(true);
  };

  // HANDLE KEYBOARD NAVIGATION - ADD THIS NEW FUNCTION
  const handleSupplierKeyDown = (e) => {
    if (!showSupplierList || filteredSuppliers.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredSuppliers.length - 1 ? prev + 1 : prev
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

  // SELECT SUPPLIER FUNCTION - ADD THIS NEW FUNCTION
  const selectSupplier = (supplier) => {
    fetchSupplierDetails(supplier.id);
    setShowSupplierList(false);
    setHighlightedIndex(-1);
  };

  // ADD THIS VALIDATION FUNCTION (place it after the deleteItem function, around line 180)
  const isLastItemComplete = () => {
    if (form.items.length === 0) return false;

    const lastItem = form.items[form.items.length - 1];
    return (
      lastItem.product_id &&
      lastItem.unit_price &&
      parseFloat(lastItem.unit_price) > 0 &&
      lastItem.cases &&
      parseFloat(lastItem.cases) > 0 &&
      lastItem.selling_price &&
      parseFloat(lastItem.selling_price) > 0
    );
  };

  // --------------------------------------------------------------------
  // UI START
  // --------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* EDIT MODE BANNER */}
      {editingPurchaseId && (
        <div className="p-4 bg-green-900 border border-green-700 rounded-lg flex items-center justify-between">
          <div className="text-green-200">
            <div className="font-semibold">🔄 EDIT MODE</div>
            <div className="text-sm">
              You are editing Purchase ID: {editingPurchaseId}
            </div>
          </div>
        </div>
      )}

      {/* TOP CARDS SECTION */}
{/* TOP CARDS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
        {/* INVOICE CARD - COLLAPSIBLE */}



                          {/* Invoice No */}
   <div className="relative">
  <input
    autoFocus
className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"    placeholder=" "
    value={form.invoice_no}
    onChange={(e) =>
      setForm({ ...form, invoice_no: e.target.value })
    }
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.invoice_no
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Invoice No *
  </label>
</div>




<div className="relative">
  <input
    type="text"
    placeholder=" "
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded w-full text-white focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.account_name}
    onChange={handleSupplierInputChange}
    onKeyDown={handleSupplierKeyDown}
    autoComplete="off"
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.account_name
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Search Customer *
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







                <div className="relative">
  <input
    type="date"
    autoFocus={false}
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    placeholder=" "
    value={form.invoice_date}
    onChange={(e) =>
      setForm({ ...form, invoice_date: e.target.value })
    }
  />
  <label className={`absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold ${
    form.invoice_date
     
  }`}>
    Invoice Date *
  </label>
</div>

              {/* Place of Supply & Remark */}
               {/* Place of Supply */}
   <div className="relative">
  <select
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.place_of_supply}
    onChange={(e) =>
      setForm({ ...form, place_of_supply: e.target.value })
    }
    placeholder=" "
  >
    <option value="" disabled hidden></option>
    <option value="In State">In State</option>
    <option value="Out State">Out State</option>
  </select>
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.place_of_supply
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Place of Supply
  </label>
</div>

                 {/* Remark */}
<div className="relative">
  <input
    type="text"
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    placeholder=" "
    value={form.remark}
    onChange={(e) =>
      setForm({ ...form, remark: e.target.value })
    }
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.remark
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Remark
  </label>
</div>

  {/* ...existing Invoice No and Invoice Date fields... */}
<div className="relative">
  <select
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.payment_type}
    onChange={e => setForm({ ...form, payment_type: e.target.value })}
    placeholder=" "
  >
    <option value="" disabled hidden></option>
    <option value="Sale">Sale</option>
    <option value="Debit Note">Debit Note</option>
  </select>
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.payment_type
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Payment Type
  </label>
</div>

<div className="relative">
  <input
    
    placeholder=" "
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.account_name}
    onChange={(e) =>
      setForm({ ...form, account_name: e.target.value })
    }
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.account_name
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Account Name
  </label>
</div>

<div className="relative">
  <input
    placeholder=" "
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.mobile}
    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.mobile
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Mobile
  </label>
</div>

              <div className="relative">
  <select
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full appearance-none focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.bill_type}
    onChange={(e) =>
      setForm({ ...form, bill_type: e.target.value })
    }
    placeholder=" "
  >
    <option value="" disabled hidden></option>
    {billTypes.map((bt, index) => (
      <option key={index} value={bt}>
        {bt}
      </option>
    ))}
  </select>
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.bill_type
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    Bill Type
  </label>
</div>
               <div className="relative">
  <input
    placeholder=" "
    className="bg-[#0a0f14] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    value={form.gstin_number}
    onChange={(e) =>
      setForm({ ...form, gstin_number: e.target.value })
    }
  />
  <label className={`absolute left-3 transition-all duration-200 pointer-events-none font-semibold ${
    form.gstin_number
      ? "top-1 text-xs text-blue-400"
      : "top-2.5 text-slate-400"
  }`}>
    GSTIN
  </label>
</div>

               

<div>
                  <textarea 
                    placeholder="Delivery address..."
                    className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white w-full focus:border-orange-500 focus:outline-none transition"
                    rows={1}
                    value={form.delivery_address || ""}
                    onChange={(e) =>
                      setForm({ ...form, delivery_address: e.target.value })
                    }
                  ></textarea>
                </div>


                <div>
                  {/* <label className="text-xs text-slate-400 block mb-1">Billing Address *</label> */}
                  <textarea
                    placeholder="Billing address..."
                    className=" bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white w-full focus:border-orange-500 focus:outline-none transition"
                    rows={1}
                    value={form.billing_address || ""}
                    onChange={(e) =>
                      setForm({ ...form, billing_address: e.target.value })
                    }
                  ></textarea>
                </div>






        {/* ACCOUNT CARD - COLLAPSIBLE */}
       

        {/* BILLING CARD - COLLAPSIBLE */}
       
      </div>

      {/* ITEMS SECTION */}
      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-lg overflow-x-auto">
        <h2 className="text-lg font-semibold mb-4">Sale Items</h2>

       {/* TABLE HEADER - SIMPLIFIED */}
{/* TABLE HEADER - SIMPLIFIED */}
<div className="hidden md:grid grid-cols-6 text-slate-400 text-xs border-b border-slate-700 pb-2 mb-3">
  
  <div>Product</div>
  <div className="text-center">Selling Price</div>
  
  <div className="text-center">Total Qty</div>
  <div className="text-center">Subtotal</div>
</div>


 {/* SCROLLABLE ITEMS LIST */}
  <div
  ref={itemsListRef}
    className="max-h-[340px] overflow-y-auto"
    style={{ minHeight: "48px" }} // optional: ensures some height even if empty
  >


{/* TABLE ROWS - SIMPLIFIED */}
{form.items.map((item, index) => {
  // Calculate total quantity
  const casesQty = (parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0);
  const freeCasesQty = (parseFloat(item.free_cases) || 0) * (parseFloat(item.free_pieces) || 0);
  const totalQty = casesQty;

  return (
    <div
      key={index}
      onClick={() => openEditModal(index)}
      className="grid grid-cols-6 text-slate-200 py-3 border-b border-slate-800 items-center"
    >
      {/* Actions */}
      

      {/* Product Name & MRP */}
            {/* Product Name & MRP */}
      <div className="truncate">
        <div className="flex gap-3 items-start" onClick={(e) => e.stopPropagation()}>
          <button
            className="text-red-400 hover:text-red-200 hover:bg-red-900/30 p-2 rounded-lg transition duration-200 flex-shrink-0 mt-0.5"
            onClick={(e) => {
              e.stopPropagation();
              deleteItem(index);
            }}
            title="Delete Item"
          >
            <FiTrash size={20} />
          </button>

          <div className="truncate flex-1">
            <div className="font-medium text-blue-300">
              {item.product_name || item.product_id}
            </div>
            <div className="text-xs text-emerald-400 mt-1">
              MRP: ₹ {item.mrp}
            </div>
          </div>
        </div>
      </div>
      {/* Purchase Price */}
      <div className="text-center">
        <span className="text-sky-400 font-semibold">₹ {item.selling_price}</span>
      </div>

      

      {/* Total Quantity */}
      <div className="text-center">
        <span className="bg-blue-900/50 px-2 py-1 rounded text-blue-300 font-semibold">
          {totalQty}
        </span>
      </div>

      {/* Subtotal */}
      <div className="text-center">
        <span className="text-green-400 font-semibold">
    ₹ {((parseFloat(item.cases) || 0) * (parseFloat(item.pieces) || 0) * (parseFloat(item.selling_price) || 0)).toFixed(2)}
        </span>
      </div>
    </div>
  );
})}

        {/* DYNAMIC ADD ITEM / ADD MORE BUTTON WITH VALIDATION */}
        <div className="mt-4">
          <button
            onClick={() => {
              // Prevent adding if items exist but last item is incomplete
              if (form.items.length > 0 && !isLastItemComplete()) {
                return;
              }
              openAddModal();
            }}
            disabled={form.items.length > 0 && !isLastItemComplete()}
            className={`flex items-center gap-2 px-4 py-2 rounded text-white font-semibold transition ${
              form.items.length > 0 && !isLastItemComplete()
                ? "bg-gray-600 cursor-not-allowed opacity-50"
                : form.items.length === 0
                ? "bg-orange-600 hover:bg-orange-700"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {form.items.length === 0 ? "+ Add Item" : "+ Add More"}
          </button>

          {/* WARNING MESSAGE */}
          {form.items.length > 0 && !isLastItemComplete() && (
            <p className="text-xs text-orange-400 mt-2 flex items-center gap-1">
              ⚠️ Please complete the current item before adding more
            </p>
          )}
        </div>
      </div>
      </div>

      {/* SUMMARY SECTION */}



      {/* SUMMARY SECTION */}
      <div className="p-2 border border-slate-800 bg-[#0b1116] rounded-medium">

        

        <div className="grid grid-cols-1 md:grid-cols-6 gap-1">
  {/* Taxable Amount Card */}
  <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
    <div className="text-slate-400 text-sm">Taxable Amount</div>
    <div className="text-2xl font-bold text-white mt-1">
      ₹ {taxableAmount.toFixed(2)}
    </div>
  </div>


          <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
            <div className="text-slate-400 text-sm">Tax Amount</div>
            <div className="text-2xl font-bold mt-1 text-white">
              ₹ {taxAmount.toFixed(2)}
            </div>
          </div>



            {/* Sub total */}
  <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
    <div className="text-slate-400 text-sm">Sub total</div>
    <div className="text-2xl font-bold text-white mt-1">
      ₹ {subtotal.toFixed(2)}
    </div>
  </div>


          <div className="p-1 border border-slate-800 bg-[#0a0f14] rounded-xl">
              <div className="text-xs text-slate-500 mt-0">
              Amount: ₹ {discountAmount.toFixed(2)}
            </div>
            
            <div className="flex items-center gap-2 mt-0">
              
             <div className="relative mt-2 flex items-center gap-2">
              
  <input
    type="number"
    value={form.discount}
    onChange={(e) =>
      setForm({ ...form, discount: e.target.value })
    }
    className="bg-[#11161c] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    placeholder=" "
    min="0"
    max="100"
  />
 <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">

    Disc(%)
  </label>
</div>
            </div>
          
          </div>

          <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
          <div className="relative mt-2">
  <input
    type="number"
    className="bg-[#11161c] border border-slate-700 px-3 py-0.5 rounded text-white w-full focus:border-blue-500 focus:outline-none transition pt-4 pb-0.5"
    placeholder=" "
    value={form.extra_charges}
    onChange={(e) =>
      setForm({ ...form, extra_charges: e.target.value })
    }
    min="0"
  />
  <label className="absolute left-3 top-1 text-xs text-blue-400 transition-all duration-200 pointer-events-none font-semibold">

    Additional Charges
  </label>
</div>
          </div>


<div>

  <div className="p-2 border border-slate-800 bg-[#0a0f14] rounded-xl flex flex-col justify-between min-h-[20px]">
  <div>
    {/* <div className="text-slate-400">Total to Pay</div> */}
    {/* <div className="text-slate-400 text-base">₹ {total.toFixed(2)}</div> */}
    <div className="text-xl font-bold text-white mt-1 mb-4">
       ₹ {total.toFixed(2)}
    </div>
  </div>
  <div className="flex gap-3">
    {editingPurchaseId && (
      <button
         onClick={() => {
                  setEditingPurchaseId(null);
                  setForm({
                    invoice_no: "",
                    invoice_date: "",
                    supplier_id: "",
                    customer_id: "",  // ADD THIS LINE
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
                      bill_type: "",  // Add after supplier_id
                    remark: "",
                    items: [],
                  });
                }}
        className="bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded text-white font-semibold transition"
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
              } px-6 py-3 rounded text-white font-semibold transition`}
            >
              {editingPurchaseId ? "Update " : "Submit Bill "}
            </button>
  </div>
</div>
</div>











        </div>

       
      </div>


      

      {/* PURCHASES TABLE SECTION */}
      
      

      {/* ITEM MODAL */}
    <SaleModal
  open={modalOpen}
  onClose={() => setModalOpen(false)}
  item={editIndex !== null ? form.items[editIndex] : null}
  onSave={saveItem}
  products={products}
/>
    </div>
  );
}























































// <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-lg">
//         <h2 className="text-lg font-semibold mb-4">Summary</h2>

        

//         <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
//   {/* Taxable Amount Card */}
//   <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
//     <div className="text-slate-400 text-sm">Taxable Amount</div>
//     <div className="text-2xl font-bold text-white mt-1">
//       ₹ {taxableAmount.toFixed(2)}
//     </div>
//   </div>


//           <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
//             <div className="text-slate-400 text-sm">Tax Amount</div>
//             <div className="text-2xl font-bold mt-1 text-white">
//               ₹ {taxAmount.toFixed(2)}
//             </div>
//           </div>



//             {/* Sub total */}
//   <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
//     <div className="text-slate-400 text-sm">Sub total</div>
//     <div className="text-2xl font-bold text-white mt-1">
//       ₹ {subtotal.toFixed(2)}
//     </div>
//   </div>


//           <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
//             <div className="text-slate-400 text-sm">Discount (%)</div>
//             <div className="flex items-center gap-2 mt-2">
//               <input
//                 type="number"
//                 value={form.discount}
//                 onChange={(e) =>
//                   setForm({ ...form, discount: e.target.value })
//                 }
//                 className="bg-[#11161c] border border-slate-700 rounded px-3 py-2 w-full"
//                 placeholder="0"
//                 min="0"
//                 max="100"
//               />
//               <span className="text-slate-400 font-semibold">%</span>
//             </div>
//             <div className="text-xs text-slate-500 mt-2">
//               Amount: ₹ {discountAmount.toFixed(2)}
//             </div>
//           </div>

//           <div className="p-4 border border-slate-800 bg-[#0a0f14] rounded-xl">
//             <div className="text-slate-400 text-sm">Additional Charges</div>
//             <input
//               type="number"
//               value={form.extra_charges}
//               onChange={(e) =>
//                 setForm({ ...form, extra_charges: e.target.value })
//               }
//               className="bg-[#11161c] border border-slate-700 rounded px-3 py-2 w-full mt-2"
//             />
//           </div>
//         </div>

//         <div className="flex justify-between items-center mt-6">
//           <div>
//             <div className="text-slate-400">Total to Pay</div>
//             <div className="text-3xl font-bold text-white mt-1">
//               ₹ {total.toFixed(2)}
//             </div>
//           </div>

//           <div className="flex gap-3">
//             {editingPurchaseId && (
//               <button
//                 onClick={() => {
//                   setEditingPurchaseId(null);
//                   setForm({
//                     invoice_no: "",
//                     invoice_date: "",
//                     supplier_id: "",
//                     customer_id: "",  // ADD THIS LINE
//                     account_name: "",
//                     place_of_supply: "",
//                     mobile: "",
//                     gstin_number: "",
//                     billing_address: "",
//                     delivery_address: "",
//                     discount: 0,
//                     extra_charges: 0,
//                     adjustment_amount: 0,
//                     invoice_value: 0,
//                       bill_type: "",  // Add after supplier_id
//                     remark: "",
//                     items: [],
//                   });
//                 }}
//                 className="bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded text-white font-semibold transition"
//               >
//                 Cancel
//               </button>
//             )}
//             <button
//               onClick={handleSubmit}
//               className={`${
//                 editingPurchaseId
//                   ? "bg-green-600 hover:bg-green-700"
//                   : "bg-blue-600 hover:bg-blue-700"
//               } px-6 py-3 rounded text-white font-semibold transition`}
//             >
//               {editingPurchaseId ? "Update Purchase" : "Submit Bill"}
//             </button>
//           </div>
//         </div>
//       </div>
