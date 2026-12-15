import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";


const API_CATEGORY = `${API_BASE}/CaseDetails.php?table=issue_category`;
const API_DETAIL = `${API_BASE}/CaseDetails.php?table=issue_category_detail`;

export default function IssueCategoryDetail() {
  const [categories, setCategories] = useState([]);
  const [details, setDetails] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    issue_category_id: "",
    status: 1,
  });

  /* ================= LOAD DATA ================= */
  useEffect(() => {
    fetchCategories();
    fetchDetails();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await axios.get(API_CATEGORY);
      setCategories(res.data || []);
    } catch {
      setCategories([]);
    }
  };

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(API_DETAIL);
      setDetails(res.data || []);
      setError("");
    } catch (err) {
      setError("Error fetching data");
      setDetails([]);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FORM ================= */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm({ name: "", issue_category_id: "", status: 1 });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.issue_category_id) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const method = editingId ? "PUT" : "POST";

      const body = editingId
        ? `id=${editingId}&name=${form.name}&issue_category_id=${form.issue_category_id}&status=${form.status}`
        : new URLSearchParams({
            name: form.name,
            issue_category_id: form.issue_category_id,
            status: form.status,
          });

      await fetch(API_DETAIL, {
        method,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });

      fetchDetails();
      resetForm();
      alert(`Detail ${editingId ? "updated" : "added"} successfully!`);
    } catch (err) {
      setError("Error saving data");
    }
  };

  /* ================= EDIT ================= */
  const handleEdit = (row) => {
    setForm({
      name: row.name,
      issue_category_id: row.issue_category_id,
      status: row.status,
    });
    setEditingId(row.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    try {
      await fetch(API_DETAIL, {
        method: "DELETE",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `id=${id}`,
      });
      fetchDetails();
    } catch {
      setError("Error deleting record");
    }
  };

  /* ================= HELPERS ================= */
  const getCategoryName = (id) => {
    const cat = categories.find((c) => c.id == id);
    return cat ? cat.name : "-";
  };

  /* ================= UI ================= */
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6 w-full">
      <div className="w-full">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">
            Issue Category Detail
          </h1>
          <p className="text-slate-400">
            Manage issue category details
          </p>
        </div>

        {/* Error */}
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
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg"
          >
            + Add Detail
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <h2 className="text-2xl font-bold mb-6">
              {editingId ? "Edit Detail" : "Add New Detail"}
            </h2>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <div>
                <label className="block mb-2">Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2"
                  required
                />
              </div>

              <div>
                <label className="block mb-2">Issue Category</label>
                <select
                  name="issue_category_id"
                  value={form.issue_category_id}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2"
                  required
                >
                  <option value="">Select</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2">Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2"
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>

              <div className="md:col-span-3 flex gap-4 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg"
                >
                  {editingId ? "Update Detail" : "Add Detail"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-slate-700 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">
            Loading details...
          </div>
        ) : details.length === 0 ? (
          <div className="text-center py-12 bg-[#0f1419] border border-[#2d3e5f] rounded-lg">
            No records found
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-[#0a0f14]">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {details.map((row, index) => (
                  <tr
                    key={row.id}
                    className={`border-b border-[#2d3e5f] ${
                      index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                    }`}
                  >
                    <td className="px-4 py-3">{row.name}</td>
                    <td className="px-4 py-3">
                      {getCategoryName(row.issue_category_id)}
                    </td>
                    <td className="px-4 py-3">
                      {row.status == 1 ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleEdit(row)}
                          className="px-3 py-1 bg-blue-600 rounded text-xs"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="px-3 py-1 bg-red-600 rounded text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}