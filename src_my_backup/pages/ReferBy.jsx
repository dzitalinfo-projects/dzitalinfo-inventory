import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

export default function ReferBy() {
  const { theme } = useTheme(); // ✅ Read theme on every render
  const isLight = theme === "light";

  const [referByList, setReferByList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    address: "",
    status: "",
  });

  // ✅ DYNAMIC THEME PALETTE - Recalculates when theme changes
  const getThemePalette = () => ({
    pageBg: isLight ? "bg-white" : "bg-[#0a0f14]",
    cardBg: isLight
      ? "bg-slate-50 border border-slate-200"
      : "bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f]",
    headerBg: isLight
      ? "bg-slate-100 border-b border-slate-300"
      : "bg-[#0b1116] border-b border-[#2d3e5f]",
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
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50",
    btnSecondary: isLight
      ? "bg-slate-300 hover:bg-slate-400 text-slate-800"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    tableHeaderBg: isLight ? "bg-slate-200" : "bg-[#0a0f14]",
    tableRowBg: isLight
      ? "bg-white border-b border-slate-200"
      : "border-b border-[#2d3e5f]",
    tableRowAltBg: isLight
      ? "bg-slate-50 border-b border-slate-200"
      : "bg-[#0f1419] border-b border-[#2d3e5f]",
    tableRowHover: isLight ? "hover:bg-slate-100" : "hover:bg-[#0a0f14]",
    toolbarBg: isLight
      ? "bg-slate-50 border-b border-slate-200"
      : "bg-[#0a0f14] border-b border-[#2d3e5f]",
    statusActive: isLight
      ? "bg-green-100 text-green-800"
      : "bg-green-500/20 text-green-400",
    statusInactive: isLight
      ? "bg-red-100 text-red-800"
      : "bg-red-500/20 text-red-400",
    editBtn: isLight
      ? "text-sky-600 hover:text-sky-800"
      : "text-blue-400 hover:text-blue-300",
    deleteBtn: isLight
      ? "text-red-600 hover:text-red-800"
      : "text-red-400 hover:text-red-300",
    modalBg: isLight
      ? "bg-white border border-slate-200"
      : "bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f]",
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
    errorBanner: isLight
      ? "bg-red-100 border border-red-300 text-red-700"
      : "bg-red-500/20 border border-red-500 text-red-300",
  });

  const p = getThemePalette(); // ✅ Call function to get fresh theme

  useEffect(() => {
    fetchReferBy();
  }, []);

  const fetchReferBy = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/referby.php?action=get`);
      if (response.data.status === "success") {
        setReferByList(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch refer by data");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setReferByList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup({ ...popup, show: false }), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.mobile) {
      showPopup(
        "error",
        "Validation Error",
        "Please fill all required fields (Name & Mobile)",
      );
      return;
    }

    if (!/^\d{10,15}$/.test(formData.mobile.replace(/\D/g, ""))) {
      showPopup(
        "error",
        "Validation Error",
        "Mobile number must be 10-15 digits",
      );
      return;
    }

    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/referby.php?action=${action}&id=${editingId}`
        : `${API_BASE}/referby.php?action=${action}`;
      await axios.post(url, formData);

      fetchReferBy();
      resetForm();
      setError("");
      showPopup(
        "success",
        "Success!",
        `Refer By ${editingId ? "updated" : "added"} successfully!`,
      );
    } catch (err) {
      showPopup("error", "Error", "Error saving refer by: " + err.message);
    }
  };

  const handleEdit = (item) => {
    setFormData(item);
    setEditingId(item.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Confirm",
      message: "Are you sure you want to delete this refer by?",
      id: id,
    });
  };

  const confirmDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/referby.php?action=delete`, {
        data: { id },
      });
      fetchReferBy();
      setError("");
      setPopup({ ...popup, show: false });
      showPopup("success", "Deleted!", "Refer By deleted successfully!");
    } catch (err) {
      showPopup("error", "Error", "Error deleting refer by: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      mobile: "",
      address: "",
      status: "",
    });
    setEditingId(null);
    setShowModal(false);
  };

  const exportToCSV = () => {
    if (referByList.length === 0) {
      showPopup("error", "No Data", "No data to export");
      return;
    }

    const columns = ["Name", "Mobile", "Address", "Status"];
    const rows = referByList.map((item) => [
      item.name,
      item.mobile,
      item.address || "",
      item.status === 1 ? "Active" : "Inactive",
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "refer-by.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (referByList.length === 0) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }

    const columns = ["Name", "Mobile", "Address", "Status"];
    let text = columns.join("\t") + "\n";
    referByList.forEach((item) => {
      text += `${item.name}\t${item.mobile}\t${item.address || ""}\t${item.status === 1 ? "Active" : "Inactive"}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      showPopup("success", "Copied!", "Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (referByList.length === 0) {
      showPopup("error", "No Data", "No data to print");
      return;
    }

    const columns = ["Name", "Mobile", "Address", "Status"];
    let html =
      "<h2>Refer By Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";

    referByList.forEach((item) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.mobile}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.address || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${item.status === 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredReferBy = referByList.filter(
    (item) =>
      (item.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.mobile || "").includes(search),
  );

  const totalPages = Math.ceil(filteredReferBy.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredReferBy.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  return (
    <div
      className={`min-h-screen ${p.pageBg} ${p.textPrimary} p-6 transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Refer By Management</h1>
          <p className={p.textSecondary}>
            Manage referral sources and channels
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div
            className={`mb-4 p-4 rounded-lg text-sm flex items-center justify-between ${p.errorBanner}`}
          >
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Add Button */}
        <div className="mb-6">
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className={`px-6 py-2 rounded-lg text-white font-medium transition ${p.btnPrimary}`}
          >
            + Add Refer By
          </button>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div
              className={`${p.modalBg} rounded-lg w-full max-w-2xl max-h-screen overflow-y-auto`}
            >
              {/* Modal Header */}
              <div
                className={`sticky top-0 p-6 flex justify-between items-center ${p.headerBg}`}
              >
                <h2 className="text-2xl font-bold">
                  {editingId ? "Edit Refer By" : "Add New Refer By"}
                </h2>
                <button
                  onClick={resetForm}
                  className={`text-2xl transition ${p.textSecondary}`}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  {/* Name */}
                  <div>
                    <label className={p.labelText}>Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter refer by name"
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                        isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"
                      } ${p.inputBg}`}
                      required
                    />
                  </div>

                  {/* Mobile */}
                  <div>
                    <label className={p.labelText}>Mobile *</label>
                    <input
                      type="tel"
                      name="mobile"
                      value={formData.mobile}
                      onChange={handleInputChange}
                      placeholder="10-15 digits"
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                        isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"
                      } ${p.inputBg}`}
                      required
                    />
                  </div>

                  {/* Address */}
                  <div className="md:col-span-2">
                    <label className={p.labelText}>Address</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="Enter address"
                      rows="3"
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                        isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"
                      } ${p.inputBg} resize-none`}
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className={p.labelText}>Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                        isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"
                      } ${p.inputBg}`}
                    >
                      <option value="">--Status--</option>
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </div>

                  {/* Buttons */}
                  <div className="md:col-span-2 flex gap-4 pt-4">
                    <button
                      type="submit"
                      className={`px-6 py-2 rounded-lg text-white font-medium transition ${p.btnPrimary}`}
                    >
                      {editingId ? "Update" : "Submit"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className={`px-6 py-2 rounded-lg font-medium transition ${p.btnSecondary}`}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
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
              {/* Icon */}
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
                      className={`w-8 h-8 ${
                        isLight ? "text-green-700" : "text-green-400"
                      }`}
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
                      className={`w-8 h-8 ${
                        isLight ? "text-yellow-700" : "text-yellow-400"
                      }`}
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
                      className={`w-8 h-8 ${
                        isLight ? "text-red-700" : "text-red-400"
                      }`}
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

              {/* Title */}
              <h3
                className={`text-center text-xl font-bold mb-2 ${
                  p.popupTitle[popup.type]
                }`}
              >
                {popup.title}
              </h3>

              {/* Message */}
              <p className={`text-center ${p.popupText} mb-6`}>
                {popup.message}
              </p>

              {/* Buttons */}
              {popup.type === "delete" ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => confirmDelete(popup.id)}
                    className={`flex-1 px-4 py-2 rounded-lg transition ${isLight ? "bg-red-600 hover:bg-red-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"} font-medium`}
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setPopup({ ...popup, show: false })}
                    className={`flex-1 px-4 py-2 rounded-lg transition ${p.btnSecondary} font-medium`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPopup({ ...popup, show: false })}
                  className={`w-full px-4 py-2 rounded-lg transition ${p.btnPrimary} font-medium`}
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}

        {/* Refer By List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div
                className={`h-12 w-12 border-4 rounded-full ${
                  isLight
                    ? "border-sky-500 border-t-sky-200"
                    : "border-blue-500 border-t-cyan-400"
                }`}
              ></div>
            </div>
            <p className={`mt-4 ${p.textSecondary}`}>
              Loading refer by data...
            </p>
          </div>
        ) : referByList.length === 0 ? (
          <div className={`text-center py-12 rounded-lg ${p.cardBg}`}>
            <p className={p.textSecondary}>No refer by found</p>
          </div>
        ) : (
          <div className={`rounded-lg overflow-hidden ${p.cardBg}`}>
            {/* Export Buttons */}
            <div className={`p-4 flex flex-wrap gap-3 ${p.toolbarBg}`}>
              <button
                onClick={copyToClipboard}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.btnSecondary}`}
              >
                Copy
              </button>
              <button
                onClick={exportToCSV}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.btnSecondary}`}
              >
                CSV
              </button>
              <button
                onClick={printTable}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.btnSecondary}`}
              >
                Print
              </button>
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search by name or mobile:"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-4 py-2 rounded text-sm border focus:outline-none ${p.inputBg}`}
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className={`${p.tableHeaderBg}`}>
                  <tr
                    className={`border-b ${isLight ? "border-slate-300" : "border-[#2d3e5f]"}`}
                  >
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.textPrimary}`}
                    >
                      S.No
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.textPrimary}`}
                    >
                      Name
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.textPrimary}`}
                    >
                      Mobile
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.textPrimary}`}
                    >
                      Address
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.textPrimary}`}
                    >
                      Status
                    </th>
                    <th
                      className={`px-4 py-3 text-center font-semibold ${p.textPrimary}`}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((item, index) => (
                    <tr
                      key={item.id}
                      className={`${
                        index % 2 === 0 ? p.tableRowBg : p.tableRowAltBg
                      } ${p.tableRowHover} transition`}
                    >
                      <td className={`px-4 py-3 ${p.textMuted}`}>
                        {startIndex + index + 1}
                      </td>
                      <td className={`px-4 py-3 font-medium ${p.textPrimary}`}>
                        {item.name}
                      </td>
                      <td className={`px-4 py-3 ${p.textSecondary}`}>
                        {item.mobile}
                      </td>
                      <td
                        className={`px-4 py-3 ${p.textSecondary} max-w-xs truncate`}
                      >
                        {item.address || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${
                            item.status === 1 ||
                            item.status === "1" ||
                            item.status === "Active"
                              ? p.statusActive
                              : p.statusInactive
                          }`}
                        >
                          {item.status === 1 ||
                          item.status === "1" ||
                          item.status === "Active"
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(item)}
                          className={`font-medium transition mr-3 ${p.editBtn}`}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className={`font-medium transition ${p.deleteBtn}`}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div
              className={`px-4 py-3 flex items-center justify-between gap-4 flex-wrap border-t ${
                isLight ? "border-slate-300" : "border-[#2d3e5f]"
              } ${p.tableHeaderBg}`}
            >
              <div className={`text-xs ${p.textSecondary}`}>
                Showing{" "}
                <span className={`font-medium ${p.textPrimary}`}>
                  {currentItems.length > 0 ? startIndex + 1 : 0}-
                  {Math.min(endIndex, filteredReferBy.length)}
                </span>{" "}
                of{" "}
                <span className={`font-medium ${p.textPrimary}`}>
                  {filteredReferBy.length}
                </span>{" "}
                items
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className={`px-2 py-1 text-xs font-medium transition disabled:opacity-40 ${p.textSecondary}`}
                  title="First page"
                >
                  ≪
                </button>

                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className={`px-2 py-1 text-xs font-medium transition disabled:opacity-40 ${p.textSecondary}`}
                  title="Previous"
                >
                  ‹
                </button>

                <div className="flex items-center gap-0.5 ml-2">
                  {totalPages <= 10 ? (
                    Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`w-7 h-7 rounded text-xs font-medium transition ${
                            currentPage === page
                              ? isLight
                                ? "bg-sky-600 text-white"
                                : "bg-blue-600 text-white"
                              : isLight
                                ? "text-slate-700 hover:text-slate-900 hover:bg-slate-200"
                                : "text-slate-400 hover:text-white hover:bg-slate-700"
                          }`}
                        >
                          {page}
                        </button>
                      ),
                    )
                  ) : (
                    <>
                      <button
                        onClick={() => setCurrentPage(1)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${
                          currentPage === 1
                            ? isLight
                              ? "bg-sky-600 text-white"
                              : "bg-blue-600 text-white"
                            : isLight
                              ? "text-slate-700 hover:text-slate-900 hover:bg-slate-200"
                              : "text-slate-400 hover:text-white hover:bg-slate-700"
                        }`}
                      >
                        1
                      </button>

                      {currentPage > 3 && (
                        <span className={p.textMuted}>...</span>
                      )}

                      {Array.from(
                        { length: Math.min(3, totalPages - 1) },
                        (_, i) => {
                          const offset = Math.max(2, currentPage - 1);
                          return offset + i;
                        },
                      )
                        .filter((p) => p > 1 && p < totalPages)
                        .map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-7 h-7 rounded text-xs font-medium transition ${
                              currentPage === page
                                ? isLight
                                  ? "bg-sky-600 text-white"
                                  : "bg-blue-600 text-white"
                                : isLight
                                  ? "text-slate-700 hover:text-slate-900 hover:bg-slate-200"
                                  : "text-slate-400 hover:text-white hover:bg-slate-700"
                            }`}
                          >
                            {page}
                          </button>
                        ))}

                      {currentPage < totalPages - 2 && (
                        <span className={p.textMuted}>...</span>
                      )}

                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${
                          currentPage === totalPages
                            ? isLight
                              ? "bg-sky-600 text-white"
                              : "bg-blue-600 text-white"
                            : isLight
                              ? "text-slate-700 hover:text-slate-900 hover:bg-slate-200"
                              : "text-slate-400 hover:text-white hover:bg-slate-700"
                        }`}
                      >
                        {totalPages}
                      </button>
                    </>
                  )}
                </div>

                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage === totalPages}
                  className={`px-2 py-1 text-xs font-medium transition disabled:opacity-40 ml-2 ${p.textSecondary}`}
                  title="Next"
                >
                  ›
                </button>

                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`px-2 py-1 text-xs font-medium transition disabled:opacity-40 ${p.textSecondary}`}
                  title="Last page"
                >
                  ≫
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
