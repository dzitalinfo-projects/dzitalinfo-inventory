import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPlus, FiEdit2, FiTrash2, FiX } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";

export default function Departments() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState({ name: "", status: "1" });

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
  });

  const getThemePalette = () => ({
    pageBg: isLight ? "bg-white" : "bg-[#0a0f14]",
    cardBg: isLight
      ? "bg-slate-50 border border-slate-200"
      : "bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f]",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-700" : "text-slate-300",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    labelText: isLight
      ? "text-sm font-medium text-slate-700 mb-2"
      : "text-sm font-medium text-slate-300 mb-2",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-500"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
    btnPrimary: isLight
      ? "bg-sky-600 hover:bg-sky-700 text-white"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50 text-white",
    btnSecondary: isLight
      ? "bg-slate-300 hover:bg-slate-400 text-slate-800"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    formBg: isLight
      ? "bg-slate-50 border border-slate-200"
      : "bg-gradient-to-b from-[#0f1e3a] to-[#132040] border border-[#1e3a5f] border-l-4 border-l-green-500",
    tableHeaderBg: isLight ? "bg-slate-200" : "bg-[#0a0f1e]",
    tableRowBg: isLight
      ? "bg-white border-b border-slate-200"
      : "border-b border-[#1e3a5f]",
    tableRowAltBg: isLight
      ? "bg-slate-50 border-b border-slate-200"
      : "bg-[#0f1419] border-b border-[#1e3a5f]",
    tableRowHover: isLight ? "hover:bg-slate-100" : "hover:bg-[#0a0f1e]/40",
    toolbarBg: isLight
      ? "bg-slate-50 border-b border-slate-200"
      : "bg-[#0a0f1e] border-b border-[#1e3a5f]",
    statusActive: isLight
      ? "bg-green-100 text-green-800 border border-green-300"
      : "bg-green-500/20 text-green-400 border border-green-700/30",
    statusInactive: isLight
      ? "bg-red-100 text-red-800 border border-red-300"
      : "bg-red-500/20 text-red-400 border border-red-700/30",
    editBtn: "bg-blue-600 hover:bg-blue-700 text-white",
    deleteBtn: "bg-red-600 hover:bg-red-700 text-white",
    errorAlert: isLight
      ? "bg-red-100 border border-red-300 text-red-700"
      : "bg-red-900/30 border border-red-700 text-red-300",
    popupSuccessBg: isLight
      ? "bg-gradient-to-br from-green-50 to-green-100 border border-green-300"
      : "bg-gradient-to-br from-green-900/50 to-green-800/30 border border-green-500/30",
    popupErrorBg: isLight
      ? "bg-gradient-to-br from-red-50 to-red-100 border border-red-300"
      : "bg-gradient-to-br from-red-900/50 to-red-800/30 border border-red-500/30",
    popupDeleteBg: isLight
      ? "bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-300"
      : "bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border border-yellow-500/30",
    popupTitle: {
      success: isLight ? "text-green-800" : "text-green-300",
      error: isLight ? "text-red-800" : "text-red-300",
      delete: isLight ? "text-yellow-800" : "text-yellow-300",
    },
    popupText: isLight ? "text-slate-700" : "text-slate-300",
  });

  const p = getThemePalette();

  const showPopup = (type, title, message, id = null) => {
    setPopup({ show: true, type, title, message, id });
    if (type !== "delete") {
      setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `${API_BASE}/departments.php?action=get`,
      );
      if (response.data.status === "success") {
        setDepartments(response.data.data || []);
      } else {
        setError(response.data.message || "Failed to fetch departments");
        setDepartments([]);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Network error";
      setError(msg);
      setDepartments([]);
      console.error("Fetch error:", err);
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
    if (!formData.name.trim()) {
      setError("Department name is required");
      return;
    }
    try {
      let res;
      if (editingId) {
        res = await axios.post(
          `${API_BASE}/departments.php?action=update&id=${editingId}`,
          {
            name: formData.name,
            status: parseInt(formData.status),
          },
        );
      } else {
        res = await axios.post(`${API_BASE}/departments.php?action=create`, {
          name: formData.name,
          status: parseInt(formData.status),
        });
      }

      if (res.data.status !== "success") {
        throw new Error(res.data.message || "Unknown error");
      }

      showPopup(
        "success",
        "Success!",
        `Department ${editingId ? "updated" : "added"} successfully!`,
      );
      fetchDepartments();
      resetForm();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Unknown error";
      showPopup("error", "Error", msg);
      console.error("Submit error:", err);
    }
  };

  const handleEdit = (dept) => {
    setFormData({ name: dept.name, status: String(dept.status) });
    setEditingId(dept.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id) => {
    showPopup(
      "delete",
      "Confirm Delete",
      "Are you sure you want to delete this department?",
      id,
    );
  };

  const confirmDelete = async (id) => {
    try {
      const res = await axios.delete(
        `${API_BASE}/departments.php?action=delete`,
        {
          data: { id },
        },
      );

      if (res.data.status !== "success") {
        throw new Error(res.data.message || "Unknown error");
      }

      setPopup((prev) => ({ ...prev, show: false }));
      fetchDepartments();
      showPopup("success", "Deleted!", "Department deleted successfully!");
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Unknown error";
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("error", "Error", msg);
      console.error("Delete error:", err);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", status: "1" });
    setEditingId(null);
    setShowForm(false);
    setError("");
  };

  const filteredDepts = departments.filter((d) =>
    (d.name || "").toLowerCase().includes(search.toLowerCase()),
  );

  const exportToCSV = () => {
    if (!departments.length)
      return showPopup("error", "No Data", "No data to export");
    let csv = "Name,Status\n";
    departments.forEach((d) => {
      csv += `"${d.name}","${d.status === 1 ? "Active" : "Inactive"}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "departments.csv";
    a.click();
  };

  const printTable = () => {
    let html = `<h2>Departments</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Name</th><th>Status</th></tr>`;
    departments.forEach((d) => {
      html += `<tr><td>${d.name}</td><td>${d.status === 1 ? "Active" : "Inactive"}</td></tr>`;
    });
    html += "</table>";
    const w = window.open("", "", "height=600,width=800");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  return (
    <div
      className={`min-h-screen ${p.pageBg} ${p.textPrimary} p-6 transition-colors duration-300`}
    >
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">Departments</h1>
          <p className={p.textSecondary}>
            Manage hospital / clinic departments
          </p>
        </div>

        {error && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm flex items-center justify-between ${p.errorAlert}`}
          >
            <span>⚠️ {error}</span>
            <button onClick={() => setError("")}>
              <FiX size={16} />
            </button>
          </div>
        )}

        <div className="mb-5">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className={`px-5 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition ${p.btnPrimary}`}
          >
            <FiPlus size={16} /> Add Department
          </button>
        </div>

        {showForm && (
          <div className={`mb-6 p-6 rounded-xl ${p.formBg}`}>
            <h2 className={`text-lg font-bold ${p.textPrimary} mb-5`}>
              {editingId ? "Edit Department" : "Add New Department"}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className={p.labelText}>
                    Department Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Cardiology"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                    required
                  />
                </div>
                <div>
                  <label className={p.labelText}>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                  >
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className={`flex-1 px-4 py-2.5 rounded-lg font-semibold text-sm transition ${p.btnPrimary}`}
                  >
                    {editingId ? "Update" : "Add"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className={`flex-1 px-4 py-2.5 rounded-lg font-semibold text-sm transition ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Popup Modal */}
        {popup.show && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 ${
                popup.type === "success"
                  ? p.popupSuccessBg
                  : popup.type === "delete"
                    ? p.popupDeleteBg
                    : p.popupErrorBg
              }`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    popup.type === "success"
                      ? isLight
                        ? "bg-green-200"
                        : "bg-green-500/20"
                      : popup.type === "delete"
                        ? isLight
                          ? "bg-yellow-200"
                          : "bg-yellow-500/20"
                        : isLight
                          ? "bg-red-200"
                          : "bg-red-500/20"
                  }`}
                >
                  {popup.type === "success" && (
                    <svg
                      className={`w-8 h-8 ${isLight ? "text-green-700" : "text-green-400"}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                  {popup.type === "delete" && (
                    <svg
                      className={`w-8 h-8 ${isLight ? "text-yellow-700" : "text-yellow-400"}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  )}
                  {popup.type === "error" && (
                    <svg
                      className={`w-8 h-8 ${isLight ? "text-red-700" : "text-red-400"}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  )}
                </div>
              </div>
              <h3
                className={`text-center text-xl font-bold mb-2 ${p.popupTitle[popup.type]}`}
              >
                {popup.title}
              </h3>
              <p className={`text-center ${p.popupText} mb-6`}>
                {popup.message}
              </p>
              {popup.type === "delete" ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => confirmDelete(popup.id)}
                    className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() =>
                      setPopup((prev) => ({ ...prev, show: false }))
                    }
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPopup((prev) => ({ ...prev, show: false }))}
                  className={`w-full px-4 py-2 rounded-lg font-medium transition ${p.btnPrimary}`}
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-center py-16">
            <div
              className={`inline-block h-10 w-10 border-4 rounded-full animate-spin ${isLight ? "border-sky-500 border-t-sky-200" : "border-blue-500 border-t-cyan-400"}`}
            />
            <p className={`mt-4 ${p.textSecondary}`}>Loading departments...</p>
          </div>
        ) : (
          <div className={`rounded-xl overflow-hidden ${p.cardBg}`}>
            <div
              className={`px-5 py-4 flex flex-wrap items-center gap-3 ${p.toolbarBg}`}
            >
              <div className="flex gap-2">
                <button
                  onClick={exportToCSV}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition ${p.btnSecondary}`}
                >
                  CSV
                </button>
                <button
                  onClick={printTable}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition ${p.btnSecondary}`}
                >
                  Print
                </button>
              </div>
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-3 py-1.5 rounded text-sm border focus:outline-none ${p.inputBg}`}
                  style={{ width: 180 }}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  className={`${p.tableHeaderBg} border-b ${isLight ? "border-slate-300" : "border-[#1e3a5f]"}`}
                >
                  <tr>
                    <th
                      className={`px-5 py-3 text-left text-xs font-bold uppercase tracking-wider w-12 ${p.textMuted}`}
                    >
                      #
                    </th>
                    <th
                      className={`px-5 py-3 text-left text-xs font-bold uppercase tracking-wider ${p.textMuted}`}
                    >
                      Department Name
                    </th>
                    <th
                      className={`px-5 py-3 text-left text-xs font-bold uppercase tracking-wider ${p.textMuted}`}
                    >
                      Status
                    </th>
                    <th
                      className={`px-5 py-3 text-center text-xs font-bold uppercase tracking-wider ${p.textMuted}`}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDepts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className={`px-5 py-10 text-center ${p.textMuted}`}
                      >
                        No departments found
                      </td>
                    </tr>
                  ) : (
                    filteredDepts.map((dept, idx) => (
                      <tr
                        key={dept.id}
                        className={`${idx % 2 === 0 ? p.tableRowBg : p.tableRowAltBg} ${p.tableRowHover} transition`}
                      >
                        <td className={`px-5 py-3 ${p.textMuted} text-xs`}>
                          {idx + 1}
                        </td>
                        <td
                          className={`px-5 py-3 font-semibold ${p.textPrimary}`}
                        >
                          {dept.name}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${dept.status === 1 ? p.statusActive : p.statusInactive}`}
                          >
                            {dept.status === 1 ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => handleEdit(dept)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${p.editBtn}`}
                            >
                              <FiEdit2 size={12} className="inline mr-1" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(dept.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${p.deleteBtn}`}
                            >
                              <FiTrash2 size={12} className="inline mr-1" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div
              className={`px-5 py-3 text-xs ${p.textMuted} border-t ${isLight ? "border-slate-300" : "border-[#1e3a5f]"} ${p.tableHeaderBg}`}
            >
              Showing {filteredDepts.length} of {departments.length} department
              {departments.length !== 1 ? "s" : ""}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
