import React, { useState, useEffect } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSearch,
  FiDownload,
  FiUpload,
  FiChevronLeft,
  FiChevronRight,
  FiCheckSquare,
  FiSquare,
} from "react-icons/fi";
import { FaFileExcel } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

const PAGE_SIZES = [10, 25, 50];

const defaultForm = {
  name: "",
  mobile_number: "",
  address: "",
  qualification: "",
  specialization: "",
  department_id: "",
  status: "1",
};

export default function Doctors() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState(defaultForm);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection
  const [selected, setSelected] = useState(new Set());

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
    bulkDelete: false,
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
      ? "text-sm font-medium text-slate-700 mb-1"
      : "text-sm font-medium text-slate-300 mb-1",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-500"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
    btnPrimary: isLight
      ? "bg-sky-600 hover:bg-sky-700 text-white"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50 text-white",
    btnSecondary: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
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
    tableRowSelected: isLight ? "!bg-blue-50" : "!bg-blue-900/20",
    toolbarBg: isLight
      ? "bg-slate-50 border-b border-slate-200"
      : "bg-[#0a0f1e] border-b border-[#1e3a5f]",
    borderDivider: isLight ? "border-slate-200" : "border-[#2d3e5f]",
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
    selectionBanner: isLight
      ? "bg-blue-50 border-blue-200"
      : "bg-blue-900/20 border-blue-500/30",
    selectionText: isLight ? "text-blue-700" : "text-blue-300",
  });

  const p = getThemePalette();

  const showPopup = (type, title, message, id = null, bulkDelete = false) => {
    setPopup({ show: true, type, title, message, id, bulkDelete });
    if (type !== "delete") {
      setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchDepartments();
  }, []);
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, pageSize]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `${API_BASE}/CaseDetails.php?table=doctors&all=1`,
      );
      const data = response.data;
      setDoctors(
        Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [],
      );
    } catch (err) {
      setError(err.message || "Network error");
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/CaseDetails.php?table=departments`,
      );
      const data = response.data;
      setDepartments(
        Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [],
      );
    } catch (err) {
      setDepartments([]);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.mobile_number.trim()) {
      setError("Name and Mobile are required");
      return;
    }
    try {
      const method = editingId ? "PUT" : "POST";
      const body = new URLSearchParams({
        name: formData.name,
        mobile_number: formData.mobile_number,
        address: formData.address,
        qualification: formData.qualification,
        specialization: formData.specialization,
        department_id: formData.department_id,
        status: formData.status === "1" ? "1" : "0",
        ...(editingId && { id: editingId }),
      });
      await fetch(`${API_BASE}/CaseDetails.php?table=doctors`, {
        method,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      showPopup(
        "success",
        "Success!",
        `Doctor ${editingId ? "updated" : "added"} successfully!`,
      );
      fetchDoctors();
      resetForm();
    } catch (err) {
      showPopup("error", "Error", err.message || "Unknown error");
    }
  };

  const handleEdit = (doctor) => {
    setFormData({
      name: doctor.name || "",
      mobile_number: doctor.mobile_number || "",
      address: doctor.address || "",
      qualification: doctor.qualification || "",
      specialization: doctor.specialization || "",
      department_id: doctor.department_id || "",
      status: doctor.status == 1 || doctor.status === "1" ? "1" : "0",
    });
    setEditingId(doctor.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id) => {
    showPopup(
      "delete",
      "Confirm Delete",
      "Are you sure you want to delete this doctor?",
      id,
    );
  };

  const handleBulkDelete = () => {
    if (selected.size === 0)
      return showPopup("error", "No Selection", "Select doctors to delete");
    showPopup(
      "delete",
      `Delete ${selected.size} Doctor${selected.size > 1 ? "s" : ""}?`,
      "This action cannot be undone.",
      null,
      true,
    );
  };

  const confirmDelete = async (id) => {
    try {
      await fetch(`${API_BASE}/CaseDetails.php?table=doctors`, {
        method: "DELETE",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `id=${id}`,
      });
      setPopup((prev) => ({ ...prev, show: false }));
      fetchDoctors();
      showPopup("success", "Deleted!", "Doctor deleted successfully!");
    } catch (err) {
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("error", "Error", err.message || "Unknown error");
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`${API_BASE}/CaseDetails.php?table=doctors`, {
            method: "DELETE",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: `id=${id}`,
          }),
        ),
      );
      fetchDoctors();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup(
        "success",
        "Deleted!",
        `${count} doctor${count > 1 ? "s" : ""} deleted!`,
      );
    } catch (err) {
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("error", "Error", err.message || "Unknown error");
    }
  };

  const resetForm = () => {
    setFormData(defaultForm);
    setEditingId(null);
    setShowForm(false);
    setError("");
  };

  const getDepartmentName = (deptId) => {
    const dept = departments.find((d) => d.id == deptId);
    return dept ? dept.name : "N/A";
  };

  // ── Filtering + Pagination ──────────────────────────
  const filteredDoctors = doctors.filter(
    (d) =>
      (d.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (d.specialization || "").toLowerCase().includes(search.toLowerCase()) ||
      (d.qualification || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totalPages = Math.max(1, Math.ceil(filteredDoctors.length / pageSize));
  const paginated = filteredDoctors.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const goTo = (pg) => setPage(Math.min(Math.max(1, pg), totalPages));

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

  // ── Selection ──────────────────────────────────────
  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const isPageFullySelected =
    paginated.length > 0 && paginated.every((d) => selected.has(d.id));
  const isAllSelected =
    filteredDoctors.length > 0 && selected.size === filteredDoctors.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleSelectPage = () => {
    const next = new Set(selected);
    isPageFullySelected
      ? paginated.forEach((d) => next.delete(d.id))
      : paginated.forEach((d) => next.add(d.id));
    setSelected(next);
  };

  const toggleSelectAll = () => {
    isAllSelected
      ? setSelected(new Set())
      : setSelected(new Set(filteredDoctors.map((d) => d.id)));
  };

  // ── Export CSV ─────────────────────────────────────
  const exportToCSV = () => {
    if (!doctors.length)
      return showPopup("error", "No Data", "No data to export");
    let csv =
      "Name,Mobile Number,Address,Qualification,Specialization,Department,Status\n";
    doctors.forEach((d) => {
      const status = d.status == 1 || d.status === "1" ? "Active" : "Inactive";
      csv += `"${d.name}","${d.mobile_number}","${d.address}","${d.qualification || ""}","${d.specialization || ""}","${getDepartmentName(d.department_id)}","${status}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "doctors.csv";
    a.click();
  };

  // ── Export Excel ───────────────────────────────────
  const exportToExcel = () => {
    if (!doctors.length)
      return showPopup("error", "No Data", "No data to export");
    const data = doctors.map((d) => ({
      Name: d.name,
      "Mobile Number": d.mobile_number,
      Address: d.address,
      Qualification: d.qualification || "",
      Specialization: d.specialization || "",
      Department: getDepartmentName(d.department_id),
      Status: d.status == 1 || d.status === "1" ? "Active" : "Inactive",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Doctors");
    XLSX.writeFile(wb, "doctors.xlsx");
    showPopup("success", "Exported!", "doctors.xlsx downloaded!");
  };

  // ── Download Sample ────────────────────────────────
  const downloadSample = () => {
    const sample = [
      {
        name: "Dr. John Smith",
        mobile_number: "+91 98765 43210",
        address: "123 Main St, City",
        qualification: "MBBS, MD",
        specialization: "Cardiologist",
        department_id: 1,
        status: 1,
      },
      {
        name: "Dr. Priya Rao",
        mobile_number: "+91 87654 32109",
        address: "456 Park Ave, Town",
        qualification: "BDS, MDS",
        specialization: "Dentist",
        department_id: 2,
        status: 1,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Doctors");
    XLSX.writeFile(wb, "doctors_sample.xlsx");
    showPopup("success", "Sample Downloaded!", "doctors_sample.xlsx ready!");
  };

  // ── Import Excel ───────────────────────────────────
  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
        });
        if (!rows.length)
          return showPopup("error", "Empty File", "Excel file is empty!");

        let success = 0;
        await Promise.all(
          rows.map(async (row) => {
            const name = row.name || row["Name"] || "";
            if (!name.trim()) return;
            const body = new URLSearchParams({
              name: name.trim(),
              mobile_number: row.mobile_number || row["Mobile Number"] || "",
              address: row.address || row["Address"] || "",
              qualification: row.qualification || row["Qualification"] || "",
              specialization: row.specialization || row["Specialization"] || "",
              department_id: row.department_id || row["department_id"] || 1,
              status: row.status == 1 ? "1" : "0",
            });
            try {
              const res = await fetch(
                `${API_BASE}/CaseDetails.php?table=doctors`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                  },
                  body: body.toString(),
                },
              );
              if (res.ok) success++;
            } catch {}
          }),
        );

        fetchDoctors();
        showPopup(
          "success",
          "Import Complete!",
          `${success} doctor(s) imported!`,
        );
      } catch (err) {
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = "";
  };

  // ── Print ──────────────────────────────────────────
  const printTable = () => {
    let html = `<h2>Doctors</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Name</th><th>Mobile</th><th>Address</th><th>Qualification</th><th>Specialization</th><th>Department</th><th>Status</th></tr>`;
    doctors.forEach((d) => {
      const status = d.status == 1 || d.status === "1" ? "Active" : "Inactive";
      html += `<tr><td>${d.name}</td><td>${d.mobile_number}</td><td>${d.address}</td><td>${d.qualification || ""}</td><td>${d.specialization || ""}</td><td>${getDepartmentName(d.department_id)}</td><td>${status}</td></tr>`;
    });
    html += "</table>";
    const w = window.open("", "", "height=600,width=900");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  return (
    <div
      className={`min-h-screen ${p.pageBg} ${p.textPrimary} p-4 sm:p-6 transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-1">Doctors</h1>
          <p className={p.textSecondary}>Manage all doctors in the system</p>
        </div>

        {/* Error */}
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

        {/* Action Buttons */}
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className={`px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition ${p.btnPrimary}`}
          >
            <FiPlus size={15} />{" "}
            <span className="hidden sm:inline">Add Doctor</span>
            <span className="sm:hidden">Add</span>
          </button>

          <button
            onClick={() => document.getElementById("doctor-import").click()}
            className="px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition bg-orange-600 hover:bg-orange-700 text-white"
          >
            <FiUpload size={15} />{" "}
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            id="doctor-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleImport}
          />

          <button
            onClick={exportToExcel}
            className="px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition bg-green-700 hover:bg-green-800 text-white"
          >
            <FaFileExcel size={15} />{" "}
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            onClick={exportToCSV}
            className={`px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition ${p.btnSecondary}`}
          >
            CSV
          </button>

          <button
            onClick={downloadSample}
            className={`px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition ${p.btnSecondary}`}
          >
            <FiDownload size={15} />{" "}
            <span className="hidden sm:inline">Sample</span>
          </button>

          <button
            onClick={printTable}
            className={`px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition ${p.btnSecondary}`}
          >
            Print
          </button>

          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center gap-2 transition bg-red-600 hover:bg-red-700 text-white"
            >
              <FiTrash2 size={15} /> Delete ({selected.size})
            </button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className={`mb-6 p-6 rounded-xl ${p.formBg}`}>
            <h2 className={`text-lg font-bold ${p.textPrimary} mb-5`}>
              {editingId ? "Edit Doctor" : "Add New Doctor"}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Name */}
                <div>
                  <label className={p.labelText}>
                    Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Dr. John Smith"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                    required
                  />
                </div>

                {/* Mobile */}
                <div>
                  <label className={p.labelText}>
                    Mobile Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    name="mobile_number"
                    value={formData.mobile_number}
                    onChange={handleInputChange}
                    placeholder="e.g. +91 98765 43210"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                    required
                  />
                </div>

                {/* Qualification */}
                <div>
                  <label className={p.labelText}>Qualification</label>
                  <input
                    type="text"
                    name="qualification"
                    value={formData.qualification}
                    onChange={handleInputChange}
                    placeholder="e.g. MBBS, MD"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                  />
                </div>

                {/* Specialization */}
                <div>
                  <label className={p.labelText}>Specialization</label>
                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleInputChange}
                    placeholder="e.g. Cardiologist, Neurologist"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                  />
                </div>

                {/* Department */}
                <div>
                  <label className={p.labelText}>Department</label>
                  <select
                    name="department_id"
                    value={formData.department_id}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Address */}
                <div>
                  <label className={p.labelText}>Address</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="e.g. Street address, City, State"
                    rows="1"
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 resize-none ${isLight ? "focus:ring-sky-500" : "focus:ring-blue-500"} ${p.inputBg}`}
                  />
                </div>

                {/* Status */}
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
              </div>

              <div className="flex gap-3 mt-5">
                <button
                  type="submit"
                  className={`px-6 py-2.5 rounded-lg font-semibold text-sm transition ${p.btnPrimary}`}
                >
                  {editingId ? "Update Doctor" : "Add Doctor"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className={`px-6 py-2.5 rounded-lg font-semibold text-sm transition ${p.btnSecondary}`}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Table Card */}
        {loading ? (
          <div className="text-center py-16">
            <div
              className={`inline-block h-10 w-10 border-4 rounded-full animate-spin ${isLight ? "border-sky-500 border-t-sky-200" : "border-blue-500 border-t-cyan-400"}`}
            />
            <p className={`mt-4 ${p.textSecondary}`}>Loading doctors...</p>
          </div>
        ) : (
          <div className={`rounded-xl overflow-hidden ${p.cardBg}`}>
            {/* Toolbar: search + page size */}
            <div
              className={`px-4 py-3 flex flex-wrap items-center gap-3 ${p.toolbarBg}`}
            >
              <div className="relative">
                <FiSearch
                  className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
                />
                <input
                  type="text"
                  placeholder="Search name, specialization..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`pl-8 pr-3 py-2 rounded-lg text-sm border focus:outline-none ${p.inputBg}`}
                  style={{ width: 220 }}
                />
              </div>
              <div
                className={`flex items-center gap-2 ml-auto text-xs ${p.textMuted}`}
              >
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className={`border rounded-lg px-2 py-1.5 text-sm focus:outline-none ${p.inputBg}`}
                >
                  {PAGE_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selection Banner */}
            {selected.size > 0 && (
              <div
                className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b ${p.selectionBanner} ${p.borderDivider}`}
              >
                <span
                  className={`text-sm font-semibold flex items-center gap-2 ${p.selectionText}`}
                >
                  <FiCheckSquare /> {selected.size} selected
                </span>
                <div className="flex items-center gap-2">
                  {!isAllSelected && (
                    <button
                      onClick={toggleSelectAll}
                      className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
                    >
                      Select all {filteredDoctors.length}
                    </button>
                  )}
                  {isAllSelected && (
                    <button
                      onClick={() => setSelected(new Set())}
                      className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${p.btnSecondary}`}
                    >
                      Deselect all
                    </button>
                  )}
                  <button
                    onClick={handleBulkDelete}
                    className="text-xs px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition flex items-center gap-1"
                  >
                    <FiTrash2 size={11} /> Delete
                  </button>
                  <button
                    onClick={() => setSelected(new Set())}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${p.btnSecondary}`}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  className={`${p.tableHeaderBg} border-b ${isLight ? "border-slate-300" : "border-[#1e3a5f]"}`}
                >
                  <tr>
                    <th
                      className={`px-4 py-3 w-10 border-b ${p.borderDivider}`}
                    >
                      <input
                        type="checkbox"
                        checked={isPageFullySelected}
                        ref={(el) => {
                          if (el)
                            el.indeterminate =
                              isIndeterminate &&
                              paginated.some((d) => selected.has(d.id));
                        }}
                        onChange={toggleSelectPage}
                        className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                      />
                    </th>
                    {[
                      "#",
                      "Name",
                      "Mobile",
                      "Qualification",
                      "Specialization",
                      "Department",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className={`px-4 py-3 text-left text-xs font-bold uppercase tracking-wider ${p.textMuted}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className={`px-5 py-10 text-center ${p.textMuted}`}
                      >
                        {search
                          ? `No results for "${search}"`
                          : "No doctors found"}
                      </td>
                    </tr>
                  ) : (
                    paginated.map((doctor, idx) => {
                      const isSelected = selected.has(doctor.id);
                      return (
                        <tr
                          key={doctor.id}
                          className={`${isSelected ? p.tableRowSelected : idx % 2 === 0 ? p.tableRowBg : p.tableRowAltBg} ${p.tableRowHover} transition`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleOne(doctor.id)}
                              className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                            />
                          </td>
                          <td
                            className={`px-4 py-3 ${p.textMuted} text-xs font-mono`}
                          >
                            {(page - 1) * pageSize + idx + 1}
                          </td>
                          <td
                            className={`px-4 py-3 font-semibold ${p.textPrimary}`}
                          >
                            <div>{doctor.name}</div>
                            {doctor.mobile_number && (
                              <div
                                className={`text-xs font-normal mt-0.5 ${p.textMuted}`}
                              >
                                {doctor.mobile_number}
                              </div>
                            )}
                          </td>
                          <td
                            className={`px-4 py-3 ${p.textSecondary} text-xs`}
                          >
                            {doctor.mobile_number}
                          </td>
                          <td
                            className={`px-4 py-3 ${p.textSecondary} text-xs`}
                          >
                            {doctor.qualification || (
                              <span className={p.textMuted}>—</span>
                            )}
                          </td>
                          <td className={`px-4 py-3 text-xs`}>
                            {doctor.specialization ? (
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${isLight ? "bg-purple-100 text-purple-800 border border-purple-300" : "bg-purple-500/20 text-purple-300 border border-purple-700/30"}`}
                              >
                                {doctor.specialization}
                              </span>
                            ) : (
                              <span className={p.textMuted}>—</span>
                            )}
                          </td>
                          <td
                            className={`px-4 py-3 ${p.textSecondary} text-xs`}
                          >
                            {getDepartmentName(doctor.department_id)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${doctor.status == 1 || doctor.status === "1" ? p.statusActive : p.statusInactive}`}
                            >
                              {doctor.status == 1 || doctor.status === "1"
                                ? "Active"
                                : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5 justify-center">
                              <button
                                onClick={() => handleEdit(doctor)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${p.editBtn}`}
                              >
                                <FiEdit2 size={11} className="inline mr-1" />
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(doctor.id)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${p.deleteBtn}`}
                              >
                                <FiTrash2 size={11} className="inline mr-1" />
                                Del
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            {filteredDoctors.length > 0 && (
              <div
                className={`px-4 py-3 border-t ${p.borderDivider} ${p.tableHeaderBg} flex flex-col sm:flex-row items-center justify-between gap-3`}
              >
                <p className={`text-xs ${p.textMuted}`}>
                  Showing{" "}
                  <span className="font-semibold">
                    {(page - 1) * pageSize + 1}
                  </span>
                  –
                  <span className="font-semibold">
                    {Math.min(page * pageSize, filteredDoctors.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold">
                    {filteredDoctors.length}
                  </span>{" "}
                  doctor{filteredDoctors.length !== 1 ? "s" : ""}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => goTo(1)}
                    disabled={page === 1}
                    className={`px-2 py-1.5 rounded text-xs font-medium disabled:opacity-30 transition ${p.btnSecondary}`}
                  >
                    «
                  </button>
                  <button
                    onClick={() => goTo(page - 1)}
                    disabled={page === 1}
                    className={`px-2 py-1.5 rounded text-xs disabled:opacity-30 transition ${p.btnSecondary}`}
                  >
                    <FiChevronLeft size={12} />
                  </button>
                  {pageNumbers().map((pg) => (
                    <button
                      key={pg}
                      onClick={() => goTo(pg)}
                      className={`w-7 h-7 rounded text-xs font-semibold transition ${pg === page ? "bg-blue-600 text-white" : p.btnSecondary}`}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    onClick={() => goTo(page + 1)}
                    disabled={page === totalPages}
                    className={`px-2 py-1.5 rounded text-xs disabled:opacity-30 transition ${p.btnSecondary}`}
                  >
                    <FiChevronRight size={12} />
                  </button>
                  <button
                    onClick={() => goTo(totalPages)}
                    disabled={page === totalPages}
                    className={`px-2 py-1.5 rounded text-xs font-medium disabled:opacity-30 transition ${p.btnSecondary}`}
                  >
                    »
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Popup Modal */}
        {popup.show && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 ${popup.type === "success" ? p.popupSuccessBg : popup.type === "delete" ? p.popupDeleteBg : p.popupErrorBg}`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center ${popup.type === "success" ? (isLight ? "bg-green-200" : "bg-green-500/20") : popup.type === "delete" ? (isLight ? "bg-yellow-200" : "bg-yellow-500/20") : isLight ? "bg-red-200" : "bg-red-500/20"}`}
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
                    onClick={() =>
                      popup.bulkDelete
                        ? confirmBulkDelete()
                        : confirmDelete(popup.id)
                    }
                    className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
                  >
                    {popup.bulkDelete ? "Delete All" : "Delete"}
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
      </div>
    </div>
  );
}
