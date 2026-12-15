import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";
import { SearchSelect } from "../components/SearchSelect";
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
import { FiLoader } from "react-icons/fi";

const PAGE_SIZES = [10, 25, 50];

export default function Products() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [taxCategories, setTaxCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [selectAllMode, setSelectAllMode] = useState("current");

  // ── NEW: importing overlay state ────────────────────────
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ done: 0, total: 0 });

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    shortten_name: "",
    manufacturer: "",
    group: "",
    hsn_code: "",
    shorten_remainder: "",
    tax: "",
    status: "",
    brand_id: "",
    brand_name: "",
    mrp: "",
    sale_price: "",
  });

  // ── Theme palette ────────────────────────────────────────
  const c = {
    pageBg: isLight
      ? "linear-gradient(135deg,#f8fafc 0%,#f1f5f9 50%,#e2e8f0 100%)"
      : "linear-gradient(to bottom,#0a0f14,#0f1419,#1a1f2e)",
    cardBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
    tableBg: isLight ? "#f8fafc" : "#0a0f14",
    headerText: isLight ? "#0f172a" : "#f1f5f9",
    subText: isLight ? "#64748b" : "#94a3b8",
    borderColor: isLight ? "#e2e8f0" : "#2d3e5f",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
    tableHeaderText: isLight ? "text-slate-700" : "text-white",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#1a2332]",
    tableRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-[#0a0f14]",
    tableText: isLight ? "text-slate-700" : "text-slate-300",
    tableTextPrimary: isLight
      ? "text-slate-900 font-medium"
      : "text-white font-medium",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    modalBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    exportBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-700 hover:bg-slate-600 text-white border border-slate-600",
    cancelBtn: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    paginText: isLight ? "text-slate-500" : "text-slate-400",
    paginBg: isLight ? "rgba(248,250,252,0.5)" : "rgba(13,18,24,0.5)",
    statusActive: isLight
      ? "bg-green-100 text-green-700"
      : "bg-green-500/20 text-green-400",
    statusInactive: isLight
      ? "bg-red-100 text-red-600"
      : "bg-red-500/20 text-red-400",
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
  };

  // ── Fetch ────────────────────────────────────────────────
  useEffect(() => {
    fetchProducts();
    fetchGroups();
    fetchManufacturers();
    fetchTaxCategories();
    fetchBrands();
  }, []);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
    setSelectAllMode("current");
  }, [search, pageSize]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/products.php?action=get`);
      if (res.data.status === "success") {
        setProducts(res.data.data || []);
        setError("");
      } else setError(res.data.message || "Failed to fetch products");
    } catch (err) {
      setError("Error: " + err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };
  const fetchGroups = async () => {
    try {
      const r = await axios.get(`${API_BASE}/groups.php?action=get`);
      if (r.data.status === "success") setGroups(r.data.data || []);
    } catch {}
  };
  const fetchManufacturers = async () => {
    try {
      const r = await axios.get(`${API_BASE}/manufacturers.php?action=get`);
      if (r.data.status === "success") setManufacturers(r.data.data || []);
    } catch {}
  };
  const fetchTaxCategories = async () => {
    try {
      const r = await axios.get(`${API_BASE}/tax.php`);
      if (r.data.status === "success") setTaxCategories(r.data.data || []);
    } catch {}
  };
  const fetchBrands = async () => {
    try {
      const r = await axios.get(`${API_BASE}/brands.php?action=get`);
      if (r.data.status === "success") setBrands(r.data.data || []);
    } catch {}
  };

  // ── Options ──────────────────────────────────────────────
  const mfrOptions = manufacturers.map((m) => ({
    value: String(m.id),
    label: m.name,
  }));
  const groupOptions = groups.map((g) => ({
    value: String(g.id),
    label: g.name || String(g.id),
  }));
  const taxOptions = taxCategories.map((t) => ({
    value: String(t.id),
    label: `${t.tax}%`,
    taxValue: String(t.tax),
  }));
  const brandOptions = brands.map((b) => ({
    value: String(b.id),
    label: b.name,
  }));
  const statusOptions = [
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ];

  const resolveTaxValue = (taxId) => {
    if (!taxId || taxId === "") return "";
    const opt = taxOptions.find((t) => t.value === String(taxId));
    return opt ? opt.taxValue : taxId;
  };

  // ── Popup ────────────────────────────────────────────────
  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  // ── Instant Tax Creation ─────────────────────────────────
  const handleCreateTax = async (rawQuery) => {
    const cleaned = rawQuery.replace(/%/g, "").trim();
    const num = parseFloat(cleaned);
    if (isNaN(num) || num < 0 || num > 100) {
      showPopup("error", "Invalid Tax", "Enter a number between 0 and 100");
      return null;
    }
    try {
      const res = await axios.post(`${API_BASE}/tax.php?action=create`, {
        tax: num,
      });
      if (res.data.status === "success") {
        const newTax = { id: res.data.id, tax: num };
        setTaxCategories((prev) => [...prev, newTax]);
        showPopup("success", "Tax Added!", `${num}% tax added`);
        return {
          value: String(res.data.id),
          label: `${num}%`,
          taxValue: String(num),
        };
      }
    } catch (err) {
      showPopup("error", "Error", "Could not save tax: " + err.message);
    }
    return null;
  };

  // ── Modal ────────────────────────────────────────────────
  const openAddModal = () => {
    setFormData({
      name: "",
      shortten_name: "",
      manufacturer: "",
      group: "",
      hsn_code: "",
      shorten_remainder: "",
      tax: "",
      status: "",
      brand_id: "",
      brand_name: "",
      mrp: "",
      sale_price: "",
    });
    setEditingId(null);
    setShowModal(true);
  };

  const handleEdit = (product) => {
    const matchedTax = taxCategories.find(
      (t) => parseFloat(t.tax) === parseFloat(product.tax),
    );
    setFormData({
      name: product.name || "",
      shortten_name: product.shortten_name || "",
      manufacturer: String(product.manufacturer_id || ""),
      group: String(product.group_id || ""),
      hsn_code: product.hsn_code || "",
      shorten_remainder: product.shorten_remainder || "",
      tax: matchedTax ? String(matchedTax.id) : "",
      status: String(product.status ?? ""),
      brand_id: String(product.brand_id || ""),
      brand_name: product.brand_name || "",
      mrp:
        product.mrp !== null && product.mrp !== undefined
          ? String(product.mrp)
          : "",
      sale_price:
      product.sale_price !== null && product.sale_price !== undefined
        ? String(product.sale_price)
        : "",
    });
    setEditingId(product.id);
    setShowModal(true);
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      showPopup("error", "Validation Error", "Product Name is required");
      return;
    }
    try {
      const taxValueToSend = resolveTaxValue(formData.tax);
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/products.php?action=${action}&id=${editingId}`
        : `${API_BASE}/products.php?action=${action}`;

      await axios.post(url, {
        ...formData,
        tax: taxValueToSend,
      });

      fetchProducts();
      resetForm();
      showPopup(
        "success",
        "Success!",
        `Product ${editingId ? "updated" : "added"} successfully!`,
      );
    } catch (err) {
      showPopup("error", "Error", "Error saving product: " + err.message);
    }
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = (id) =>
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Product?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select products to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Products?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/products.php?action=delete`, {
        data: { id },
      });
      fetchProducts();
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", "Product deleted successfully!");
    } catch (err) {
      showPopup("error", "Error", "Error deleting: " + err.message);
    }
  };

  // ── NEW: Instant bulk delete via single API call ──────────
  const confirmBulkDelete = async () => {
    const ids = Array.from(selected);
    setPopup((prev) => ({ ...prev, show: false }));
    try {
      await axios.delete(`${API_BASE}/products.php?action=bulk_delete`, {
        data: { ids },
      });
      // Optimistic UI — remove from state instantly, no refetch wait
      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
      setSelected(new Set());
      showPopup(
        "success",
        "Deleted!",
        `${ids.length} product(s) deleted successfully!`,
      );
    } catch (err) {
      showPopup("error", "Error", "Error deleting products: " + err.message);
      fetchProducts(); // refetch to restore correct state on error
    }
  };

  // ── Selection & Pagination ────────────────────────────────
  const filteredProducts = products.filter(
    (p) =>
      (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.shortten_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.manufacturer || "").toLowerCase().includes(search.toLowerCase()),
  );
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const startIndex = (page - 1) * pageSize;
  const currentProducts = filteredProducts.slice(
    startIndex,
    startIndex + pageSize,
  );

  const toggleOne = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
    setSelectAllMode("current");
  };
  const isPageFull =
    currentProducts.length > 0 &&
    currentProducts.every((p) => selected.has(p.id));
  const isAllSel =
    filteredProducts.length > 0 && selected.size === filteredProducts.length;
  const isIndet = selected.size > 0 && !isPageFull;

  const togglePage = () => {
    const n = new Set(selected);
    isPageFull
      ? currentProducts.forEach((p) => n.delete(p.id))
      : currentProducts.forEach((p) => n.add(p.id));
    setSelected(n);
    setSelectAllMode("current");
  };
  const toggleAll = () => {
    if (isAllSel) {
      setSelected(new Set());
      setSelectAllMode("current");
    } else {
      setSelected(new Set(filteredProducts.map((p) => p.id)));
      setSelectAllMode("all");
    }
  };
  const goTo = (pg) => setPage(Math.min(Math.max(1, pg), totalPages));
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

  // ── Excel Import — with loading overlay + progress ───────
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

        const validRows = rows.filter((row) => {
          const productName = (
            row.name ||
            row.product_name ||
            row["Product Name"] ||
            ""
          )
            .toString()
            .trim();
          return !!productName;
        });

        if (validRows.length === 0) {
          showPopup("error", "No Valid Rows", "No products found in file!");
          return;
        }

        // ── Show loading overlay ──
        setIsImporting(true);
        setImportProgress({ done: 0, total: validRows.length });

        let doneCount = 0;

        Promise.all(
          validRows.map(async (row) => {
            const productName = (
              row.name ||
              row.product_name ||
              row["Product Name"] ||
              ""
            )
              .toString()
              .trim();
            try {
              let brand_id = "";
              const brand_name = (row.brand_name || "").toString().trim();
              if (brand_name) {
                const r = await axios.post(
                  `${API_BASE}/brands.php?action=add`,
                  { name: brand_name, status: 1 },
                );
                if (r.data.status === "success") brand_id = String(r.data.id);
              }

              let manufacturer_id = "";
              const manufacturer_name = (row.manufacturer || "")
                .toString()
                .trim();
              if (manufacturer_name) {
                const r = await axios.post(
                  `${API_BASE}/manufacture.php?action=create`,
                  { name: manufacturer_name },
                );
                if (r.data.status === "success")
                  manufacturer_id = String(r.data.id);
              }

              let group_id = "";
              const group_name = (row.group || "").toString().trim();
              if (group_name) {
                const r = await axios.post(
                  `${API_BASE}/groups.php?action=create`,
                  { name: group_name },
                );
                if (r.data.status === "success") group_id = String(r.data.id);
              }

              const tax_value = (row.tax || "")
                .toString()
                .trim()
                .replace(/%/g, "");

              if (tax_value !== "") {
                const existingTax = taxCategories.find(
                  (t) => String(t.tax) === tax_value,
                );
                if (!existingTax) {
                  await handleCreateTax(tax_value);
                }
              }

              await axios.post(`${API_BASE}/products.php?action=create`, {
                name: productName,
                shortten_name: (row.shortten_name || "").toString().trim(),
                manufacturer: manufacturer_id,
                group: group_id,
                hsn_code: (row.hsn_code || "").toString().trim(),
                shorten_remainder: row.shorten_remainder || "",
                tax: tax_value,
                status: row.status ? String(row.status) : "1",
                brand_id,
                brand_name,
                mrp: row.mrp !== undefined && row.mrp !== "" ? row.mrp : "",
                sale_price: row.sale_price !== undefined && row.sale_price !== "" ? row.sale_price : "",
              });

              doneCount++;
              setImportProgress({ done: doneCount, total: validRows.length });
              return true;
            } catch {
              doneCount++;
              setImportProgress({ done: doneCount, total: validRows.length });
              return null;
            }
          }),
        ).then((results) => {
          const imported = results.filter(Boolean).length;
          fetchProducts();
          fetchTaxCategories();
          e.target.value = "";
          setIsImporting(false);
          setImportProgress({ done: 0, total: 0 });
          if (imported > 0)
            showPopup(
              "success",
              "Import Complete! ✅",
              `${imported} of ${validRows.length} products imported!`,
            );
          else
            showPopup("error", "Import Failed", "No valid products to import!");
        });
      } catch {
        setIsImporting(false);
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadSample = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        name: "Paracetamol 500mg",
        shortten_name: "Para500",
        hsn_code: "3004902090",
        manufacturer: "Sun Pharma",
        brand_name: "Crocin",
        group: "Analgesics",
        tax: "18",
        status: "1",
        mrp: "25.00",
        sale_price: "30.00",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products_sample.xlsx");
    showPopup("success", "Downloaded!", "products_sample.xlsx ready!");
  };

  const exportToCSV = () => {
    if (!products.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    let csv = "Name,Shortened,Manufacturer,Group,HSN,Tax,MRP,Status\n";
    products.forEach((p) => {
      csv += `"${p.name}","${p.shortten_name}","${p.manufacturer || ""}","${p.group || ""}","${p.hsn_code || ""}","${p.tax !== null && p.tax !== undefined && p.tax !== 0 ? p.tax + "%" : ""}","${p.mrp ?? ""}","${p.status == 1 ? "Active" : "Inactive"}"\n`;
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "products.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (!products.length) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }
    let text = "Name\tShortened\tManufacturer\tGroup\tMRP\tStatus\n";
    products.forEach((p) => {
      text += `${p.name}\t${p.shortten_name}\t${p.manufacturer || ""}\t${p.group || ""}\t${p.mrp ?? ""}\t${p.status == 1 ? "Active" : "Inactive"}\n`;
    });
    navigator.clipboard
      .writeText(text)
      .then(() => showPopup("success", "Copied!", "Data copied to clipboard!"));
  };

  const printTable = () => {
    if (!products.length) {
      showPopup("error", "No Data", "No data to print");
      return;
    }
    let html =
      "<h2>Products</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Name</th><th>Manufacturer</th><th>Group</th><th>MRP</th><th>Status</th></tr>";
    products.forEach((p) => {
      html += `<tr><td>${p.name}</td><td>${p.manufacturer || ""}</td><td>${p.group || ""}</td><td>${p.mrp ?? ""}</td><td>${p.status == 1 ? "Active" : "Inactive"}</td></tr>`;
    });
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  const isActive = (p) =>
    p.status === 1 || p.status === "1" || p.status === "Active";

  const inputCls = `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${c.inputBg}`;

  // ── Render ────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: c.pageBg }}
    >
      {/* ── Import Loading Overlay (matches Sale page style) ── */}
      {isImporting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
          <div
            className={`p-8 rounded-xl flex flex-col items-center gap-4 shadow-2xl border-2 border-orange-500 ${
              isLight ? "bg-white" : "bg-[#0b1116]"
            }`}
          >
            <FiLoader
              className="text-4xl animate-spin text-orange-500"
              size={40}
            />
            <p
              className={`font-bold text-lg ${
                isLight ? "text-slate-800" : "text-white"
              }`}
            >
              Importing Products...
            </p>
            {importProgress.total > 0 && (
              <>
                <div className="w-56 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (importProgress.done / importProgress.total) * 100,
                      )}%`,
                    }}
                  />
                </div>
                <p
                  className={`text-sm font-semibold ${
                    isLight ? "text-slate-600" : "text-slate-300"
                  }`}
                >
                  {importProgress.done} / {importProgress.total} products
                </p>
              </>
            )}
            <p
              className={`text-xs italic ${
                isLight ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Please wait, do not close this page...
            </p>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1
            className="text-2xl sm:text-4xl font-bold mb-1 sm:mb-2"
            style={{ color: c.headerText }}
          >
            Products Management
          </h1>
          <p className="text-sm sm:text-base" style={{ color: c.subText }}>
            Manage all products and inventory
          </p>
        </div>

        {error && (
          <div
            className={`mb-4 p-4 border rounded-lg text-sm ${isLight ? "bg-red-100 border-red-400 text-red-700" : "bg-red-500/20 border-red-500 text-red-300"}`}
          >
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mb-4 sm:mb-6 flex gap-2 flex-wrap">
          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg text-white text-sm font-medium bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/40 transition"
          >
            <FaPlus size={12} />
            <span className="hidden sm:inline">Add Product</span>
            <span className="sm:hidden">Add</span>
          </button>
          <button
            onClick={() => document.getElementById("prod-import").click()}
            disabled={isImporting}
            className="flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg text-white text-sm font-medium bg-gradient-to-r from-orange-600 to-amber-600 hover:shadow-lg hover:shadow-orange-500/40 transition disabled:opacity-60"
          >
            {isImporting ? (
              <FiLoader size={12} className="animate-spin" />
            ) : (
              <FaFileExcel size={12} />
            )}
            <span className="hidden sm:inline">
              {isImporting ? "Importing..." : "Import"}
            </span>
          </button>
          <input
            id="prod-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />
          <button
            onClick={downloadSample}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium transition ${c.exportBtn}`}
          >
            <FaDownload size={12} />
            <span className="hidden sm:inline">Sample</span>
          </button>
          <button
            onClick={exportToCSV}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium transition ${c.exportBtn}`}
          >
            <FaFileCsv size={12} />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            onClick={copyToClipboard}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium transition ${c.exportBtn}`}
          >
            <FaCopy size={12} />
            <span className="hidden sm:inline">Copy</span>
          </button>
          <button
            onClick={printTable}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium transition ${c.exportBtn}`}
          >
            <FaPrint size={12} />
            <span className="hidden sm:inline">Print</span>
          </button>
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg text-white text-sm font-medium bg-red-600 hover:bg-red-700 transition animate-pulse"
            >
              <FaTrash size={12} />
              Delete ({selected.size})
            </button>
          )}
        </div>

        {/* Search + Rows */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${c.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${c.inputBg}`}
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs whitespace-nowrap ${c.textMuted}`}>
              Rows:
            </span>
            <select
              className={`border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${c.inputBg}`}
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
            className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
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
                  ? `All ${filteredProducts.length}`
                  : `${selected.size} of ${filteredProducts.length}`}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isAllSel && (
                <button
                  onClick={toggleAll}
                  className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
                >
                  Select all {filteredProducts.length}
                </button>
              )}
              {isAllSel && (
                <button
                  onClick={() => {
                    setSelected(new Set());
                    setSelectAllMode("current");
                  }}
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
                onClick={() => {
                  setSelected(new Set());
                  setSelectAllMode("current");
                }}
                className={`text-xs px-3 py-2 rounded-lg font-medium transition ${isLight ? "bg-slate-200 hover:bg-slate-300 text-slate-600" : "bg-slate-700 hover:bg-slate-600 text-slate-300"}`}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Table Card */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: c.cardBg, border: c.cardBorder }}
        >
          {loading ? (
            <div className="text-center py-16">
              <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-cyan-400 mb-3" />
              <p className={`text-sm ${c.textMuted}`}>Loading products…</p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead
                    style={{
                      background: c.tableBg,
                      borderBottom: `1px solid ${c.borderColor}`,
                    }}
                  >
                    <tr>
                      <th
                        className="px-4 py-4 text-left w-12"
                        style={{ borderBottom: `1px solid ${c.borderColor}` }}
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
                      {[
                        "Product Name",
                        "Shortened",
                        "Manufacturer",
                        "Brand",
                        "Group",
                        "MRP",
                        "Status",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className={`px-4 py-4 text-left font-semibold ${c.tableHeaderText}`}
                          style={{ borderBottom: `1px solid ${c.borderColor}` }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className={`text-center py-12 ${c.textMuted} text-sm`}
                        >
                          {search
                            ? `No results for "${search}"`
                            : "No products found"}
                        </td>
                      </tr>
                    ) : (
                      currentProducts.map((product, idx) => {
                        const isSel = selected.has(product.id);
                        return (
                          <tr
                            key={product.id}
                            className={`border-b transition ${c.tableRowHover} ${isSel ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? c.tableRowEven : c.tableRowOdd}`}
                            style={{
                              borderBottom: `1px solid ${c.borderColor}`,
                            }}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={isSel}
                                onChange={() => toggleOne(product.id)}
                                className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                              />
                            </td>
                            <td className={`px-4 py-3 ${c.tableTextPrimary}`}>
                              {product.name}
                            </td>
                            <td className={`px-4 py-3 ${c.tableText}`}>
                              {product.shortten_name || "-"}
                            </td>
                            <td className={`px-4 py-3 ${c.tableText}`}>
                              {product.manufacturer || "-"}
                            </td>
                            <td className={`px-4 py-3 ${c.tableText}`}>
                              {product.brand_name || "-"}
                            </td>
                            <td className={`px-4 py-3 ${c.tableText}`}>
                              {product.group || "-"}
                            </td>
                            <td className={`px-4 py-3 ${c.tableText}`}>
                              {product.mrp !== null &&
                              product.mrp !== undefined &&
                              product.mrp !== ""
                                ? `₹${parseFloat(product.mrp) % 1 === 0 ? parseInt(product.mrp) : parseFloat(product.mrp).toFixed(2)}`
                                : "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-medium ${isActive(product) ? c.statusActive : c.statusInactive}`}
                              >
                                {isActive(product) ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEdit(product)}
                                  className="px-3 py-1.5 rounded text-xs flex items-center gap-1 font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                                >
                                  <FaEdit size={10} /> Edit
                                </button>
                                <button
                                  onClick={() => handleDelete(product.id)}
                                  className="px-3 py-1.5 rounded text-xs flex items-center gap-1 font-medium bg-red-600 hover:bg-red-700 text-white transition"
                                >
                                  <FaTrash size={10} /> Del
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

              {/* Mobile Cards */}
              <div
                className="md:hidden divide-y"
                style={{ borderColor: c.borderColor }}
              >
                {currentProducts.length === 0 ? (
                  <div className={`text-center py-12 ${c.textMuted} text-sm`}>
                    {search
                      ? `No results for "${search}"`
                      : "No products found"}
                  </div>
                ) : (
                  currentProducts.map((product, idx) => {
                    const isSel = selected.has(product.id);
                    return (
                      <div
                        key={product.id}
                        className={`p-4 transition ${isSel ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? c.tableRowEven : c.tableRowOdd}`}
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleOne(product.id)}
                            className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <h3
                                className={`font-semibold text-sm ${c.tableTextPrimary} truncate`}
                              >
                                {product.name}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-medium ${isActive(product) ? c.statusActive : c.statusInactive}`}
                              >
                                {isActive(product) ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <p className={`text-xs ${c.textMuted}`}>
                              {product.manufacturer || ""}
                              {product.brand_name
                                ? ` · ${product.brand_name}`
                                : ""}
                              {product.mrp !== null &&
                              product.mrp !== undefined &&
                              product.mrp !== ""
                                ? ` · ₹${parseFloat(product.mrp) % 1 === 0 ? parseInt(product.mrp) : parseFloat(product.mrp).toFixed(2)}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded text-xs font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                          >
                            <FaEdit size={10} /> Edit
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                          >
                            <FaTrash size={10} /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pagination */}
              {filteredProducts.length > 0 && (
                <div
                  className="flex flex-col gap-3 px-4 py-4 border-t"
                  style={{ borderColor: c.borderColor, background: c.paginBg }}
                >
                  <p className={`text-xs ${c.paginText}`}>
                    Showing{" "}
                    <span className={c.tableTextPrimary}>{startIndex + 1}</span>{" "}
                    –{" "}
                    <span className={c.tableTextPrimary}>
                      {Math.min(startIndex + pageSize, filteredProducts.length)}
                    </span>{" "}
                    of{" "}
                    <span className={c.tableTextPrimary}>
                      {filteredProducts.length}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <button
                      onClick={() => goTo(1)}
                      disabled={page === 1}
                      className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${c.exportBtn}`}
                    >
                      «
                    </button>
                    <button
                      onClick={() => goTo(page - 1)}
                      disabled={page === 1}
                      className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${c.exportBtn}`}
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
                      className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${c.exportBtn}`}
                    >
                      <FaChevronRight size={9} />
                    </button>
                    <button
                      onClick={() => goTo(totalPages)}
                      disabled={page === totalPages}
                      className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${c.exportBtn}`}
                    >
                      »
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              background: isLight ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.75)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl"
              style={{
                background: c.modalBg,
                border: `1px solid ${c.borderColor}`,
              }}
            >
              <div
                className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b"
                style={{ background: c.modalBg, borderColor: c.borderColor }}
              >
                <h2
                  className="text-lg font-semibold"
                  style={{ color: c.headerText }}
                >
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <button
                  onClick={resetForm}
                  className={`p-1.5 rounded-lg transition ${c.textMuted} hover:text-red-500`}
                >
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{ color: c.subText }}
                    >
                      Product Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Enter product name"
                      className={inputCls}
                      required
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{ color: c.subText }}
                    >
                      Shortened Name
                    </label>
                    <input
                      type="text"
                      value={formData.shortten_name}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          shortten_name: e.target.value,
                        }))
                      }
                      placeholder="Short name"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{ color: c.subText }}
                    >
                      HSN Code
                    </label>
                    <input
                      type="text"
                      value={formData.hsn_code}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          hsn_code: e.target.value,
                        }))
                      }
                      placeholder="HSN code"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <SearchSelect
                      label="Manufacturer"
                      value={formData.manufacturer}
                      onChange={(val) =>
                        setFormData((p) => ({ ...p, manufacturer: val }))
                      }
                      options={mfrOptions}
                      placeholder="Type or select..."
                      isLight={isLight}
                    />
                  </div>

                  <div>
                    <SearchSelect
                      label="Brand"
                      value={formData.brand_id}
                      onChange={(val, opt) =>
                        setFormData((p) => ({
                          ...p,
                          brand_id: val,
                          brand_name: opt?.label || "",
                        }))
                      }
                      options={brandOptions}
                      placeholder="Type or select..."
                      isLight={isLight}
                    />
                  </div>

                  <div>
                    <SearchSelect
                      label="Group"
                      value={formData.group}
                      onChange={(val) =>
                        setFormData((p) => ({ ...p, group: val }))
                      }
                      options={groupOptions}
                      placeholder="Type or select..."
                      isLight={isLight}
                    />
                  </div>

                  <div>
                    <SearchSelect
                      label="Tax"
                      value={formData.tax}
                      onChange={(val) =>
                        setFormData((p) => ({ ...p, tax: val }))
                      }
                      options={taxOptions}
                      placeholder="Type % or select..."
                      isLight={isLight}
                      allowCreate={true}
                      onCreateOption={handleCreateTax}
                      createLabel="Add tax"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{ color: c.subText }}
                    >
                      MRP (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.mrp}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, mrp: e.target.value }))
                      }
                      placeholder="0.00"
                      min="0"
                      step="any"
                      className={inputCls}
                    />
                  </div>

                  <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: c.subText }}>
                    Sale Price (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.sale_price}
                    onChange={(e) => setFormData((p) => ({ ...p, sale_price: e.target.value }))}
                    placeholder="0.00"
                    min="0"
                    step="any"
                    className={inputCls}
                  />
                </div>

                  <div>
                    <SearchSelect
                      label="Status"
                      value={formData.status}
                      onChange={(val) =>
                        setFormData((p) => ({ ...p, status: val }))
                      }
                      options={statusOptions}
                      placeholder="Select status..."
                      isLight={isLight}
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                      style={{ color: c.subText }}
                    >
                      Shorten Remainder
                    </label>
                    <input
                      type="text"
                      value={formData.shorten_remainder}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          shorten_remainder: e.target.value,
                        }))
                      }
                      placeholder="Remainder"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div
                  className="flex gap-3 mt-6 pt-5 border-t"
                  style={{ borderColor: c.borderColor }}
                >
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-lg font-medium text-sm text-white transition bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/40"
                  >
                    {editingId ? "Update Product" : "Add Product"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition ${c.cancelBtn}`}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Popup */}
        {popup.show && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              background: isLight ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${popup.type === "success" ? c.successPopupBg : popup.type === "delete" ? c.deletePopupBg : c.errorPopupBg}`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${popup.type === "success" ? c.successIconBg : popup.type === "delete" ? c.deleteIconBg : c.errorIconBg}`}
                >
                  {popup.type === "success" && (
                    <svg
                      className={`w-7 h-7 ${c.successIconColor}`}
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
                      className={`w-7 h-7 ${c.deleteIconColor}`}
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
                      className={`w-7 h-7 ${c.errorIconColor}`}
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
                className={`text-center text-lg font-bold mb-2 ${popup.type === "success" ? c.successPopupText : popup.type === "delete" ? c.deletePopupText : c.errorPopupText}`}
              >
                {popup.title}
              </h3>
              <p className={`text-center text-sm mb-6 ${c.popupMsgText}`}>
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
                    className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition ${c.cancelBtn}`}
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
