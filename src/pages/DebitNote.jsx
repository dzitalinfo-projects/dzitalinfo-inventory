import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost/api/debit_notes.php";
const SUPPLIERS_API = "http://localhost/api/suppliers.php";
const BILL_TYPES_API = "http://localhost/api/bill_types.php";

export default function DebitNote() {
  const [notes, setNotes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState({
    invoice_date: "",
    invoice_no: "",
    supplier: "",
    gstin_number: "",
    bill_type: "",
    place_to_supply: "",
    adjustment_amount: "",
    invoice_value: "",
    remark: "",
  });
  const [items, setItems] = useState([
    {
      product: "",
      manufacture: "",
      batch_no: "",
      date: "",
      tax: "",
      sub_total: "",
      qty_cases: "",
      qty_pieces: "",
      free_cases: "",
      free_pieces: "",
      purchase_rate: "",
      profit: "",
      sale_rate: "",
    },
  ]);

  // Fetch all data
  useEffect(() => {
    fetchNotes();
    fetchSuppliers();
    fetchBillTypes();
  }, []);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}?action=get`);
      if (response.data.status === "success") {
        setNotes(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch debit notes");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(`${SUPPLIERS_API}?action=get`);
      if (response.data.status === "success") {
        setSuppliers(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching suppliers: " + err.message);
    }
  };

  const fetchBillTypes = async () => {
    try {
      const response = await axios.get(`${BILL_TYPES_API}?action=get`);
      if (response.data.status === "success") {
        setBillTypes(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching bill types: " + err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addMoreItem = () => {
    setItems([
      ...items,
      {
        product: "",
        manufacture: "",
        batch_no: "",
        date: "",
        tax: "",
        sub_total: "",
        qty_cases: "",
        qty_pieces: "",
        free_cases: "",
        free_pieces: "",
        purchase_rate: "",
        profit: "",
        sale_rate: "",
      },
    ]);
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.invoice_date ||
      !formData.invoice_no ||
      !formData.supplier
    ) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API}?action=${action}&id=${editingId}`
        : `${API}?action=${action}`;

      const payload = {
        ...formData,
        items: items.filter((item) => item.product),
      };

      await axios.post(url, payload);

      fetchNotes();
      resetForm();
      setError("");
      alert(`Debit Note ${editingId ? "updated" : "created"} successfully!`);
    } catch (err) {
      setError("Error saving debit note: " + err.message);
    }
  };

  const handleEdit = (note) => {
    setFormData({
      invoice_date: note.invoice_date || "",
      invoice_no: note.invoice_no || "",
      supplier: note.supplier || "",
      gstin_number: note.gstin_number || "",
      bill_type: note.bill_type || "",
      place_to_supply: note.place_to_supply || "",
      adjustment_amount: note.adjustment_amount || "",
      invoice_value: note.invoice_value || "",
      remark: note.remark || "",
    });
    setEditingId(note.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this debit note?"))
      return;

    try {
      await axios.delete(`${API}?action=delete`, { data: { id } });
      fetchNotes();
      setError("");
    } catch (err) {
      setError("Error deleting debit note: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      invoice_date: "",
      invoice_no: "",
      supplier: "",
      gstin_number: "",
      bill_type: "",
      place_to_supply: "",
      adjustment_amount: "",
      invoice_value: "",
      remark: "",
    });
    setItems([
      {
        product: "",
        manufacture: "",
        batch_no: "",
        date: "",
        tax: "",
        sub_total: "",
        qty_cases: "",
        qty_pieces: "",
        free_cases: "",
        free_pieces: "",
        purchase_rate: "",
        profit: "",
        sale_rate: "",
      },
    ]);
    setEditingId(null);
    setShowForm(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (notes.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = [
      "Sl.no",
      "Supplier",
      "Invoice",
      "Invoice date",
      "GSTIN Num",
      "Bill type",
      "Taxble value",
      "Tax value",
      "Invoice value",
    ];
    const rows = notes.map((note, index) => [
      index + 1,
      note.supplier || "",
      note.invoice_no || "",
      note.invoice_date || "",
      note.gstin_number || "",
      note.bill_type || "",
      note.taxable_value || "",
      note.tax_value || "",
      note.invoice_value || "",
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "debit_notes.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (notes.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = [
      "Sl.no",
      "Supplier",
      "Invoice",
      "Invoice date",
      "GSTIN Num",
      "Bill type",
      "Taxble value",
      "Tax value",
      "Invoice value",
    ];
    let text = columns.join("\t") + "\n";
    notes.forEach((note, index) => {
      text += `${index + 1}\t${note.supplier || ""}\t${note.invoice_no || ""}\t${note.invoice_date || ""}\t${note.gstin_number || ""}\t${note.bill_type || ""}\t${note.taxable_value || ""}\t${note.tax_value || ""}\t${note.invoice_value || ""}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (notes.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = [
      "Sl.no",
      "Supplier",
      "Invoice",
      "Invoice date",
      "GSTIN Num",
      "Bill type",
      "Taxble value",
      "Tax value",
      "Invoice value",
    ];
    let html =
      "<h2>Debit Note Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`)
    );
    html += "</tr>";

    notes.forEach((note, index) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${index + 1}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.supplier || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.invoice_no || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.invoice_date || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.gstin_number || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.bill_type || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.taxable_value || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.tax_value || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${note.invoice_value || ""}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredNotes = notes.filter(
    (note) =>
      (note.supplier || "").toLowerCase().includes(search.toLowerCase()) ||
      (note.invoice_no || "").toLowerCase().includes(search.toLowerCase()) ||
      (note.gstin_number || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Debitnote</h1>
          <p className="text-slate-400">Manage all debit notes</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
            {error}
          </div>
        )}

        {/* Add Button */}
        <div className="mb-6">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
          >
            + Add Debit Note
          </button>
        </div>

        {/* Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">
              {editingId ? "Edit Debit Note" : "Add New Debit Note"}
            </h2>

            <form onSubmit={handleSubmit}>
              {/* First Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Invoice Date */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Invoice date
                  </label>
                  <input
                    type="date"
                    name="invoice_date"
                    value={formData.invoice_date}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Invoice No */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Invoice no
                  </label>
                  <input
                    type="text"
                    name="invoice_no"
                    value={formData.invoice_no}
                    onChange={handleInputChange}
                    placeholder="Invoice no"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Supplier */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Supplier
                  </label>
                  <select
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  >
                    <option value="">--supplier--</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* GSTIN Number */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Gstin number
                  </label>
                  <input
                    type="text"
                    name="gstin_number"
                    value={formData.gstin_number}
                    onChange={handleInputChange}
                    placeholder="Gstin number"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Second Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Place to Supply */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Place to supply
                  </label>
                  <input
                    type="text"
                    name="place_to_supply"
                    value={formData.place_to_supply}
                    onChange={handleInputChange}
                    placeholder="Place to supply"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Adjustment Amount */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Adjustment amount
                  </label>
                  <input
                    type="number"
                    name="adjustment_amount"
                    value={formData.adjustment_amount}
                    onChange={handleInputChange}
                    placeholder="Adjustment amount"
                    step="0.01"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Invoice Value */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Invoice value
                  </label>
                  <input
                    type="number"
                    name="invoice_value"
                    value={formData.invoice_value}
                    onChange={handleInputChange}
                    placeholder="Invoice value"
                    step="0.01"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Bill Type */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Bill Type
                  </label>
                  <select
                    name="bill_type"
                    value={formData.bill_type}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">--Bill Type--</option>
                    {billTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Remark */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Remark
                </label>
                <textarea
                  name="remark"
                  value={formData.remark}
                  onChange={handleInputChange}
                  placeholder="Remark"
                  rows="3"
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Products Table */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4">Products</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                      <tr>
                        <th className="px-2 py-2 text-left text-white">
                          Product
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Manufacture
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Batch No
                        </th>
                        <th className="px-2 py-2 text-left text-white">Date</th>
                        <th className="px-2 py-2 text-left text-white">Tax</th>
                        <th className="px-2 py-2 text-left text-white">
                          Sub total
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Qty (cases)
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Qty (pieces)
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Free (cases)
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Free (pieces)
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          P.Rate
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          Profit
                        </th>
                        <th className="px-2 py-2 text-left text-white">
                          S.Rate
                        </th>
                        <th className="px-2 py-2 text-center text-white">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <tr
                          key={index}
                          className="border-b border-[#2d3e5f] hover:bg-[#0a0f14]"
                        >
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.product}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "product",
                                  e.target.value
                                )
                              }
                              placeholder="Product"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.manufacture}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "manufacture",
                                  e.target.value
                                )
                              }
                              placeholder="Manufacture"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.batch_no}
                              onChange={(e) =>
                                handleItemChange(index, "batch_no", e.target.value)
                              }
                              placeholder="Batch No"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="date"
                              value={item.date}
                              onChange={(e) =>
                                handleItemChange(index, "date", e.target.value)
                              }
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.tax}
                              onChange={(e) =>
                                handleItemChange(index, "tax", e.target.value)
                              }
                              placeholder="Tax"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.sub_total}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "sub_total",
                                  e.target.value
                                )
                              }
                              placeholder="incl"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.qty_cases}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "qty_cases",
                                  e.target.value
                                )
                              }
                              placeholder="cases"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.qty_pieces}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "qty_pieces",
                                  e.target.value
                                )
                              }
                              placeholder="pieces"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.free_cases}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "free_cases",
                                  e.target.value
                                )
                              }
                              placeholder="cases"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.free_pieces}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "free_pieces",
                                  e.target.value
                                )
                              }
                              placeholder="pieces"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.purchase_rate}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "purchase_rate",
                                  e.target.value
                                )
                              }
                              placeholder="Purchase rate"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.profit}
                              onChange={(e) =>
                                handleItemChange(index, "profit", e.target.value)
                              }
                              placeholder="Profit"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={item.sale_rate}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "sale_rate",
                                  e.target.value
                                )
                              }
                              placeholder="Sale price"
                              className="w-full bg-[#0f1419] border border-[#2d3e5f] rounded px-2 py-1 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeItem(index)}
                                className="px-2 py-1 bg-red-600 rounded text-white text-xs font-medium hover:bg-red-700 transition"
                              >
                                ✕
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={addMoreItem}
                  className="mt-4 px-6 py-2 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 transition"
                >
                  Add more
                </button>
              </div>

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                >
                  {editingId ? "Update" : "Submit"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-slate-700 rounded-lg text-white font-medium hover:bg-slate-600 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Notes List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading debit notes...</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No data available in table</p>
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden">
            {/* Export Buttons */}
            <div className="p-4 border-b border-[#2d3e5f] flex flex-wrap gap-3">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                Copy
              </button>
              <button
                onClick={exportToCSV}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                CSV
              </button>
              <button
                onClick={printTable}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                Print
              </button>
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search:"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="px-4 py-2 bg-[#0a0f14] border border-[#2d3e5f] rounded text-white text-sm"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-300">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Sl.no
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Supplier
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Invoice
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Invoice date
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      GSTIN Num
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Bill type
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Taxble value
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Tax value
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Invoice value
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotes.map((note, index) => (
                    <tr
                      key={note.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">{note.supplier || "-"}</td>
                      <td className="px-4 py-3">{note.invoice_no || "-"}</td>
                      <td className="px-4 py-3">{note.invoice_date || "-"}</td>
                      <td className="px-4 py-3">{note.gstin_number || "-"}</td>
                      <td className="px-4 py-3">{note.bill_type || "-"}</td>
                      <td className="px-4 py-3">{note.taxable_value || "-"}</td>
                      <td className="px-4 py-3">{note.tax_value || "-"}</td>
                      <td className="px-4 py-3">
                        <a
                          href="#"
                          className="text-blue-400 hover:text-blue-300 font-medium"
                        >
                          {note.invoice_value || "-"}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(note)}
                          className="text-blue-400 hover:text-blue-300 font-medium transition mr-3"
                        >
                          Print/Edit
                        </button>
                        <button
                          onClick={() => handleDelete(note.id)}
                          className="text-red-400 hover:text-red-300 font-medium transition"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] text-xs text-slate-400">
              Showing {filteredNotes.length} to {filteredNotes.length} of{" "}
              {notes.length} entries
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
