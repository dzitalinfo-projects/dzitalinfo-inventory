import React, { useState, useEffect } from "react";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

// ✅ DYNAMIC THEME PALETTE
const getThemePalette = (isLight) => ({
  pageBg: isLight
    ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
    : "linear-gradient(to bottom, #0a0f14, #0f1419, #1a1f2e)",
  headerText: isLight ? "text-slate-900" : "text-white",
  headerSubText: isLight ? "text-slate-500" : "text-slate-400",
  errorBg: isLight
    ? "bg-red-100 border-red-400 text-red-700"
    : "bg-red-500/20 border-red-500 text-red-300",
  formBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(to bottom, #1a2332, #0f1419)",
  formBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
  formTitle: isLight ? "text-slate-900" : "text-white",
  labelClass: isLight
    ? "block text-sm font-medium mb-2 text-slate-700"
    : "block text-sm font-medium mb-2 text-slate-300",
  inputBg: isLight
    ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-sky-400"
    : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500 focus:ring-blue-500",
  cardBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(to bottom, #1a2332, #0f1419)",
  cardBorder: isLight
    ? "border-slate-200 hover:border-sky-400/60"
    : "border-[#2d3e5f] hover:border-blue-500/50",
  cardTitle: isLight ? "text-slate-900" : "text-white",
  cardText: isLight ? "text-slate-600" : "text-slate-300",
  cardStrong: isLight ? "text-slate-800" : "text-slate-200",
  emptyBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(to bottom, #1a2332, #0f1419)",
  emptyBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
  emptyText: isLight ? "text-slate-400" : "text-slate-400",
  textMuted: isLight ? "text-slate-400" : "text-slate-400",
  cancelBtnBg: isLight
    ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
    : "bg-slate-700 hover:bg-slate-600 text-white",
  // badges
  inventoryBadge: isLight
    ? "bg-purple-100 text-purple-700"
    : "bg-purple-500/20 text-purple-400",
  pharmacyBadge: isLight
    ? "bg-blue-100 text-blue-700"
    : "bg-blue-500/20 text-blue-400",
  activeBadge: isLight
    ? "bg-green-100 text-green-700"
    : "bg-green-500/20 text-green-400",
  inactiveBadge: isLight
    ? "bg-red-100 text-red-600"
    : "bg-red-500/20 text-red-400",
});

export default function Company() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const p = getThemePalette(isLight);

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    company_name: "",
    proprietor_name: "",
    proprietor_mobile: "",
    gstin_number: "",
    gstin_type: "",
    aadhar_number: "",
    adress: "",
    city: "",
    state: "",
    country: "",
    bank: "",
    account_number: "",
    ifsc_code: "",
    upi_number: "",
    date_of_purchase: "",
    date_of_renewal: "",
    date_of_expire: "",
    drug_license: "",
    food_license: "",
    company_code: "",
    academic_start: "",
    academic_end: "",
    status: "",
    terms_and_conditions: "",
    is_it_inventory_pharmacy: 0,
  });

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/company.php?action=list`);
      const result = await response.json();
      if (result.status === "success") {
        setCompanies(result.data);
        setError("");
      } else {
        setError("Failed to fetch companies");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const method = editingId ? "PUT" : "POST";
      const data = editingId ? { ...formData, id: editingId } : formData;
      const response = await fetch(`${API_BASE}/company.php`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (result.status === "success") {
        fetchCompanies();
        resetForm();
        setError("");
        window.dispatchEvent(new Event("companyTypeChanged"));
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Error saving company: " + err.message);
    }
  };

  const handleEdit = (company) => {
    setFormData(company);
    setEditingId(company.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this company?"))
      return;
    try {
      const response = await fetch(`${API_BASE}/company.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (result.status === "success") {
        fetchCompanies();
        setError("");
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Error deleting company: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      company_name: "",
      proprietor_name: "",
      proprietor_mobile: "",
      gstin_number: "",
      gstin_type: "",
      aadhar_number: "",
      adress: "",
      city: "",
      state: "",
      country: "",
      bank: "",
      account_number: "",
      ifsc_code: "",
      upi_number: "",
      date_of_purchase: "",
      date_of_renewal: "",
      date_of_expire: "",
      drug_license: "",
      food_license: "",
      company_code: "",
      academic_start: "",
      academic_end: "",
      status: "",
      terms_and_conditions: "",
      is_it_inventory_pharmacy: 0,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const inputClass = `w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 transition ${p.inputBg}`;

  return (
    <div
      className="min-h-screen p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className={`text-4xl font-bold mb-2 ${p.headerText}`}>
            Company Management
          </h1>
          <p className={p.headerSubText}>
            Manage all company information and details
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className={`mb-4 p-4 border rounded-lg ${p.errorBg}`}>
            {error}
          </div>
        )}

        {/* Add Button */}
        {!showForm && (
          <div className="mb-6">
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
            >
              + Add Company
            </button>
          </div>
        )}

        {/* Form Section */}
        {showForm && (
          <div
            className="mb-8 p-6 rounded-lg border"
            style={{ background: p.formBg, border: p.formBorder }}
          >
            <h2 className={`text-2xl font-bold mb-6 ${p.formTitle}`}>
              {editingId ? "Edit Company" : "Add New Company"}
            </h2>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <label className={p.labelClass}>Company Name</label>
                <input
                  type="text"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleInputChange}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className={p.labelClass}>Proprietor Name</label>
                <input
                  type="text"
                  name="proprietor_name"
                  value={formData.proprietor_name}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Proprietor Mobile</label>
                <input
                  type="tel"
                  name="proprietor_mobile"
                  value={formData.proprietor_mobile}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>GSTIN Number</label>
                <input
                  type="text"
                  name="gstin_number"
                  value={formData.gstin_number}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>GSTIN Type</label>
                <input
                  type="text"
                  name="gstin_type"
                  value={formData.gstin_type}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Aadhar Number</label>
                <input
                  type="text"
                  name="aadhar_number"
                  value={formData.aadhar_number}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={p.labelClass}>Address</label>
                <textarea
                  name="adress"
                  value={formData.adress}
                  onChange={handleInputChange}
                  rows="2"
                  className={inputClass}
                  style={{ resize: "none" }}
                />
              </div>
              <div>
                <label className={p.labelClass}>City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Country</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Bank</label>
                <input
                  type="text"
                  name="bank"
                  value={formData.bank}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Account Number</label>
                <input
                  type="text"
                  name="account_number"
                  value={formData.account_number}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>IFSC Code</label>
                <input
                  type="text"
                  name="ifsc_code"
                  value={formData.ifsc_code}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>UPI Number</label>
                <input
                  type="text"
                  name="upi_number"
                  value={formData.upi_number}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Date of Purchase</label>
                <input
                  type="date"
                  name="date_of_purchase"
                  value={formData.date_of_purchase}
                  onChange={handleInputChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Date of Renewal</label>
                <input
                  type="date"
                  name="date_of_renewal"
                  value={formData.date_of_renewal}
                  onChange={handleInputChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Date of Expire</label>
                <input
                  type="date"
                  name="date_of_expire"
                  value={formData.date_of_expire}
                  onChange={handleInputChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Drug License</label>
                <input
                  type="text"
                  name="drug_license"
                  value={formData.drug_license}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Food License</label>
                <input
                  type="text"
                  name="food_license"
                  value={formData.food_license}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Company Code</label>
                <input
                  type="text"
                  name="company_code"
                  value={formData.company_code}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Academic Start</label>
                <input
                  type="date"
                  name="academic_start"
                  value={formData.academic_start}
                  onChange={handleInputChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Academic End</label>
                <input
                  type="date"
                  name="academic_end"
                  value={formData.academic_end}
                  onChange={handleInputChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className={inputClass}
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className={p.labelClass}>Type</label>
                <select
                  name="is_it_inventory_pharmacy"
                  value={formData.is_it_inventory_pharmacy}
                  onChange={handleInputChange}
                  className={inputClass}
                >
                  <option value={0}>Pharmacy</option>
                  <option value={1}>Inventory</option>
                </select>
              </div>
              <div className="md:col-span-2 lg:col-span-3">
                <label className={p.labelClass}>Terms and Conditions</label>
                <textarea
                  name="terms_and_conditions"
                  value={formData.terms_and_conditions}
                  onChange={handleInputChange}
                  rows="3"
                  className={inputClass}
                  style={{ resize: "none" }}
                />
              </div>
              <div className="md:col-span-2 lg:col-span-3 flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                >
                  {editingId ? "Update Company" : "Add Company"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className={`px-6 py-2 rounded-lg font-medium transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Companies List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className={`mt-4 ${p.textMuted}`}>Loading companies...</p>
          </div>
        ) : companies.length === 0 ? (
          <div
            className="text-center py-12 rounded-lg"
            style={{ background: p.emptyBg, border: p.emptyBorder }}
          >
            <p className={`text-lg ${p.emptyText}`}>No companies found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companies.map((company) => (
              <div
                key={company.id}
                className={`p-6 rounded-lg border transition-colors duration-300 ${p.cardBorder}`}
                style={{ background: p.cardBg }}
              >
                <h3 className={`text-xl font-bold mb-4 ${p.cardTitle}`}>
                  {company.company_name}
                </h3>

                <div className={`space-y-2 text-sm mb-4 ${p.cardText}`}>
                  <p>
                    <strong className={p.cardStrong}>Proprietor:</strong>{" "}
                    {company.proprietor_name}
                  </p>
                  <p>
                    <strong className={p.cardStrong}>Mobile:</strong>{" "}
                    {company.proprietor_mobile}
                  </p>
                  <p>
                    <strong className={p.cardStrong}>GSTIN:</strong>{" "}
                    {company.gstin_number}
                  </p>
                  <p>
                    <strong className={p.cardStrong}>Address:</strong>{" "}
                    {company.adress}
                  </p>
                  <p>
                    <strong className={p.cardStrong}>City:</strong>{" "}
                    {company.city}, {company.state}
                  </p>
                  <p>
                    <strong className={p.cardStrong}>Type:</strong>{" "}
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${parseInt(company.is_it_inventory_pharmacy) === 1 ? p.inventoryBadge : p.pharmacyBadge}`}
                    >
                      {parseInt(company.is_it_inventory_pharmacy) === 1
                        ? "Inventory"
                        : "Pharmacy"}
                    </span>
                  </p>
                  <p>
                    <strong className={p.cardStrong}>Status:</strong>{" "}
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${company.status === "Active" ? p.activeBadge : p.inactiveBadge}`}
                    >
                      {company.status}
                    </span>
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(company)}
                    className="flex-1 px-3 py-2 bg-blue-600 rounded-lg text-white text-sm font-medium hover:bg-blue-700 transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(company.id)}
                    className="flex-1 px-3 py-2 bg-red-600 rounded-lg text-white text-sm font-medium hover:bg-red-700 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
