import React, { useState, useEffect } from "react";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
} from "react-icons/fa";
import { API_BASE } from "../config";
const API = API_BASE;

const defaultForm = {
  header: "",
  name: "",
  status: "Active",
  interpretation: "",
};
const PAGE_SIZES = [10, 25, 50];

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/categories.php`);
      setCategories(await res.json());
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);
  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  const openAddModal = () => {
    setForm(defaultForm);
    setEditId(null);
    setShowModal(true);
  };
  const openEditModal = (cat) => {
    setForm({
      header: cat.header || "",
      name: cat.name,
      status: cat.status,
      interpretation: cat.interpretation || "",
    });
    setEditId(cat.id);
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setForm(defaultForm);
    setEditId(null);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return alert("Category name is required");
    setSubmitting(true);
    try {
      const method = editId ? "PUT" : "POST";
      const url = editId
        ? `${API}/categories.php?id=${editId}`
        : `${API}/categories.php`;
      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      closeModal();
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    await fetch(`${API}/categories.php?id=${id}`, { method: "DELETE" });
    fetchCategories();
  };

  const filtered = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.header || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.interpretation || "").toLowerCase().includes(search.toLowerCase()),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const goTo = (p) => setPage(Math.min(Math.max(1, p), totalPages));

  const pageNumbers = () => {
    const delta = 2,
      range = [];
    for (
      let i = Math.max(1, page - delta);
      i <= Math.min(totalPages, page + delta);
      i++
    )
      range.push(i);
    return range;
  };

  const inp =
    "w-full bg-[#0d1218] border border-slate-600 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition text-sm";

  return (
    <div className="p-3 sm:p-5 text-slate-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            Categories
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Manage lab test categories
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition w-full sm:w-auto shrink-0"
        >
          <FaPlus className="text-sm" /> Add Category
        </button>
      </div>

      {/* Search + Page size */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs" />
          <input
            className="w-full bg-[#1a2332] border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition text-sm"
            placeholder="Search by name, header or interpretation…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-slate-400 text-xs whitespace-nowrap">
            Rows:
          </span>
          <select
            className="bg-[#1a2332] border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 transition"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#1a2332] border border-slate-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-[#0d1218] text-slate-400 uppercase text-xs">
              <tr>
                <th className="px-3 py-3 text-left w-12">No</th>
                <th className="px-3 py-3 text-left hidden lg:table-cell">
                  Header
                </th>
                <th className="px-3 py-3 text-left">Category</th>
                <th className="px-3 py-3 text-left hidden lg:table-cell">
                  Interpretation
                </th>
                <th className="px-3 py-3 text-center w-20">Status</th>
                <th className="px-3 py-3 text-center w-24">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mb-2" />
                    <p className="text-sm mt-1">Loading…</p>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-12 text-slate-400 text-sm"
                  >
                    {search
                      ? `No results for "${search}"`
                      : `No categories yet. Click "Add Category" to start.`}
                  </td>
                </tr>
              ) : (
                paginated.map((cat, idx) => (
                  <tr
                    key={cat.id}
                    className="border-t border-slate-700/60 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-3 py-3 text-slate-500 text-xs font-mono">
                      {(page - 1) * pageSize + idx + 1}
                    </td>

                    {/* Header column */}
                    <td className="px-3 py-3 hidden lg:table-cell">
                      {cat.header ? (
                        <span className="bg-blue-900/40 text-blue-300 border border-blue-700/40 px-2 py-0.5 rounded text-xs font-semibold">
                          {cat.header}
                        </span>
                      ) : (
                        <span className="text-slate-600 text-xs">—</span>
                      )}
                    </td>

                    {/* Category name */}
                    <td className="px-3 py-3">
                      <div className="font-medium text-white">{cat.name}</div>
                      {/* Show header inline on small screens */}
                      {cat.header && (
                        <div className="lg:hidden text-blue-400 text-xs mt-0.5 font-semibold">
                          {cat.header}
                        </div>
                      )}
                      {/* Show interpretation inline on small screens */}
                      {cat.interpretation && (
                        <div className="lg:hidden text-slate-400 text-xs mt-0.5 line-clamp-1">
                          {cat.interpretation}
                        </div>
                      )}
                    </td>

                    {/* Interpretation */}
                    <td className="px-3 py-3 text-slate-400 text-xs max-w-xs hidden lg:table-cell">
                      <span className="line-clamp-2 leading-relaxed">
                        {cat.interpretation || "—"}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cat.status === "Active" ? "bg-green-900/50 text-green-400" : "bg-red-900/50 text-red-400"}`}
                      >
                        {cat.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-3 py-3">
                      <div className="flex justify-center gap-1.5">
                        <button
                          onClick={() => openEditModal(cat)}
                          title="Edit"
                          className="bg-yellow-600/90 hover:bg-yellow-600 text-white px-2.5 py-1.5 rounded text-xs transition flex items-center gap-1 font-medium"
                        >
                          <FaEdit />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(cat.id)}
                          title="Delete"
                          className="bg-red-600/90 hover:bg-red-600 text-white px-2.5 py-1.5 rounded text-xs transition flex items-center gap-1 font-medium"
                        >
                          <FaTrash />
                          <span className="hidden sm:inline">Del</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-col xs:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-700 bg-[#0f1720]">
            <p className="text-slate-400 text-xs order-last xs:order-first">
              Showing{" "}
              <span className="text-white font-semibold">
                {(page - 1) * pageSize + 1}
              </span>
              {" – "}
              <span className="text-white font-semibold">
                {Math.min(page * pageSize, filtered.length)}
              </span>
              {" of "}
              <span className="text-white font-semibold">
                {filtered.length}
              </span>
              {filtered.length !== categories.length && (
                <span className="text-slate-500">
                  {" "}
                  (filtered from {categories.length})
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => goTo(1)}
                disabled={page === 1}
                className="px-2 py-1.5 rounded bg-slate-700/80 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs transition font-medium"
              >
                «
              </button>
              <button
                onClick={() => goTo(page - 1)}
                disabled={page === 1}
                className="px-2 py-1.5 rounded bg-slate-700/80 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs transition"
              >
                <FaChevronLeft size={9} />
              </button>
              {pageNumbers()[0] > 1 && (
                <>
                  <button
                    onClick={() => goTo(1)}
                    className="w-7 h-7 rounded bg-slate-700/80 hover:bg-slate-600 text-white text-xs transition"
                  >
                    1
                  </button>
                  {pageNumbers()[0] > 2 && (
                    <span className="text-slate-500 text-xs px-0.5">…</span>
                  )}
                </>
              )}
              {pageNumbers().map((p) => (
                <button
                  key={p}
                  onClick={() => goTo(p)}
                  className={`w-7 h-7 rounded text-xs font-semibold transition ${p === page ? "bg-blue-600 text-white shadow-sm shadow-blue-700" : "bg-slate-700/80 hover:bg-slate-600 text-white"}`}
                >
                  {p}
                </button>
              ))}
              {pageNumbers()[pageNumbers().length - 1] < totalPages && (
                <>
                  {pageNumbers()[pageNumbers().length - 1] < totalPages - 1 && (
                    <span className="text-slate-500 text-xs px-0.5">…</span>
                  )}
                  <button
                    onClick={() => goTo(totalPages)}
                    className="w-7 h-7 rounded bg-slate-700/80 hover:bg-slate-600 text-white text-xs transition"
                  >
                    {totalPages}
                  </button>
                </>
              )}
              <button
                onClick={() => goTo(page + 1)}
                disabled={page === totalPages}
                className="px-2 py-1.5 rounded bg-slate-700/80 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs transition"
              >
                <FaChevronRight size={9} />
              </button>
              <button
                onClick={() => goTo(totalPages)}
                disabled={page === totalPages}
                className="px-2 py-1.5 rounded bg-slate-700/80 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs transition font-medium"
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#1a2332] border border-slate-700 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 sticky top-0 bg-[#1a2332] z-10">
              <h2 className="text-base font-semibold text-white">
                {editId ? "Edit Category" : "Add Category"}
              </h2>
              <button
                onClick={closeModal}
                className="text-slate-400 hover:text-white transition p-1 rounded-md hover:bg-slate-700"
              >
                <FaTimes />
              </button>
            </div>

            <div className="px-5 py-5 flex flex-col gap-4">
              {/* Header — plain text input */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Header
                </label>
                <input
                  className={inp}
                  placeholder="e.g. HAEMATOLOGY"
                  value={form.header}
                  onChange={(e) => setForm({ ...form, header: e.target.value })}
                />
                <p className="text-slate-500 text-xs mt-1.5">
                  Section header this category falls under (optional)
                </p>
              </div>

              {/* Category name */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Category Name <span className="text-red-400">*</span>
                </label>
                <input
                  className={inp}
                  placeholder="e.g. CBC MALE"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              {/* Interpretation */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Interpretation
                </label>
                <textarea
                  rows={3}
                  className={inp + " resize-none"}
                  placeholder="Enter interpretation notes"
                  value={form.interpretation}
                  onChange={(e) =>
                    setForm({ ...form, interpretation: e.target.value })
                  }
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Status
                </label>
                <select
                  className={inp}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 px-5 py-4 border-t border-slate-700 sticky bottom-0 bg-[#1a2332]">
              <button
                onClick={closeModal}
                className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition disabled:opacity-50"
              >
                {submitting ? "Saving…" : editId ? "Update" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
