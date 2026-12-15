import React, { useState } from "react";
import {
  FaBuilding,
  FaPhone,
  FaMapMarkerAlt,
  FaUser,
  FaPercentage,
  FaSearch,
  FaPlus,
  FaPencilAlt,
  FaTrash,
  FaCheckCircle,
  FaTimes,
} from "react-icons/fa";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([
    {
      id: 1,
      company_name: "Alpha Pharma Ltd",
      contact_person: "John Smith",
      mobile: "9876543210",
      gst_no: "27AABCT1234H1Z0",
      gst_type: "Registered",
      address: "123 Medical Lane, Mumbai",
      city: "Mumbai",
      state: "Maharashtra",
      bank_name: "HDFC Bank",
      acc_number: "1234567890",
      ifsc_code: "HDFC0001234",
      status: "Active",
    },
    {
      id: 2,
      company_name: "Beta Pharmaceuticals",
      contact_person: "Sarah Johnson",
      mobile: "9876543211",
      gst_no: "27BBBCT5678H2Z0",
      gst_type: "Registered",
      address: "456 Health Road, Delhi",
      city: "Delhi",
      state: "Delhi",
      bank_name: "ICICI Bank",
      acc_number: "9876543210",
      ifsc_code: "ICIC0000001",
      status: "Active",
    },
    {
      id: 3,
      company_name: "Gamma Medical Supplies",
      contact_person: "Mike Chen",
      mobile: "9876543212",
      gst_no: "Unregistered",
      gst_type: "Unregistered",
      address: "789 Care Street, Bangalore",
      city: "Bangalore",
      state: "Karnataka",
      bank_name: "Axis Bank",
      acc_number: "5555555555",
      ifsc_code: "UTIB0000123",
      status: "Inactive",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    company_name: "",
    contact_person: "",
    mobile: "",
    gst_no: "",
    gst_type: "Registered",
    address: "",
    city: "",
    state: "",
    bank_name: "",
    acc_number: "",
    ifsc_code: "",
    status: "Active",
  });

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.contact_person.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.mobile.includes(searchTerm)
  );

  const handleAdd = () => {
    setEditId(null);
    setForm({
      company_name: "",
      contact_person: "",
      mobile: "",
      gst_no: "",
      gst_type: "Registered",
      address: "",
      city: "",
      state: "",
      bank_name: "",
      acc_number: "",
      ifsc_code: "",
      status: "Active",
    });
    setShowForm(true);
  };

  const handleEdit = (supplier) => {
    setEditId(supplier.id);
    setForm(supplier);
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editId) {
      setSuppliers(suppliers.map((s) => (s.id === editId ? { ...form, id: editId } : s)));
    } else {
      setSuppliers([...suppliers, { ...form, id: Date.now() }]);
    }
    setShowForm(false);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this supplier?")) {
      setSuppliers(suppliers.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-6 text-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Suppliers Management
        </h1>
        <p className="text-slate-400 mt-2">Manage your pharmaceutical suppliers and vendors</p>
      </div>

      {/* Top Section */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 justify-between items-start md:items-center">
        {/* Search */}
        <div className="flex-1 flex items-center gap-3 bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3">
          <FaSearch className="text-blue-400" />
          <input
            type="text"
            placeholder="Search by company, contact, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent outline-none text-white"
          />
        </div>

        {/* Add Button */}
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-3 rounded-lg font-medium transition-all whitespace-nowrap"
        >
          <FaPlus /> Add Supplier
        </button>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {filteredSuppliers.map((supplier) => (
          <div
            key={supplier.id}
            className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl p-6 hover:border-blue-500/50 transition-all group"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-white mb-1">{supplier.company_name}</h3>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <FaUser size={12} /> {supplier.contact_person}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  supplier.status === "Active"
                    ? "bg-green-500/20 text-green-300"
                    : "bg-red-500/20 text-red-300"
                }`}
              >
                {supplier.status}
              </span>
            </div>

            {/* Contact Info */}
            <div className="space-y-2 mb-4 pb-4 border-b border-slate-700">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <FaPhone className="text-blue-400 flex-shrink-0" />
                <span className="font-mono">{supplier.mobile}</span>
              </div>
              <div className="flex items-start gap-2 text-sm text-slate-300">
                <FaMapMarkerAlt className="text-blue-400 flex-shrink-0 mt-0.5" />
                <span>{supplier.address}, {supplier.city}</span>
              </div>
            </div>

            {/* GST Info */}
            <div className="space-y-2 mb-4 pb-4 border-b border-slate-700">
              <p className="text-xs text-slate-400">GST Details</p>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Type:</span>
                <span className="text-sm font-medium text-cyan-400">{supplier.gst_type}</span>
              </div>
              {supplier.gst_type === "Registered" && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">GST No:</span>
                  <span className="text-xs font-mono text-slate-300">{supplier.gst_no}</span>
                </div>
              )}
            </div>

            {/* Bank Details */}
            <div className="space-y-2 mb-4 pb-4 border-b border-slate-700">
              <p className="text-xs text-slate-400">Bank Details</p>
              <div className="text-xs space-y-1">
                <p className="flex justify-between">
                  <span className="text-slate-400">Bank:</span>
                  <span className="text-slate-300">{supplier.bank_name}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Account:</span>
                  <span className="font-mono text-slate-300">{supplier.acc_number}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">IFSC:</span>
                  <span className="font-mono text-cyan-400">{supplier.ifsc_code}</span>
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(supplier)}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 py-2 rounded-lg transition-all"
              >
                <FaPencilAlt size={14} /> Edit
              </button>
              <button
                onClick={() => handleDelete(supplier.id)}
                className="flex-1 flex items-center justify-center gap-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 py-2 rounded-lg transition-all"
              >
                <FaTrash size={14} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">
                {editId ? "Edit Supplier" : "Add New Supplier"}
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-white text-xl"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Company Name */}
                <input
                  type="text"
                  placeholder="Company Name *"
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  required
                />

                {/* Contact Person */}
                <input
                  type="text"
                  placeholder="Contact Person *"
                  value={form.contact_person}
                  onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  required
                />

                {/* Mobile */}
                <input
                  type="tel"
                  placeholder="Mobile Number *"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  required
                />

                {/* GST Type */}
                <select
                  value={form.gst_type}
                  onChange={(e) => setForm({ ...form, gst_type: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                >
                  <option value="Registered">Registered</option>
                  <option value="Unregistered">Unregistered</option>
                </select>

                {/* GST Number */}
                {form.gst_type === "Registered" && (
                  <input
                    type="text"
                    placeholder="GST Number"
                    value={form.gst_no}
                    onChange={(e) => setForm({ ...form, gst_no: e.target.value })}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  />
                )}
              </div>

              {/* Address */}
              <input
                type="text"
                placeholder="Address *"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                required
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* City */}
                <input
                  type="text"
                  placeholder="City *"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  required
                />

                {/* State */}
                <input
                  type="text"
                  placeholder="State *"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  required
                />
              </div>

              {/* Bank Details */}
              <div className="border-t border-slate-700 pt-4 mt-4">
                <h4 className="font-semibold mb-3 text-slate-300">Bank Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={form.bank_name}
                    onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Account Number"
                    value={form.acc_number}
                    onChange={(e) => setForm({ ...form, acc_number: e.target.value })}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="IFSC Code"
                    value={form.ifsc_code}
                    onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="text-sm text-slate-400 mb-2 block">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                >
                  <FaCheckCircle /> {editId ? "Update" : "Add"} Supplier
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg font-medium transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
