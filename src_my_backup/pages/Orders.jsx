import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [salesmen, setSalesmen] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState({
    order_number: "",
    order_date: "",
    sales_man: "",
    customer: "",
    order_remarks: "",
  });
  const [orderItems, setOrderItems] = useState([
    { product: "", cases: "", pieces: "" },
  ]);

  // Fetch all data

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/orders.php?action=get`);
      if (response.data.status === "success") {
        setOrders(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch orders");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesmen = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/orders.php?action=get_salesmen`,
      );
      if (response.data.status === "success") {
        setSalesmen(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching salesmen:", err.message);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/orders.php?action=get_customers`,
      );
      if (response.data.status === "success") {
        setCustomers(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching customers:", err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...orderItems];
    newItems[index][field] = value;
    setOrderItems(newItems);
  };

  const addMoreItem = () => {
    setOrderItems([...orderItems, { product: "", cases: "", pieces: "" }]);
  };

  const removeItem = (index) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.order_number || !formData.order_date) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/orders.php?action=${action}&id=${editingId}`
        : `${API_BASE}/orders.php?action=${action}`;
      const payload = {
        ...formData,
        items: orderItems.filter((item) => item.product),
      };

      await axios.post(url, payload);

      fetchOrders();
      resetForm();
      setError("");
      alert(`Order ${editingId ? "updated" : "created"} successfully!`);
    } catch (err) {
      setError("Error saving order: " + err.message);
    }
  };

  const handleEdit = (order) => {
    setFormData({
      order_number: order.order_number,
      order_date: order.order_date,
      sales_man: order.sales_man || "",
      customer: order.customer || "",
      order_remarks: order.order_remarks || "",
    });
    setEditingId(order.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this order?")) return;

    try {
      await axios.delete(`${API_BASE}/orders.php?action=delete`, {
        data: { id },
      });
      fetchOrders();
      setError("");
    } catch (err) {
      setError("Error deleting order: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      order_number: "",
      order_date: "",
      sales_man: "",
      customer: "",
      order_remarks: "",
    });
    setOrderItems([{ product: "", cases: "", pieces: "" }]);
    setEditingId(null);
    setShowForm(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (orders.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = [
      "Order Number",
      "Order Date",
      "Sales Man",
      "Customer",
      "Order Remarks",
    ];
    const rows = orders.map((order) => [
      order.order_number,
      order.order_date,
      order.sales_man || "",
      order.customer || "",
      order.order_remarks || "",
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (orders.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = [
      "Order Number",
      "Order Date",
      "Sales Man",
      "Customer",
      "Order Remarks",
    ];
    let text = columns.join("\t") + "\n";
    orders.forEach((order) => {
      text += `${order.order_number}\t${order.order_date}\t${order.sales_man || ""}\t${order.customer || ""}\t${order.order_remarks || ""}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (orders.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = [
      "Order Number",
      "Order Date",
      "Sales Man",
      "Customer",
      "Order Remarks",
    ];
    let html =
      "<h2>Orders Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";

    orders.forEach((order) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${order.order_number}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${order.order_date}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${order.sales_man || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${order.customer || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${order.order_remarks || ""}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredOrders = orders.filter(
    (order) =>
      (order.order_number || "").toLowerCase().includes(search.toLowerCase()) ||
      (order.sales_man || "").toLowerCase().includes(search.toLowerCase()) ||
      (order.customer || "").toLowerCase().includes(search.toLowerCase()),
  );
  useEffect(() => {
    fetchOrders();
    fetchSalesmen();
    fetchCustomers();
  }, []);
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Orders</h1>
          <p className="text-slate-400">Manage all customer orders</p>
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
            + Add Order
          </button>
        </div>

        {/* Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">
              {editingId ? "Edit Order" : "Add New Order"}
            </h2>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Order Number */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Order Number
                  </label>
                  <input
                    type="text"
                    name="order_number"
                    value={formData.order_number}
                    onChange={handleInputChange}
                    placeholder="Order number"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Order Date */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Order Date
                  </label>
                  <input
                    type="date"
                    name="order_date"
                    value={formData.order_date}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Sales Man */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Sales Man
                  </label>
                  <select
                    name="sales_man"
                    value={formData.sales_man}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">--Sales Man--</option>
                    {salesmen.map((sm) => (
                      <option key={sm.id} value={sm.id}>
                        {sm.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Customer */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Customer
                  </label>
                  <select
                    name="customer"
                    value={formData.customer}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">--Customer--</option>
                    {customers.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Order Remarks */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">
                  Order Remarks
                </label>
                <textarea
                  name="order_remarks"
                  value={formData.order_remarks}
                  onChange={handleInputChange}
                  placeholder="Order remarks"
                  rows="3"
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Order Items */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4">Order Items</h3>
                <div className="space-y-3">
                  {orderItems.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
                    >
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Product
                        </label>
                        <input
                          type="text"
                          value={item.product}
                          onChange={(e) =>
                            handleItemChange(index, "product", e.target.value)
                          }
                          placeholder="Product"
                          className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Cases
                        </label>
                        <input
                          type="text"
                          value={item.cases}
                          onChange={(e) =>
                            handleItemChange(index, "cases", e.target.value)
                          }
                          placeholder="Cases"
                          className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={item.pieces}
                          onChange={(e) =>
                            handleItemChange(index, "pieces", e.target.value)
                          }
                          placeholder="Pieces"
                          className="flex-1 bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        {orderItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="px-4 py-2 bg-red-600 rounded-lg text-white font-medium hover:bg-red-700 transition"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addMoreItem}
                  className="mt-4 px-6 py-2 bg-slate-700 rounded-lg text-white font-medium hover:bg-slate-600 transition"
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
                  {editingId ? "Update Order" : "Submit"}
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

        {/* Orders List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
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
                      Order Number
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Order Date
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Sales Man
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Order Remarks
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order, index) => (
                    <tr
                      key={order.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">
                        {order.order_number}
                      </td>
                      <td className="px-4 py-3">{order.order_date || "-"}</td>
                      <td className="px-4 py-3">{order.sales_man || "-"}</td>
                      <td className="px-4 py-3">{order.customer || "-"}</td>
                      <td className="px-4 py-3">
                        {order.order_remarks || "-"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(order)}
                          className="text-blue-400 hover:text-blue-300 font-medium transition mr-3"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(order.id)}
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
              Showing {filteredOrders.length} order
              {filteredOrders.length !== 1 ? "s" : ""}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
