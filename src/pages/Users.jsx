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
  FaEye,
  FaEyeSlash,
  FaCopy,
  FaPrint,
  FaFilePdf,
  FaFileCsv,
} from "react-icons/fa";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const defaultForm = {
  login_name: "",
  login_password: "1234",
  login_type: "",
  login_status: "",
};

const PAGE_SIZES = [10, 25, 50];

export default function Users({ user: currentUser }) {
  const { theme } = useTheme();
  const isLight = theme === "light";

    const normRole = (s) =>
    (s || "").toString().toLowerCase().replace(/[\s_-]/g, "");

  const [users, setUsers] = useState([]);
  const [loginTypes, setLoginTypes] = useState([]);

    // Current user's role name: look it up live by id, fall back to stored name
  const myTypeName =
    loginTypes.find((t) => String(t.id) === String(currentUser?.login_type))
      ?.name || currentUser?.login_type_name;
  const isSuperAdmin = normRole(myTypeName) === "superadmin";

  // Only super-admin may see/assign the Super Admin type
  const availableTypes = isSuperAdmin
    ? loginTypes
    : loginTypes.filter((t) => normRole(t.name) !== "superadmin");

  // Non-super-admins cannot edit/delete Super Admin users
  const canManage = (u) =>
    isSuperAdmin || normRole(u.login_type_name) !== "superadmin";
  const uidParam = `uid=${currentUser?.id ?? 0}`;

  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [showPassword, setShowPassword] = useState(false);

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

  // ── Data fetching ─────────────────────────────────────────
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/users.php?action=get`);
      if (res.data.status === "success") setUsers(res.data.data || []);
      else
        showPopup(
          "error",
          "Error",
          res.data.message || "Failed to fetch users",
        );
    } catch (err) {
      showPopup("error", "Error", "Failed to fetch users");
      setUsers([]);
    }
    setLoading(false);
  };

  const fetchLoginTypes = async () => {
    try {
      const res = await axios.get(`${API_BASE}/login_types.php`);
      console.log("Login Types Response:", res.data); // ← Debug
      if (res.data.status === "success") {
        setLoginTypes(res.data.data || []);
      } else {
        showPopup(
          "error",
          "Error",
          res.data.message || "Failed to load user types",
        );
      }
    } catch (err) {
      console.error("Failed to fetch login types:", err);
      showPopup("error", "Error", "Failed to load user types from server");
    }
  };
  useEffect(() => {
    fetchUsers();
    fetchLoginTypes();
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
    setEditingId(null);
    setShowPassword(false);
    setShowModal(true);
  };

  const openEditModal = (user) => {
    const matchedType = loginTypes.find(
      (t) =>
        String(t.id) === String(user.login_type) ||
        t.name.toLowerCase() ===
          String(user.login_type_name || user.login_type).toLowerCase(),
    );

    setForm({
      login_name: user.login_name || "",
      login_password: user.login_password || "1234",
      login_type: matchedType
        ? matchedType.name
        : user.login_type_name || user.login_type || "",
      login_status: String(user.login_status ?? "0"),
    });

    setEditingId(user.id);
    setShowPassword(false);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(defaultForm);
    setEditingId(null);
    setShowPassword(false);
  };

  const handleSubmit = async () => {
    if (
      !form.login_name.trim() ||
      !form.login_password.trim() ||
      !form.login_type ||
      form.login_status === ""
    ) {
      showPopup("error", "Validation", "Please fill all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const action = editingId ? "update" : "add";
      const selectedType = loginTypes.find(
        (t) =>
          t.name.toLowerCase() === form.login_type.toLowerCase() ||
          String(t.id) === String(form.login_type),
      );
      const payload = {
        login_name: form.login_name,
        login_password: form.login_password,
        login_type: selectedType ? selectedType.id : form.login_type,
        login_status: form.login_status,
        id: editingId,
      };
      await axios.post(`${API_BASE}/users.php?action=${action}&${uidParam}`, payload);
      closeModal();
      fetchUsers();
      showPopup(
        "success",
        "Success!",
        `User ${editingId ? "updated" : "created"} successfully!`,
      );
    } catch {
      showPopup("error", "Error", "Failed to save user");
    }
    setSubmitting(false);
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete User?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select users to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Users?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
       await axios.delete(`${API_BASE}/users.php?${uidParam}`, { data: { id } });
      fetchUsers();
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", "User deleted successfully!");
    } catch {
      showPopup("error", "Error", "Failed to delete user");
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          axios.delete(`${API_BASE}/users.php?${uidParam}`, { data: { id } }),
        ),
      );
      fetchUsers();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted!", `${count} users deleted!`);
    } catch {
      showPopup("error", "Error", "Failed to delete users");
    }
  };

  // ── Excel Import ──────────────────────────────────────────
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
          users.map((u) => u.login_name.toLowerCase()),
        );
        const conflicts = [],
          validRows = [];

        rows.forEach((row) => {
          const name = row.login_name || row["Name"] || "";
          if (!name.trim()) return;
          if (existingNames.has(name.trim().toLowerCase()))
            conflicts.push(name.trim());
          else
            validRows.push({
              login_name: name.trim(),
              login_password: row.login_password || row["Password"] || "1234",
              login_type: row.login_type || row["User Type"] || "",
              login_status: row.login_status ?? row["Status"] ?? 0,
            });
        });

        if (conflicts.length > 0) {
          setImportConflicts({ conflicts, validRows, totalRows: rows.length });
          return;
        }
        if (validRows.length > 0) importValidUsers(validRows);
        else
          showPopup(
            "error",
            "All Duplicates",
            "All users in the file already exist!",
          );
        e.target.value = "";
      } catch {
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const importValidUsers = async (rows) => {
    try {
      let count = 0;
      await Promise.all(
        rows.map(async (row) => {
          if (!isSuperAdmin && normRole(row.login_type) === "superadmin") return;
          try {
            // Case-insensitive match on type name OR direct ID match
            const selectedType = loginTypes.find(
              (t) =>
                t.name.toLowerCase() ===
                  String(row.login_type || "").toLowerCase() ||
                String(t.id) === String(row.login_type),
            );
            const res = await axios.post(
              `${API_BASE}/users.php?action=add&${uidParam}`,
              {
                ...row,
                login_type: selectedType ? selectedType.id : row.login_type,
              },
              authCfg,
            );
            if (res.data.status === "success") count++;
          } catch {}
        }),
      );
      fetchUsers();
      showPopup(
        "success",
        "Import Complete! ✅",
        `${count} users imported successfully!`,
      );
    } catch {
      showPopup("error", "Import Error", "Failed to import users");
    }
  };

  // ── Sample Download ───────────────────────────────────────
  const downloadSample = () => {
    const sample = [
      {
        login_name: "john_doe",
        login_password: "1234",
        login_type: "Admin",
        login_status: 0,
      },
      {
        login_name: "jane_smith",
        login_password: "pass123",
        login_type: "Staff",
        login_status: 1,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Users");
    XLSX.writeFile(wb, "users_sample.xlsx");
    showPopup("success", "Sample Downloaded!", "users_sample.xlsx ready!");
  };

  // ── Export Functions ──────────────────────────────────────
  const exportToCSV = () => {
    if (users.length === 0) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const cols = ["Name", "User Type", "Status"];
    let csv = cols.join(",") + "\n";
    users.forEach((u) => {
      csv += `"${u.login_name}","${u.login_type_name || ""}","${u.login_status == 0 ? "Active" : "Inactive"}"\n`;
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "users.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (users.length === 0) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }
    let text = "Name\tUser Type\tStatus\n";
    users.forEach((u) => {
      text += `${u.login_name}\t${u.login_type_name || ""}\t${u.login_status == 0 ? "Active" : "Inactive"}\n`;
    });
    navigator.clipboard
      .writeText(text)
      .then(() => showPopup("success", "Copied!", "Data copied to clipboard!"));
  };

  const printTable = () => {
    if (users.length === 0) {
      showPopup("error", "No Data", "No data to print");
      return;
    }
    let html =
      "<h2>Users Report</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Name</th><th>User Type</th><th>Status</th></tr>";
    users.forEach((u) => {
      html += `<tr><td>${u.login_name}</td><td>${u.login_type_name || ""}</td><td>${u.login_status == 0 ? "Active" : "Inactive"}</td></tr>`;
    });
    html += "</table>";
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  // ── Filtering & Pagination ────────────────────────────────
  const filtered = users.filter(
    (u) =>
      (u.login_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.login_type_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.login_status == 0 ? "active" : "inactive").includes(
        search.toLowerCase(),
      ),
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

  // ── Selection ─────────────────────────────────────────────
  const toggleOne = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };
  const pageManageable = paginated.filter(canManage);
  const allManageable = filtered.filter(canManage);
  const isPageFullySelected =
    pageManageable.length > 0 && pageManageable.every((u) => selected.has(u.id));
  const isAllSelected =
    allManageable.length > 0 && selected.size === allManageable.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;
  const toggleSelectPage = () => {
    const n = new Set(selected);
    isPageFullySelected
      ? pageManageable.forEach((u) => n.delete(u.id))
      : pageManageable.forEach((u) => n.add(u.id));
    setSelected(n);
  };
  const toggleSelectAll = () =>
    isAllSelected
      ? setSelected(new Set())
      : setSelected(new Set(allManageable.map((u) => u.id)));

  // ── Theme Palette ─────────────────────────────────────────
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
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    buttonPrimary: isLight
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50",
    buttonOrange: "bg-orange-600 hover:bg-orange-700",
    exportBtnBg: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
      : "bg-slate-700 hover:bg-slate-600 text-white border-slate-600",
  });

  const p = getThemePalette();

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 ${p.headerText}`}>
            Users
          </h1>
          <p className={`text-sm sm:text-base ${p.headerSubText}`}>
            Manage user accounts and permissions
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={openAddModal}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonPrimary}`}
          >
            <FaPlus className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Add User</span>
            <span className="sm:hidden">Add</span>
          </button>

          <button
            onClick={() => document.getElementById("user-excel-import").click()}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${p.buttonOrange}`}
          >
            <FaFileExcel className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            id="user-excel-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />

          <button
            onClick={downloadSample}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 border rounded-lg font-medium transition text-sm ${p.exportBtnBg}`}
          >
            <FaDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Sample</span>
          </button>

          <button
            onClick={exportToCSV}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 border rounded-lg font-medium transition text-sm ${p.exportBtnBg}`}
          >
            <FaFileCsv className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            onClick={copyToClipboard}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 border rounded-lg font-medium transition text-sm ${p.exportBtnBg}`}
          >
            <FaCopy className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            onClick={printTable}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 border rounded-lg font-medium transition text-sm ${p.exportBtnBg}`}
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

        {/* Search + Page Size */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
              placeholder="Search users…"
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
                  ? `All ${filtered.length} users`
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

        {/* Table Container */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: p.cardBg, border: p.cardBorder }}
        >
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
                            paginated.some((u) => selected.has(u.id));
                      }}
                      onChange={toggleSelectPage}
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
                    User Type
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
                      colSpan={6}
                      className={`text-center py-12 ${p.textMuted}`}
                    >
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mb-2" />
                      <p className="text-sm mt-1">Loading…</p>
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className={`text-center py-12 ${p.textMuted} text-sm`}
                    >
                      {search
                        ? `No results for "${search}"`
                        : `No users yet. Click "Add User" to start.`}
                    </td>
                  </tr>
                ) : (
                  paginated.map((user, idx) => {
                    const isSelected = selected.has(user.id);
                    const isActive = user.login_status == 0;
                    return (
                      <tr
                        key={user.id}
                        className={`border-b ${p.borderDivider} ${isSelected ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd} ${p.tableRowHover} transition-colors`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={!canManage(user)}
                            onChange={() => toggleOne(user.id)}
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
                          {user.login_name}
                        </td>
                        <td className={`px-4 py-4 ${p.tableText} text-xs`}>
                          {user.login_type_name || "—"}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${isActive ? (isLight ? "bg-green-100 text-green-700" : "bg-green-500/20 text-green-400") : isLight ? "bg-red-100 text-red-700" : "bg-red-500/20 text-red-400"}`}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {canManage(user) ? (
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => openEditModal(user)}
                                className="px-3 py-2 rounded text-xs transition flex items-center gap-1 font-medium bg-yellow-600 hover:bg-yellow-700 text-white"
                              >
                                <FaEdit /> Edit
                              </button>
                              <button
                                onClick={() => handleDelete(user.id)}
                                className="px-3 py-2 rounded text-xs transition flex items-center gap-1 font-medium bg-red-600 hover:bg-red-700 text-white"
                              >
                                <FaTrash /> Del
                              </button>
                            </div>
                          ) : (
                            <div className={`text-center text-xs ${p.textMuted}`}>—</div>
                          )}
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
                {search
                  ? `No results for "${search}"`
                  : `No users yet. Click "Add User" to start.`}
              </div>
            ) : (
              <div
                className="divide-y"
                style={{ borderColor: isLight ? "#e2e8f0" : "#2d3e5f" }}
              >
                {paginated.map((user, idx) => {
                  const isSelected = selected.has(user.id);
                  const isActive = user.login_status == 0;
                  return (
                    <div
                      key={user.id}
                      className={`p-4 transition-colors ${isSelected ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? p.tableRowEven : p.tableRowOdd}`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!canManage(user)}
                          onChange={() => toggleOne(user.id)}
                          className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h3
                              className={`font-semibold text-sm ${p.tableTextPrimary} truncate`}
                            >
                              {user.login_name}
                            </h3>
                            <span
                              className={`text-xs px-2 py-1 rounded whitespace-nowrap ${p.textMuted}`}
                            >
                              #{(page - 1) * pageSize + idx + 1}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs ${p.tableText}`}>
                              {user.login_type_name || "—"}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${isActive ? (isLight ? "bg-green-100 text-green-700" : "bg-green-500/20 text-green-400") : isLight ? "bg-red-100 text-red-700" : "bg-red-500/20 text-red-400"}`}
                            >
                              {isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </div>
                      </div>
                      {canManage(user) && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditModal(user)}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-yellow-600 hover:bg-yellow-700 text-white transition"
                          >
                            <FaEdit className="text-xs" /> Edit
                          </button>
                          <button
                            onClick={() => handleDelete(user.id)}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                          >
                            <FaTrash className="text-xs" /> Delete
                          </button>
                        </div>
                      )}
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
                  {Math.min(page * pageSize, filtered.length)}
                </span>
                {" of "}
                <span className={p.tableTextPrimary}>{filtered.length}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1">
                <button
                  onClick={() => goTo(1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${p.exportBtnBg}`}
                  title="First page"
                >
                  «
                </button>
                <button
                  onClick={() => goTo(page - 1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.exportBtnBg}`}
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
                  className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.exportBtnBg}`}
                >
                  <FaChevronRight size={9} />
                </button>
                <button
                  onClick={() => goTo(totalPages)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${p.exportBtnBg}`}
                  title="Last page"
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
                  {editingId ? "Edit User" : "Add User"}
                </h2>
                <button
                  onClick={closeModal}
                  className={`${p.textMuted} hover:${p.headerText} transition p-1 rounded-md`}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="px-5 py-5 flex flex-col gap-4">
                {/* Name */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    placeholder="e.g. john_doe"
                    value={form.login_name}
                    onChange={(e) =>
                      setForm({ ...form, login_name: e.target.value })
                    }
                  />
                </div>

                {/* Password */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Password <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      className={`w-full border rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                      placeholder="Enter password"
                      value={form.login_password}
                      onChange={(e) =>
                        setForm({ ...form, login_password: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textMuted} hover:text-slate-400 transition`}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                {/* User Type */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    User Type <span className="text-red-400">*</span>
                  </label>
                  <select
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    value={form.login_type}
                    onChange={(e) =>
                      setForm({ ...form, login_type: e.target.value })
                    }
                  >
                    <option value="">Select User Type</option>
                    {availableTypes.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label
                    className={`block text-xs font-medium mb-2 ${p.textMuted}`}
                  >
                    Status <span className="text-red-400">*</span>
                  </label>
                  <select
                    className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${p.inputBg}`}
                    value={form.login_status}
                    onChange={(e) =>
                      setForm({ ...form, login_status: e.target.value })
                    }
                  >
                    <option value="">Select Status</option>
                    <option value="0">Active</option>
                    <option value="1">Inactive</option>
                  </select>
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
                  {submitting ? "Saving…" : editingId ? "Update" : "Save"}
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
                  Duplicate Users Found ⚠️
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
                  The following users already exist and will be skipped:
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
                    {importConflicts.validRows.length} new user
                    {importConflicts.validRows.length === 1 ? "" : "s"}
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
                    importValidUsers(importConflicts.validRows);
                    setImportConflicts(null);
                  }}
                  className={`flex-1 py-2.5 rounded-lg font-medium transition text-white ${p.buttonPrimary}`}
                >
                  Import {importConflicts.validRows.length} Users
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
