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
  FaCopy,
  FaFileCsv,
  FaFilePdf,
  FaPrint,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const defaultForm = {
  account_name: "",
  whole_sale_eligible: "0",
  other_reg_number: "",
  mobile_number: "",
  gstin: "",
  state: "",
  address: "",
  city: "",
  debit_amount: "",
  credit_amount: "",
  bank_name: "",
  acc_number: "",
  ifsc_code: "",
  status: "Active",
  routes: "",
  drug_license: "",
  eligible_discount_percentage: "",
};

const PAGE_SIZES = [10, 25, 50];

export default function Accounts() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");

  // Selection
  const [selected, setSelected] = useState(new Set());
  const [importConflicts, setImportConflicts] = useState(null);

  // Popup
  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

    const [wsCompany, setWsCompany] = useState(false);
  useEffect(() => {
    const load = () =>
      fetch(`${API_BASE}/company.php`)
        .then((r) => r.json())
        .then((r) =>
          setWsCompany(String(r?.data?.[0]?.whole_sale_eligible) === "1"),
        )
        .catch(() => {});
    load();
    window.addEventListener("companyTypeChanged", load);
    return () => window.removeEventListener("companyTypeChanged", load);
  }, []);

  // ── Theme Palette ────────────────────────────────────────
  const p = {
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
    toolbarBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-700 hover:bg-slate-600 text-white border border-slate-600",
  };

  // ── Fetch ────────────────────────────────────────────────
  useEffect(() => {
    fetchAccounts();
  }, []);
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, pageSize]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/accounts.php?action=list`);
      const result = await res.json();
      if (result.status === "success") {
        setAccounts(result.data || []);
      } else {
        showPopup(
          "error",
          "Error",
          result.message || "Failed to fetch accounts",
        );
      }
    } catch (err) {
      showPopup("error", "Error", "Error fetching data: " + err.message);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Popup ────────────────────────────────────────────────
  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    if (type !== "delete")
      setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  // ── Form ─────────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData(defaultForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (account) => {
    setFormData(account);
    setEditingId(account.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.account_name.trim()) {
      showPopup("error", "Validation", "Account name is required");
      return;
    }
    setSubmitting(true);
    try {
      const method = editingId ? "PUT" : "POST";
      const data = editingId ? { ...formData, id: editingId } : formData;
      const res = await fetch(`${API_BASE}/accounts.php`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.status === "success") {
        fetchAccounts();
        resetForm();
        showPopup(
          "success",
          "Success!",
          `Account ${editingId ? "updated" : "added"} successfully!`,
        );
      } else {
        showPopup("error", "Error", result.message);
      }
    } catch (err) {
      showPopup("error", "Error", "Error saving account: " + err.message);
    }
    setSubmitting(false);
  };

  // ── Delete ───────────────────────────────────────────────
  const handleDelete = (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Account?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select accounts to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Accounts?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/accounts.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await res.json();
      if (result.status === "success") {
        fetchAccounts();
        setPopup((prev) => ({ ...prev, show: false }));
        showPopup("success", "Deleted!", "Account deleted successfully!");
      } else {
        showPopup("error", "Error", result.message);
      }
    } catch (err) {
      showPopup("error", "Error", "Error deleting account: " + err.message);
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`${API_BASE}/accounts.php`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          }),
        ),
      );
      fetchAccounts();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", `${count} accounts deleted!`);
    } catch (err) {
      showPopup("error", "Error", "Failed to delete accounts");
    }
  };

  // ── Selection ────────────────────────────────────────────
  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const isPageFullySelected =
    paginated().length > 0 && paginated().every((a) => selected.has(a.id));
  const isAllSelected =
    filtered().length > 0 && selected.size === filtered().length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      paginated().forEach((a) => next.delete(a.id));
    } else {
      paginated().forEach((a) => next.add(a.id));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) setSelected(new Set());
    else setSelected(new Set(filtered().map((a) => a.id)));
  };

  // ── Filter / Pagination ──────────────────────────────────
  function filtered() {
    return accounts.filter((a) =>
      [a.account_name, a.mobile_number, a.gstin, a.city, a.drug_license].some(
        (v) => (v || "").toLowerCase().includes(search.toLowerCase()),
      ),
    );
  }

  function paginated() {
    return filtered().slice((page - 1) * pageSize, page * pageSize);
  }

  const totalPages = Math.max(1, Math.ceil(filtered().length / pageSize));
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

  // ── Export ───────────────────────────────────────────────
  const EXPORT_COLS = [
    "Account Name",
    "Mobile",
    "GSTIN",
    "Address",
    "City",
    "Drug License",
    "Eligible Discount %",
    "Status",
  ];
  const getRow = (a) => [
    a.account_name,
    a.mobile_number,
    a.gstin,
    a.address || a.adress,
    a.city,
    a.drug_license,
    a.eligible_discount_percentage,
    a.status,
  ];

  const exportToCSV = () => {
    if (!accounts.length) {
      alert("No data to export");
      return;
    }
    let csv = EXPORT_COLS.join(",") + "\n";
    accounts.forEach((a) => {
      csv +=
        getRow(a)
          .map((c) => `"${c || ""}"`)
          .join(",") + "\n";
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), {
      href: url,
      download: "accounts.csv",
    }).click();
  };

  const exportToExcel = () => {
    if (!accounts.length) {
      alert("No data to export");
      return;
    }
    const ws = XLSX.utils.json_to_sheet(
      accounts.map((a) => ({
        "Account Name": a.account_name,
        Mobile: a.mobile_number,
        GSTIN: a.gstin,
        Address: a.address || a.adress,
        City: a.city,
        "Drug License": a.drug_license,
        "Eligible Discount %": a.eligible_discount_percentage,
        Status: a.status,
      })),
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Accounts");
    XLSX.writeFile(wb, "accounts.xlsx");
  };

  const exportToPDF = () => {
    if (!accounts.length) {
      alert("No data to export");
      return;
    }
    let html =
      "<h2>Accounts Report</h2><table border='1' style='width:100%;border-collapse:collapse'><tr>";
    EXPORT_COLS.forEach(
      (c) =>
        (html += `<th style='padding:8px;border:1px solid #000'>${c}</th>`),
    );
    html += "</tr>";
    accounts.forEach((a) => {
      html +=
        "<tr>" +
        getRow(a)
          .map(
            (c) =>
              `<td style='padding:8px;border:1px solid #000'>${c || ""}</td>`,
          )
          .join("") +
        "</tr>";
    });
    html += "</table>";
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  const copyToClipboard = () => {
    if (!accounts.length) {
      alert("No data to copy");
      return;
    }
    let text = EXPORT_COLS.join("\t") + "\n";
    accounts.forEach((a) => {
      text += getRow(a).join("\t") + "\n";
    });
    navigator.clipboard
      .writeText(text)
      .then(() => showPopup("success", "Copied!", "Data copied to clipboard!"));
  };

  const printTable = () => exportToPDF();

  // ── Import ───────────────────────────────────────────────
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
        if (!rows.length) {
          showPopup("error", "Empty File", "Excel file is empty!");
          return;
        }

        const existing = new Set(
          accounts.map((a) => a.account_name.toLowerCase()),
        );
        const conflicts = [],
          validRows = [];

        rows.forEach((row) => {
          const name =
            row.account_name || row["Account Name"] || row["AccountName"] || "";
          if (!name.trim()) return;
          if (existing.has(name.toLowerCase())) conflicts.push(name);
          else
            validRows.push({
              account_name: name.trim(),
              mobile_number: row.mobile_number || row["Mobile"] || "",
              gstin: row.gstin || row["GSTIN"] || "",
              state: row.state || row["State"] || "",
              address: row.address || row["Address"] || "",
              city: row.city || row["City"] || "",
              bank_name: row.bank_name || row["Bank Name"] || "",
              drug_license: row.drug_license || row["Drug License"] || "",
              eligible_discount_percentage: row.eligible_discount_percentage || row["Eligible Discount %"] || "0.00",
              status: row.status || row["Status"] || "Active",
            });
        });

        if (conflicts.length) {
          setImportConflicts({ conflicts, validRows, totalRows: rows.length });
        } else if (validRows.length) {
          importValidAccounts(validRows);
        } else {
          showPopup("error", "All Duplicates", "All accounts already exist!");
        }
        e.target.value = "";
      } catch (err) {
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const importValidAccounts = async (rows) => {
    try {
      let successCount = 0;
      await Promise.all(
        rows.map(async (row) => {
          try {
            const res = await fetch(`${API_BASE}/accounts.php`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(row),
            });
            const result = await res.json();
            if (result.status === "success") successCount++;
          } catch {}
        }),
      );
      fetchAccounts();
      showPopup(
        "success",
        "Import Complete! ✅",
        `${successCount} accounts imported successfully!`,
      );
    } catch {
      showPopup("error", "Import Error", "Failed to import accounts");
    }
  };

  const downloadSample = () => {
    const sample = [
      {
        account_name: "ABC Pharma",
        mobile_number: "9876543210",
        gstin: "29ABCDE1234F1Z5",
        state: "Telangana",
        address: "123 Main St",
        city: "Hyderabad",
        bank_name: "SBI",
        drug_license: "DL-HYD-001",
        eligible_discount_percentage: "5.00",
        status: "Active",
      },
      {
        account_name: "XYZ Medicals",
        mobile_number: "9123456780",
        gstin: "27XYZAB5678G2H6",
        state: "Maharashtra",
        address: "456 Park Ave",
        city: "Mumbai",
        bank_name: "HDFC",
        drug_license: "DL-MUM-002",
        eligible_discount_percentage: "10.50",
        status: "Active",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Accounts");
    XLSX.writeFile(wb, "accounts_sample.xlsx");
    showPopup("success", "Sample Downloaded!", "accounts_sample.xlsx ready!");
  };

  const paginatedData = paginated();
  const filteredData = filtered();

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 ${p.headerText}`}>
            Accounts Management
          </h1>
          <p className={`text-sm sm:text-base ${p.headerSubText}`}>
            Manage all account information and details
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonPrimary}`}
          >
            <FaPlus className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Add Account</span>
            <span className="sm:hidden">Add</span>
          </button>

          <button
            onClick={() =>
              document.getElementById("account-excel-import").click()
            }
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonOrange}`}
          >
            <FaFileExcel className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Import</span>
            <span className="sm:hidden">Import</span>
          </button>
          <input
            id="account-excel-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />

          <button
            onClick={downloadSample}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 border rounded-lg font-medium transition text-sm ${p.toolbarBtn}`}
          >
            <FaDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Sample</span>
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

        {/* Add/Edit Form */}
        {showForm && (
          <div
            className="mb-8 p-5 sm:p-6 rounded-xl"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className={`text-xl font-bold ${p.headerText}`}>
                {editingId ? "Edit Account" : "Add New Account"}
              </h2>
              <button onClick={resetForm} className={p.textMuted}>
                <FaTimes />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              {[
                {
                  label: "Account Name *",
                  name: "account_name",
                  type: "text",
                  required: true,
                },
                {
                  label: "Other Reg Number",
                  name: "other_reg_number",
                  type: "text",
                },
                { label: "Mobile Number", name: "mobile_number", type: "tel" },
                { label: "GSTIN", name: "gstin", type: "text" },
                { label: "State", name: "state", type: "text" },
                { label: "City", name: "city", type: "text" },
                { label: "Bank Name", name: "bank_name", type: "text" },
                { label: "Drug License", name: "drug_license", type: "text" },
                {
                  label: "Eligible Discount %",
                  name: "eligible_discount_percentage",
                  type: "number",
                  step: "0.01",
                },
              ].map(({ label, name, type, required, step }) => (
                <div key={name}>
                  <label
                    className={`block text-xs font-medium mb-1.5 ${p.textMuted}`}
                  >
                    {label}
                  </label>
                  <input
                    type={type}
                    name={name}
                    step={step}
                    value={formData[name]}
                    onChange={handleInputChange}
                    required={required}
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                  />
                </div>
              ))}


            {wsCompany && (
            <div className="flex flex-col">
              <label className={`block text-xs font-medium mb-1.5 ${p.textMuted}`}>
                Wholesale Eligible
              </label>
              <div className="flex items-center gap-3 h-[42px]">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      whole_sale_eligible:
                        String(prev.whole_sale_eligible) === "1" ? "0" : "1",
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                    String(formData.whole_sale_eligible) === "1"
                      ? "bg-blue-500"
                      : isLight
                        ? "bg-slate-300"
                        : "bg-slate-600"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      String(formData.whole_sale_eligible) === "1"
                        ? "translate-x-5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
                <span className={`text-sm ${p.textMuted}`}>
                  {String(formData.whole_sale_eligible) === "1" ? "Yes" : "No"}
                </span>
              </div>
            </div>
          )}


             <div className="lg:col-span-2">
                <label
                  className={`block text-xs font-medium mb-1.5 ${p.textMuted}`}
                >
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                />
              </div>

              <div>
                <label
                  className={`block text-xs font-medium mb-1.5 ${p.textMuted}`}
                >
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="lg:col-span-4 flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-6 py-2.5 rounded-lg text-white font-medium transition disabled:opacity-50 text-sm ${p.buttonPrimary}`}
                >
                  {submitting
                    ? "Saving…"
                    : editingId
                      ? "Update Account"
                      : "Add Account"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className={`px-6 py-2.5 rounded-lg font-medium transition text-sm ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Search & Page Size */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
              placeholder="Search accounts…"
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
            className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
          >
            <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto">
              <span
                className={`flex items-center gap-2 text-sm font-semibold ${isLight ? "text-blue-700" : "text-blue-300"}`}
              >
                <FaCheckSquare /> {selected.size} selected
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${isAllSelected ? (isLight ? "bg-green-100 text-green-700" : "bg-green-900/40 text-green-300") : isLight ? "bg-blue-100 text-blue-700" : "bg-blue-800/50 text-blue-300"}`}
              >
                {isAllSelected
                  ? `All ${filteredData.length} accounts`
                  : `${selected.size} of ${filteredData.length}`}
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

        {/* Table Card */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent mb-3" />
            <p className={`text-sm ${p.textMuted}`}>Loading accounts…</p>
          </div>
        ) : (
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            {/* Export Toolbar */}
            <div
              className={`p-3 sm:p-4 border-b ${p.borderDivider} flex flex-wrap gap-2`}
            >
              {[
                { label: "Copy", icon: <FaCopy />, fn: copyToClipboard },
                { label: "CSV", icon: <FaFileCsv />, fn: exportToCSV },
                { label: "Excel", icon: <FaFileExcel />, fn: exportToExcel },
                { label: "PDF", icon: <FaFilePdf />, fn: exportToPDF },
                { label: "Print", icon: <FaPrint />, fn: printTable },
              ].map(({ label, icon, fn }) => (
                <button
                  key={label}
                  onClick={fn}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition ${p.toolbarBtn}`}
                >
                  {icon} {label}
                </button>
              ))}
            </div>

            {/* Desktop Table */}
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
                              paginatedData.some((a) => selected.has(a.id));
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
                    {[
                      "Account Name",
                      "Mobile",
                      "GSTIN",
                      "Address",
                      "City",
                      "Drug License",
                      "Eligible Discount %",
                            ...(wsCompany ? ["Wholesale"] : []),
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className={`px-4 py-4 text-left border-b ${p.borderDivider} ${h === "Actions" ? "text-center" : ""}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={wsCompany ? 12 : 11}
                        className={`text-center py-12 ${p.textMuted} text-sm`}
                      >
                        {search
                          ? "No results match your search."
                          : 'No accounts found. Click "Add Account" to start.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((account, idx) => {
                      const isSelected = selected.has(account.id);
                      const isActive =
                        account.status === "Active" || account.status === "1";
                      return (
                        <tr
                          key={account.id}
                          className={`border-b ${p.borderDivider} ${isSelected ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd} ${p.tableRowHover} transition-colors`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleOne(account.id)}
                              className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                            />
                          </td>
                          <td
                            className={`px-4 py-4 ${p.textMuted} text-xs font-mono`}
                          >
                            {(page - 1) * pageSize + idx + 1}
                          </td>
                          <td className={`px-4 py-4 ${p.tableTextPrimary}`}>
                            {account.account_name}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.mobile_number}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.gstin}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.address || account.adress}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.city}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.drug_license}
                          </td>
                          <td className={`px-4 py-4 ${p.tableText}`}>
                            {account.eligible_discount_percentage}%
                          </td>
                          {wsCompany && (
                            <td className={`px-4 py-4 ${p.tableText}`}>
                              {String(account.whole_sale_eligible) === "1" ? "Yes" : "No"}
                            </td>
                          )}
                          <td className="px-4 py-4">
                            <span
                              className={`px-3 py-1 rounded text-xs font-medium ${isActive ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}
                            >
                              {isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => handleEdit(account)}
                                className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 rounded text-white text-xs font-medium flex items-center gap-1 transition"
                              >
                                <FaEdit /> Edit
                              </button>
                              <button
                                onClick={() => handleDelete(account.id)}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-white text-xs font-medium flex items-center gap-1 transition"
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
              {paginatedData.length === 0 ? (
                <div
                  className={`text-center py-12 ${p.textMuted} text-sm px-4`}
                >
                  {search
                    ? "No results match your search."
                    : "No accounts found."}
                </div>
              ) : (
                <div
                  className="divide-y"
                  style={{ borderColor: isLight ? "#e2e8f0" : "#2d3e5f" }}
                >
                  {paginatedData.map((account, idx) => {
                    const isSelected = selected.has(account.id);
                    const isActive =
                      account.status === "Active" || account.status === "1";
                    return (
                      <div
                        key={account.id}
                        className={`p-4 transition-colors ${isSelected ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd}`}
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleOne(account.id)}
                            className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <h3
                                className={`font-semibold text-sm ${p.tableTextPrimary} truncate`}
                              >
                                {account.account_name}
                              </h3>
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${isActive ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}
                              >
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <p className={`text-xs ${p.textMuted}`}>
                              {account.mobile_number}{" "}
                              {account.city ? `• ${account.city}` : ""}
                            </p>
                            {account.drug_license && (
                              <p className={`text-xs mt-1 ${p.textMuted}`}>
                                DL: {account.drug_license}
                              </p>
                            )}
                            <p className={`text-xs mt-1 ${p.textMuted}`}>
                              Eligible Discount: {account.eligible_discount_percentage}%
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(account)}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                          >
                            <FaEdit /> Edit
                          </button>
                          <button
                            onClick={() => handleDelete(account.id)}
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
            {filteredData.length > 0 && (
              <div
                className={`flex flex-col gap-3 px-4 py-4 border-t ${p.borderDivider}`}
                style={{
                  background: isLight
                    ? "rgba(248,250,252,0.5)"
                    : "rgba(13,18,24,0.5)",
                }}
              >
                <p className={`text-xs ${p.textMuted}`}>
                  Showing{" "}
                  <span className={p.tableTextPrimary}>
                    {(page - 1) * pageSize + 1}
                  </span>
                  {" – "}
                  <span className={p.tableTextPrimary}>
                    {Math.min(page * pageSize, filteredData.length)}
                  </span>
                  {" of "}
                  <span className={p.tableTextPrimary}>
                    {filteredData.length}
                  </span>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {[
                    { label: "«", action: () => goTo(1), disabled: page === 1 },
                    {
                      label: <FaChevronLeft size={9} />,
                      action: () => goTo(page - 1),
                      disabled: page === 1,
                    },
                  ].map((btn, i) => (
                    <button
                      key={i}
                      onClick={btn.action}
                      disabled={btn.disabled}
                      className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                  {pageNumbers().map((n) => (
                    <button
                      key={n}
                      onClick={() => goTo(n)}
                      className={`w-7 h-7 rounded text-xs font-semibold transition ${n === page ? "bg-blue-600 text-white" : isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                    >
                      {n}
                    </button>
                  ))}
                  {[
                    {
                      label: <FaChevronRight size={9} />,
                      action: () => goTo(page + 1),
                      disabled: page === totalPages,
                    },
                    {
                      label: "»",
                      action: () => goTo(totalPages),
                      disabled: page === totalPages,
                    },
                  ].map((btn, i) => (
                    <button
                      key={i}
                      onClick={btn.action}
                      disabled={btn.disabled}
                      className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                  Duplicate Accounts Found ⚠️
                </h2>
                <button
                  onClick={() => setImportConflicts(null)}
                  className={p.textMuted}
                >
                  <FaTimes />
                </button>
              </div>
              <div className="px-5 py-5 flex flex-col gap-4">
                <p className={`text-sm ${p.textMuted}`}>
                  The following accounts already exist and will be skipped:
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
                    className={`text-sm font-semibold mb-1 ${isLight ? "text-blue-700" : "text-blue-300"}`}
                  >
                    ✅ Will be imported:
                  </p>
                  <p
                    className={`text-sm ${isLight ? "text-blue-600" : "text-blue-400"}`}
                  >
                    {importConflicts.validRows.length} new account
                    {importConflicts.validRows.length !== 1 ? "s" : ""}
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
                    importValidAccounts(importConflicts.validRows);
                    setImportConflicts(null);
                  }}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition text-white ${p.buttonPrimary}`}
                >
                  Import {importConflicts.validRows.length} Account
                  {importConflicts.validRows.length !== 1 ? "s" : ""}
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