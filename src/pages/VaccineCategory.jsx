import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";


const VACCINE_CATEGORY_API = `${API_BASE}/CaseDetails.php?table=vaccine_category`;

export default function VaccineCategory() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", status: 1 });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await axios.get(VACCINE_CATEGORY_API);
      setCategories(res.data || []);
      setError("");
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || form.status === "") {
      alert("Please fill all required fields");
      return;
    }
    try {
      const method = editingId ? "PUT" : "POST";
      const body = editingId
        ? `id=${editingId}&name=${form.name}&status=${form.status}`
        : new URLSearchParams({ name: form.name, status: form.status });
      await fetch(VACCINE_CATEGORY_API, {
        method,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      fetchCategories();
      resetForm();
      setError("");
      alert(`Vaccine Category ${editingId ? "updated" : "added"} successfully!`);
    } catch (err) {
      setError("Error saving vaccine category: " + err.message);
    }
  };

  const handleEdit = (item) => {
    setForm({ name: item.name, status: item.status });
    setEditingId(item.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this vaccine category?")) return;
    try {
      await fetch(VACCINE_CATEGORY_API, {
        method: "DELETE",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `id=${id}`,
      });
      fetchCategories();
      setError("");
    } catch (err) {
      setError("Error deleting vaccine category: " + err.message);
    }
  };

  const resetForm = () => {
    setForm({ name: "", status: 1 });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6 w-full">
      <div className="w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Vaccine Category Master</h1>
          <p className="text-slate-400">Manage all vaccine categories</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
            {error}
          </div>
        )}

        {/* Add Category Button */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-green-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-green-500/50 transition"
          >
            + Add Vaccine Category
          </button>
        </div>

        {/* Category Form Section */}
        {showForm && (
          <div className="mb-8 p-6 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg w-full">
            <h2 className="text-2xl font-bold mb-6">{editingId ? "Edit Vaccine Category" : "Add New Vaccine Category"}</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                  required
                />
              </div>
              {/* Status */}
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleInputChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-green-500"
                  required
                >
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>
              {/* Buttons */}
              <div className="md:col-span-2 flex gap-4 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-green-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-green-500/50 transition"
                >
                  {editingId ? "Update Category" : "Add Category"}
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

        {/* Categories List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-green-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No vaccine categories found</p>
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-sm text-slate-300 min-w-[600px]">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-white">Status</th>
                    <th className="px-4 py-3 text-center font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((item, index) => (
                    <tr
                      key={item.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">{item.name}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${
                            item.status == 1 || item.status === "1"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {item.status == 1 || item.status === "1" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleEdit(item)}
                            className="px-3 py-1 bg-green-600 rounded text-white text-xs font-medium hover:bg-green-700 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="px-3 py-1 bg-red-600 rounded text-white text-xs font-medium hover:bg-red-700 transition"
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
            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] text-xs text-slate-400">
              Showing {categories.length} vaccine categor{categories.length !== 1 ? "ies" : "y"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}