import React, { useState, useEffect } from "react";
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
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const defaultForm = {
  sub_category_name: "",
  category_id: "",
};

const PAGE_SIZES = [10, 25, 50];

export default function SubCategories() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [subCategories, setSubCategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");

  // Selection state
  const [selected, setSelected] = useState(new Set());
  const [importConflicts, setImportConflicts] = useState(null);

  // Popup state
  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  // ✅ DYNAMIC THEME PALETTE
  const getThemePalette = () => ({
    pageBg: isLight
      ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
      : "linear-gradient(to bottom, #0a0f14, #0f1419, #1a1f2e)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight
      ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
      : "linear-gradient(to bottom, #1a2332, #0f1419)",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
    tableBg: isLight ? "#f8fafc" : "#0a0f14",
    tableHeaderText: isLight ? "text-slate-700" : "text-white",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#1a2332]",
    tableRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-[#0a0f14]",
    tableText: isLight ? "text-slate-700" : "text-slate-300",
    tableTextPrimary: isLight
      ? "text-slate-900 font-medium"
      : "text-white font-medium",
    borderDivider: isLight ? "border-slate-200" : "border-[#2d3e5f]",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-sky-400"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500 focus:ring-blue-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    modalBg: isLight
      ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
      : "linear-gradient(to bottom, #1a2332, #0f1419)",
    modalBorder: isLight ? "border-slate-200" : "border-[#2d3e5f]",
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
    closeBtnBg: "bg-blue-600 hover:bg-blue-700",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    buttonPrimary: isLight
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50",
    buttonOrange: "bg-orange-600 hover:bg-orange-700",
  });

  const p = getThemePalette();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [subRes, catRes] = await Promise.all([
        fetch(`${API_BASE}/sub_categories.php`),
        fetch(`${API_BASE}/categories.php`),
      ]);
      setSubCategories(await subRes.json());
      setCategories(await catRes.json());
    } catch (err) {
      console.error(err);
      showPopup("error", "Error", "Failed to fetch data");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, pageSize, filterCat]);

  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  const openAddModal = () => {
    setForm(defaultForm);
    setEditId(null);
    setShowModal(true);
  };

  const openEditModal = (sub) => {
    setForm({
      sub_category_name: sub.sub_category_name || "",
      category_id: sub.category_id || "",
    });
    setEditId(sub.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(defaultForm);
    setEditId(null);
  };

  const handleSubmit = async () => {
    if (!form.sub_category_name.trim()) {
      showPopup("error", "Validation", "Sub-category name is required");
      return;
    }
    if (!form.category_id) {
      showPopup("error", "Validation", "Please select a parent category");
      return;
    }
    setSubmitting(true);
    try {
      const method = editId ? "PUT" : "POST";
      const url = editId
        ? `${API_BASE}/sub_categories.php?id=${editId}`
        : `${API_BASE}/sub_categories.php`;
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (response.ok) {
        closeModal();
        fetchAll();
        showPopup(
          "success",
          "Success!",
          `Sub-category ${editId ? "updated" : "created"} successfully!`,
        );
      } else {
        showPopup("error", "Error", "Failed to save sub-category");
      }
    } catch (err) {
      console.error(err);
      showPopup("error", "Error", "Failed to save sub-category");
    }
    setSubmitting(false);
  };

  const handleDelete = (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Sub-Category?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup(
        "error",
        "No Selection",
        "Please select sub-categories to delete",
      );
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Sub-Categories?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/sub_categories.php?id=${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchAll();
        setPopup((prev) => ({ ...prev, show: false }));
        showPopup("success", "Deleted!", "Sub-category deleted successfully!");
      }
    } catch (err) {
      console.error(err);
      showPopup("error", "Error", "Failed to delete sub-category");
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`${API_BASE}/sub_categories.php?id=${id}`, {
            method: "DELETE",
          }),
        ),
      );
      fetchAll();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", `${count} sub-categories deleted!`);
    } catch (err) {
      console.error(err);
      showPopup("error", "Error", "Failed to delete sub-categories");
    }
  };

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

        // Create a map of category names to IDs for lookup
        const categoryNameToId = {};
        categories.forEach((cat) => {
          categoryNameToId[cat.category_name.toLowerCase()] = cat.id;
        });

        // Extract existing sub-categories for duplicate check
        const existingSubCats = new Set(
          subCategories.map((s) =>
            `${s.sub_category_name.toLowerCase()}|${s.category_id}`.toLowerCase(),
          ),
        );

        // Separate conflicts and valid rows
        const conflicts = [];
        const validRows = [];

        rows.forEach((row) => {
          const subName =
            row.sub_category_name ||
            row["Sub Category Name"] ||
            row["Sub-Category"] ||
            "";
          const catName =
            row.category_name || row["Category"] || row["Category Name"] || "";

          if (!subName.trim() || !catName.trim()) {
            console.warn("Skipping row - missing data:", row);
            return;
          }

          // Get category ID from category name
          const catId = categoryNameToId[catName.toLowerCase()];
          if (!catId) {
            console.warn(`Category not found: ${catName}`);
            return;
          }

          const uniqueKey = `${subName.toLowerCase()}|${catId}`.toLowerCase();
          if (existingSubCats.has(uniqueKey)) {
            conflicts.push(`${subName} (${catName})`);
          } else {
            validRows.push({
              sub_category_name: subName.trim(),
              category_id: catId,
              category_name: catName.trim(),
            });
          }
        });

        // Show conflicts modal if any exist
        if (conflicts.length > 0) {
          setImportConflicts({
            conflicts,
            validRows,
            totalRows: rows.length,
          });
          return;
        }

        // Import all valid rows if no conflicts
        if (validRows.length > 0) {
          importValidSubCategories(validRows);
        } else {
          showPopup(
            "error",
            "All Duplicates",
            "All sub-categories in the file already exist!",
          );
        }

        e.target.value = "";
      } catch (error) {
        console.error("Excel parse error:", error);
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const importValidSubCategories = async (rows) => {
    try {
      let successCount = 0;
      await Promise.all(
        rows.map(async (row) => {
          try {
            const response = await fetch(`${API_BASE}/sub_categories.php`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sub_category_name: row.sub_category_name,
                category_id: row.category_id,
              }),
            });
            if (response.ok) successCount++;
          } catch (err) {
            console.error("Error importing row:", err);
          }
        }),
      );
      fetchAll();
      showPopup(
        "success",
        "Import Complete! ✅",
        `${successCount} sub-categories imported successfully!`,
      );
    } catch (error) {
      console.error("Import error:", error);
      showPopup("error", "Import Error", "Failed to import sub-categories");
    }
  };

  const downloadSample = () => {
    const sampleData = [
      {
        category_name: "Hematology",
        sub_category_name: "Complete Blood Count",
      },
      { category_name: "Hematology", sub_category_name: "Coagulation" },
      { category_name: "Biochemistry", sub_category_name: "Diabetes" },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sub-Categories");
    XLSX.writeFile(wb, "subcategories_sample.xlsx");
    showPopup(
      "success",
      "Sample Downloaded!",
      "subcategories_sample.xlsx ready!",
    );
  };

  const getCategoryName = (id) =>
    categories.find((c) => c.id == id)?.category_name || "—";

  const filtered = subCategories.filter((s) => {
    const matchSearch = s.sub_category_name
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchCat = filterCat
      ? String(s.category_id) === String(filterCat)
      : true;
    return matchSearch && matchCat;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const goTo = (p) => setPage(Math.min(Math.max(1, p), totalPages));

  const pageNumbers = () => {
    const delta = 2;
    const range = [];
    for (
      let i = Math.max(1, page - delta);
      i <= Math.min(totalPages, page + delta);
      i++
    )
      range.push(i);
    return range;
  };

  // ── Selection helpers ─────────────────────────────────────
  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const isPageFullySelected =
    paginated.length > 0 && paginated.every((s) => selected.has(s.id));
  const isAllSelected =
    filtered.length > 0 && selected.size === filtered.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      paginated.forEach((s) => next.delete(s.id));
    } else {
      paginated.forEach((s) => next.add(s.id));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((s) => s.id)));
    }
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
            Sub-Categories
          </h1>
          <p className={`text-sm sm:text-base ${p.headerSubText}`}>
            Manage product sub-categories
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={openAddModal}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonPrimary}`}
          >
            <FaPlus className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Add Sub-Category</span>
            <span className="sm:hidden">Add</span>
          </button>

          <button
            onClick={() => document.getElementById("excel-import").click()}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonOrange}`}
          >
            <FaFileExcel className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Import</span>
          </button>

          <input
            id="excel-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />

          <button
            onClick={downloadSample}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-6 py-2.5 border rounded-lg font-medium transition text-sm ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                : "bg-slate-700 hover:bg-slate-600 text-white border-slate-600"
            }`}
          >
            <FaDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Sample</span>
          </button>

          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center justify-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm bg-red-600 hover:bg-red-700"
            >
              <FaTrash className="text-xs sm:text-sm" />{" "}
              <span className="hidden sm:inline">Delete</span> ({selected.size})
            </button>
          )}
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
              placeholder="Search sub-categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className={`border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.category_name}
              </option>
            ))}
          </select>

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

        {/* ── Selection Banner ─────────────────────────────── */}
        {selected.size > 0 && (
          <div
            className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
          >
            <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto">
              <span
                className={`flex items-center gap-2 text-sm font-semibold ${isLight ? "text-blue-700" : "text-blue-300"}`}
              >
                <FaCheckSquare />
                {selected.size} selected
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${isAllSelected ? (isLight ? "bg-green-100 text-green-700" : "bg-green-900/40 text-green-300") : isLight ? "bg-blue-100 text-blue-700" : "bg-blue-800/50 text-blue-300"}`}
              >
                {isAllSelected
                  ? `All ${filtered.length} sub-categories`
                  : `${selected.size} of ${filtered.length}`}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              {!isAllSelected && (
                <button
                  onClick={toggleSelectAll}
                  className={`text-xs px-2 sm:px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
                >
                  Select all
                </button>
              )}
              {isAllSelected && (
                <button
                  onClick={() => setSelected(new Set())}
                  className={`text-xs px-2 sm:px-3 py-1 rounded-lg border font-medium transition whitespace-nowrap ${isLight ? "border-slate-300 text-slate-600 hover:bg-slate-100" : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"}`}
                >
                  Deselect all
                </button>
              )}
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-1 text-xs px-2 sm:px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition whitespace-nowrap"
              >
                <FaTrash size={10} />{" "}
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-2 sm:px-3 py-2 rounded-lg font-medium transition whitespace-nowrap ${isLight ? "bg-slate-200 hover:bg-slate-300 text-slate-600" : "bg-slate-700 hover:bg-slate-600 text-slate-300"}`}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Table Container - Responsive */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: p.cardBg, border: p.cardBorder }}
        >
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead
                style={{ background: isLight ? "#f1f5f9" : "#0d1218" }}
                className={`${p.tableHeaderText} uppercase text-xs font-semibold`}
              >
                <tr>
                  <th
                    className={`px-4 py-4 text-left w-12 border-b ${p.borderDivider}`}
                  >
                    <input
                      type="checkbox"
                      checked={isPageFullySelected}
                      ref={(el) => {
                        if (el)
                          el.indeterminate =
                            isIndeterminate &&
                            paginated.some((s) => selected.has(s.id));
                      }}
                      onChange={toggleSelectPage}
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                      title="Select / deselect this page"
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
                    Sub-Category Name
                  </th>
                  <th
                    className={`px-4 py-4 text-left border-b ${p.borderDivider}`}
                  >
                    Category
                  </th>
                  <th
                    className={`px-4 py-4 text-center w-24 border-b ${p.borderDivider}`}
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
                      {search || filterCat
                        ? "No results match your filters."
                        : `No sub-categories yet. Click "Add Sub-Category" to start.`}
                    </td>
                  </tr>
                ) : (
                  paginated.map((sub, idx) => {
                    const isSelected = selected.has(sub.id);
                    return (
                      <tr
                        key={sub.id}
                        className={`border-b ${p.borderDivider} ${isSelected ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd} ${p.tableRowHover} transition-colors`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleOne(sub.id)}
                            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td
                          className={`px-4 py-4 ${p.textMuted} text-xs font-mono`}
                        >
                          {(page - 1) * pageSize + idx + 1}
                        </td>

                        <td
                          className={`px-4 py-4 font-medium ${p.tableTextPrimary}`}
                        >
                          {sub.sub_category_name}
                        </td>

                        <td className={`px-4 py-4 ${p.tableText} text-xs`}>
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${isLight ? "bg-blue-100 text-blue-700" : "bg-blue-900/40 text-blue-300"}`}
                          >
                            {getCategoryName(sub.category_id)}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => openEditModal(sub)}
                              title="Edit"
                              className={`px-3 py-2 rounded text-xs transition flex items-center gap-1 font-medium bg-yellow-600 hover:bg-yellow-700 text-white`}
                            >
                              <FaEdit /> Edit
                            </button>
                            <button
                              onClick={() => handleDelete(sub.id)}
                              title="Delete"
                              className={`px-3 py-2 rounded text-xs transition flex items-center gap-1 font-medium bg-red-600 hover:bg-red-700 text-white`}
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

          {/* Mobile Card View */}
          <div className="md:hidden">
            {loading ? (
              <div className={`text-center py-12 ${p.textMuted}`}>
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mb-2" />
                <p className="text-sm mt-1">Loading…</p>
              </div>
            ) : paginated.length === 0 ? (
              <div className={`text-center py-12 ${p.textMuted} text-sm px-4`}>
                {search || filterCat
                  ? "No results match your filters."
                  : `No sub-categories yet. Click "Add Sub-Category" to start.`}
              </div>
            ) : (
              <div
                className="divide-y"
                style={{ borderColor: p.borderDivider.split(" ")[1] }}
              >
                {paginated.map((sub, idx) => {
                  const isSelected = selected.has(sub.id);
                  return (
                    <div
                      key={sub.id}
                      className={`p-4 transition-colors ${isSelected ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd}`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(sub.id)}
                          className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h3
                              className={`font-semibold text-sm ${p.tableTextPrimary} truncate`}
                            >
                              {sub.sub_category_name}
                            </h3>
                            <span
                              className={`text-xs px-2 py-1 rounded whitespace-nowrap ${p.textMuted}`}
                            >
                              #{(page - 1) * pageSize + idx + 1}
                            </span>
                          </div>
                          <span
                            className={`inline-block px-2 py-1 rounded text-xs font-medium ${isLight ? "bg-blue-100 text-blue-700" : "bg-blue-900/40 text-blue-300"}`}
                          >
                            {getCategoryName(sub.category_id)}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(sub)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                        >
                          <FaEdit className="text-xs" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                        >
                          <FaTrash className="text-xs" /> Delete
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
              style={{
                background: isLight
                  ? "rgba(248, 250, 252, 0.5)"
                  : "rgba(13, 18, 24, 0.5)",
              }}
            >
              <p className={`text-xs ${p.textMuted}`}>
                Showing{" "}
                <span className={p.tableTextPrimary}>
                  {(page - 1) * pageSize + 1}
                </span>
                {" – "}
                <span className={p.tableTextPrimary}>
                  {Math.min(page * pageSize, filtered.length)}
                </span>
                {" of "}
                <span className={p.tableTextPrimary}>{filtered.length}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1">
                <button
                  onClick={() => goTo(1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="First page"
                >
                  «
                </button>
                <button
                  onClick={() => goTo(page - 1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Previous page"
                >
                  <FaChevronLeft size={9} />
                </button>
                {pageNumbers().map((p) => (
                  <button
                    key={p}
                    onClick={() => goTo(p)}
                    className={`w-7 h-7 rounded text-xs font-semibold transition ${
                      p === page
                        ? "bg-blue-600 text-white"
                        : isLight
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          : "bg-slate-700 hover:bg-slate-600 text-white"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => goTo(page + 1)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Next page"
                >
                  <FaChevronRight size={9} />
                </button>
                <button
                  onClick={() => goTo(totalPages)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Last page"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div
            className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4`}
          >
            <div
              className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md shadow-2xl max-h-[92vh] overflow-y-auto"
              style={{ background: p.modalBg, border: p.modalBorder }}
            >
              <div
                className={`flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10`}
                style={{
                  background: p.modalBg,
                  borderColor: p.modalBorder.split(" ")[2],
                }}
              >
                <h2 className={`text-lg font-semibold ${p.headerText}`}>
                  {editId ? "Edit Sub-Category" : "Add Sub-Category"}
                </h2>
                <button
                  onClick={closeModal}
                  className={`${p.textMuted} transition p-1 rounded-md`}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="px-5 py-5 flex flex-col gap-4">
                {/* Sub-Category Name */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Sub-Category Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    placeholder="e.g. Complete Blood Count"
                    value={form.sub_category_name}
                    onChange={(e) =>
                      setForm({ ...form, sub_category_name: e.target.value })
                    }
                  />
                </div>

                {/* Category */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Category <span className="text-red-400">*</span>
                  </label>
                  <select
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="flex gap-3 px-5 py-4 border-t sticky bottom-0"
                style={{
                  background: p.modalBg,
                  borderColor: p.modalBorder.split(" ")[2],
                }}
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
                  className={`flex-1 py-2.5 rounded-lg font-medium transition disabled:opacity-50 text-white ${p.buttonPrimary}`}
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
              style={{ background: p.modalBg, border: p.modalBorder }}
            >
              <div
                className="flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10"
                style={{
                  background: p.modalBg,
                  borderColor: isLight ? "#e2e8f0" : "#2d3e5f",
                }}
              >
                <h2 className={`text-lg font-semibold ${p.headerText}`}>
                  Duplicate Sub-Categories Found ⚠️
                </h2>
                <button
                  onClick={() => setImportConflicts(null)}
                  className={`${p.textMuted} p-1 rounded-md`}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="px-5 py-5 flex flex-col gap-4">
                <p className={`text-sm ${p.textMuted}`}>
                  The following sub-categories already exist and will be
                  skipped:
                </p>

                <div
                  className={`rounded-lg p-4 max-h-48 overflow-y-auto border ${isLight ? "bg-red-50 border-red-200" : "bg-red-900/20 border-red-500/30"}`}
                >
                  <ul className="space-y-2">
                    {importConflicts.conflicts.map((name, idx) => (
                      <li
                        key={idx}
                        className={`text-sm font-medium ${isLight ? "text-red-700" : "text-red-300"}`}
                      >
                        • {name}
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={`rounded-lg p-4 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
                >
                  <p
                    className={`text-sm font-semibold ${isLight ? "text-blue-700" : "text-blue-300"} mb-2`}
                  >
                    ✅ Will be imported:
                  </p>
                  <p
                    className={`text-sm ${isLight ? "text-blue-600" : "text-blue-400"}`}
                  >
                    {importConflicts.validRows.length} new sub-categor
                    {importConflicts.validRows.length === 1 ? "y" : "ies"}
                  </p>
                </div>
              </div>

              <div
                className="flex gap-3 px-5 py-4 border-t sticky bottom-0"
                style={{
                  background: p.modalBg,
                  borderColor: isLight ? "#e2e8f0" : "#2d3e5f",
                }}
              >
                <button
                  onClick={() => setImportConflicts(null)}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    importValidSubCategories(importConflicts.validRows);
                    setImportConflicts(null);
                  }}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition text-white ${p.buttonPrimary}`}
                >
                  Import {importConflicts.validRows.length} Sub-Categories
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Popup Modal */}
        {popup.show && (
          <div
            className={`fixed inset-0 ${p.overlayBg} flex items-center justify-center z-[100] p-4`}
          >
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${
                popup.type === "success"
                  ? p.successPopupBg
                  : popup.type === "delete"
                    ? p.deletePopupBg
                    : p.errorPopupBg
              }`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    popup.type === "success"
                      ? p.successIconBg
                      : popup.type === "delete"
                        ? p.deleteIconBg
                        : p.errorIconBg
                  }`}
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
                className={`text-center text-lg font-bold mb-2 ${
                  popup.type === "success"
                    ? p.successPopupText
                    : popup.type === "delete"
                      ? p.deletePopupText
                      : p.errorPopupText
                }`}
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
                  className={`w-full px-4 py-2 text-white text-sm font-medium rounded-lg transition ${p.closeBtnBg}`}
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
