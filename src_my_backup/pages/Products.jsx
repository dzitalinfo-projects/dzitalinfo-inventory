import React, { useEffect, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

// ✅ DYNAMIC THEME PALETTE (same pattern as OPBill)
const getThemePalette = (isLight) => ({
  pageBg: isLight
    ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
    : "linear-gradient(to bottom, #0a0f14, #0f1419, #1a1f2e)",
  headerText: isLight ? "text-slate-900" : "text-white",
  headerSubText: isLight ? "text-slate-500" : "text-slate-400",
  errorBg: isLight
    ? "bg-red-100 border-red-400 text-red-700"
    : "bg-red-500/20 border-red-500 text-red-300",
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
    ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
    : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
  inputFocus: isLight ? "focus:ring-sky-400" : "focus:ring-blue-500",
  textMuted: isLight ? "text-slate-500" : "text-slate-400",
  textPrimary: isLight ? "text-slate-900" : "text-white",
  textSecondary: isLight ? "text-slate-600" : "text-slate-300",
  labelClass: isLight
    ? "block text-sm font-medium mb-2 text-slate-700"
    : "block text-sm font-medium mb-2 text-slate-300",
  modalBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(to bottom, #1a2332, #0f1419)",
  modalBorder: isLight ? "border-slate-200" : "border-[#2d3e5f]",
  modalHeaderBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(to bottom, #1a2332, #0f1419)",
  overlayBg: isLight ? "bg-black/40" : "bg-black/70",
  exportBtnBg: isLight
    ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
    : "bg-slate-700 hover:bg-slate-600 text-white",
  paginationText: isLight ? "text-slate-500" : "text-slate-400",
  paginationActive: "bg-blue-600 text-white",
  paginationInactive: isLight
    ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
    : "text-slate-400 hover:text-white hover:bg-slate-700",
  statusActive: isLight
    ? "bg-green-100 text-green-700"
    : "bg-green-500/20 text-green-400",
  statusInactive: isLight
    ? "bg-red-100 text-red-600"
    : "bg-red-500/20 text-red-400",
  // Popup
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
  closeBtnBg: isLight
    ? "bg-blue-600 hover:bg-blue-700"
    : "bg-blue-600 hover:bg-blue-700",
  cancelBtnBg: isLight
    ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
    : "bg-slate-700 hover:bg-slate-600 text-white",
});

export default function Products() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const p = getThemePalette(isLight);

  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [taxCategories, setTaxCategories] = useState([]);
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
    shortten_name: "",
    manufacturer: "",
    group: "",
    hsn_code: "",
    shorten_remainder: "",
    tax: "",
    status: "",
  });

  useEffect(() => {
    fetchProducts();
    fetchGroups();
    fetchManufacturers();
    fetchTaxCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/products.php?action=get`);
      if (response.data.status === "success") {
        setProducts(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch products");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroups = async () => {
    try {
      const response = await axios.get(`${API_BASE}/groups.php?action=get`);
      if (response.data.status === "success") {
        setGroups(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching groups: " + err.message);
    }
  };

  const fetchManufacturers = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/manufacturers.php?action=get`,
      );
      if (response.data.status === "success") {
        setManufacturers(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching manufacturers: " + err.message);
    }
  };

  const fetchTaxCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE}/tax.php`);
      if (response.data.status === "success") {
        setTaxCategories(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching tax categories: " + err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.group) {
      showPopup("error", "Validation Error", "Please fill all required fields");
      return;
    }
    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/products.php?action=${action}&id=${editingId}`
        : `${API_BASE}/products.php?action=${action}`;
      await axios.post(url, formData);
      fetchProducts();
      resetForm();
      setError("");
      showPopup(
        "success",
        "Success!",
        `Product ${editingId ? "updated" : "added"} successfully!`,
      );
    } catch (err) {
      showPopup("error", "Error", "Error saving product: " + err.message);
    }
  };

  const handleEdit = (product) => {
    setFormData(product);
    setEditingId(product.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Confirm",
      message: "Are you sure you want to delete this product?",
      id,
    });
  };

  const confirmDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/products.php?action=delete`, {
        data: { id },
      });
      fetchProducts();
      setError("");
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", "Product deleted successfully!");
    } catch (err) {
      showPopup("error", "Error", "Error deleting product: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      shortten_name: "",
      manufacturer: "",
      group: "",
      hsn_code: "",
      shorten_remainder: "",
      tax: "",
      status: "",
    });
    setEditingId(null);
    setShowModal(false);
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
        let validRows = 0;
        const importPromises = rows.map(async (row) => {
          const productName =
            row.name ||
            row.product_name ||
            row["Product Name"] ||
            row["product"] ||
            "";
          if (!productName.trim()) {
            console.warn("Skipping row - missing product name:", row);
            return null;
          }
          const importData = {
            name: productName.trim(),
            shortten_name:
              row.shortten_name ||
              row.shortened_name ||
              row["Shortened Name"] ||
              "",
            manufacturer: row.manufacturer || row.manufacturer_id || "",
            group: row.group || row.group_id || "",
            hsn_code: row.hsn_code || row["HSN Code"] || "",
            shorten_remainder: row.shorten_remainder || "",
            tax: row.tax || row.tax_id || "",
            status: row.status ? String(row.status) : "1",
          };
          try {
            await axios.post(
              `${API_BASE}/products.php?action=create`,
              importData,
            );
            validRows++;
            return importData;
          } catch (err) {
            console.error("Error importing row:", err);
            return null;
          }
        });
        Promise.all(importPromises).then(() => {
          fetchProducts();
          e.target.value = "";
          if (validRows > 0) {
            showPopup(
              "success",
              "Import Complete! ✅",
              `${validRows} products imported successfully!`,
            );
          } else {
            showPopup(
              "error",
              "Import Failed",
              "No valid products to import! (Need at least 'name' column)",
            );
          }
        });
      } catch (error) {
        console.error("Excel parse error:", error);
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadSample = () => {
    const sampleData = [
      {
        name: "Paracetamol 500mg",
        shortten_name: "Para500",
        manufacturer: "Mfg ID",
        group: "Group ID",
        hsn_code: "3004902090",
        shorten_remainder: "Remainder",
        tax: "Tax ID",
        status: "1",
      },
      {
        name: "Ibuprofen 400mg",
        shortten_name: "Ibu400",
        manufacturer: "Mfg ID",
        group: "Group ID",
        hsn_code: "2916395090",
        shorten_remainder: "Remainder",
        tax: "Tax ID",
        status: "1",
      },
      {
        name: "Aspirin 75mg",
        shortten_name: "Asp75",
        manufacturer: "",
        group: "",
        hsn_code: "",
        shorten_remainder: "",
        tax: "",
        status: "1",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products_sample.xlsx");
    showPopup("success", "Sample Downloaded!", "products_sample.xlsx ready!");
  };

  const exportToCSV = () => {
    if (products.length === 0) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    const rows = products.map((product) => [
      product.name,
      product.shortten_name,
      product.manufacturer || "",
      product.group || "",
      product.hsn_code || "",
      product.tax || "",
      product.status === 1 ? "Active" : "Inactive",
    ]);
    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (products.length === 0) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }
    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    let text = columns.join("\t") + "\n";
    products.forEach((product) => {
      text += `${product.name}\t${product.shortten_name}\t${product.manufacturer || ""}\t${product.group || ""}\t${product.hsn_code || ""}\t${product.tax || ""}\t${product.status === 1 ? "Active" : "Inactive"}\n`;
    });
    navigator.clipboard.writeText(text).then(() => {
      showPopup("success", "Copied!", "Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (products.length === 0) {
      showPopup("error", "No Data", "No data to print");
      return;
    }
    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    let html =
      "<h2>Products Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";
    products.forEach((product) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.shortten_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.manufacturer || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.group || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.hsn_code || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.tax || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.status === 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";
    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredProducts = products.filter(
    (product) =>
      (product.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (product.shortten_name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (product.manufacturer || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const inputClass = `w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 transition ${p.inputBg} ${p.inputFocus}`;

  const isActive = (product) =>
    product.status === 1 ||
    product.status === "1" ||
    product.status === "Active";

  return (
    <div
      className={`min-h-screen p-6 transition-colors duration-300`}
      style={{ background: p.pageBg }}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className={`text-4xl font-bold mb-2 ${p.headerText}`}>
            Products Management
          </h1>
          <p className={p.headerSubText}>Manage all products and inventory</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className={`mb-4 p-4 border rounded-lg ${p.errorBg}`}>
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mb-6 flex gap-3 flex-wrap">
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
          >
            + Add Product
          </button>
          <button
            onClick={() => document.getElementById("excel-upload").click()}
            className="px-6 py-2 bg-gradient-to-r from-orange-600 to-amber-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-orange-500/50 transition"
          >
            📥 Import Excel
          </button>
          <input
            id="excel-upload"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />
          <button
            onClick={downloadSample}
            className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-cyan-500/50 transition"
          >
            📋 Sample
          </button>
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div
            className={`fixed inset-0 ${p.overlayBg} flex items-center justify-center z-50 p-4`}
          >
            <div
              className="w-full max-w-4xl max-h-screen overflow-y-auto rounded-lg border"
              style={{ background: p.modalBg, border: p.modalBorder }}
            >
              {/* Modal Header */}
              <div
                className={`sticky top-0 p-6 border-b flex justify-between items-center ${p.borderDivider}`}
                style={{ background: p.modalHeaderBg }}
              >
                <h2 className={`text-2xl font-bold ${p.textPrimary}`}>
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <button
                  onClick={resetForm}
                  className={`${p.textMuted} hover:text-red-500 transition text-2xl`}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  <div>
                    <label className={p.labelClass}>Product Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Product name"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={p.labelClass}>Shortened Name</label>
                    <input
                      type="text"
                      name="shortten_name"
                      value={formData.shortten_name}
                      onChange={handleInputChange}
                      placeholder="Shortened name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={p.labelClass}>Manufacturer</label>
                    <select
                      name="manufacturer"
                      value={formData.manufacturer}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      <option value="">--Manufacturer--</option>
                      {manufacturers.map((mfg) => (
                        <option key={mfg.id} value={mfg.id}>
                          {mfg.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={p.labelClass}>Group *</label>
                    <select
                      name="group"
                      value={formData.group}
                      onChange={handleInputChange}
                      className={inputClass}
                      required
                    >
                      <option value="">--Group--</option>
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name || group.id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={p.labelClass}>HSN Code</label>
                    <input
                      type="text"
                      name="hsn_code"
                      value={formData.hsn_code}
                      onChange={handleInputChange}
                      placeholder="HSN code"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={p.labelClass}>Shorten Remainder</label>
                    <input
                      type="text"
                      name="shorten_remainder"
                      value={formData.shorten_remainder}
                      onChange={handleInputChange}
                      placeholder="Shorten remainder"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={p.labelClass}>Tax</label>
                    <select
                      name="tax"
                      value={formData.tax}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      <option value="">--Tax--</option>
                      {taxCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={p.labelClass}>Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className={inputClass}
                    >
                      <option value="">--Status--</option>
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </div>
                  <div className="lg:col-span-4 flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                    >
                      {editingId ? "Update Product" : "Submit"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className={`px-6 py-2 rounded-lg font-medium transition ${p.cancelBtnBg}`}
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
                  className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    popup.type === "success"
                      ? p.successIconBg
                      : popup.type === "delete"
                        ? p.deleteIconBg
                        : p.errorIconBg
                  }`}
                >
                  {popup.type === "success" && (
                    <svg
                      className={`w-8 h-8 ${p.successIconColor}`}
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
                      className={`w-8 h-8 ${p.deleteIconColor}`}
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
                      className={`w-8 h-8 ${p.errorIconColor}`}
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
                className={`text-center text-xl font-bold mb-2 ${
                  popup.type === "success"
                    ? p.successPopupText
                    : popup.type === "delete"
                      ? p.deletePopupText
                      : p.errorPopupText
                }`}
              >
                {popup.title}
              </h3>
              <p className={`text-center mb-6 ${p.popupMsgText}`}>
                {popup.message}
              </p>
              {popup.type === "delete" ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => confirmDelete(popup.id)}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() =>
                      setPopup((prev) => ({ ...prev, show: false }))
                    }
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${p.cancelBtnBg}`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPopup((prev) => ({ ...prev, show: false }))}
                  className={`w-full px-4 py-2 text-white font-medium rounded-lg transition ${p.closeBtnBg}`}
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}

        {/* Products List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className={`mt-4 ${p.textMuted}`}>Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div
            className={`text-center py-12 rounded-lg border`}
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            <p className={`text-lg ${p.textMuted}`}>No products found</p>
          </div>
        ) : (
          <div
            className="rounded-lg overflow-hidden border"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            {/* Export Buttons + Search */}
            <div
              className={`p-4 border-b flex flex-wrap gap-3 ${p.borderDivider}`}
            >
              <button
                onClick={copyToClipboard}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.exportBtnBg}`}
              >
                Copy
              </button>
              <button
                onClick={exportToCSV}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.exportBtnBg}`}
              >
                CSV
              </button>
              <button
                onClick={printTable}
                className={`px-4 py-2 rounded text-sm font-medium transition ${p.exportBtnBg}`}
              >
                Print
              </button>
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search:"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-4 py-2 border rounded text-sm focus:outline-none focus:ring-2 transition ${p.inputBg} ${p.inputFocus}`}
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  style={{ background: p.tableBg }}
                  className={`border-b ${p.borderDivider}`}
                >
                  <tr>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.tableHeaderText}`}
                    >
                      Product Name
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.tableHeaderText}`}
                    >
                      Shortened Name
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.tableHeaderText}`}
                    >
                      Manufacturer
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.tableHeaderText}`}
                    >
                      Group
                    </th>
                    <th
                      className={`px-4 py-3 text-left font-semibold ${p.tableHeaderText}`}
                    >
                      Status
                    </th>
                    <th
                      className={`px-4 py-3 text-center font-semibold ${p.tableHeaderText}`}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentProducts.map((product, index) => (
                    <tr
                      key={product.id}
                      className={`border-b transition ${p.tableRowHover} ${p.borderDivider} ${index % 2 === 0 ? p.tableRowEven : p.tableRowOdd}`}
                    >
                      <td className={`px-4 py-3 ${p.tableTextPrimary}`}>
                        {product.name}
                      </td>
                      <td className={`px-4 py-3 ${p.tableText}`}>
                        {product.shortten_name || "-"}
                      </td>
                      <td className={`px-4 py-3 ${p.tableText}`}>
                        {product.manufacturer || "-"}
                      </td>
                      <td className={`px-4 py-3 ${p.tableText}`}>
                        {product.group || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${isActive(product) ? p.statusActive : p.statusInactive}`}
                        >
                          {isActive(product) ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(product)}
                          className="text-blue-500 hover:text-blue-400 font-medium transition mr-3"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-red-500 hover:text-red-400 font-medium transition"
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
              className={`px-4 py-3 border-t flex items-center justify-between gap-4 flex-wrap ${p.borderDivider}`}
              style={{ background: p.tableBg }}
            >
              <div className={`text-xs ${p.paginationText}`}>
                Showing{" "}
                <span className={`font-medium ${p.textSecondary}`}>
                  {currentProducts.length > 0 ? startIndex + 1 : 0}-
                  {Math.min(endIndex, filteredProducts.length)}
                </span>{" "}
                of{" "}
                <span className={`font-medium ${p.textSecondary}`}>
                  {filteredProducts.length}
                </span>{" "}
                products
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className={`px-2 py-1 disabled:opacity-40 transition text-xs font-medium ${p.paginationText}`}
                  title="First page"
                >
                  ≪
                </button>
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className={`px-2 py-1 disabled:opacity-40 transition text-xs font-medium ${p.paginationText}`}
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
                          className={`w-7 h-7 rounded text-xs font-medium transition ${currentPage === page ? p.paginationActive : p.paginationInactive}`}
                        >
                          {page}
                        </button>
                      ),
                    )
                  ) : (
                    <>
                      <button
                        onClick={() => setCurrentPage(1)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${currentPage === 1 ? p.paginationActive : p.paginationInactive}`}
                      >
                        1
                      </button>
                      {currentPage > 3 && (
                        <span className={`px-1 text-xs ${p.paginationText}`}>
                          ...
                        </span>
                      )}
                      {Array.from(
                        { length: Math.min(3, totalPages - 1) },
                        (_, i) => {
                          const offset = Math.max(2, currentPage - 1);
                          return offset + i;
                        },
                      )
                        .filter((pg) => pg > 1 && pg < totalPages)
                        .map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-7 h-7 rounded text-xs font-medium transition ${currentPage === page ? p.paginationActive : p.paginationInactive}`}
                          >
                            {page}
                          </button>
                        ))}
                      {currentPage < totalPages - 2 && (
                        <span className={`px-1 text-xs ${p.paginationText}`}>
                          ...
                        </span>
                      )}
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${currentPage === totalPages ? p.paginationActive : p.paginationInactive}`}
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
                  className={`px-2 py-1 ml-2 disabled:opacity-40 transition text-xs font-medium ${p.paginationText}`}
                  title="Next"
                >
                  ›
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`px-2 py-1 disabled:opacity-40 transition text-xs font-medium ${p.paginationText}`}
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
