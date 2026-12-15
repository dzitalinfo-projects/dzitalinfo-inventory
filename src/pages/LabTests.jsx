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
  FaFlask,
  FaExclamationTriangle,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const defaultForm = {
  category_id: "",
  sub_category_id: "",
  test_name: "",
  short_name: "",
  unit: "",
  methodology: "",
  male_range: "",
  female_range: "",
  child_male_range: "",
  child_female_range: "",
  baby_male_range: "",
  baby_female_range: "",
  is_numeric: 1,
  interpretation: "",
  base_price: "",
  tax: "",
  tax_amount: "",
  price: "",
};

const PAGE_SIZES = [10, 25, 50];

export default function LabTests() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [tests, setTests] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterSubCat, setFilterSubCat] = useState("");
  const [selected, setSelected] = useState(new Set());
  // ── NEW: skipped-duplicates alert shown after import ──────────────────────
  const [importSkippedAlert, setImportSkippedAlert] = useState(null);
  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  // ── Theme palette ──────────────────────────────────────────────────────────
  const getThemePalette = () => ({
    pageBg: isLight ? "#f8fafc" : "#0a0f14",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "bg-white" : "bg-slate-900",
    cardBorder: isLight ? "border-slate-200" : "border-slate-700",
    tableHeaderText: isLight
      ? "text-slate-600 font-semibold text-xs uppercase"
      : "text-slate-300 font-semibold text-xs uppercase",
    tableRowEven: isLight ? "bg-white" : "bg-slate-900/50",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-slate-800/50",
    tableRowHover: isLight ? "hover:bg-blue-50" : "hover:bg-slate-700/50",
    tableText: isLight ? "text-slate-700" : "text-slate-300",
    tableTextPrimary: isLight
      ? "text-slate-900 font-medium"
      : "text-white font-medium",
    borderDivider: isLight ? "border-slate-200" : "border-slate-700",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-blue-400"
      : "bg-slate-800 border-slate-600 text-white placeholder-slate-500 focus:ring-blue-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    modalBg: isLight ? "bg-white" : "bg-slate-900",
    modalBorder: isLight ? "border-slate-200" : "border-slate-700",
    overlayBg: isLight ? "bg-black/40" : "bg-black/60",
    successPopupBg: isLight
      ? "bg-green-50 border-green-300"
      : "bg-green-900/30 border-green-600/50",
    successPopupText: isLight ? "text-green-800" : "text-green-300",
    successIconBg: isLight ? "bg-green-100" : "bg-green-900/50",
    successIconColor: isLight ? "text-green-600" : "text-green-400",
    errorPopupBg: isLight
      ? "bg-red-50 border-red-300"
      : "bg-red-900/30 border-red-600/50",
    errorPopupText: isLight ? "text-red-800" : "text-red-300",
    errorIconBg: isLight ? "bg-red-100" : "bg-red-900/50",
    errorIconColor: isLight ? "text-red-600" : "text-red-400",
    popupMsgText: isLight ? "text-slate-600" : "text-slate-300",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    buttonPrimary: "bg-blue-600 hover:bg-blue-700",
    buttonOrange: "bg-orange-600 hover:bg-orange-700",
  });

  const p = getThemePalette();

  // ── Pricing auto-calc ──────────────────────────────────────────────────────
  const handlePriceChange = (field, value) => {
    const updated = { ...form, [field]: value };
    const base = parseFloat(updated.base_price) || 0;
    const tax = parseFloat(updated.tax) || 0;
    const taxAmt = parseFloat(((base * tax) / 100).toFixed(2));
    const total = parseFloat((base + taxAmt).toFixed(2));
    setForm({
      ...updated,
      tax_amount: taxAmt > 0 ? String(taxAmt) : "",
      price: total > 0 ? String(total) : "",
    });
  };

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [testRes, catRes, subCatRes] = await Promise.all([
        fetch(`${API_BASE}/test_master.php`),
        fetch(`${API_BASE}/categories.php`),
        fetch(`${API_BASE}/sub_categories.php`),
      ]);
      setTests(await testRes.json());
      setCategories(await catRes.json());
      setSubCategories(await subCatRes.json());
    } catch {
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
  }, [search, pageSize, filterCat, filterSubCat]);

  // ── Popup ──────────────────────────────────────────────────────────────────
  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  // ── Modal helpers ──────────────────────────────────────────────────────────
  const openAddModal = () => {
    setForm(defaultForm);
    setEditId(null);
    setShowModal(true);
  };

  const openEditModal = (test) => {
    setForm({
      category_id: test.category_id ?? "",
      sub_category_id: test.sub_category_id ?? "",
      test_name: test.test_name ?? "",
      short_name: test.short_name ?? "",
      unit: test.unit ?? "",
      methodology: test.methodology ?? "",
      male_range: test.male_range ?? "",
      female_range: test.female_range ?? "",
      child_male_range: test.child_male_range ?? "",
      child_female_range: test.child_female_range ?? "",
      baby_male_range: test.baby_male_range ?? "",
      baby_female_range: test.baby_female_range ?? "",
      is_numeric: test.is_numeric ?? 1,
      interpretation: test.interpretation ?? "",
      base_price: test.base_price != null ? String(test.base_price) : "",
      tax: test.tax != null ? String(test.tax) : "",
      tax_amount: test.tax_amount != null ? String(test.tax_amount) : "",
      price: test.price != null ? String(test.price) : "",
    });
    setEditId(test.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(defaultForm);
    setEditId(null);
  };

  const handleCategoryChange = (catId) => {
    setForm({ ...form, category_id: catId, sub_category_id: "" });
  };

  const filteredSubCatsForModal = form.category_id
    ? subCategories.filter(
        (s) => String(s.category_id) === String(form.category_id),
      )
    : subCategories;

  // ── Submit ─────────────────────────────────────────────────────────────────
  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!form.test_name.trim()) {
      showPopup("error", "Validation", "Test name is required");
      return;
    }
    if (!form.sub_category_id) {
      showPopup("error", "Validation", "Please select a sub-category");
      return;
    }
    setSubmitting(true);
    try {
      const method = editId ? "PUT" : "POST";
      const url = editId
        ? `${API_BASE}/test_master.php?id=${editId}`
        : `${API_BASE}/test_master.php`;

      let categoryId = form.category_id;
      if (!categoryId && form.sub_category_id) {
        const sub = subCategories.find(
          (s) => String(s.id) === String(form.sub_category_id),
        );
        if (sub) categoryId = sub.category_id;
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, category_id: categoryId }),
      });

      // ── ALWAYS parse JSON so we can see the real error ──────────────────
      const data = await response.json();

      if (response.ok && data.success) {
        closeModal();
        fetchAll();
        showPopup(
          "success",
          "Success!",
          `Lab test ${editId ? "updated" : "created"} successfully!`,
        );
      } else {
        // Show the actual PHP error message in the popup
        const errMsg = data.error || data.message || "Unknown server error";
        showPopup("error", `Error (${response.status})`, errMsg);
        console.error("Server error:", data);
      }
    } catch (err) {
      showPopup("error", "Network Error", err.message || "Request failed");
      console.error("Submit error:", err);
    }
    setSubmitting(false);
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Lab Test?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select tests to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Tests?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
      await fetch(`${API_BASE}/test_master.php?id=${id}`, { method: "DELETE" });
      fetchAll();
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", "Lab test deleted successfully!");
    } catch {
      showPopup("error", "Error", "Failed to delete lab test");
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`${API_BASE}/test_master.php?id=${id}`, { method: "DELETE" }),
        ),
      );
      fetchAll();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", `${count} lab tests deleted!`);
    } catch {
      showPopup("error", "Error", "Failed to delete tests");
    }
  };

  // ── Excel Import — skip duplicates, import rest, show skipped-alert ────────
  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
          raw: false,
        });
        if (rows.length === 0) {
          showPopup("error", "Empty File", "Excel file is empty!");
          return;
        }

        const catNameToId = {};
        categories.forEach((c) => {
          catNameToId[c.category_name.trim().toLowerCase()] = c.id;
        });

        const subCatNameToObj = {};
        subCategories.forEach((s) => {
          subCatNameToObj[s.sub_category_name.trim().toLowerCase()] = {
            id: s.id,
            category_id: s.category_id,
          };
        });

        const existingTests = new Set(
          tests.map((t) => `${t.test_name.toLowerCase()}|${t.sub_category_id}`),
        );

        const missingCategories = new Set();
        const missingSubCategories = [];
        // ── collect skipped duplicates (non-blocking) ───────────────────────
        const skippedDuplicates = [];
        const validRows = [];

        rows.forEach((row) => {
          const catName = (
            row.Category ||
            row.category_name ||
            row["Category Name"] ||
            ""
          ).trim();
          const subCatName = (
            row["Sub-Category"] ||
            row.sub_category_name ||
            row["Sub Category"] ||
            row["Sub Category Name"] ||
            ""
          ).trim();
          const testName = (row["Test Name"] || row.test_name || "").trim();
          if (!testName) return;

          if (catName && !catNameToId[catName.toLowerCase()]) {
            missingCategories.add(catName);
            return;
          }

          const subObj = subCatNameToObj[subCatName.toLowerCase()];
          if (!subObj) {
            const pairKey = `${catName}||${subCatName}`;
            if (!missingSubCategories.find((m) => m.key === pairKey))
              missingSubCategories.push({ key: pairKey, catName, subCatName });
            return;
          }

          const uniqueKey = `${testName.toLowerCase()}|${subObj.id}`;
          if (existingTests.has(uniqueKey)) {
            // ── just record it and move on ─────────────────────────────────
            skippedDuplicates.push(`${testName} (${subCatName || "—"})`);
            return;
          }

          const basePrice =
            parseFloat(row["Base Price"] || row.base_price || 0) || 0;
          const tax = parseFloat(row.Tax || row.tax || 0) || 0;
          const taxAmount = parseFloat(((basePrice * tax) / 100).toFixed(2));
          const price = parseFloat((basePrice + taxAmount).toFixed(2));

          validRows.push({
            category_id:
              subObj.category_id || catNameToId[catName.toLowerCase()] || 0,
            sub_category_id: subObj.id,
            test_name: testName,
            short_name: (row["Short Name"] || row.short_name || "").trim(),
            unit: (row.Units || row.unit || row.Unit || "").trim(),
            methodology: (row.Methodology || row.methodology || "").trim(),
            male_range: String(
              row["Male Range"] || row.male_range || "",
            ).trim(),
            female_range: String(
              row["Female Range"] || row.female_range || "",
            ).trim(),
            child_male_range: String(
              row["Child Male Range"] || row.child_male_range || "",
            ).trim(),
            child_female_range: String(
              row["Child Female Range"] || row.child_female_range || "",
            ).trim(),
            baby_male_range: String(
              row["Baby Male Range"] || row.baby_male_range || "",
            ).trim(),
            baby_female_range: String(
              row["Baby Female Range"] || row.baby_female_range || "",
            ).trim(),
            is_numeric: 1,
            interpretation: (
              row.Interpretation ||
              row.interpretation ||
              ""
            ).trim(),
            base_price: basePrice,
            tax: tax,
            tax_amount: taxAmount,
            price: price,
          });
        });

        // Still block on truly missing categories/sub-cats (data integrity)
        if (missingCategories.size > 0 || missingSubCategories.length > 0) {
          const missList = [
            ...Array.from(missingCategories).map((c) => `Category: "${c}"`),
            ...missingSubCategories.map(
              (s) =>
                `Sub-category: "${s.subCatName}"${s.catName ? ` (under "${s.catName}")` : ""}`,
            ),
          ];
          showPopup(
            "error",
            "Missing Master Data",
            `${missList.slice(0, 3).join(", ")}${missList.length > 3 ? ` +${missList.length - 3} more` : ""} not found in system.`,
          );
          e.target.value = "";
          return;
        }

        // Show skipped alert if any duplicates
        if (skippedDuplicates.length > 0) {
          setImportSkippedAlert(skippedDuplicates);
        }

        if (validRows.length > 0) {
          importValidTests(validRows);
        } else {
          showPopup(
            "error",
            "Nothing to Import",
            "All tests in the file already exist in the database.",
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

  const importValidTests = async (rows) => {
    try {
      const results = await Promise.allSettled(
        rows.map((row) =>
          fetch(`${API_BASE}/test_master.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(row),
          }).then(async (res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          }),
        ),
      );
      const successCount = results.filter(
        (r) => r.status === "fulfilled",
      ).length;
      const failCount = results.filter((r) => r.status === "rejected").length;
      fetchAll();
      if (successCount > 0) {
        showPopup(
          "success",
          "Import Complete! ✅",
          `${successCount} lab test${successCount === 1 ? "" : "s"} imported successfully!${failCount > 0 ? ` (${failCount} failed)` : ""}`,
        );
      } else {
        showPopup("error", "Import Failed", `All ${rows.length} rows failed.`);
      }
    } catch {
      showPopup("error", "Import Error", "Failed to import lab tests");
    }
  };

  // ── Excel Export ───────────────────────────────────────────────────────────
  const handleExcelExport = () => {
    if (tests.length === 0) {
      showPopup("error", "No Data", "No lab tests to export!");
      return;
    }
    const exportData = tests.map((test) => ({
      Category: getCatName(test.category_id),
      "Sub-Category": getSubCatName(test.sub_category_id),
      "Test Name": test.test_name,
      "Short Name": test.short_name || "",
      Units: test.unit || "",
      Methodology: test.methodology || "",
      "Male Range": test.male_range || "N/A",
      "Female Range": test.female_range || "N/A",
      "Child Male Range": test.child_male_range || "N/A",
      "Child Female Range": test.child_female_range || "N/A",
      "Baby Male Range": test.baby_male_range || "N/A",
      "Baby Female Range": test.baby_female_range || "N/A",
      Interpretation: test.interpretation || "",
      "Base Price": test.base_price || 0,
      "Tax (%)": test.tax || 0,
      "Tax Amount": test.tax_amount || 0,
      Price: test.price || 0,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LabTests");
    XLSX.writeFile(wb, `labtests_export_${Date.now()}.xlsx`);
    showPopup("success", "Exported!", `${tests.length} lab tests exported!`);
  };

  // ── Sample Download ────────────────────────────────────────────────────────
  const downloadSample = () => {
    const sampleData = [
      {
        Category: "Hematology",
        "Sub-Category": "CBC",
        "Test Name": "Hemoglobin",
        "Short Name": "Hb",
        Units: "g/dL",
        Methodology: "Colorimetry",
        "Male Range": "13.5 - 17.5",
        "Female Range": "12.0 - 15.5",
        "Child Male Range": "11.0 - 14.0",
        "Child Female Range": "11.0 - 13.5",
        "Baby Male Range": "10.0 - 13.0",
        "Baby Female Range": "10.0 - 13.0",
        Interpretation: "Low levels indicate anemia",
        "Base Price": 127.12,
        "Tax (%)": 18,
        "Tax Amount": 22.88,
        Price: 150,
      },
      {
        Category: "Biochemistry",
        "Sub-Category": "Diabetes",
        "Test Name": "Fasting Blood Sugar",
        "Short Name": "FBS",
        Units: "mg/dL",
        Methodology: "GOD-POD Method",
        "Male Range": "70 - 100",
        "Female Range": "70 - 100",
        "Child Male Range": "70 - 100",
        "Child Female Range": "70 - 100",
        "Baby Male Range": "40 - 90",
        "Baby Female Range": "40 - 90",
        Interpretation: "Values >126 mg/dL indicate Diabetes",
        "Base Price": 169.49,
        "Tax (%)": 18,
        "Tax Amount": 30.51,
        Price: 200,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LabTests");
    XLSX.writeFile(wb, "labtests_sample.xlsx");
    showPopup("success", "Downloaded!", "labtests_sample.xlsx ready!");
  };

  // ── Lookup helpers ─────────────────────────────────────────────────────────
  const getCatName = (id) =>
    categories.find((c) => String(c.id) === String(id))?.category_name || "—";
  const getSubCatName = (id) =>
    subCategories.find((s) => String(s.id) === String(id))?.sub_category_name ||
    "—";

  // ── Filter & Paginate ──────────────────────────────────────────────────────
  const filtered = tests.filter((t) => {
    const matchSearch =
      t.test_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.short_name?.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat
      ? String(t.category_id) === String(filterCat)
      : true;
    const matchSub = filterSubCat
      ? String(t.sub_category_id) === String(filterSubCat)
      : true;
    return matchSearch && matchCat && matchSub;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const filterBarSubCats = filterCat
    ? subCategories.filter((s) => String(s.category_id) === String(filterCat))
    : subCategories;

  // ── Selection ──────────────────────────────────────────────────────────────
  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };
  const isPageFullySelected =
    paginated.length > 0 && paginated.every((t) => selected.has(t.id));
  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      paginated.forEach((t) => next.delete(t.id));
    } else {
      paginated.forEach((t) => next.add(t.id));
    }
    setSelected(next);
  };
  const goTo = (pg) => setPage(Math.min(Math.max(1, pg), totalPages));

  // ── Smart pagination page-number list ─────────────────────────────────────
  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (page >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }
    return [1, "...", page - 1, page, page + 1, "...", totalPages];
  };

  // ── Range display helper ───────────────────────────────────────────────────
  const rangeCell = (male, female, colorClass) => {
    const m = male || "—";
    const f = female || "—";
    return (
      <div className="flex flex-col gap-0.5 text-[10px] leading-tight min-w-[80px]">
        <span className={`flex items-center gap-1 ${colorClass}`}>
          <span className="font-bold opacity-60">M</span>
          <span>{m}</span>
        </span>
        <span className={`flex items-center gap-1 ${colorClass}`}>
          <span className="font-bold opacity-60">F</span>
          <span>{f}</span>
        </span>
      </div>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen p-4 transition-colors duration-300"
      style={{ backgroundColor: p.pageBg }}
    >
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              isLight ? "bg-blue-100" : "bg-blue-900/40"
            }`}
          >
            <FaFlask className={isLight ? "text-blue-600" : "text-blue-400"} />
          </div>
          <div>
            <h1 className={`text-3xl font-bold ${p.headerText}`}>Lab Tests</h1>
            <p className={`text-sm ${p.headerSubText}`}>
              Manage laboratory test master data
            </p>
          </div>
        </div>

        {/* ── Skipped-duplicates alert card ─────────────────────────────────── */}
        {importSkippedAlert && (
          <div
            className={`mb-4 rounded-lg border px-4 py-3 flex gap-3 items-start ${
              isLight
                ? "bg-amber-50 border-amber-300"
                : "bg-amber-900/25 border-amber-600/50"
            }`}
          >
            <FaExclamationTriangle
              className={`mt-0.5 shrink-0 ${
                isLight ? "text-amber-500" : "text-amber-400"
              }`}
              size={15}
            />
            <div className="flex-1 min-w-0">
              <p
                className={`text-sm font-semibold mb-1 ${
                  isLight ? "text-amber-800" : "text-amber-300"
                }`}
              >
                {importSkippedAlert.length} test
                {importSkippedAlert.length > 1 ? "s" : ""} skipped — already
                exist in database
              </p>
              <div
                className={`text-xs flex flex-wrap gap-1 ${
                  isLight ? "text-amber-700" : "text-amber-400"
                }`}
              >
                {importSkippedAlert.map((name, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded-full ${
                      isLight
                        ? "bg-amber-100 text-amber-800"
                        : "bg-amber-800/40 text-amber-300"
                    }`}
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
            <button
              onClick={() => setImportSkippedAlert(null)}
              className={`shrink-0 p-1 rounded transition ${
                isLight
                  ? "text-amber-500 hover:bg-amber-100"
                  : "text-amber-400 hover:bg-amber-800/40"
              }`}
            >
              <FaTimes size={13} />
            </button>
          </div>
        )}
        {/* ── Select All Banner ─────────────────────────────────────────────── */}
        {isPageFullySelected && filtered.length > pageSize && (
          <div
            className={`mb-3 px-4 py-2 rounded-lg flex items-center justify-between text-xs ${
              isLight
                ? "bg-blue-50 border border-blue-200"
                : "bg-blue-900/20 border border-blue-700"
            }`}
          >
            <span className={isLight ? "text-blue-700" : "text-blue-300"}>
              {selected.size === filtered.length
                ? `All ${filtered.length} tests selected`
                : `${selected.size} tests on this page selected`}
            </span>
            {selected.size !== filtered.length ? (
              <button
                onClick={() => setSelected(new Set(filtered.map((t) => t.id)))}
                className="ml-4 font-semibold text-blue-600 hover:underline"
              >
                Select all {filtered.length} tests
              </button>
            ) : (
              <button
                onClick={() => setSelected(new Set())}
                className="ml-4 font-semibold text-blue-600 hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>
        )}
        {/* Action Buttons */}
        <div className="mb-4 flex gap-2 flex-wrap">
          <button
            onClick={openAddModal}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white text-sm transition ${p.buttonPrimary}`}
          >
            <FaPlus size={14} />
            Add Test
          </button>
          <button
            onClick={() =>
              document.getElementById("excel-import-tests").click()
            }
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white text-sm transition ${p.buttonOrange}`}
          >
            <FaFileExcel size={14} />
            Import
          </button>
          <input
            id="excel-import-tests"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />
          <button
            onClick={handleExcelExport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white text-sm bg-green-600 hover:bg-green-700 transition"
          >
            <FaFileExcel size={14} />
            Export
          </button>
          <button
            onClick={downloadSample}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border transition ${
              isLight
                ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                : "bg-slate-700 hover:bg-slate-600 text-white border-slate-600"
            }`}
          >
            <FaDownload size={14} />
            Sample
          </button>
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white text-sm bg-red-600 hover:bg-red-700 transition"
            >
              <FaTrash size={14} />
              Delete ({selected.size})
            </button>
          )}

          {/* Page-size selector */}
          <div className="ml-auto flex items-center gap-2">
            <span className={`text-xs ${p.textMuted}`}>Rows:</span>
            <select
              className={`border rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${p.inputBg}`}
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

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${p.inputBg}`}
              placeholder="Search test name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${p.inputBg}`}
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
          <select
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${p.inputBg}`}
            value={filterSubCat}
            onChange={(e) => setFilterSubCat(e.target.value)}
          >
            <option value="">All Sub-Categories</option>
            {filterBarSubCats.map((s) => (
              <option key={s.id} value={s.id}>
                {s.sub_category_name}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div
          className={`rounded-lg border overflow-hidden ${p.cardBg} ${p.cardBorder}`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr
                  className={`border-b ${p.borderDivider} ${
                    isLight ? "bg-slate-100" : "bg-slate-800/50"
                  }`}
                >
                  <th className="px-3 py-3 text-left w-10">
                    <input
                      type="checkbox"
                      checked={isPageFullySelected}
                      onChange={toggleSelectPage}
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    #
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Test Name
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Short
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Category
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Sub-Category
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Unit
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Type
                  </th>
                  {/* ── Range columns ───────────────────────────────────── */}
                  <th
                    className={`px-3 py-3 text-left ${p.tableHeaderText}`}
                    style={{ color: isLight ? "#2563eb" : "#60a5fa" }}
                  >
                    Adult Range
                  </th>
                  <th
                    className={`px-3 py-3 text-left ${p.tableHeaderText}`}
                    style={{ color: isLight ? "#7c3aed" : "#a78bfa" }}
                  >
                    Child Range
                  </th>
                  <th
                    className={`px-3 py-3 text-left ${p.tableHeaderText}`}
                    style={{ color: isLight ? "#db2777" : "#f472b6" }}
                  >
                    Baby Range
                  </th>
                  <th
                    className={`px-3 py-3 text-left ${p.tableHeaderText}`}
                    style={{ color: "#6366f1" }}
                  >
                    Price (₹)
                  </th>
                  <th className={`px-3 py-3 text-left ${p.tableHeaderText}`}>
                    Interpretation
                  </th>
                  <th className={`px-3 py-3 text-center ${p.tableHeaderText}`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={14}
                      className={`text-center py-12 ${p.textMuted}`}
                    >
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500" />
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={14}
                      className={`text-center py-12 ${p.textMuted} text-sm`}
                    >
                      No lab tests found
                    </td>
                  </tr>
                ) : (
                  paginated.map((test, idx) => {
                    const isSelected = selected.has(test.id);
                    return (
                      <tr
                        key={test.id}
                        className={`border-b ${p.borderDivider} ${
                          isSelected
                            ? isLight
                              ? "bg-blue-50"
                              : "bg-blue-900/20"
                            : idx % 2 === 0
                              ? p.tableRowEven
                              : p.tableRowOdd
                        } ${p.tableRowHover} transition-colors`}
                      >
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleOne(test.id)}
                            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className={`px-3 py-2.5 ${p.tableText} text-xs`}>
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td
                          className={`px-3 py-2.5 ${p.tableTextPrimary} text-xs`}
                        >
                          {test.test_name}
                        </td>
                        <td className={`px-3 py-2.5 ${p.tableText} text-xs`}>
                          {test.short_name || "—"}
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              isLight
                                ? "bg-purple-100 text-purple-700"
                                : "bg-purple-900/40 text-purple-300"
                            }`}
                          >
                            {getCatName(test.category_id)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              isLight
                                ? "bg-blue-100 text-blue-700"
                                : "bg-blue-900/40 text-blue-300"
                            }`}
                          >
                            {getSubCatName(test.sub_category_id)}
                          </span>
                        </td>
                        <td className={`px-3 py-2.5 ${p.tableText} text-xs`}>
                          {test.unit || "—"}
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              Number(test.is_numeric)
                                ? isLight
                                  ? "bg-green-100 text-green-700"
                                  : "bg-green-900/40 text-green-300"
                                : isLight
                                  ? "bg-gray-100 text-gray-700"
                                  : "bg-gray-900/40 text-gray-300"
                            }`}
                          >
                            {Number(test.is_numeric) ? "Numeric" : "Text"}
                          </span>
                        </td>

                        {/* ── Adult range ── */}
                        <td className="px-3 py-2.5">
                          {rangeCell(
                            test.male_range,
                            test.female_range,
                            isLight ? "text-blue-700" : "text-blue-300",
                          )}
                        </td>

                        {/* ── Child range ── */}
                        <td className="px-3 py-2.5">
                          {rangeCell(
                            test.child_male_range,
                            test.child_female_range,
                            isLight ? "text-violet-700" : "text-violet-300",
                          )}
                        </td>

                        {/* ── Baby range ── */}
                        <td className="px-3 py-2.5">
                          {rangeCell(
                            test.baby_male_range,
                            test.baby_female_range,
                            isLight ? "text-pink-600" : "text-pink-300",
                          )}
                        </td>

                        <td
                          className="px-3 py-2.5 text-xs font-bold"
                          style={{ color: "#6366f1" }}
                        >
                          ₹{parseFloat(test.price || 0).toFixed(2)}
                        </td>
                        <td
                          className={`px-3 py-2.5 ${p.tableText} text-xs max-w-[140px]`}
                        >
                          <span
                            className="line-clamp-2"
                            title={test.interpretation || "—"}
                          >
                            {test.interpretation || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => openEditModal(test)}
                              className={`px-2 py-1.5 rounded text-xs font-medium text-white transition ${
                                isLight
                                  ? "bg-blue-500 hover:bg-blue-600"
                                  : "bg-blue-600 hover:bg-blue-700"
                              }`}
                              title="Edit"
                            >
                              <FaEdit size={11} />
                            </button>
                            <button
                              onClick={() => handleDelete(test.id)}
                              className={`px-2 py-1.5 rounded text-xs font-medium text-white transition ${
                                isLight
                                  ? "bg-red-500 hover:bg-red-600"
                                  : "bg-red-600 hover:bg-red-700"
                              }`}
                              title="Delete"
                            >
                              <FaTrash size={11} />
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

          {/* ── Smart Pagination ──────────────────────────────────────────── */}
          {!loading && filtered.length > 0 && (
            <div
              className={`flex items-center justify-between px-4 py-3 border-t ${p.borderDivider} text-xs flex-wrap gap-2`}
            >
              {/* Summary */}
              <div className={p.textMuted}>
                Showing{" "}
                <span className={`font-semibold ${p.textPrimary}`}>
                  {(page - 1) * pageSize + 1}
                </span>
                {" – "}
                <span className={`font-semibold ${p.textPrimary}`}>
                  {Math.min(page * pageSize, filtered.length)}
                </span>
                {" of "}
                <span className={`font-semibold ${p.textPrimary}`}>
                  {filtered.length}
                </span>
              </div>

              {/* Page buttons */}
              <div className="flex items-center gap-1">
                {/* First / Prev */}
                <button
                  onClick={() => goTo(1)}
                  disabled={page === 1}
                  className={`px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed transition ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="First"
                >
                  «
                </button>
                <button
                  onClick={() => goTo(page - 1)}
                  disabled={page === 1}
                  className={`px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed transition ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Previous"
                >
                  <FaChevronLeft size={10} />
                </button>

                {/* Smart page numbers */}
                {getPageNumbers().map((pg, i) =>
                  pg === "..." ? (
                    <span
                      key={`ellipsis-${i}`}
                      className={`px-1 select-none ${p.textMuted}`}
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={pg}
                      onClick={() => goTo(pg)}
                      className={`w-7 h-7 rounded text-xs font-semibold transition ${
                        pg === page
                          ? "bg-blue-600 text-white shadow-sm"
                          : isLight
                            ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            : "bg-slate-700 hover:bg-slate-600 text-white"
                      }`}
                    >
                      {pg}
                    </button>
                  ),
                )}

                {/* Next / Last */}
                <button
                  onClick={() => goTo(page + 1)}
                  disabled={page === totalPages}
                  className={`px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed transition ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Next"
                >
                  <FaChevronRight size={10} />
                </button>
                <button
                  onClick={() => goTo(totalPages)}
                  disabled={page === totalPages}
                  className={`px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed transition ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-slate-700 hover:bg-slate-600 text-white"
                  }`}
                  title="Last"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── MODAL ─────────────────────────────────────────────────────────── */}
        {showModal && (
          <div
            className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm z-50 flex items-center justify-center p-4`}
          >
            <div
              className={`rounded-lg w-full max-w-4xl shadow-2xl max-h-[85vh] overflow-y-auto border ${p.modalBg} ${p.modalBorder}`}
            >
              {/* Modal Header */}
              <div
                className={`flex items-center justify-between px-5 py-3 border-b sticky top-0 ${p.modalBg} ${p.borderDivider} bg-opacity-95 backdrop-blur`}
              >
                <h2 className={`text-base font-semibold ${p.headerText}`}>
                  {editId ? "Edit Lab Test" : "Add Lab Test"}
                </h2>
                <button
                  onClick={closeModal}
                  className={`${p.textMuted} p-1 hover:${
                    isLight ? "bg-slate-100" : "bg-slate-800"
                  } rounded transition`}
                >
                  <FaTimes size={18} />
                </button>
              </div>

              <div className="px-5 py-4 space-y-4">
                {/* SECTION 1 - TEST INFO */}
                <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                  <div
                    className={`text-xs font-bold ${
                      isLight ? "text-blue-600" : "text-blue-400"
                    }`}
                  >
                    TEST INFO
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Test Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="Hemoglobin"
                        value={form.test_name}
                        onChange={(e) =>
                          setForm({ ...form, test_name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Short Name
                      </label>
                      <input
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="Hb"
                        value={form.short_name}
                        onChange={(e) =>
                          setForm({ ...form, short_name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        value={form.category_id}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                      >
                        <option value="">Select</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.category_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Sub-Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        value={form.sub_category_id}
                        onChange={(e) =>
                          setForm({ ...form, sub_category_id: e.target.value })
                        }
                      >
                        <option value="">Select</option>
                        {filteredSubCatsForModal.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.sub_category_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Unit
                      </label>
                      <input
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="g/dL"
                        value={form.unit}
                        onChange={(e) =>
                          setForm({ ...form, unit: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Methodology
                      </label>
                      <input
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="Colorimetry"
                        value={form.methodology}
                        onChange={(e) =>
                          setForm({ ...form, methodology: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Result Type
                      </label>
                      <select
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        value={form.is_numeric}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            is_numeric: Number(e.target.value),
                          })
                        }
                      >
                        <option value={1}>Numeric</option>
                        <option value={0}>Text</option>
                      </select>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Interpretation
                      </label>
                      <input
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="Notes…"
                        value={form.interpretation}
                        onChange={(e) =>
                          setForm({ ...form, interpretation: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2 - REFERENCE RANGES */}
                <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                  <div
                    className={`text-xs font-bold ${
                      isLight ? "text-purple-600" : "text-purple-400"
                    }`}
                  >
                    REFERENCE RANGES
                  </div>
                  {[
                    {
                      label: "Adult",
                      color: isLight ? "text-blue-600" : "text-blue-400",
                      mKey: "male_range",
                      fKey: "female_range",
                      mPh: "13.5 - 17.5",
                      fPh: "12.0 - 15.5",
                    },
                    {
                      label: "Child",
                      color: isLight ? "text-blue-600" : "text-blue-400",
                      mKey: "child_male_range",
                      fKey: "child_female_range",
                      mPh: "11.0 - 14.0",
                      fPh: "11.0 - 13.5",
                    },
                    {
                      label: "Baby",
                      color: isLight ? "text-pink-600" : "text-pink-400",
                      mKey: "baby_male_range",
                      fKey: "baby_female_range",
                      mPh: "10.0 - 13.0",
                      fPh: "10.0 - 13.0",
                    },
                  ].map(({ label, color, mKey, fKey, mPh, fPh }) => (
                    <div key={label}>
                      <div className={`text-xs font-semibold mb-2 ${color}`}>
                        {label}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                          >
                            Male
                          </label>
                          <input
                            className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                            placeholder={mPh}
                            value={form[mKey]}
                            onChange={(e) =>
                              setForm({ ...form, [mKey]: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label
                            className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                          >
                            Female
                          </label>
                          <input
                            className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                            placeholder={fPh}
                            value={form[fKey]}
                            onChange={(e) =>
                              setForm({ ...form, [fKey]: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* SECTION 3 - PRICING */}
                <div className="space-y-3">
                  <div
                    className={`text-xs font-bold ${
                      isLight ? "text-green-600" : "text-green-400"
                    }`}
                  >
                    PRICING
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Base Price (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="0.00"
                        value={form.base_price}
                        onChange={(e) =>
                          handlePriceChange("base_price", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Tax (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        max="100"
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 ${p.inputBg}`}
                        placeholder="0"
                        value={form.tax}
                        onChange={(e) =>
                          handlePriceChange("tax", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Tax Amount (₹)
                      </label>
                      <div
                        className={`w-full border rounded px-2.5 py-1.5 text-xs font-semibold ${
                          isLight
                            ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                            : "bg-yellow-900/20 text-yellow-300 border-yellow-700/50"
                        }`}
                      >
                        ₹{parseFloat(form.tax_amount || 0).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${p.textMuted}`}
                      >
                        Final Price (₹){" "}
                        <span className="text-green-500">Edit</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className={`w-full border rounded px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-green-500 font-semibold ${
                          isLight
                            ? "bg-green-50 border-green-300 text-green-700"
                            : "bg-green-900/20 border-green-600 text-green-300"
                        }`}
                        placeholder="0.00"
                        value={form.price}
                        onChange={(e) =>
                          setForm({ ...form, price: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                className={`flex gap-2 px-5 py-3 border-t sticky bottom-0 ${p.modalBg} ${p.borderDivider} bg-opacity-95 backdrop-blur`}
              >
                <button
                  onClick={closeModal}
                  className={`flex-1 py-2 rounded text-xs font-medium transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className={`flex-1 py-2 rounded text-xs font-medium text-white transition disabled:opacity-50 ${p.buttonPrimary}`}
                >
                  {submitting ? "Saving…" : editId ? "Update" : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Popup ─────────────────────────────────────────────────────────── */}
        {popup.show && (
          <div
            className={`fixed inset-0 ${p.overlayBg} flex items-center justify-center z-[100] p-4`}
          >
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${
                popup.type === "success" ? p.successPopupBg : p.errorPopupBg
              }`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    popup.type === "success" ? p.successIconBg : p.errorIconBg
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
                  {(popup.type === "error" || popup.type === "delete") && (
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
                    Delete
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
                  className={`w-full px-4 py-2 text-white text-sm font-medium rounded-lg transition ${p.buttonPrimary}`}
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
