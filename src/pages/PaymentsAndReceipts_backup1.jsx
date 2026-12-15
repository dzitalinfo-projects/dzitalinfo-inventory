import React, { useEffect, useState, useRef } from "react";
import {
  FaEdit,
  FaTrash,
  FaDownload,
  FaFileExcel,
  FaUpload,
  FaFilter,
  FaTimes,
  FaPlus,
  FaCheckSquare,
  FaChevronLeft,
  FaChevronRight,
  FaPrint,
} from "react-icons/fa";
import axios from "axios";
import * as XLSX from "xlsx";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

function usePalette() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return {
    isLight,
    pageBg: isLight
      ? "linear-gradient(135deg, #f0f4f8 0%, #e8edf5 50%, #dde4ef 100%)"
      : "linear-gradient(to bottom, #080c10, #0d1218, #111823)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSub: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "#ffffff" : "#111823",
    cardBorder: isLight ? "1px solid #dde4ef" : "1px solid #1e2d42",
    tableHeaderBg: isLight ? "#f5f7fb" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-600" : "text-slate-400",
    rowEven: isLight ? "#ffffff" : "#111823",
    rowOdd: isLight ? "#f9fafd" : "#141c27",
    rowHover: isLight ? "hover:bg-sky-50/60" : "hover:bg-[#1a2535]",
    rowSelected: isLight ? "!bg-indigo-50" : "!bg-indigo-900/20",
    divider: isLight ? "#e4eaf3" : "#1e2d42",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    textMuted: isLight ? "text-slate-400" : "text-slate-500",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-indigo-400"
      : "bg-[#0d1218] border-[#1e2d42] text-white placeholder-slate-600 focus:border-indigo-500",
    btnPrimary: isLight
      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
      : "bg-indigo-600 hover:bg-indigo-700 text-white",
    btnDanger: "bg-red-600 hover:bg-red-700 text-white",
    btnSecondary: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700",
    btnOrange: "bg-orange-500 hover:bg-orange-600 text-white",
    btnTeal: "bg-teal-500 hover:bg-teal-600 text-white",
    paginBg: isLight ? "rgba(245,247,251,0.8)" : "rgba(8,12,16,0.8)",
    overlayBg: isLight ? "bg-black/30" : "bg-black/70",
    modalBg: isLight ? "#ffffff" : "#111823",
    successBg: isLight
      ? "bg-emerald-50 border-emerald-300"
      : "bg-emerald-900/20 border-emerald-500/30",
    successText: isLight ? "text-emerald-800" : "text-emerald-300",
    successIconBg: isLight ? "bg-emerald-100" : "bg-emerald-500/20",
    successIconColor: isLight ? "text-emerald-600" : "text-emerald-400",
    errorBg: isLight
      ? "bg-red-50 border-red-300"
      : "bg-red-900/20 border-red-500/30",
    errorText: isLight ? "text-red-800" : "text-red-300",
    errorIconBg: isLight ? "bg-red-100" : "bg-red-500/20",
    errorIconColor: isLight ? "text-red-600" : "text-red-400",
    warningBg: isLight
      ? "bg-amber-50 border-amber-300"
      : "bg-amber-900/20 border-amber-500/30",
    warningText: isLight ? "text-amber-800" : "text-amber-300",
    warningIconBg: isLight ? "bg-amber-100" : "bg-amber-500/20",
    warningIconColor: isLight ? "text-amber-600" : "text-amber-400",
    popupMsgText: isLight ? "text-slate-600" : "text-slate-400",
    selectionBanner: isLight
      ? "bg-indigo-50 border-indigo-200"
      : "bg-indigo-900/20 border-indigo-500/30",
    selectionText: isLight ? "text-indigo-700" : "text-indigo-300",
  };
}

const PAGE_SIZES = [10, 25, 50];

const parseExcelDate = (val) => {
  if (!val) return new Date().toISOString().split("T")[0];
  if (typeof val === "number") {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    return date.toISOString().split("T")[0];
  }
  const str = val.toString().trim();
  const dmySlash = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmySlash) {
    const [, d, m, y] = dmySlash;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const dmyDash = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dmyDash) {
    const [, d, m, y] = dmyDash;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return str.substring(0, 10);
  return new Date().toISOString().split("T")[0];
};

