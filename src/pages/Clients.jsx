import React, { useState } from "react";
import {
  FaPhone,
  FaMapMarkerAlt,
  FaPlus,
  FaTrash,
  FaEdit,
  FaFileInvoiceDollar,
  FaUsers,
} from "react-icons/fa";

export default function Clients() {
  // Demo data
  const [clients, setClients] = useState([
    {
      id: 1,
      company_name: "Apollo Pharmacy Chain",
      contact_person: "Rajesh Kumar",
      email: "rajesh@apollopharm.com",
      mobile: "9876543210",
      address: "123 Health Plaza, Mumbai",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400001",
      gst_no: "27AABCT1234H1Z0",
      credit_limit: 500000,
      credit_period: 30,
      login_username: "apollo_user",
      login_role: "Admin",
      access_status: "Active",
      status: "Active",
    },
    {
      id: 2,
      company_name: "Medlife Stores Ltd",
      contact_person: "Priya Singh",
      email: "priya@medlife.com",
      mobile: "9876543211",
      address: "456 Care Lane, Delhi",
      city: "Delhi",
      state: "Delhi",
      pincode: "110001",
      gst_no: "27BBBCT5678H2Z0",
      credit_limit: 750000,
      credit_period: 45,
      login_username: "medlife_user",
      login_role: "User",
      access_status: "Active",
      status: "Active",
    },
    {
      id: 3,
      company_name: "CVS Health Network",
      contact_person: "Michael Brown",
      email: "michael@cvs.com",
      mobile: "9876543212",
      address: "789 Medical Road, Bangalore",
      city: "Bangalore",
      state: "Karnataka",
      pincode: "560001",
      gst_no: "27CCCCT9012H3Z0",
      credit_limit: 1000000,
      credit_period: 60,
      login_username: "cvs_user",
      login_role: "User",
      access_status: "Inactive",
      status: "Inactive",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    company_name: "",
    contact_person: "",
    email: "",
    mobile: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    gst_no: "",
    credit_limit: 0,
    credit_period: 0,
    login_username: "",
    login_role: "User",
    access_status: "Active",
    status: "Active",
  });

  const filteredClients = clients.filter(
    (client) =>
      client.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.contact_person.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm({
      company_name: "",
      contact_person: "",
      email: "",
      mobile: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      gst_no: "",
      credit_limit: 0,
      credit_period: 0,
      login_username: "",
      login_role: "User",
      access_status: "Active",
      status: "Active",
    });
    setEditId(null);
  };

  const handleEditClick = (client) => {
    setEditId(client.id);
    setForm(client);
    setShowModal(true);
  };

  const handleDeleteClick = (id) => {
    if (window.confirm("Delete this client?")) {
      setClients(clients.filter((c) => c.id !== id));
    }
  };

  const handleSubmit = () => {
    if (!form.company_name || !form.contact_person || !form.email) {
      alert("Please fill all required fields");
      return;
    }

    if (editId) {
      setClients(
        clients.map((c) => (c.id === editId ? { ...form, id: editId } : c))
      );
    } else {
      setClients([...clients, { ...form, id: Date.now() }]);
    }

    setShowModal(false);
    resetForm();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 mb-2">
            Clients
          </h1>
          <p className="text-gray-400">Manage and track all your clients</p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search clients by company, contact, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-6 py-3 bg-[#1a2332] border border-[#2d3e5f] rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
          />
        </div>

        {/* Add Client Button */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={() => {
              setShowModal(true);
              setEditId(null);
              resetForm();
            }}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg font-semibold transition transform hover:scale-105 flex items-center gap-2"
          >
            <FaPlus size={18} /> Add New Client
          </button>
        </div>

        {/* Clients Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClients.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <FaUsers size={48} className="mx-auto text-gray-500 mb-4" />
              <p className="text-gray-400 text-lg">No clients found</p>
            </div>
          ) : (
            filteredClients.map((client) => (
              <div
                key={client.id}
                className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-xl p-6 hover:border-blue-500 transition group"
              >
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {client.company_name}
                    </h3>
                    <p className="text-sm text-gray-400">{client.email}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      client.status === "Active"
                        ? "bg-green-900 text-green-300"
                        : "bg-red-900 text-red-300"
                    }`}
                  >
                    {client.status}
                  </span>
                </div>

                {/* Contact Info */}
                <div className="border-t border-[#2d3e5f] pt-4 mb-4 space-y-2">
                  <div className="flex items-center gap-2 text-gray-300">
                    <FaPhone size={14} className="text-blue-400" />
                    <span>
                      {client.contact_person}: {client.mobile}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <FaMapMarkerAlt size={14} className="text-blue-400" />
                    <span>
                      {client.city}, {client.state}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <FaFileInvoiceDollar size={14} className="text-blue-400" />
                    <span>GST: {client.gst_no}</span>
                  </div>
                </div>

                {/* Credit Info */}
                <div className="border-t border-[#2d3e5f] pt-4 mb-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Credit Limit:</span>
                    <span className="text-white font-semibold">
                      ₹{client.credit_limit?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Credit Period:</span>
                    <span className="text-white font-semibold">
                      {client.credit_period} days
                    </span>
                  </div>
                </div>

                {/* Login Credentials */}
                <div className="border-t border-[#2d3e5f] pt-4 mb-4 space-y-2">
                  <div className="text-sm">
                    <span className="text-gray-400">Username:</span>
                    <p className="text-white font-semibold">
                      {client.login_username}
                    </p>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-400">Role:</span>
                    <p className="text-white font-semibold">
                      {client.login_role}
                    </p>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-400">Access:</span>
                    <span
                      className={`ml-2 px-2 py-1 rounded text-xs font-semibold ${
                        client.access_status === "Active"
                          ? "bg-green-900 text-green-300"
                          : "bg-red-900 text-red-300"
                      }`}
                    >
                      {client.access_status}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-[#2d3e5f]">
                  <button
                    onClick={() => handleEditClick(client)}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <FaEdit size={16} /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteClick(client.id)}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <FaTrash size={16} /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-white mb-6">
              {editId ? "Edit Client" : "Add New Client"}
            </h2>

            <div className="space-y-4">
              {/* Basic Info Section */}
              <div>
                <h3 className="text-sm font-semibold text-blue-400 mb-3">
                  Basic Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="company_name"
                    placeholder="Company Name *"
                    value={form.company_name}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    name="contact_person"
                    placeholder="Contact Person *"
                    value={form.contact_person}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="email"
                    name="email"
                    placeholder="Email *"
                    value={form.email}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="tel"
                    name="mobile"
                    placeholder="Mobile *"
                    value={form.mobile}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Address Section */}
              <div>
                <h3 className="text-sm font-semibold text-blue-400 mb-3">
                  Address
                </h3>
                <input
                  type="text"
                  name="address"
                  placeholder="Address"
                  value={form.address}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 mb-3"
                />
                <div className="grid grid-cols-3 gap-4">
                  <input
                    type="text"
                    name="city"
                    placeholder="City"
                    value={form.city}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    name="state"
                    placeholder="State"
                    value={form.state}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    name="pincode"
                    placeholder="Pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* GST Info */}
              <div>
                <h3 className="text-sm font-semibold text-blue-400 mb-3">
                  GST Information
                </h3>
                <input
                  type="text"
                  name="gst_no"
                  placeholder="GST Number"
                  value={form.gst_no}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Credit Info */}
              <div>
                <h3 className="text-sm font-semibold text-blue-400 mb-3">
                  Credit Management
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    name="credit_limit"
                    placeholder="Credit Limit"
                    value={form.credit_limit}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="number"
                    name="credit_period"
                    placeholder="Credit Period (days)"
                    value={form.credit_period}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Login Credentials */}
              <div>
                <h3 className="text-sm font-semibold text-blue-400 mb-3">
                  Login Credentials
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="login_username"
                    placeholder="Username"
                    value={form.login_username}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                  <select
                    name="login_role"
                    value={form.login_role}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select Role</option>
                    <option value="Admin">Admin</option>
                    <option value="User">User</option>
                  </select>
                  <select
                    name="access_status"
                    value={form.access_status}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="px-4 py-2 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Modal Buttons */}
            <div className="flex gap-4 mt-8 pt-6 border-t border-[#2d3e5f]">
              <button
                onClick={handleSubmit}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg font-semibold transition"
              >
                {editId ? "Update Client" : "Add Client"}
              </button>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
