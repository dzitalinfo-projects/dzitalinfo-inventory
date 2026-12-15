import React, { useEffect, useState } from "react";
import { FaEdit, FaTrash } from "react-icons/fa";
// ...existing code...
import axios from "axios";

import { API_BASE } from "../config";

export default function PaymentsAndReceipts() {
  const [records, setRecords] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);
  const [flowTypes, setFlowTypes] = useState([]);
  const [salesmen, setSalesmen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [paymentType, setPaymentType] = useState("Debit");
  const [formData, setFormData] = useState({
    invoice_date: "",
    rec_no: "",
    account_name: "",
    payment_type: "Debit",
    payment_mode: "",
    amount: "",
    remark: "",
  });

  // Fetch all data
  useEffect(() => {
    fetchRecords();
    fetchAccounts();
    fetchPaymentModes();
  }, []);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${API_BASE}/payments_receipts.php?action=get`,
      );
      if (response.data.status === "success") {
        setRecords(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch records");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/accounts.php?action=get`);
      if (response.data.status === "success") {
        setAccounts(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching accounts: " + err.message);
    }
  };

  const fetchPaymentModes = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/payment_modes.php?action=get`,
      );
      if (response.data.status === "success") {
        setPaymentModes(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching payment modes: " + err.message);
    }
  };

  const generateRecNo = () => {
    const nextNumber = records.length + 1;
    return `PHAR-${String(nextNumber).padStart(3, "0")}`;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePaymentTypeChange = (type) => {
    setPaymentType(type);
    setFormData((prev) => ({ ...prev, payment_type: type }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.invoice_date ||
      !formData.rec_no ||
      !formData.account_name ||
      !formData.amount
    ) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/payments_receipts.php?action=update&id=${editingId}`
        : `${API_BASE}/payments_receipts.php?action=create`;

      await axios.post(url, formData);

      fetchRecords();
      resetForm();
      setError("");
      alert(
        `Payment/Receipt ${editingId ? "updated" : "created"} successfully!`,
      );
    } catch (err) {
      setError("Error saving record: " + err.message);
    }
  };

  const handleEdit = (record) => {
    setFormData({
      invoice_date: record.invoice_date,
      rec_no: record.rec_no,
      account_name: record.account_name || "",
      payment_type: record.payment_type || "Debit",
      payment_mode: record.payment_mode || "",
      amount: record.amount || "",
      remark: record.remark || "",
      sales_man: record.sales_man || "",
    });
    setPaymentType(record.payment_type || "Debit");
    setEditingId(record.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    try {
      await axios.delete(`${API_BASE}/payments_receipts.php?action=delete`, {
        data: { id },
      });
      fetchRecords();
      setError("");
    } catch (err) {
      setError("Error deleting record: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      rec_no: "",
      invoice_date: "",
      account_name: "",
      payment_type: "Debit",
      payment_mode: "",
      amount: "",
      remark: "",
    });
    setPaymentType("Debit");
    setEditingId(null);
    setShowForm(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (records.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = [
      "Sl.no",
      "Invoice Date",
      "Rec no",
      "Account name",
      "Payment type",
      "Payment Mode",
      "Amount",
      "Remark",
    ];
    const rows = records.map((record, index) => [
      index + 1,
      record.invoice_date,
      record.rec_no,
      record.account_name || "",
      record.payment_type || "",
      record.payment_mode || "",
      record.amount || "",
      record.remark || "",
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payments_receipts.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (records.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = [
      "Sl.no",
      "Invoice Date",
      "Rec no",
      "Account name",
      "Payment type",
      "Payment Mode",
      "Amount",
      "Remark",
    ];
    let text = columns.join("\t") + "\n";
    records.forEach((record, index) => {
      text += `${index + 1}\t${record.invoice_date}\t${record.rec_no}\t${record.account_name || ""}\t${record.payment_type || ""}\t${record.payment_mode || ""}\t${record.amount || ""}\t${record.remark || ""}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (records.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = [
      "Sl.no",
      "Invoice Date",

      "Rec no",

      "Account name",
      "Payment type",
      "Payment Mode",
      "Amount",
      "Remark",
    ];
    let html =
      "<h2>Payments And Receipts Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";

    records.forEach((record, index) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${index + 1}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.invoice_date}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.rec_no}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.account_name || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.payment_type || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.payment_mode || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.amount || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${record.remark || ""}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredRecords = records.filter(
    (record) =>
      (record.rec_no || "").toLowerCase().includes(search.toLowerCase()) ||
      (record.account_name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (record.remark || "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Payments And Reciepts</h1>
          <p className="text-slate-400">Manage all payments and receipts</p>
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
              setFormData((prev) => ({
                ...prev,
                rec_no: generateRecNo(),
              }));
              setShowForm(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
          >
            + Add Payment
          </button>
        </div>

        {/* Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">
              {editingId ? "Edit Payment/Receipt" : "Add New Payment/Receipt"}
            </h2>

            <form onSubmit={handleSubmit}>
              {/* First Row - Invoice Date, Rec No, Account Name, Payment Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Invoice Date */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Invoice Date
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

                {/* Rec No */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Rec no
                  </label>
                  <input
                    type="text"
                    name="rec_no"
                    value={formData.rec_no}
                    readOnly
                    onChange={handleInputChange}
                    placeholder="Rec no"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Account Name */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Account name
                  </label>
                  <select
                    name="account_name"
                    value={formData.account_name}
                    onChange={handleInputChange}
                    className="w-full bg-[#0a0f14] text-white border border-[#2d3e5f] rounded-lg px-4 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ colorScheme: "dark" }}
                    required
                  >
                    <option value="" className="bg-[#0a0f14] text-white">
                      --Account name--
                    </option>

                    {accounts.map((account) => (
                      <option
                        key={account.id}
                        value={account.id}
                        className="bg-[#0a0f14] text-white"
                      >
                        {account.account_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Type - Debit/Credit Toggle */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Payment type
                  </label>
                  <div className="flex gap-2 bg-[#0a0f14] border border-[#2d3e5f] rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => handlePaymentTypeChange("Debit")}
                      className={`flex-1 py-1 px-3 rounded font-medium transition ${
                        paymentType === "Debit"
                          ? "bg-green-600 text-white"
                          : "bg-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      Debit
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePaymentTypeChange("Credit")}
                      className={`flex-1 py-1 px-3 rounded font-medium transition ${
                        paymentType === "Credit"
                          ? "bg-green-600 text-white"
                          : "bg-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      Credit
                    </button>
                  </div>
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Payment Mode
                </label>
                <select
                  name="payment_mode"
                  value={formData.payment_mode}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">--Payment Mode--</option>
                  {paymentModes.map((mode) => (
                    <option key={mode.id} value={mode.name}>
                      {mode.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Amount
                  </label>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    placeholder="Amount"
                    step="0.01"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Remark */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Remark
                  </label>
                  <input
                    type="text"
                    name="remark"
                    value={formData.remark}
                    onChange={handleInputChange}
                    placeholder="Remark"
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Sales Man */}
                {/* <div>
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
                </div> */}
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

        {/* Records List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading records...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">
              Showing 1 to 0 of 1 entries
            </p>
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
                      invoice_date
                    </th>

                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Rec no
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Account name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Payment type
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Payment Mode
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Amount
                    </th>

                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Remark
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record, index) => (
                    <tr
                      key={record.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-white font-medium">
                        {record.invoice_date || "-"}
                      </td>
                      <td className="px-4 py-3 text-white font-medium">
                        {record.rec_no}
                      </td>
                      <td className="px-4 py-3">
                        {record.account_name || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {record.payment_type || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {record.payment_mode || "-"}
                      </td>
                      <td className="px-4 py-3">{record.amount || "-"}</td>
                      <td className="px-4 py-3">
                        <a
                          href="#"
                          className="text-blue-400 hover:text-blue-300 font-medium"
                        >
                          {record.remark || "-"}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(record)}
                          className="text-blue-400 hover:text-blue-300 font-medium transition mr-3"
                          title="Edit"
                        >
                          <FaEdit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(record.id)}
                          className="text-red-400 hover:text-red-300 font-medium transition"
                          title="Delete"
                        >
                          <FaTrash size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] text-xs text-slate-400">
              Showing {filteredRecords.length} to {filteredRecords.length} of{" "}
              {records.length} entries
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
