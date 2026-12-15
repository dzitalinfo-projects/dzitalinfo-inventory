import React, { useEffect, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
  FaDownload,
  FaFileExcel,
  FaCheckSquare,
  FaCopy,
  FaPrint,
  FaFileCsv,
} from "react-icons/fa";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const defaultForm = { name: "", status: "" };
const PAGE_SIZES = [10, 25, 50];

export default function Manufacture() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [importConflicts, setImportConflicts] = useState(null);
  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  // ── Fetch ─────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/manufacture.php?action=get`);
      setTableData(res.data.data || []);
    } catch {
      showPopup("error", "Error", "Failed to fetch data");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, pageSize]);

  // ── Popup ─────────────────────────────────────────────────
  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  // ── Modal ─────────────────────────────────────────────────
  const openAddModal = () => {
    setForm(defaultForm);
    setEditId(null);
    setShowModal(true);
  };
  const openEditModal = (row) => {
    setForm({ name: row.name || "", status: String(row.status ?? "") });
    setEditId(row.id);
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setForm(defaultForm);
    setEditId(null);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || form.status === "") {
      showPopup("error", "Validation", "Please fill all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const action = editId ? "update" : "add";
      const payload = {
        name: form.name,
        status: parseInt(form.status),
        ...(editId && { id: editId }),
      };
      await axios.post(`${API_BASE}/manufacture.php?action=${action}`, payload);
      closeModal();
      fetchData();
      showPopup(
        "success",
        "Success!",
        `Manufacturer ${editId ? "updated" : "created"} successfully!`,
      );
    } catch {
      showPopup("error", "Error", "Failed to save manufacturer");
    }
    setSubmitting(false);
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = (id) =>
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Manufacturer?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select items to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Manufacturers?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };
  const confirmDelete = async (id) => {
    try {
      await axios.get(`${API_BASE}/manufacture.php?action=delete&id=${id}`);
      fetchData();
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", "Manufacturer deleted successfully!");
    } catch {
      showPopup("error", "Error", "Failed to delete");
    }
  };
  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          axios.get(`${API_BASE}/manufacture.php?action=delete&id=${id}`),
        ),
      );
      fetchData();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", `${count} manufacturers deleted!`);
    } catch {
      showPopup("error", "Error", "Failed to delete");
    }
  };

  // ── Import ────────────────────────────────────────────────
  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
        });
        if (rows.length === 0) {
          showPopup("error", "Empty File", "Excel file is empty!");
          return;
        }
        const existingNames = new Set(
          tableData.map((d) => (d.name || "").toLowerCase()),
        );
        const conflicts = [],
          validRows = [];
        rows.forEach((row) => {
          const name = (row.name || row["Name"] || "").trim();
          if (!name) return;
          if (existingNames.has(name.toLowerCase())) conflicts.push(name);
          else
            validRows.push({
              name,
              status: row.status != null ? parseInt(row.status) : 1,
            });
        });
        if (conflicts.length > 0) {
          setImportConflicts({ conflicts, validRows });
          return;
        }
        if (validRows.length > 0) importValidRows(validRows);
        else showPopup("error", "All Duplicates", "All items already exist!");
        e.target.value = "";
      } catch {
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };
  const importValidRows = async (rows) => {
    try {
      let count = 0;
      await Promise.all(
        rows.map(async (row) => {
          try {
            await axios.post(`${API_BASE}/manufacture.php?action=add`, row);
            count++;
          } catch {}
        }),
      );
      fetchData();
      showPopup(
        "success",
        "Import Complete! ✅",
        `${count} manufacturers imported!`,
      );
    } catch {
      showPopup("error", "Import Error", "Failed to import");
    }
  };
  const downloadSample = () => {
    const ws = XLSX.utils.json_to_sheet([
      { name: "PharmaCo", status: 1 },
      { name: "MediLab", status: 0 },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Manufacture");
    XLSX.writeFile(wb, "manufacture_sample.xlsx");
    showPopup("success", "Downloaded!", "manufacture_sample.xlsx ready!");
  };

  // ── Export ────────────────────────────────────────────────
  const exportToCSV = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    let csv = "Name,Status\n";
    tableData.forEach((d) => {
      csv += `"${d.name}","${d.status == 1 ? "Active" : "Inactive"}"\n`;
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "manufacture.csv";
    a.click();
  };
  const copyToClipboard = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }
    let text = "Name\tStatus\n";
    tableData.forEach((d) => {
      text += `${d.name}\t${d.status == 1 ? "Active" : "Inactive"}\n`;
    });
    navigator.clipboard
      .writeText(text)
      .then(() => showPopup("success", "Copied!", "Data copied to clipboard!"));
  };
  const printTable = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to print");
      return;
    }
    let html =
      "<h2>Manufacture Report</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Name</th><th>Status</th></tr>";
    tableData.forEach((d) => {
      html += `<tr><td>${d.name}</td><td>${d.status == 1 ? "Active" : "Inactive"}</td></tr>`;
    });
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  // ── Pagination & Selection ────────────────────────────────
  const filtered = tableData.filter(
    (d) =>
      (d.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (d.status == 1 ? "active" : "inactive").includes(search.toLowerCase()),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const goTo = (p) => setPage(Math.min(Math.max(1, p), totalPages));
  const pageNumbers = () => {
    const delta = 2,
      r = [];
    for (
      let i = Math.max(1, page - delta);
      i <= Math.min(totalPages, page + delta);
      i++
    )
      r.push(i);
    return r;
  };
  const toggleOne = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };
  const isPageFull =
    paginated.length > 0 && paginated.every((d) => selected.has(d.id));
  const isAllSel = filtered.length > 0 && selected.size === filtered.length;
  const isIndet = selected.size > 0 && !isPageFull;
  const togglePage = () => {
    const n = new Set(selected);
    isPageFull
      ? paginated.forEach((d) => n.delete(d.id))
      : paginated.forEach((d) => n.add(d.id));
    setSelected(n);
  };
  const toggleAll = () =>
    isAllSel
      ? setSelected(new Set())
      : setSelected(new Set(filtered.map((d) => d.id)));

  // ── Theme ─────────────────────────────────────────────────
  const p = {
    pageBg: isLight
      ? "linear-gradient(135deg,#f8fafc 0%,#f1f5f9 50%,#e2e8f0 100%)"
      : "linear-gradient(to bottom,#0a0f14,#0f1419,#1a1f2e)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-700" : "text-white",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#1a2332]",
    tableRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-[#0a0f14]",
    tableText: isLight ? "text-slate-700" : "text-slate-300",
    tableTextPrimary: isLight
      ? "text-slate-900 font-medium"
      : "text-white font-medium",
    borderDivider: isLight ? "border-slate-200" : "border-[#2d3e5f]",
    bdc: isLight ? "#e2e8f0" : "#2d3e5f",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    modalBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    overlayBg: isLight ? "bg-black/40" : "bg-black/70",
    successPopupBg: isLight
      ? "bg-green-50 border-green-300"
      : "bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-500/30",
    successPopupText: isLight ? "text-green-800" : "text-green-300",
    successIconBg: isLight ? "bg-green-100" : "bg-green-500/20",
    successIconColor: isLight ? "text-green-600" : "text-green-400",
    deletePopupBg: isLight
      ? "bg-amber-50 border-amber-300"
      : "bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border-yellow-500/30",
    deletePopupText: isLight ? "text-amber-800" : "text-yellow-300",
    deleteIconBg: isLight ? "bg-amber-100" : "bg-yellow-500/20",
    deleteIconColor: isLight ? "text-amber-600" : "text-yellow-400",
    errorPopupBg: isLight
      ? "bg-red-50 border-red-300"
      : "bg-gradient-to-br from-red-900/50 to-red-800/30 border-red-500/30",
    errorPopupText: isLight ? "text-red-800" : "text-red-300",
    errorIconBg: isLight ? "bg-red-100" : "bg-red-500/20",
    errorIconColor: isLight ? "text-red-600" : "text-red-400",
    popupMsgText: isLight ? "text-slate-600" : "text-slate-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    btnPrimary: isLight
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50",
    btnOrange: "bg-orange-600 hover:bg-orange-700",
    exportBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-700 hover:bg-slate-600 text-white border border-slate-600",
    paginBg: isLight ? "rgba(248,250,252,0.5)" : "rgba(13,18,24,0.5)",
  };

  const StatusBadge = ({ status }) => {
    const isActive = status == 1;
    return (
      <span
        className={`px-2.5 py-1 rounded-full text-xs font-medium ${isActive ? (isLight ? "bg-green-100 text-green-700" : "bg-green-500/20 text-green-400") : isLight ? "bg-red-100 text-red-700" : "bg-red-500/20 text-red-400"}`}
      >
        {isActive ? "Active" : "Inactive"}
      </span>
    );
  };

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 ${p.headerText}`}>
            Manufacturers
          </h1>
          <p className={`text-sm sm:text-base ${p.headerSubText}`}>
            Manage pharmaceutical manufacturers
          </p>
        </div>

        {/* Actions */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={openAddModal}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.btnPrimary}`}
          >
            <FaPlus className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Add Manufacturer</span>
            <span className="sm:hidden">Add</span>
          </button>
          <button
            onClick={() => document.getElementById("mfr-import").click()}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.btnOrange}`}
          >
            <FaFileExcel className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            id="mfr-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />
          <button
            onClick={downloadSample}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-sm ${p.exportBtn}`}
          >
            <FaDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Sample</span>
          </button>
          <button
            onClick={exportToCSV}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${p.exportBtn}`}
          >
            <FaFileCsv className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            onClick={copyToClipboard}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${p.exportBtn}`}
          >
            <FaCopy className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Copy</span>
          </button>
          <button
            onClick={printTable}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${p.exportBtn}`}
          >
            <FaPrint className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Print</span>
          </button>
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm bg-red-600 hover:bg-red-700"
            >
              <FaTrash className="text-xs sm:text-sm" />
              <span className="hidden sm:inline">Delete</span> ({selected.size})
            </button>
          )}
        </div>

        {/* Search + Rows */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
              placeholder="Search manufacturers…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs whitespace-nowrap ${p.textMuted}`}>
              Rows:
            </span>
            <select
              className={`border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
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

        {/* Selection Banner */}
        {selected.size > 0 && (
          <div
            className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <span
                className={`flex items-center gap-2 text-sm font-semibold ${isLight ? "text-blue-700" : "text-blue-300"}`}
              >
                <FaCheckSquare />
                {selected.size} selected
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${isAllSel ? (isLight ? "bg-green-100 text-green-700" : "bg-green-900/40 text-green-300") : isLight ? "bg-blue-100 text-blue-700" : "bg-blue-800/50 text-blue-300"}`}
              >
                {isAllSel
                  ? `All ${filtered.length}`
                  : `${selected.size} of ${filtered.length}`}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isAllSel && (
                <button
                  onClick={toggleAll}
                  className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
                >
                  Select all
                </button>
              )}
              {isAllSel && (
                <button
                  onClick={() => setSelected(new Set())}
                  className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-slate-300 text-slate-600 hover:bg-slate-100" : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"}`}
                >
                  Deselect all
                </button>
              )}
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-1 text-xs px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
              >
                <FaTrash size={10} />
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-3 py-2 rounded-lg font-medium transition ${isLight ? "bg-slate-200 hover:bg-slate-300 text-slate-600" : "bg-slate-700 hover:bg-slate-600 text-slate-300"}`}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: p.cardBg, border: p.cardBorder }}
        >
          {/* Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead
                style={{ background: p.tableHeaderBg }}
                className={`${p.tableHeaderText} uppercase text-xs font-semibold`}
              >
                <tr>
                  <th
                    className={`px-4 py-4 text-left w-12 border-b ${p.borderDivider}`}
                  >
                    <input
                      type="checkbox"
                      checked={isPageFull}
                      ref={(el) => {
                        if (el) el.indeterminate = isIndet;
                      }}
                      onChange={togglePage}
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th
                    className={`px-4 py-4 text-left w-10 border-b ${p.borderDivider}`}
                  >
                    S.No
                  </th>
                  <th
                    className={`px-4 py-4 text-left border-b ${p.borderDivider}`}
                  >
                    Name
                  </th>
                  <th
                    className={`px-4 py-4 text-left border-b ${p.borderDivider}`}
                  >
                    Status
                  </th>
                  <th
                    className={`px-4 py-4 text-center w-28 border-b ${p.borderDivider}`}
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className={`text-center py-12 ${p.textMuted}`}
                    >
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mb-2" />
                      <p className="text-sm mt-1">Loading…</p>
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className={`text-center py-12 ${p.textMuted} text-sm`}
                    >
                      {search
                        ? `No results for "${search}"`
                        : `No manufacturers yet. Click "Add Manufacturer" to start.`}
                    </td>
                  </tr>
                ) : (
                  paginated.map((row, idx) => {
                    const isSel = selected.has(row.id);
                    return (
                      <tr
                        key={row.id}
                        className={`border-b ${p.borderDivider} ${isSel ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd} ${p.tableRowHover} transition-colors`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleOne(row.id)}
                            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td
                          className={`px-4 py-4 ${p.textMuted} text-xs font-mono`}
                        >
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className={`px-4 py-4 ${p.tableTextPrimary}`}>
                          {row.name}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => openEditModal(row)}
                              className="px-3 py-2 rounded text-xs flex items-center gap-1 font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                            >
                              <FaEdit /> Edit
                            </button>
                            <button
                              onClick={() => handleDelete(row.id)}
                              className="px-3 py-2 rounded text-xs flex items-center gap-1 font-medium bg-red-600 hover:bg-red-700 text-white transition"
                            >
                              <FaTrash /> Del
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

          {/* Mobile */}
          <div className="md:hidden">
            {loading ? (
              <div className={`text-center py-12 ${p.textMuted}`}>
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mb-2" />
                <p className="text-sm mt-1">Loading…</p>
              </div>
            ) : paginated.length === 0 ? (
              <div className={`text-center py-12 ${p.textMuted} text-sm px-4`}>
                {search
                  ? `No results for "${search}"`
                  : `No manufacturers yet.`}
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: p.bdc }}>
                {paginated.map((row, idx) => {
                  const isSel = selected.has(row.id);
                  return (
                    <div
                      key={row.id}
                      className={`p-4 transition-colors ${isSel ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd}`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() => toggleOne(row.id)}
                          className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h3
                              className={`font-semibold text-sm ${p.tableTextPrimary} truncate`}
                            >
                              {row.name}
                            </h3>
                            <span className={`text-xs ${p.textMuted}`}>
                              #{(page - 1) * pageSize + idx + 1}
                            </span>
                          </div>
                          <StatusBadge status={row.status} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(row)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                        >
                          <FaEdit /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                        >
                          <FaTrash /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <div
              className={`flex flex-col gap-3 px-4 py-4 border-t ${p.borderDivider}`}
              style={{ background: p.paginBg }}
            >
              <p className={`text-xs ${p.textMuted}`}>
                Showing{" "}
                <span className={p.tableTextPrimary}>
                  {(page - 1) * pageSize + 1}
                </span>{" "}
                –{" "}
                <span className={p.tableTextPrimary}>
                  {Math.min(page * pageSize, filtered.length)}
                </span>{" "}
                of <span className={p.tableTextPrimary}>{filtered.length}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1">
                <button
                  onClick={() => goTo(1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${p.exportBtn}`}
                >
                  «
                </button>
                <button
                  onClick={() => goTo(page - 1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${p.exportBtn}`}
                >
                  <FaChevronLeft size={9} />
                </button>
                {pageNumbers().map((n) => (
                  <button
                    key={n}
                    onClick={() => goTo(n)}
                    className={`w-7 h-7 rounded text-xs font-semibold transition ${n === page ? "bg-blue-600 text-white" : isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  onClick={() => goTo(page + 1)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${p.exportBtn}`}
                >
                  <FaChevronRight size={9} />
                </button>
                <button
                  onClick={() => goTo(totalPages)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${p.exportBtn}`}
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div
            className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4`}
          >
            <div
              className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md shadow-2xl max-h-[92vh] overflow-y-auto"
              style={{ background: p.modalBg, border: `1px solid ${p.bdc}` }}
            >
              <div
                className="flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10"
                style={{ background: p.modalBg, borderColor: p.bdc }}
              >
                <h2 className={`text-lg font-semibold ${p.headerText}`}>
                  {editId ? "Edit Manufacturer" : "Add Manufacturer"}
                </h2>
                <button
                  onClick={closeModal}
                  className={`${p.textMuted} p-1 rounded-md`}
                >
                  <FaTimes />
                </button>
              </div>
              <div className="px-5 py-5 flex flex-col gap-4">
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    placeholder="e.g. PharmaCo"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Status <span className="text-red-400">*</span>
                  </label>
                  <select
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option value="">Select Status</option>
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>
              </div>
              <div
                className="flex gap-3 px-5 py-4 border-t sticky bottom-0"
                style={{ background: p.modalBg, borderColor: p.bdc }}
              >
                <button
                  onClick={closeModal}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition disabled:opacity-50 text-white ${p.btnPrimary}`}
                >
                  {submitting ? "Saving…" : editId ? "Update" : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Import Conflicts Modal */}
        {importConflicts && (
          <div
            className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4`}
          >
            <div
              className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg shadow-2xl max-h-[92vh] overflow-y-auto"
              style={{ background: p.modalBg, border: `1px solid ${p.bdc}` }}
            >
              <div
                className="flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10"
                style={{ background: p.modalBg, borderColor: p.bdc }}
              >
                <h2 className={`text-lg font-semibold ${p.headerText}`}>
                  Duplicate Items Found ⚠️
                </h2>
                <button
                  onClick={() => setImportConflicts(null)}
                  className={`${p.textMuted} p-1`}
                >
                  <FaTimes />
                </button>
              </div>
              <div className="px-5 py-5 flex flex-col gap-4">
                <p className={`text-sm ${p.textMuted}`}>
                  The following already exist and will be skipped:
                </p>
                <div
                  className={`rounded-lg p-4 max-h-48 overflow-y-auto border ${isLight ? "bg-red-50 border-red-200" : "bg-red-900/20 border-red-500/30"}`}
                >
                  {importConflicts.conflicts.map((n, i) => (
                    <p
                      key={i}
                      className={`text-sm font-medium ${isLight ? "text-red-700" : "text-red-300"}`}
                    >
                      • {n}
                    </p>
                  ))}
                </div>
                <div
                  className={`rounded-lg p-4 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
                >
                  <p
                    className={`text-sm font-semibold mb-1 ${isLight ? "text-blue-700" : "text-blue-300"}`}
                  >
                    ✅ Will be imported:
                  </p>
                  <p
                    className={`text-sm ${isLight ? "text-blue-600" : "text-blue-400"}`}
                  >
                    {importConflicts.validRows.length} new item
                    {importConflicts.validRows.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div
                className="flex gap-3 px-5 py-4 border-t sticky bottom-0"
                style={{ background: p.modalBg, borderColor: p.bdc }}
              >
                <button
                  onClick={() => setImportConflicts(null)}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    importValidRows(importConflicts.validRows);
                    setImportConflicts(null);
                  }}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition text-white ${p.btnPrimary}`}
                >
                  Import {importConflicts.validRows.length}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Popup */}
        {popup.show && (
          <div
            className={`fixed inset-0 ${p.overlayBg} flex items-center justify-center z-[100] p-4`}
          >
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${popup.type === "success" ? p.successPopupBg : popup.type === "delete" ? p.deletePopupBg : p.errorPopupBg}`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${popup.type === "success" ? p.successIconBg : popup.type === "delete" ? p.deleteIconBg : p.errorIconBg}`}
                >
                  {popup.type === "success" && (
                    <svg
                      className={`w-7 h-7 ${p.successIconColor}`}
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
                      className={`w-7 h-7 ${p.deleteIconColor}`}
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
                      className={`w-7 h-7 ${p.errorIconColor}`}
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
                className={`text-center text-lg font-bold mb-2 ${popup.type === "success" ? p.successPopupText : popup.type === "delete" ? p.deletePopupText : p.errorPopupText}`}
              >
                {popup.title}
              </h3>
              <p className={`text-center text-sm mb-6 ${p.popupMsgText}`}>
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
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition"
                  >
                    {popup.bulkDelete ? "Delete All" : "Delete"}
                  </button>
                  <button
                    onClick={() =>
                      setPopup((prev) => ({ ...prev, show: false }))
                    }
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition ${p.cancelBtnBg}`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPopup((prev) => ({ ...prev, show: false }))}
                  className="w-full px-4 py-2 text-white text-sm font-medium rounded-lg transition bg-blue-600 hover:bg-blue-700"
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