// ── Searchable Select Component (with keyboard navigation) ────────
function SearchableSelect({
  accounts,
  value,
  onChange,
  placeholder,
  inputBg,
  isLight,
  divider,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);

  const selected = accounts.find((a) => String(a.id) === String(value));
  const filtered = accounts.filter((a) =>
    a.account_name.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    setHighlighted(-1);
  }, [query]);

  useEffect(() => {
    if (highlighted >= 0 && listRef.current) {
      const item = listRef.current.children[highlighted];
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [highlighted]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
        setHighlighted(-1);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const openDropdown = () => {
    setOpen(true);
    setQuery("");
    setHighlighted(-1);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const closeDropdown = () => {
    setOpen(false);
    setQuery("");
    setHighlighted(-1);
    triggerRef.current?.focus();
  };

  const handleSelect = (account) => {
    onChange(String(account.id));
    closeDropdown();
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("");
    setQuery("");
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault();
      openDropdown();
    } else if (e.key === "Escape") {
      onChange("");
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlighted >= 0 && filtered[highlighted]) {
        handleSelect(filtered[highlighted]);
      } else if (filtered.length === 1) {
        handleSelect(filtered[0]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
    } else if (e.key === "Tab") {
      if (highlighted >= 0 && filtered[highlighted]) {
        handleSelect(filtered[highlighted]);
      } else if (filtered.length === 1) {
        handleSelect(filtered[0]);
      } else {
        closeDropdown();
      }
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div
        ref={triggerRef}
        tabIndex={0}
        onClick={openDropdown}
        onKeyDown={handleTriggerKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`w-full px-3 py-2.5 border rounded-lg text-sm cursor-pointer flex items-center justify-between transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${inputBg}`}
        style={{ userSelect: "none" }}
      >
        <span
          className={
            selected
              ? isLight
                ? "text-slate-800"
                : "text-white"
              : isLight
                ? "text-slate-400"
                : "text-slate-600"
          }
        >
          {selected ? selected.account_name : placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={handleClear}
              onKeyDown={(e) => e.key === "Enter" && handleClear(e)}
              className={`text-xs px-1 rounded hover:bg-red-100 hover:text-red-500 transition cursor-pointer ${isLight ? "text-slate-400" : "text-slate-500"}`}
              title="Clear"
            >
              ✕
            </span>
          )}
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""} ${isLight ? "text-slate-400" : "text-slate-500"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {open && (
        <div
          className="absolute z-50 w-full mt-1 rounded-lg shadow-2xl overflow-hidden"
          style={{
            background: isLight ? "#ffffff" : "#111823",
            border: `1px solid ${divider}`,
          }}
          role="listbox"
        >
          <div className="p-2" style={{ borderBottom: `1px solid ${divider}` }}>
            <div className="relative">
              <svg
                className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none ${isLight ? "text-slate-400" : "text-slate-500"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search accounts…"
                autoComplete="off"
                className={`w-full pl-8 pr-3 py-2 text-xs rounded-md border focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition ${inputBg}`}
                onClick={(e) => e.stopPropagation()}
                aria-label="Search accounts"
              />
            </div>
            <p
              className={`text-[10px] mt-1.5 pl-1 ${isLight ? "text-slate-400" : "text-slate-600"}`}
            >
              ↑↓ navigate · Enter select · Esc close
            </p>
          </div>

          <div
            ref={listRef}
            className="max-h-52 overflow-y-auto"
            role="listbox"
          >
            {filtered.length === 0 ? (
              <div
                className={`px-4 py-3 text-xs text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}
              >
                No accounts found
              </div>
            ) : (
              filtered.map((a, idx) => {
                const isSelected = String(a.id) === String(value);
                const isActive = idx === highlighted;
                return (
                  <div
                    key={a.id}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(a);
                    }}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between transition-colors ${
                      isActive
                        ? isLight
                          ? "bg-indigo-600 text-white"
                          : "bg-indigo-600 text-white"
                        : isSelected
                          ? isLight
                            ? "bg-indigo-50 text-indigo-700 font-medium"
                            : "bg-indigo-900/30 text-indigo-300 font-medium"
                          : isLight
                            ? "text-slate-700 hover:bg-slate-50"
                            : "text-slate-300 hover:bg-[#1a2535]"
                    }`}
                  >
                    <span>{a.account_name}</span>
                    {isSelected && !isActive && (
                      <svg
                        className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-indigo-500" : "text-indigo-400"}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                    {isActive && (
                      <svg
                        className="w-3.5 h-3.5 shrink-0 text-white/80"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentsAndReceipts() {
  const p = usePalette();
  const fileInputRef = useRef(null);
  const [records, setRecords] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [paymentType, setPaymentType] = useState("Debit");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [importSuccess, setImportSuccess] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const today = new Date().toISOString().split("T")[0];
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  const emptyForm = {
    invoice_date: today,
    rec_no: "",
    bill_reference: "",
    account_name: "",
    payment_type: "Debit",
    payment_mode: "",
    amount: "",
    remark: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    if (type !== "delete" && type !== "bulkDelete")
      setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    fetchRecords();
    fetchAccounts();
    fetchPaymentModes();
  }, []);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, dateFrom, dateTo, pageSize]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${API_BASE}/payments_receipts.php?action=get`,
      );
      if (res.data.status === "success") setRecords(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await axios.get(`${API_BASE}/accounts.php?action=get`);
      if (res.data.status === "success") setAccounts(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPaymentModes = async () => {
    try {
      const res = await axios.get(`${API_BASE}/payment_modes.php?action=get`);
      if (res.data.status === "success") setPaymentModes(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const getLoggedInUser = () => {
    try {
      const keys = [
        "user",
        "login",
        "userData",
        "loginData",
        "authUser",
        "currentUser",
      ];
      for (const store of [localStorage, sessionStorage]) {
        for (const key of keys) {
          const raw = store.getItem(key);
          if (!raw) continue;
          try {
            const parsed = JSON.parse(raw);
            const id = parsed.id || parsed.user_id || parsed.userId || null;
            const name =
              parsed.login_name || parsed.name || parsed.username || null;
            if (id && name) return { id: parseInt(id), name: String(name) };
          } catch {}
        }
      }
    } catch {}
    return { id: 1, name: "Admin" };
  };

  const generateRecNo = () =>
    `PHAR-${String(records.length + 1).padStart(3, "0")}`;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePaymentTypeChange = (type) => {
    setPaymentType(type);
    setFormData((prev) => ({ ...prev, payment_type: type }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.invoice_date ||
      !formData.rec_no ||
      !formData.account_name ||
      !formData.amount
    ) {
      showPopup(
        "error",
        "Missing Fields",
        !formData.account_name
          ? "Please select an account"
          : "Please fill all required fields",
      );
      return;
    }
    try {
      const { id: updated_by_id, name: updated_by_name } = getLoggedInUser();
      const payload = { ...formData, updated_by_id, updated_by_name };
      const url = editingId
        ? `${API_BASE}/payments_receipts.php?action=update&id=${editingId}`
        : `${API_BASE}/payments_receipts.php?action=create`;
      const res = await axios.post(url, payload, {
        headers: { "Content-Type": "application/json" },
      });
      if (res.data.status === "success") {
        fetchRecords();
        resetForm();
        showPopup(
          "success",
          "Success! ✅",
          `Payment/Receipt ${editingId ? "updated" : "created"} successfully!`,
        );
      } else {
        showPopup("error", "Error", res.data.message || "Operation failed");
      }
    } catch (err) {
      showPopup("error", "Error", err.response?.data?.message || err.message);
    }
  };

  // ── FIX: handleEdit now correctly maps all fields including bill_reference ──
  const handleEdit = (record) => {
    const editPaymentType = record.payment_type || "Debit";
    setFormData({
      invoice_date: record.invoice_date
        ? record.invoice_date.split("T")[0]
        : today,
      rec_no: record.rec_no || "",
      bill_reference: record.bill_reference || "", // ← was missing in original
      account_name: String(record.customer_id || ""),
      payment_type: editPaymentType,
      payment_mode: record.payment_mode || "",
      amount: record.amount || "",
      remark: record.remark || "",
    });
    setPaymentType(editPaymentType);
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Record?",
      message: "This action cannot be undone.",
      id,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select records to delete");
      return;
    }
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Records?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/payments_receipts.php?action=delete`, {
        data: { id },
      });
      fetchRecords();
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted! ✅", "Record deleted successfully!");
    } catch (err) {
      showPopup("error", "Error", "Error deleting: " + err.message);
    }
  };

  const confirmBulkDelete = async () => {
    try {
      const count = selected.size;
      await Promise.all(
        Array.from(selected).map((id) =>
          axios.delete(`${API_BASE}/payments_receipts.php?action=delete`, {
            data: { id },
          }),
        ),
      );
      fetchRecords();
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      showPopup("success", "Deleted! ✅", `${count} records deleted!`);
    } catch (err) {
      showPopup("error", "Error", "Error deleting: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      ...emptyForm,
      rec_no: generateRecNo(),
    });
    setPaymentType("Debit");
    setEditingId(null);
    setShowForm(false);
  };

  // Selection helpers
  const filteredRecords = records.filter((r) => {
    const matchSearch =
      (r.rec_no || "").toLowerCase().includes(search.toLowerCase()) ||
      (r.account_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (r.remark || "").toLowerCase().includes(search.toLowerCase());
    const rd = r.invoice_date ? r.invoice_date.split("T")[0] : "";
    const matchFrom = dateFrom ? rd >= dateFrom : true;
    const matchTo = dateTo ? rd <= dateTo : true;
    return matchSearch && matchFrom && matchTo;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const paginated = filteredRecords.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const goTo = (n) => setPage(Math.min(Math.max(1, n), totalPages));

  const isPageFullySelected =
    paginated.length > 0 && paginated.every((r) => selected.has(r.id));
  const isAllSelected =
    filteredRecords.length > 0 && selected.size === filteredRecords.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleOne = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };
  const toggleSelectPage = () => {
    const n = new Set(selected);
    isPageFullySelected
      ? paginated.forEach((r) => n.delete(r.id))
      : paginated.forEach((r) => n.add(r.id));
    setSelected(n);
  };
  const toggleSelectAll = () =>
    isAllSelected
      ? setSelected(new Set())
      : setSelected(new Set(filteredRecords.map((r) => r.id)));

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

  // Helper: create a new account on the fly and return its ID
  const createAccount = async (accountName) => {
    const res = await axios.post(
      `${API_BASE}/accounts.php`,
      { account_name: accountName, status: "Active" },
      { headers: { "Content-Type": "application/json" } },
    );
    if (res.data.status !== "success" || !res.data.id) {
      throw new Error(
        `Failed to create account "${accountName}": ${res.data.message || "unknown error"}`,
      );
    }
    return res.data.id;
  };

  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      setIsImporting(true);
      try {
        const wb = XLSX.read(evt.target.result, {
          type: "binary",
          cellDates: true,
        });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
          raw: false,
        });

        let localAccounts = [...accounts];
        let successCount = 0,
          failCount = 0,
          autoCreated = 0,
          failedRows = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const accountNameFromExcel = (row.account_name || row.account || "")
            .toString()
            .trim();

          if (!accountNameFromExcel) {
            failCount++;
            failedRows.push(`Row ${i + 2}: Account name is empty`);
            continue;
          }

          let matchedAccount = localAccounts.find(
            (a) =>
              a.account_name.trim().toLowerCase() ===
              accountNameFromExcel.toLowerCase(),
          );

          if (!matchedAccount) {
            try {
              const newId = await createAccount(accountNameFromExcel);
              matchedAccount = {
                id: newId,
                account_name: accountNameFromExcel,
              };
              localAccounts.push(matchedAccount);
              autoCreated++;
            } catch (createErr) {
              failCount++;
              failedRows.push(`Row ${i + 2}: ${createErr.message}`);
              continue;
            }
          }

          const parsedDate = parseExcelDate(row.invoice_date || row.date || "");
          const rawType = (row.payment_type || row.type || "Debit")
            .toString()
            .trim();
          const normalizedType =
            rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();
          const payType = ["Credit", "Debit"].includes(normalizedType)
            ? normalizedType
            : "Debit";

          const { id: updated_by_id, name: updated_by_name } =
            getLoggedInUser();

          const record = {
            invoice_date: parsedDate,
            rec_no:
              row.rec_no ||
              row.receipt_no ||
              `PHAR-${String(records.length + successCount + 1).padStart(3, "0")}`,
            bill_reference: row.bill_reference || row.sale_invoice_no || "",
            account_name: matchedAccount.id,
            payment_type: payType,
            payment_mode: row.payment_mode || row.mode || "",
            amount: parseFloat(row.amount) || 0,
            remark: row.remark || row.remarks || "",
            updated_by_id,
            updated_by_name,
          };

          try {
            const res = await axios.post(
              `${API_BASE}/payments_receipts.php?action=create`,
              record,
              { headers: { "Content-Type": "application/json" } },
            );
            if (res.data.status === "success") {
              successCount++;
            } else {
              failCount++;
              failedRows.push(`Row ${i + 2}: ${res.data.message}`);
            }
          } catch (err) {
            failCount++;
            failedRows.push(`Row ${i + 2}: ${err.message}`);
          }
        }

        await Promise.all([fetchRecords(), fetchAccounts()]);
        if (fileInputRef.current) fileInputRef.current.value = "";

        setImportSuccess({ successCount, autoCreated, failCount, failedRows });
      } catch {
        showPopup("error", "Import Error", "Failed to import Excel file");
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadSampleExcel = () => {
    const sampleAccountName =
      accounts.length > 0 ? accounts[0].account_name : "yaswanth medicals";
    const sampleData = [
      {
        invoice_date: today,
        rec_no: "PHAR-001",
        bill_reference: "INV-00123",
        account_name: sampleAccountName,
        payment_type: "Debit",
        payment_mode: "Cash",
        amount: "5000",
        remark: "Sample payment",
      },
      {
        invoice_date: today,
        rec_no: "PHAR-002",
        bill_reference: "SAL-00456",
        account_name: sampleAccountName,
        payment_type: "Credit",
        payment_mode: "Bank Transfer",
        amount: "3000",
        remark: "Sample receipt",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments");
    XLSX.writeFile(wb, "payments_sample.xlsx");
    showPopup(
      "success",
      "Sample Downloaded! ✅",
      "Use exact account names. payment_type: 'Debit' or 'Credit'. Date: DD/MM/YYYY or YYYY-MM-DD",
    );
  };

  const exportToCSV = () => {
    if (records.length === 0) {
      showPopup("warning", "No Data", "No data to export");
      return;
    }
    const columns = [
      "Sl.no",
      "Invoice Date",
      "Rec no",
      "Sale Invoice No",
      "Account name",
      "Payment type",
      "Payment Mode",
      "Amount",
      "Remark",
    ];
    const rows = records.map((r, i) => [
      i + 1,
      r.invoice_date,
      r.rec_no,
      r.bill_reference || "",
      r.account_name || "",
      r.payment_type || "",
      r.payment_mode || "",
      r.amount || "",
      r.remark || "",
    ]);
    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "payments_receipts.csv";
    a.click();
    showPopup("success", "Downloaded! ✅", "CSV file downloaded");
  };

  const printTable = () => {
    if (filteredRecords.length === 0) {
      showPopup("warning", "No Data", "No data to print");
      return;
    }
    const columns = [
      "Sl.no",
      "Invoice Date",
      "Rec no",
      "Sale Invoice No",
      "Account name",
      "Payment type",
      "Payment Mode",
      "Amount",
      "Remark",
    ];
    let html =
      "<h2>Payments And Receipts Report</h2><table border='1' style='width:100%;border-collapse:collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding:8px;border:1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";
    filteredRecords.forEach((r, i) => {
      html += `<tr>
        <td style='padding:8px;border:1px solid #000;'>${i + 1}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.invoice_date}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.rec_no}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.bill_reference || ""}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.account_name || ""}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.payment_type || ""}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.payment_mode || ""}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.amount || ""}</td>
        <td style='padding:8px;border:1px solid #000;'>${r.remark || ""}</td>
      </tr>`;
    });
    html += "</table>";
    const win = window.open("", "", "height=800,width=1200");
    win.document.write(html);
    win.document.close();
    win.print();
  };

  const totalAmount = filteredRecords.reduce(
    (sum, r) => sum + parseFloat(r.amount || 0),
    0,
  );

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      {isImporting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
          <div
            className={`p-8 rounded-xl flex flex-col items-center gap-4 shadow-2xl border-2 border-indigo-500 ${
              p.isLight ? "bg-white" : "bg-[#0b1116]"
            }`}
          >
            <svg
              className="w-10 h-10 text-indigo-500 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            <p
              className={`font-bold text-lg ${p.isLight ? "text-slate-800" : "text-white"}`}
            >
              Importing Payments...
            </p>
            <p
              className={`text-xs italic ${p.isLight ? "text-slate-400" : "text-slate-500"}`}
            >
              Please wait, processing your data...
            </p>
          </div>
        </div>
      )}
      {importSuccess && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div
            className={`rounded-xl shadow-2xl w-full max-w-md p-0 overflow-hidden border-2 ${
              importSuccess.failCount === 0
                ? p.isLight
                  ? "border-emerald-400 bg-white"
                  : "border-emerald-500 bg-[#0b1116]"
                : p.isLight
                  ? "border-amber-400 bg-white"
                  : "border-amber-500 bg-[#0b1116]"
            }`}
          >
            <div
              className={`px-6 py-5 flex items-center gap-4 ${
                importSuccess.failCount === 0
                  ? p.isLight
                    ? "bg-emerald-50"
                    : "bg-emerald-900/30"
                  : p.isLight
                    ? "bg-amber-50"
                    : "bg-amber-900/20"
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 ${
                  importSuccess.failCount === 0
                    ? p.isLight
                      ? "bg-emerald-100"
                      : "bg-emerald-500/20"
                    : p.isLight
                      ? "bg-amber-100"
                      : "bg-amber-500/20"
                }`}
              >
                {importSuccess.failCount === 0 ? (
                  <svg
                    className={`w-7 h-7 ${p.isLight ? "text-emerald-600" : "text-emerald-400"}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  <svg
                    className={`w-7 h-7 ${p.isLight ? "text-amber-600" : "text-amber-400"}`}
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
              </div>

              <div>
                <h3
                  className={`font-bold text-lg leading-tight ${
                    importSuccess.failCount === 0
                      ? p.isLight
                        ? "text-emerald-800"
                        : "text-emerald-300"
                      : p.isLight
                        ? "text-amber-800"
                        : "text-amber-300"
                  }`}
                >
                  {importSuccess.failCount === 0
                    ? "Import Complete! ✅"
                    : "Partial Import ⚠️"}
                </h3>
                <p
                  className={`text-sm mt-0.5 ${p.isLight ? "text-slate-500" : "text-slate-400"}`}
                >
                  {importSuccess.failCount === 0
                    ? "All records imported successfully"
                    : `${importSuccess.failCount} row(s) could not be imported`}
                </p>
              </div>
            </div>

            <div className="px-6 py-5">
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div
                  className={`rounded-lg p-3 text-center ${
                    p.isLight
                      ? "bg-emerald-50 border border-emerald-100"
                      : "bg-emerald-900/20 border border-emerald-800/40"
                  }`}
                >
                  <div
                    className={`text-2xl font-bold ${p.isLight ? "text-emerald-700" : "text-emerald-400"}`}
                  >
                    {importSuccess.successCount}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${p.isLight ? "text-emerald-600" : "text-emerald-500"}`}
                  >
                    Imported
                  </div>
                </div>

                <div
                  className={`rounded-lg p-3 text-center ${
                    importSuccess.autoCreated > 0
                      ? p.isLight
                        ? "bg-blue-50 border border-blue-100"
                        : "bg-blue-900/20 border border-blue-800/40"
                      : p.isLight
                        ? "bg-slate-50 border border-slate-100"
                        : "bg-slate-800/40 border border-slate-700/40"
                  }`}
                >
                  <div
                    className={`text-2xl font-bold ${
                      importSuccess.autoCreated > 0
                        ? p.isLight
                          ? "text-blue-700"
                          : "text-blue-400"
                        : p.isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  >
                    {importSuccess.autoCreated}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      importSuccess.autoCreated > 0
                        ? p.isLight
                          ? "text-blue-600"
                          : "text-blue-500"
                        : p.isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  >
                    New Accounts
                  </div>
                </div>

                <div
                  className={`rounded-lg p-3 text-center ${
                    importSuccess.failCount > 0
                      ? p.isLight
                        ? "bg-red-50 border border-red-100"
                        : "bg-red-900/20 border border-red-800/40"
                      : p.isLight
                        ? "bg-slate-50 border border-slate-100"
                        : "bg-slate-800/40 border border-slate-700/40"
                  }`}
                >
                  <div
                    className={`text-2xl font-bold ${
                      importSuccess.failCount > 0
                        ? p.isLight
                          ? "text-red-700"
                          : "text-red-400"
                        : p.isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  >
                    {importSuccess.failCount}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      importSuccess.failCount > 0
                        ? p.isLight
                          ? "text-red-600"
                          : "text-red-500"
                        : p.isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                    }`}
                  >
                    Failed
                  </div>
                </div>
              </div>

              {importSuccess.autoCreated > 0 && (
                <div
                  className={`rounded-lg px-4 py-3 mb-4 text-sm flex items-start gap-2 ${
                    p.isLight
                      ? "bg-blue-50 border border-blue-200 text-blue-800"
                      : "bg-blue-900/20 border border-blue-700/50 text-blue-300"
                  }`}
                >
                  <span className="text-base leading-none mt-0.5">ℹ️</span>
                  <span>
                    <strong>{importSuccess.autoCreated}</strong> new account
                    {importSuccess.autoCreated > 1 ? "s were" : " was"}{" "}
                    automatically created and added to the Accounts table.
                  </span>
                </div>
              )}

              {importSuccess.failedRows.length > 0 && (
                <div
                  className={`rounded-lg p-4 mb-4 max-h-32 overflow-y-auto ${
                    p.isLight
                      ? "bg-red-50 border border-red-200"
                      : "bg-red-900/20 border border-red-700/50"
                  }`}
                >
                  <p
                    className={`text-xs font-semibold mb-2 ${p.isLight ? "text-red-700" : "text-red-400"}`}
                  >
                    Failed rows:
                  </p>
                  <ul className="space-y-1">
                    {importSuccess.failedRows.map((msg, i) => (
                      <li
                        key={i}
                        className={`text-xs ${p.isLight ? "text-red-700" : "text-red-300"}`}
                      >
                        • {msg}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                onClick={() => setImportSuccess(null)}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
                  importSuccess.failCount === 0
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md"
                    : "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md"
                }`}
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1
            className={`text-3xl sm:text-4xl font-bold mb-1 tracking-tight ${p.headerText}`}
          >
            Payments & Receipts
          </h1>
          <p className={`text-sm ${p.headerSub}`}>
            Track and manage all payment transactions
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition ${p.btnPrimary}`}
          >
            <FaPlus className="text-xs" />
            <span className="hidden sm:inline">Add Payment</span>
            <span className="sm:hidden">Add</span>
          </button>

          <label
            className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition cursor-pointer ${p.btnOrange}`}
          >
            <FaUpload className="text-xs" />
            <span className="hidden sm:inline">Import Excel</span>
            <span className="sm:hidden">Import</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: "none" }}
              onChange={handleExcelImport}
            />
          </label>

          <button
            onClick={downloadSampleExcel}
            className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition ${p.btnTeal}`}
          >
            <FaFileExcel className="text-xs" />
            <span className="hidden sm:inline">Sample</span>
          </button>

          <button
            onClick={exportToCSV}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}
          >
            <FaDownload className="text-xs" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            onClick={printTable}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}
          >
            <FaPrint className="text-xs" />
            <span className="hidden sm:inline">Print</span>
          </button>

          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition ${p.btnDanger}`}
            >
              <FaTrash className="text-xs" />
              <span className="hidden sm:inline">Delete</span> ({selected.size})
            </button>
          )}
        </div>

        {/* ADD / EDIT MODAL */}
        {showForm && (
          <>
            <div
              className="fixed inset-0 z-[999] backdrop-blur-sm"
              style={{ background: "rgba(0,0,0,0.70)" }}
              onClick={resetForm}
            />

            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
              <div
                className={`relative w-full max-w-lg rounded-2xl flex flex-col shadow-2xl ${p.isLight ? "bg-white border border-slate-200" : "bg-[#0f1629] border border-slate-700/50"}`}
                style={{ maxHeight: "92vh" }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={`flex items-center justify-between px-5 py-4 rounded-t-2xl shrink-0 ${p.isLight ? "bg-slate-50/80 border-b border-slate-200" : "bg-slate-800/60 border-b border-slate-700/60"}`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-xl ${editingId ? (p.isLight ? "bg-amber-100" : "bg-amber-500/20") : p.isLight ? "bg-indigo-100" : "bg-indigo-500/20"}`}
                    >
                      {editingId ? (
                        <FaEdit
                          className={`text-base ${p.isLight ? "text-amber-600" : "text-amber-400"}`}
                        />
                      ) : (
                        <FaPlus
                          className={`text-base ${p.isLight ? "text-indigo-600" : "text-indigo-400"}`}
                        />
                      )}
                    </div>
                    <div>
                      <h2
                        className={`text-base font-bold leading-tight ${p.headerText}`}
                      >
                        {editingId
                          ? "Edit Payment / Receipt"
                          : "Add New Payment / Receipt"}
                      </h2>
                      <p className={`text-xs mt-0.5 ${p.textMuted}`}>
                        {editingId
                          ? `Editing record ${formData.rec_no}`
                          : "Fill in the details below"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={resetForm}
                    className={`p-2 rounded-lg transition-colors ${p.isLight ? "text-slate-400 hover:bg-slate-100 hover:text-slate-600" : "text-slate-500 hover:bg-slate-700 hover:text-slate-300"}`}
                  >
                    <FaTimes size={16} />
                  </button>
                </div>

                <div className="overflow-y-auto flex-1">
                  <form onSubmit={handleSubmit} id="payment-form">
                    <div className="px-5 py-5 grid grid-cols-2 gap-4">
                      {/* Invoice Date */}
                      <div>
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Invoice Date <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="date"
                          name="invoice_date"
                          value={formData.invoice_date}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition ${p.inputBg}`}
                          required
                        />
                      </div>

                      {/* Rec No */}
                      <div>
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Rec No
                        </label>
                        <input
                          type="text"
                          name="rec_no"
                          value={formData.rec_no}
                          readOnly
                          className={`w-full px-3 py-2 border rounded-lg text-sm opacity-60 cursor-not-allowed ${p.inputBg}`}
                        />
                      </div>

                      {/* Sale Invoice / Bill Reference */}
                      <div className="col-span-2">
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Sale Invoice No (Bill Reference)
                        </label>
                        <input
                          type="text"
                          name="bill_reference"
                          value={formData.bill_reference}
                          onChange={handleInputChange}
                          placeholder="Enter Sale Invoice Number (e.g. INV-00456 or SAL-789)"
                          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition ${p.inputBg}`}
                        />
                      </div>

                      {/* Account Name */}
                      <div className="col-span-2">
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Account Name <span className="text-red-400">*</span>
                        </label>
                        <SearchableSelect
                          accounts={accounts}
                          value={formData.account_name}
                          onChange={(val) =>
                            setFormData((prev) => ({
                              ...prev,
                              account_name: val,
                            }))
                          }
                          placeholder="-- Search & Select Account --"
                          inputBg={p.inputBg}
                          isLight={p.isLight}
                          divider={p.divider}
                        />
                      </div>

                      {/* Payment Type */}
                      <div className="col-span-2">
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Payment Type
                        </label>
                        <div
                          className={`flex rounded-lg overflow-hidden border ${p.isLight ? "border-slate-200" : "border-slate-700"}`}
                        >
                          {["Debit", "Credit"].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => handlePaymentTypeChange(type)}
                              className={`flex-1 py-2.5 text-sm font-semibold transition ${
                                paymentType === type
                                  ? type === "Debit"
                                    ? "bg-red-500 text-white"
                                    : "bg-emerald-500 text-white"
                                  : p.isLight
                                    ? "bg-white text-slate-400 hover:bg-slate-50"
                                    : "bg-slate-800/60 text-slate-500 hover:bg-slate-700"
                              }`}
                            >
                              {type === "Debit" ? "⬇ Debit" : "⬆ Credit"}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Payment Mode */}
                      <div>
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Payment Mode
                        </label>
                        <select
                          name="payment_mode"
                          value={formData.payment_mode}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition ${p.inputBg}`}
                          style={{ colorScheme: p.isLight ? "light" : "dark" }}
                        >
                          <option value="">-- Select Mode --</option>
                          {paymentModes.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Amount */}
                      <div>
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Amount <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <span
                            className={`absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium ${p.isLight ? "text-slate-400" : "text-slate-500"}`}
                          >
                            ₹
                          </span>
                          <input
                            type="number"
                            name="amount"
                            value={formData.amount}
                            onChange={handleInputChange}
                            step="0.01"
                            placeholder="0.00"
                            className={`w-full pl-7 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition ${p.inputBg}`}
                            required
                          />
                        </div>
                      </div>

                      {/* Remark */}
                      <div className="col-span-2">
                        <label
                          className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}
                        >
                          Remark
                        </label>
                        <input
                          type="text"
                          name="remark"
                          value={formData.remark}
                          onChange={handleInputChange}
                          placeholder="Optional note…"
                          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition ${p.inputBg}`}
                        />
                      </div>
                    </div>
                  </form>
                </div>

                <div
                  className={`flex gap-3 px-5 py-4 shrink-0 rounded-b-2xl ${p.isLight ? "bg-slate-50/80 border-t border-slate-200" : "bg-slate-900/80 border-t border-slate-700/50"}`}
                >
                  <button
                    type="submit"
                    form="payment-form"
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
                      editingId
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md"
                        : "bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 text-white shadow-md"
                    }`}
                  >
                    {editingId ? "Update Payment" : "Save Payment"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${p.isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200" : "bg-slate-700/60 hover:bg-slate-600/60 text-white border border-slate-600"}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Table Card */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-[3px] border-indigo-500 border-t-transparent mb-3" />
            <p className={`text-sm ${p.headerSub}`}>Loading records…</p>
          </div>
        ) : (
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            {/* Toolbar */}
            <div
              className="px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap gap-3 items-stretch sm:items-center"
              style={{ borderBottom: `1px solid ${p.divider}` }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <FaFilter className={`${p.textMuted} text-xs shrink-0`} />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs focus:outline-none ${p.inputBg}`}
                />
                <span className={`${p.textMuted} text-xs`}>–</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs focus:outline-none ${p.inputBg}`}
                />
                {(dateFrom !== today || dateTo !== today) && (
                  <button
                    onClick={() => {
                      setDateFrom(today);
                      setDateTo(today);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-xs transition ${p.btnSecondary}`}
                  >
                    ↺ Today
                  </button>
                )}
                {(dateFrom || dateTo) && (
                  <button
                    onClick={() => {
                      setDateFrom("");
                      setDateTo("");
                    }}
                    className={`px-2 py-1.5 rounded-lg text-xs transition ${p.btnSecondary}`}
                  >
                    ✕ All
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 sm:ml-auto flex-wrap sm:flex-nowrap">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`text-xs whitespace-nowrap ${p.textMuted}`}>
                    Rows:
                  </span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className={`border rounded-lg px-2 py-2 text-xs focus:outline-none transition ${p.inputBg}`}
                  >
                    {PAGE_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs focus:outline-none transition w-full sm:w-44 ${p.inputBg}`}
                />
              </div>
            </div>

            {/* Selection Banner */}
            {selected.size > 0 && (
              <div
                className={`px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b`}
                style={{
                  background: p.isLight ? "#eef2ff" : "#1e1b4b30",
                  borderColor: p.isLight ? "#c7d2fe" : "#4338ca40",
                }}
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className={`flex items-center gap-2 text-sm font-semibold ${p.selectionText}`}
                  >
                    <FaCheckSquare /> {selected.size} selected
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${isAllSelected ? (p.isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-900/40 text-emerald-300") : p.isLight ? "bg-indigo-100 text-indigo-700" : "bg-indigo-800/50 text-indigo-300"}`}
                  >
                    {isAllSelected
                      ? `All ${filteredRecords.length}`
                      : `${selected.size} of ${filteredRecords.length}`}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {!isAllSelected && (
                    <button
                      onClick={toggleSelectAll}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition ${p.isLight ? "border-emerald-300 text-emerald-700 hover:bg-emerald-50" : "border-emerald-500/40 text-emerald-400 hover:bg-emerald-900/30"}`}
                    >
                      Select all {filteredRecords.length}
                    </button>
                  )}
                  {isAllSelected && (
                    <button
                      onClick={() => setSelected(new Set())}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition ${p.btnSecondary}`}
                    >
                      Deselect all
                    </button>
                  )}
                  <button
                    onClick={handleBulkDelete}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
                  >
                    <FaTrash size={10} /> Delete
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

            {filteredRecords.length === 0 ? (
              <div className="text-center py-16">
                <p className={`text-sm mb-3 ${p.headerSub}`}>
                  No records found for the selected filters.
                </p>
                <button
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${p.btnPrimary}`}
                >
                  Show All Records
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead style={{ background: p.tableHeaderBg }}>
                      <tr>
                        <th
                          className={`px-4 py-3.5 text-left w-10 ${p.tableHeaderText} uppercase text-xs font-semibold`}
                          style={{ borderBottom: `1px solid ${p.divider}` }}
                        >
                          <input
                            type="checkbox"
                            checked={isPageFullySelected}
                            ref={(el) => {
                              if (el)
                                el.indeterminate =
                                  isIndeterminate &&
                                  paginated.some((r) => selected.has(r.id));
                            }}
                            onChange={toggleSelectPage}
                            className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                          />
                        </th>
                        {[
                          "S.No",
                          "Date",
                          "Rec No",
                          "Bill Reference/Sale Invoice No",

                          "Account",
                          "Type",
                          "Mode",
                          "Amount",
                          "Remark",
                          "Actions",
                        ].map((h) => (
                          <th
                            key={h}
                            className={`px-4 py-3.5 text-left ${p.tableHeaderText} uppercase text-xs font-semibold ${h === "Amount" ? "text-right" : ""} ${h === "Actions" ? "text-center" : ""}`}
                            style={{ borderBottom: `1px solid ${p.divider}` }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map((record, idx) => {
                        const isSelected = selected.has(record.id);
                        return (
                          <tr
                            key={record.id}
                            className={`transition-colors ${isSelected ? p.rowSelected : idx % 2 === 0 ? "" : ""} ${p.rowHover}`}
                            style={{
                              background: isSelected
                                ? undefined
                                : idx % 2 === 0
                                  ? p.rowEven
                                  : p.rowOdd,
                              borderBottom: `1px solid ${p.divider}`,
                            }}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleOne(record.id)}
                                className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                              />
                            </td>
                            <td
                              className={`px-4 py-3 font-mono text-xs ${p.textMuted}`}
                            >
                              {(page - 1) * pageSize + idx + 1}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs ${p.textSecondary}`}
                            >
                              {record.invoice_date
                                ? record.invoice_date.split("T")[0]
                                : "-"}
                            </td>
                            <td
                              className={`px-4 py-3 font-semibold text-xs ${p.textPrimary}`}
                            >
                              {record.rec_no}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs ${p.textSecondary}`}
                            >
                              {record.bill_reference || "-"}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs ${p.textSecondary}`}
                            >
                              {record.account_name || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  record.payment_type === "Credit"
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                                    : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
                                }`}
                              >
                                {record.payment_type || "-"}
                              </span>
                            </td>
                            <td
                              className={`px-4 py-3 text-xs ${p.textSecondary}`}
                            >
                              {record.payment_mode || "-"}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold text-xs ${p.textPrimary}`}
                            >
                              ₹{parseFloat(record.amount || 0).toFixed(2)}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs ${p.textSecondary} max-w-[120px] truncate`}
                            >
                              {record.remark || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-center gap-2">
                                <button
                                  onClick={() => handleEdit(record)}
                                  className="px-2.5 py-1.5 rounded text-xs font-medium transition flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white"
                                >
                                  <FaEdit size={10} /> Edit
                                </button>
                                <button
                                  onClick={() => handleDelete(record.id)}
                                  className="px-2.5 py-1.5 rounded text-xs font-medium transition flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white"
                                >
                                  <FaTrash size={10} /> Del
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr
                        style={{
                          background: p.tableHeaderBg,
                          borderTop: `2px solid ${p.divider}`,
                        }}
                      >
                        <td
                          colSpan={7}
                          className={`px-4 py-3 text-right text-xs font-semibold ${p.textSecondary}`}
                        >
                          Total ({filteredRecords.length} records):
                        </td>
                        <td
                          className={`px-4 py-3 text-right text-sm font-bold ${p.textPrimary}`}
                        >
                          ₹{totalAmount.toFixed(2)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden">
                  <div className="divide-y" style={{ borderColor: p.divider }}>
                    {paginated.map((record, idx) => {
                      const isSelected = selected.has(record.id);
                      return (
                        <div
                          key={record.id}
                          className={`p-4 transition-colors ${isSelected ? p.rowSelected : ""}`}
                          style={{
                            background: isSelected
                              ? undefined
                              : idx % 2 === 0
                                ? p.rowEven
                                : p.rowOdd,
                          }}
                        >
                          <div className="flex items-start gap-3 mb-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleOne(record.id)}
                              className="w-5 h-5 rounded accent-indigo-600 cursor-pointer mt-0.5 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className={`font-bold text-sm ${p.textPrimary}`}
                                >
                                  {record.rec_no}
                                </span>
                                <span
                                  className={`text-xs font-mono ${p.textMuted}`}
                                >
                                  #{(page - 1) * pageSize + idx + 1}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className={`text-xs ${p.textSecondary}`}>
                                  {record.account_name || "-"}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                    record.payment_type === "Credit"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {record.payment_type || "-"}
                                </span>
                              </div>
                              {record.bill_reference && (
                                <p className={`text-xs ${p.textMuted}`}>
                                  Ref: {record.bill_reference}
                                </p>
                              )}
                              <div className="flex items-center justify-between flex-wrap gap-1">
                                <span className={`text-xs ${p.textMuted}`}>
                                  {record.invoice_date
                                    ? record.invoice_date.split("T")[0]
                                    : "-"}{" "}
                                  · {record.payment_mode || "-"}
                                </span>
                                <span
                                  className={`text-sm font-bold ${p.textPrimary}`}
                                >
                                  ₹{parseFloat(record.amount || 0).toFixed(2)}
                                </span>
                              </div>
                              {record.remark && (
                                <p
                                  className={`text-xs mt-1 truncate ${p.textMuted}`}
                                >
                                  {record.remark}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2 ml-8">
                            <button
                              onClick={() => handleEdit(record)}
                              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-amber-500 hover:bg-amber-600 text-white transition"
                            >
                              <FaEdit size={10} /> Edit
                            </button>
                            <button
                              onClick={() => handleDelete(record.id)}
                              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                            >
                              <FaTrash size={10} /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="px-4 py-3 flex justify-between items-center"
                    style={{
                      borderTop: `2px solid ${p.divider}`,
                      background: p.tableHeaderBg,
                    }}
                  >
                    <span
                      className={`text-xs font-semibold ${p.textSecondary}`}
                    >
                      Total ({filteredRecords.length} records)
                    </span>
                    <span className={`text-sm font-bold ${p.textPrimary}`}>
                      ₹{totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Pagination */}
                <div
                  className="flex flex-col gap-3 px-4 py-4"
                  style={{
                    borderTop: `1px solid ${p.divider}`,
                    background: p.paginBg,
                  }}
                >
                  <p className={`text-xs ${p.textMuted}`}>
                    Showing{" "}
                    <span className={p.textPrimary + " font-medium"}>
                      {(page - 1) * pageSize + 1}
                    </span>
                    {" – "}
                    <span className={p.textPrimary + " font-medium"}>
                      {Math.min(page * pageSize, filteredRecords.length)}
                    </span>
                    {" of "}
                    <span className={p.textPrimary + " font-medium"}>
                      {filteredRecords.length}
                    </span>{" "}
                    entries
                  </p>
                  {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      <button
                        onClick={() => goTo(1)}
                        disabled={page === 1}
                        className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${p.btnSecondary}`}
                      >
                        «
                      </button>
                      <button
                        onClick={() => goTo(page - 1)}
                        disabled={page === 1}
                        className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.btnSecondary}`}
                      >
                        <FaChevronLeft size={9} />
                      </button>
                      {pageNumbers().map((n) => (
                        <button
                          key={n}
                          onClick={() => goTo(n)}
                          className={`w-7 h-7 rounded text-xs font-semibold transition ${n === page ? "bg-indigo-600 text-white" : p.btnSecondary}`}
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        onClick={() => goTo(page + 1)}
                        disabled={page === totalPages}
                        className={`px-2 py-2 rounded text-xs transition disabled:opacity-30 disabled:cursor-not-allowed ${p.btnSecondary}`}
                      >
                        <FaChevronRight size={9} />
                      </button>
                      <button
                        onClick={() => goTo(totalPages)}
                        disabled={page === totalPages}
                        className={`px-2 py-2 rounded text-xs transition font-medium disabled:opacity-30 disabled:cursor-not-allowed ${p.btnSecondary}`}
                      >
                        »
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Popup Modal */}
        {popup.show && (
          <div
            className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm flex items-center justify-center z-[100] p-4`}
          >
            <div
              className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${popup.type === "success" ? p.successBg : popup.type === "warning" ? p.warningBg : p.errorBg}`}
            >
              <div className="flex justify-center mb-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${popup.type === "success" ? p.successIconBg : popup.type === "warning" ? p.warningIconBg : p.errorIconBg}`}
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
                  {popup.type === "warning" && (
                    <svg
                      className={`w-7 h-7 ${p.warningIconColor}`}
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
                className={`text-center text-lg font-bold mb-2 ${popup.type === "success" ? p.successText : popup.type === "warning" ? p.warningText : p.errorText}`}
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
                    className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition"
                  >
                    {popup.bulkDelete ? "Delete All" : "Delete"}
                  </button>
                  <button
                    onClick={() =>
                      setPopup((prev) => ({ ...prev, show: false }))
                    }
                    className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPopup((prev) => ({ ...prev, show: false }))}
                  className="w-full px-4 py-2.5 text-white text-sm font-medium rounded-lg transition bg-indigo-600 hover:bg-indigo-700"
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
