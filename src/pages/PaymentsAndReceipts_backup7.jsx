import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  FaEdit,
  FaTrash,
  FaDownload,
  FaFileExcel,
  FaUpload,
  FaFilter,
  FaTimes,
  FaPlus,
  FaPrint,
  FaWhatsapp,
} from "react-icons/fa";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";
import { sendWhatsApp } from "../utils/whatsapp";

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
    divider: isLight ? "#e4eaf3" : "#1e2d42",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    textMuted: isLight ? "text-slate-400" : "text-slate-500",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-indigo-400"
      : "bg-[#0d1218] border-[#1e2d42] text-white placeholder-slate-600 focus:border-indigo-500",
    btnPrimary: "bg-indigo-600 hover:bg-indigo-700 text-white",
    btnDanger: "bg-red-600 hover:bg-red-700 text-white",
    btnSecondary: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700",
    btnOrange: "bg-orange-500 hover:bg-orange-600 text-white",
    btnTeal: "bg-teal-500 hover:bg-teal-600 text-white",
    overlayBg: isLight ? "bg-black/30" : "bg-black/70",
    successBg: isLight ? "bg-emerald-50 border-emerald-300" : "bg-emerald-900/20 border-emerald-500/30",
    errorBg: isLight ? "bg-red-50 border-red-300" : "bg-red-900/20 border-red-500/30",
    warningBg: isLight ? "bg-amber-50 border-amber-300" : "bg-amber-900/20 border-amber-500/30",
    popupMsgText: isLight ? "text-slate-600" : "text-slate-400",
  };
}

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const pad2 = (n) => String(n).padStart(2, "0");
const todayISO = () => new Date().toISOString().split("T")[0];
const fixYear = (y) => (String(y).length === 2 ? "20" + y : String(y));

const parseExcelDate = (val) => {
  if (val === null || val === undefined || val === "") return todayISO();

  if (typeof val === "number") {
    return new Date(Math.round((val - 25569) * 86400 * 1000))
      .toISOString()
      .split("T")[0];
  }

  if (val instanceof Date && !isNaN(val)) {
    return `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())}`;
  }

  const str = String(val).trim();

  if (/^\d{5}$/.test(str)) return parseExcelDate(Number(str));

  let m = str.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (m) return `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;

  m = str.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})/);
  if (m) return `${fixYear(m[3])}-${pad2(m[2])}-${pad2(m[1])}`;

  m = str.match(/^(\d{1,2})[\s\-\/.,]*([A-Za-z]{3,})[\s\-\/.,]*(\d{2}|\d{4})/);
  if (m && MONTHS[m[2].slice(0, 3).toLowerCase()]) {
    return `${fixYear(m[3])}-${pad2(MONTHS[m[2].slice(0, 3).toLowerCase()])}-${pad2(m[1])}`;
  }

  m = str.match(/^([A-Za-z]{3,})[\s\-\/.,]*(\d{1,2})[\s\-\/.,]*(\d{2}|\d{4})/);
  if (m && MONTHS[m[1].slice(0, 3).toLowerCase()]) {
    return `${fixYear(m[3])}-${pad2(MONTHS[m[1].slice(0, 3).toLowerCase()])}-${pad2(m[2])}`;
  }

  const d = new Date(str);
  if (!isNaN(d)) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  return todayISO();
};

function SearchableSelect({ accounts, value, onChange, placeholder, inputBg, isLight, divider }) {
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

  return (
    <div ref={wrapperRef} className="relative">
      <div
        ref={triggerRef}
        tabIndex={0}
        onClick={openDropdown}
        className={`w-full px-3 py-2.5 border rounded-lg text-sm cursor-pointer flex items-center justify-between transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${inputBg}`}
        style={{ userSelect: "none" }}
      >
        <span className={selected ? (isLight ? "text-slate-800" : "text-white") : (isLight ? "text-slate-400" : "text-slate-600")}>
          {selected ? selected.account_name : placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={handleClear}
              className={`text-xs px-1 rounded hover:bg-red-100 hover:text-red-500 transition cursor-pointer ${isLight ? "text-slate-400" : "text-slate-500"}`}
              title="Clear"
            >
              ✕
            </span>
          )}
        </div>
      </div>

      {open && (
        <div
          className="absolute z-50 w-full mt-1 rounded-lg shadow-2xl overflow-hidden"
          style={{ background: isLight ? "#ffffff" : "#111823", border: `1px solid ${divider}` }}
        >
          <div className="p-2" style={{ borderBottom: `1px solid ${divider}` }}>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accounts…"
              className={`w-full px-3 py-2 text-xs rounded-md border focus:outline-none ${inputBg}`}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div ref={listRef} className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className={`px-4 py-3 text-xs text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                No accounts found
              </div>
            ) : (
              filtered.map((a, idx) => {
                const isSelected = String(a.id) === String(value);
                const isActive = idx === highlighted;
                return (
                  <div
                    key={a.id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(a);
                    }}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : isSelected
                          ? isLight ? "bg-indigo-50 text-indigo-700 font-medium" : "bg-indigo-900/30 text-indigo-300 font-medium"
                          : isLight ? "text-slate-700 hover:bg-slate-50" : "text-slate-300 hover:bg-[#1a2535]"
                    }`}
                  >
                    <span>{a.account_name}</span>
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

// Filterable Searchable Select for Table Top Toolbar
function FilterSearchableSelect({ accounts, value, onChange, placeholder, inputBg, isLight, divider }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);

  const allOption = { id: "ALL", account_name: placeholder };
  const combinedAccounts = [allOption, ...accounts];
  const selected = combinedAccounts.find((a) => String(a.id) === String(value)) || allOption;
  
  const filtered = combinedAccounts.filter((a) =>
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

  return (
    <div ref={wrapperRef} className="relative w-full sm:w-56">
      <div
        ref={triggerRef}
        tabIndex={0}
        onClick={openDropdown}
        className={`w-full px-3 py-2 border rounded-lg text-xs cursor-pointer flex items-center justify-between transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${inputBg}`}
        style={{ userSelect: "none" }}
      >
        <span className={selected.id !== "ALL" ? (isLight ? "text-slate-800 font-medium" : "text-white font-medium") : (isLight ? "text-slate-400" : "text-slate-500")}>
          {selected.account_name}
        </span>
        <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-slate-500"}`}>▼</span>
      </div>

      {open && (
        <div
          className="absolute z-50 w-full mt-1 rounded-lg shadow-2xl overflow-hidden"
          style={{ background: isLight ? "#ffffff" : "#111823", border: `1px solid ${divider}` }}
        >
          <div className="p-2" style={{ borderBottom: `1px solid ${divider}` }}>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search account filter…"
              className={`w-full px-3 py-2 text-xs rounded-md border focus:outline-none ${inputBg}`}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div ref={listRef} className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className={`px-4 py-2.5 text-xs text-center ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                No accounts found
              </div>
            ) : (
              filtered.map((a, idx) => {
                const isSelected = String(a.id) === String(value);
                const isActive = idx === highlighted;
                return (
                  <div
                    key={a.id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(a);
                    }}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`px-3 py-2 text-xs cursor-pointer flex items-center justify-between transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : isSelected
                          ? isLight ? "bg-indigo-50 text-indigo-700 font-medium" : "bg-indigo-900/30 text-indigo-300 font-medium"
                          : isLight ? "text-slate-700 hover:bg-slate-50" : "text-slate-300 hover:bg-[#1a2535]"
                    }`}
                  >
                    <span>{a.account_name}</span>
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefillDone = useRef(false);
  const p = usePalette();
  const fileInputRef = useRef(null);
  const [records, setRecords] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [paymentModes, setPaymentModes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedPaymentMode, setSelectedPaymentMode] = useState("ALL");
  const [selectedAccountFilter, setSelectedAccountFilter] = useState("ALL");
  const [paymentType, setPaymentType] = useState("Credit");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());
  const [importSuccess, setImportSuccess] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [companyInfo, setCompanyInfo] = useState({ name: "", mobile: "" });
  const [waSending, setWaSending] = useState(null);
  
  const clientCode = localStorage.getItem("client_code") || "";

  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const [dateFrom, setDateFrom] = useState(weekAgo);
  const [dateTo, setDateTo] = useState(today);

  const [popup, setPopup] = useState({ show: false, type: "success", title: "", message: "" });

  const emptyForm = {
    invoice_date: today,
    rec_no: "",
    bill_reference: "",
    account_name: "",
    payment_type: "Credit",
    payment_mode: "Cash",
    amount: "",
    online_amount: "",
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
    fetchCompany();
  }, []);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, dateFrom, dateTo, pageSize, selectedPaymentMode, selectedAccountFilter]);

    // Prefill the collection form when opened from the Bills Outstanding report
  useEffect(() => {
    const bill = searchParams.get("bill");
    if (!bill || prefillDone.current || loading) return;
    prefillDone.current = true;
    // Sales bills are collected with Credit, purchase bills are paid with Debit
    const type = searchParams.get("type") === "purchase" ? "Debit" : "Credit";
    setFormData({
      ...emptyForm,
      rec_no: generateRecNo(),
      bill_reference: bill,
      account_name: searchParams.get("account") || "",
      customer_name: searchParams.get("name") || "",
      payment_type: type,
      amount: searchParams.get("amount") || "",
    });
    setPaymentType(type);
    setEditingId(null);
    setShowForm(true);
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line
  }, [loading, searchParams]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const params = clientCode ? `?action=get&client_code=${clientCode}` : `?action=get`;
      const res = await axios.get(`${API_BASE}/payments_receipts.php${params}`);
      if (res.data.status === "success") setRecords(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const params = clientCode ? `?action=get&client_code=${clientCode}` : `?action=get`;
      const res = await axios.get(`${API_BASE}/accounts.php${params}`);
      if (res.data.status === "success") setAccounts(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPaymentModes = async () => {
    try {
      const params = clientCode ? `?action=get&client_code=${clientCode}` : `?action=get`;
      const res = await axios.get(`${API_BASE}/payment_modes.php${params}`);
      if (res.data.status === "success") setPaymentModes(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

    const fetchCompany = async () => {
    try {
      const res = await axios.get(`${API_BASE}/company.php`);
      if (res.data.status === "success" && res.data.data?.length) {
        const c = res.data.data[0];
        setCompanyInfo({
          name: c.company_name || "",
          mobile: c.proprietor_mobile || "",
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getLoggedInUser = () => {
    try {
      const keys = ["user", "login", "userData", "loginData", "authUser", "currentUser"];
      for (const store of [localStorage, sessionStorage]) {
        for (const key of keys) {
          const raw = store.getItem(key);
          if (!raw) continue;
          try {
            const parsed = JSON.parse(raw);
            const id = parsed.id || parsed.user_id || parsed.userId || null;
            const name = parsed.login_name || parsed.name || parsed.username || null;
            if (id && name) return { id: parseInt(id), name: String(name) };
          } catch {}
        }
      }
    } catch {}
    return { id: 1, name: "Admin" };
  };

  const generateRecNo = () => `PHAR-${String(records.length + 1).padStart(3, "0")}`;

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
    if (!formData.invoice_date || !formData.rec_no || !formData.account_name || !formData.amount) {
      showPopup("error", "Missing Fields", !formData.account_name ? "Please select an account" : "Please fill all required fields");
      return;
    }
    try {
      const { id: updated_by_id, name: updated_by_name } = getLoggedInUser();
      const payload = { ...formData, updated_by_id, updated_by_name };
      const queryParams = clientCode ? `&client_code=${clientCode}` : "";
      const url = editingId
        ? `${API_BASE}/payments_receipts.php?action=update&id=${editingId}${queryParams}`
        : `${API_BASE}/payments_receipts.php?action=create${queryParams}`;
      const res = await axios.post(url, payload, {
        headers: { "Content-Type": "application/json" },
      });
      if (res.data.status === "success") {
        fetchRecords();
        resetForm();
        showPopup("success", "Success! ✅", `Payment/Receipt ${editingId ? "updated" : "created"} successfully!`);
      } else {
        showPopup("error", "Error", res.data.message || "Operation failed");
      }
    } catch (err) {
      showPopup("error", "Error", err.response?.data?.message || err.message);
    }
  };

  const handleEdit = (record) => {
    const editPaymentType = record.payment_type || "Credit";
    setFormData({
      invoice_date: record.invoice_date ? record.invoice_date.split("T")[0] : today,
      rec_no: record.rec_no || "",
      bill_reference: record.bill_reference || "",
      account_name: String(record.customer_id || ""),
      payment_type: editPaymentType,
      payment_mode: record.payment_mode || "Cash",
      amount: record.paid_amount || record.amount || "",
      online_amount: record.online_amount || "",
      remark: record.remark || "",
    });
    setPaymentType(editPaymentType);
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    setPopup({ show: true, type: "delete", title: "Delete Record?", message: "This action cannot be undone.", id, bulkDelete: false });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select records to delete");
      return;
    }
    setPopup({ show: true, type: "delete", title: `Delete ${selected.size} Records?`, message: "This action cannot be undone.", bulkDelete: true });
  };

  const confirmDelete = async (id) => {
    try {
      const queryParams = clientCode ? `?action=delete&client_code=${clientCode}` : `?action=delete`;
      await axios.delete(`${API_BASE}/payments_receipts.php${queryParams}`, { data: { id } });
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
      const queryParams = clientCode ? `?action=delete&client_code=${clientCode}` : `?action=delete`;
      await Promise.all(
        Array.from(selected).map((id) =>
          axios.delete(`${API_BASE}/payments_receipts.php${queryParams}`, { data: { id } }),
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
    setFormData({ ...emptyForm, rec_no: generateRecNo() });
    setPaymentType("Credit");
    setEditingId(null);
    setShowForm(false);
  };

  // ── Print Navigation Helpers with client_code query param ──
  const handlePrintA4 = (record) => {
    const query = clientCode ? `?client_code=${clientCode}` : "";
    navigate(`/payments-invoice/${record.id}${query}`);
  };

  const handlePrintThermal = (record) => {
    const query = clientCode ? `?client_code=${clientCode}` : "";
    navigate(`/payments-thermal/${record.id}${query}`);
  };

    const handleWhatsApp = async (record) => {
    if (waSending) return;
    setWaSending(record.id);
    const r = await sendWhatsApp({
      action: "send_reciept",
      mobile: record.customer_mobile,
      name: record.account_name,
      transactionNumber: record.id,
      companyName: companyInfo.name,
      companyMobile: companyInfo.mobile,
    });
    setWaSending(null);
    showPopup(r.ok ? "success" : "error", r.ok ? "Sent! ✅" : "Failed", r.message);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        (r.rec_no || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.account_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.remark || "").toLowerCase().includes(search.toLowerCase());
      const rd = r.invoice_date ? r.invoice_date.split("T")[0] : "";
      const matchFrom = dateFrom ? rd >= dateFrom : true;
      const matchTo = dateTo ? rd <= dateTo : true;
      const matchMode =
        selectedPaymentMode === "ALL" ||
        (r.payment_mode || "").toLowerCase() === selectedPaymentMode.toLowerCase();
      
      const matchAccount =
        selectedAccountFilter === "ALL" ||
        String(r.customer_id) === String(selectedAccountFilter) ||
        (r.account_name || "").toLowerCase() === (accounts.find(a => String(a.id) === String(selectedAccountFilter))?.account_name || "").toLowerCase();

      return matchSearch && matchFrom && matchTo && matchMode && matchAccount;
    });
  }, [records, search, dateFrom, dateTo, selectedPaymentMode, selectedAccountFilter, accounts]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const paginated = filteredRecords.slice((page - 1) * pageSize, page * pageSize);
  const goTo = (n) => setPage(Math.min(Math.max(1, n), totalPages));

  const rowAmt = (r) =>
    parseFloat(r.paid_amount || r.amount || 0) + parseFloat(r.online_amount || 0);
  const totalDebit = filteredRecords.filter(r => r.payment_type === "Debit").reduce((s, r) => s + rowAmt(r), 0);
  const totalCredit = filteredRecords.filter(r => r.payment_type === "Credit").reduce((s, r) => s + rowAmt(r), 0);
  const totalCashSum = filteredRecords.reduce((s, r) => s + parseFloat(r.paid_amount || r.amount || 0), 0);
  const totalOnlineSum = filteredRecords.reduce((s, r) => s + parseFloat(r.online_amount || 0), 0);
  const totalAmount = totalCashSum + totalOnlineSum;

  // Compute breakdown totals separately for each payment mode
  const modeBreakdown = useMemo(() => {
    const breakdown = {};
    filteredRecords.forEach((r) => {
      const isDebit = r.payment_type === "Debit";
      const add = (mode, amt) => {
        if (!(amt > 0)) return;
        if (!breakdown[mode]) breakdown[mode] = { debit: 0, credit: 0, total: 0 };
        if (isDebit) breakdown[mode].debit += amt;
        else breakdown[mode].credit += amt;
        breakdown[mode].total += amt;
      };
      add("CASH", parseFloat(r.paid_amount || r.amount || 0));
      add(
        (r.payment_mode || "ONLINE").trim().toUpperCase(),
        parseFloat(r.online_amount || 0),
      );
    });
    return breakdown;
  }, [filteredRecords]);

  const createAccount = async (accountName) => {
    const queryParams = clientCode ? `?client_code=${clientCode}` : "";
    const res = await axios.post(
      `${API_BASE}/accounts.php${queryParams}`,
      { account_name: accountName, status: "Active" },
      { headers: { "Content-Type": "application/json" } },
    );
    if (res.data.status !== "success" || !res.data.id) {
      throw new Error(`Failed to create account "${accountName}": ${res.data.message || "unknown error"}`);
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
      const wb = XLSX.read(evt.target.result, { type: "binary" });

        const PAY_ALIAS = {
          reference: "bill_reference",
          date: "invoice_date",
          mode: "payment_mode",
          account: "account_name",
          type: "payment_type",
          paid: "amount",
        };
        const normHead = (h) => {
          const t = String(h || "").trim().toLowerCase();
          return PAY_ALIAS[t] || t;
        };

        let rows = [];
        for (const sheetName of wb.SheetNames) {
          const grid = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
            defval: "",
            header: 1,
            raw: true,
          });
          const hIdx = grid.findIndex(
            (r) => Array.isArray(r) && r.some((c) => normHead(c) === "account_name"),
          );
          if (hIdx !== -1) {
            const heads = grid[hIdx].map(normHead);
            rows = grid
              .slice(hIdx + 1)
              .filter((r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== ""))
              .map((r) => {
                const o = {};
                heads.forEach((h, i) => {
                  if (h) o[h] = r[i] ?? "";
                });
                return o;
              });
            break;
          }
        }

        if (!rows.length) {
          showPopup("error", "Import Error", "No data found. Header row with 'account_name' column not found.");
          return;
        }

        let localAccounts = [...accounts];
        let successCount = 0, failCount = 0, autoCreated = 0, failedRows = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          console.log("DATE VALUE:", row.invoice_date, typeof row.invoice_date);
          const accountNameFromExcel = (row.account_name || row.account || "").toString().trim();

          if (!accountNameFromExcel) {
            failCount++;
            failedRows.push(`Row ${i + 2}: Account name is empty`);
            continue;
          }

          let matchedAccount = localAccounts.find(
            (a) => a.account_name.trim().toLowerCase() === accountNameFromExcel.toLowerCase(),
          );

          if (!matchedAccount) {
            try {
              const newId = await createAccount(accountNameFromExcel);
              matchedAccount = { id: newId, account_name: accountNameFromExcel };
              localAccounts.push(matchedAccount);
              autoCreated++;
            } catch (createErr) {
              failCount++;
              failedRows.push(`Row ${i + 2}: ${createErr.message}`);
              continue;
            }
          }

          const parsedDate = parseExcelDate(row.invoice_date || row.date || "");
          const rawType = (row.payment_type || row.type || "Credit").toString().trim();
          const normalizedType = rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();
          const payType = ["Credit", "Debit"].includes(normalizedType) ? normalizedType : "Credit";

          const { id: updated_by_id, name: updated_by_name } = getLoggedInUser();

          const record = {
            invoice_date: parsedDate,
            rec_no: row.rec_no || row.receipt_no || `PHAR-${String(records.length + successCount + 1).padStart(3, "0")}`,
            bill_reference: String(row.bill_reference || row.sale_invoice_no || ""),
            account_name: matchedAccount.id,
            payment_type: payType,
            payment_mode: row.payment_mode || row.mode || "Cash",
            amount: parseFloat(row.amount) || 0,
            online_amount: parseFloat(row.online_amount) || 0,
            remark: row.remark || row.remarks || "",
            updated_by_id,
            updated_by_name,
          };

          try {
            const queryParams = clientCode ? `?action=create&client_code=${clientCode}` : `?action=create`;
            const res = await axios.post(`${API_BASE}/payments_receipts.php${queryParams}`, record, {
              headers: { "Content-Type": "application/json" },
            });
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
    const sampleAccountName = accounts.length > 0 ? accounts[0].account_name : "yaswanth medicals";
    const sampleData = [
      {
        invoice_date: today,
        rec_no: "PHAR-001",
        bill_reference: "INV-00123",
        account_name: sampleAccountName,
        payment_type: "Credit",
        payment_mode: "Cash",
        amount: "5000",
        online_amount: "0",
        remark: "Sample payment",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments");
    XLSX.writeFile(wb, "payments_sample.xlsx");
  };

  const exportToCSV = () => {
    if (filteredRecords.length === 0) {
      showPopup("warning", "No Data", "No data to export");
      return;
    }
    const columns = [
      "Sl.no", "Invoice Date", "Rec no", "Sale Invoice No", "Account name",
      "Payment type", "Payment Mode", "Cash Amount", "Online Amount", "Total Amount", "Remark"
    ];
    let csv = columns.join(",") + "\n";
    filteredRecords.forEach((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const rowTotal = cashAmt + onlineAmt;
      const row = [
        i + 1, r.invoice_date, r.rec_no, r.bill_reference || "", r.account_name || "",
        r.payment_type || "", r.payment_mode || "", cashAmt, onlineAmt, rowTotal, r.remark || ""
      ];
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `payments_report_${dateFrom}_${dateTo}.csv`;
    a.click();
  };

  const exportToExcel = () => {
    if (filteredRecords.length === 0) {
      showPopup("warning", "No Data", "No data to export");
      return;
    }
    const data = filteredRecords.map((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      return {
        "Sl.No": i + 1,
        "Date": r.invoice_date || "",
        "Rec No": r.rec_no || "",
        "Sale Invoice No": r.bill_reference || "",
        "Account Name": r.account_name || "",
        "Payment Type": r.payment_type || "",
        "Payment Mode": r.payment_mode || "",
        "Cash Amount": cashAmt,
        "Online Amount": onlineAmt,
        "Total Amount": cashAmt + onlineAmt,
        "Remark": r.remark || "",
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments Report");
    XLSX.writeFile(wb, `payments_report_${dateFrom}_${dateTo}.xlsx`);
  };

  const exportPDF = () => {
    if (filteredRecords.length === 0) {
      showPopup("warning", "No Data", "No data to export");
      return;
    }
    const doc = new jsPDF("l", "mm", "a4");
    doc.setFontSize(16);
    doc.text("Payments & Receipts Report", 148, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(`From: ${dateFrom}    To: ${dateTo}`, 148, 22, { align: "center" });

    autoTable(doc, {
      startY: 28,
      head: [["Sl.No", "Date", "Rec No", "Sale Invoice No", "Account Name", "Payment Type", "Payment Mode", "Cash", "Online", "Total", "Remark"]],
      body: filteredRecords.map((r, i) => {
        const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
        const onlineAmt = parseFloat(r.online_amount || 0);
        return [
          i + 1, r.invoice_date || "", r.rec_no || "", r.bill_reference || "", r.account_name || "",
          r.payment_type || "", r.payment_mode || "", cashAmt.toFixed(2), onlineAmt.toFixed(2), (cashAmt + onlineAmt).toFixed(2), r.remark || "",
        ];
      }),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`payments_report_${dateFrom}_${dateTo}.pdf`);
  };

  const printTable = () => {
    if (filteredRecords.length === 0) {
      showPopup("warning", "No Data", "No data to print");
      return;
    }
    const rows = filteredRecords.map((r, i) => {
      const cashAmt = parseFloat(r.paid_amount || r.amount || 0);
      const onlineAmt = parseFloat(r.online_amount || 0);
      const totalAmt = cashAmt + onlineAmt;
      return `
        <tr>
          <td>${i + 1}</td><td>${r.invoice_date || "-"}</td>
          <td>${r.rec_no || "-"}</td><td>${r.bill_reference || "-"}</td><td>${r.account_name || "-"}</td>
          <td>${r.payment_type || "-"}</td><td>${r.payment_mode || "-"}</td>
          <td>₹${cashAmt.toFixed(2)}</td><td>₹${onlineAmt.toFixed(2)}</td><td>₹${totalAmt.toFixed(2)}</td><td>${r.remark || "-"}</td>
        </tr>`;
    }).join("");

    const html = `
      <html><head><title>Payments Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 30px; }
        h2 { text-align: center; }
        .period { text-align: center; color: #555; margin-bottom: 20px; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #999; padding: 6px 8px; }
        th { background: #f0f0f0; text-align: left; }
        .summary { margin-top: 16px; display: flex; gap: 40px; justify-content: flex-end; font-size: 13px; }
        .summary span { font-weight: bold; }
        @media print { body { margin: 10px; } }
      </style></head><body>
      <h2>Payments &amp; Receipts Report</h2>
      <div class="period">From: ${dateFrom} &nbsp;&nbsp; To: ${dateTo}</div>
      <table>
        <thead><tr>
          <th>#</th><th>Date</th><th>Rec No</th><th>Sale Invoice No</th><th>Account Name</th>
          <th>Payment Type</th><th>Payment Mode</th><th>Cash</th><th>Online</th><th>Total</th><th>Remark</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="summary">
        <div>Total Cash: <span>₹${totalCashSum.toFixed(2)}</span></div>
        <div>Total Online: <span>₹${totalOnlineSum.toFixed(2)}</span></div>
        <div>Grand Total: <span>₹${totalAmount.toFixed(2)}</span></div>
      </div>
      </body></html>`;
    const win = window.open("", "", "height=800,width=1200");
    win.document.write(html);
    win.document.close();
    win.print();
  };

  return (
    <div className="min-h-screen p-3 sm:p-6 transition-colors duration-300" style={{ background: p.pageBg }}>
      {isImporting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] backdrop-blur-sm">
          <div className={`p-8 rounded-xl flex flex-col items-center gap-4 shadow-2xl border-2 border-indigo-500 ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}>
            <p className={`font-bold text-lg ${p.isLight ? "text-slate-800" : "text-white"}`}>Importing Payments...</p>
          </div>
        </div>
      )}

      {importSuccess && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className={`rounded-xl shadow-2xl w-full max-w-md p-5 border-2 ${p.isLight ? "bg-white" : "bg-[#0b1116]"}`}>
            <h3 className="font-bold text-lg mb-2">Import Complete</h3>
            <p className="text-sm mb-4">Successfully imported: {importSuccess.successCount} rows.</p>
            <button onClick={() => setImportSuccess(null)} className="w-full py-2 bg-indigo-600 text-white rounded-lg">Got it!</button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-1 tracking-tight ${p.headerText}`}>Payments & Receipts</h1>
          <p className={`text-sm ${p.headerSub}`}>Track and manage all payment transactions</p>
        </div>

        {/* Action Buttons Toolbar */}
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
          </button>

          <label className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition cursor-pointer ${p.btnOrange}`}>
            <FaUpload className="text-xs" />
            <span className="hidden sm:inline">Import Excel</span>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={handleExcelImport} />
          </label>

          <button onClick={downloadSampleExcel} className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition ${p.btnTeal}`}>
            <FaFileExcel className="text-xs" />
            <span className="hidden sm:inline">Sample</span>
          </button>

          <button onClick={exportToCSV} className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}>
            <FaDownload className="text-xs" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button onClick={exportToExcel} className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}>
            <FaFileExcel className="text-xs" />
            <span className="hidden sm:inline">Excel</span>
          </button>

          <button onClick={exportPDF} className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}>
            <FaDownload className="text-xs" />
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button onClick={printTable} className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium text-sm transition ${p.btnSecondary}`}>
            <FaPrint className="text-xs" />
            <span className="hidden sm:inline">Print Report</span>
          </button>

          {selected.size > 0 && (
            <button onClick={handleBulkDelete} className={`flex items-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-lg font-medium text-sm transition ${p.btnDanger}`}>
              <FaTrash className="text-xs" />
              <span>Delete</span> ({selected.size})
            </button>
          )}
        </div>

        {/* Summary Cards */}
        {records.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Total Debit</p>
              <p className="text-2xl font-bold text-red-500">₹{totalDebit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Total Credit</p>
              <p className="text-2xl font-bold text-green-500">₹{totalCredit.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/30 rounded-xl">
              <p className={`text-xs uppercase tracking-wider font-semibold ${p.textMuted} mb-1`}>Net Amount</p>
              <p className="text-2xl font-bold text-blue-500">₹{(totalDebit - totalCredit).toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* ADD / EDIT MODAL FORM */}
        {showForm && (
          <>
            <div className="fixed inset-0 z-[999] backdrop-blur-sm" style={{ background: "rgba(0,0,0,0.70)" }} onClick={resetForm} />
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
              <div
                className={`relative w-full max-w-lg rounded-2xl flex flex-col shadow-2xl ${p.isLight ? "bg-white border border-slate-200" : "bg-[#0f1629] border border-slate-700/50"}`}
                style={{ maxHeight: "92vh" }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className={`flex items-center justify-between px-5 py-4 rounded-t-2xl shrink-0 ${p.isLight ? "bg-slate-50/80 border-b border-slate-200" : "bg-slate-800/60 border-b border-slate-700/60"}`}>
                  <h2 className={`text-base font-bold leading-tight ${p.headerText}`}>
                    {editingId ? "Edit Payment / Receipt" : "Add New Payment / Receipt"}
                  </h2>
                  <button onClick={resetForm} className="p-2 rounded-lg"><FaTimes size={16} /></button>
                </div>

                <div className="overflow-y-auto flex-1">
                  <form onSubmit={handleSubmit} id="payment-form">
                    <div className="px-5 py-5 grid grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Invoice Date <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="date"
                          name="invoice_date"
                          value={formData.invoice_date}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                          required
                        />
                      </div>

                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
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

                      <div className="col-span-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Sale Invoice No (Bill Reference)
                        </label>
                        <input
                          type="text"
                          name="bill_reference"
                          value={formData.bill_reference}
                          onChange={handleInputChange}
                          placeholder="Enter Invoice Number"
                          className={`w-full px-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                        />
                      </div>

                      <div className="col-span-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Account Name <span className="text-red-400">*</span>
                        </label>
                        <SearchableSelect
                          accounts={accounts}
                          value={formData.account_name}
                          onChange={(val) => setFormData((prev) => ({ ...prev, account_name: val }))}
                          placeholder={
                            formData.account_name === "0"
                              ? formData.customer_name || "Walk-in Customer"
                              : "-- Search & Select Account --"
                          }
                          inputBg={p.inputBg}
                          isLight={p.isLight}
                          divider={p.divider}
                        />
                      </div>

                      <div className="col-span-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Payment Type
                        </label>
                        <div className={`flex rounded-lg overflow-hidden border ${p.isLight ? "border-slate-200" : "border-slate-700"}`}>
                          {["Credit", "Debit"].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => handlePaymentTypeChange(type)}
                              className={`flex-1 py-2.5 text-sm font-semibold transition ${
                                paymentType === type
                                  ? type === "Credit" ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                                  : p.isLight ? "bg-white text-slate-400 hover:bg-slate-50" : "bg-slate-800/60 text-slate-500"
                              }`}
                            >
                              {type === "Credit" ? "⬆ Credit" : "⬇ Debit"}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Cash Amount Field */}
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Cash Amount <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium">₹</span>
                          <input
                            type="number"
                            name="amount"
                            value={formData.amount}
                            onChange={handleInputChange}
                            step="0.01"
                            placeholder="0.00"
                            className={`w-full pl-7 pr-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                            required
                          />
                        </div>
                      </div>

                      {/* Payment Mode */}
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Payment Mode
                        </label>
                        <select
                          name="payment_mode"
                          value={formData.payment_mode}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                        >
                          <option value="Cash">Cash</option>
                          {paymentModes.map((m) => (
                            <option key={m.id} value={m.name}>{m.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Conditional Online Amount Field */}
                      {formData.payment_mode && formData.payment_mode.toLowerCase() !== "cash" && (
                        <div className="col-span-2">
                          <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                            Online Amount ({formData.payment_mode}) <span className="text-red-400">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium">₹</span>
                            <input
                              type="number"
                              name="online_amount"
                              value={formData.online_amount}
                              onChange={handleInputChange}
                              step="0.01"
                              placeholder="0.00"
                              className={`w-full pl-7 pr-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                            />
                          </div>
                        </div>
                      )}

                      <div className="col-span-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${p.textMuted}`}>
                          Remark
                        </label>
                        <input
                          type="text"
                          name="remark"
                          value={formData.remark}
                          onChange={handleInputChange}
                          placeholder="Optional note…"
                          className={`w-full px-3 py-2 border rounded-lg text-sm ${p.inputBg}`}
                        />
                      </div>
                    </div>
                  </form>
                </div>

                <div className={`flex gap-3 px-5 py-4 shrink-0 rounded-b-2xl ${p.isLight ? "bg-slate-50/80 border-t border-slate-200" : "bg-slate-900/80 border-t border-slate-700/50"}`}>
                  <button
                    type="submit"
                    form="payment-form"
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition"
                  >
                    {editingId ? "Update Payment" : "Save Payment"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold ${p.btnSecondary}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Table Card & Filters */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-[3px] border-indigo-500 border-t-transparent mb-3" />
            <p className={`text-sm ${p.headerSub}`}>Loading records…</p>
          </div>
        ) : (
          <div className="rounded-xl overflow-hidden mb-6" style={{ background: p.cardBg, border: p.cardBorder }}>
            <div className="px-4 py-3 flex flex-col sm:flex-row gap-3 items-center justify-between" style={{ borderBottom: `1px solid ${p.divider}` }}>
              <div className="flex items-center gap-2 flex-wrap">
                <FaFilter className={`${p.textMuted} text-xs`} />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs ${p.inputBg}`}
                />
                <span>–</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs ${p.inputBg}`}
                />

                {/* Account Searchable Filter Dropdown */}
                <FilterSearchableSelect
                  accounts={accounts}
                  value={selectedAccountFilter}
                  onChange={setSelectedAccountFilter}
                  placeholder="All Accounts"
                  inputBg={p.inputBg}
                  isLight={p.isLight}
                  divider={p.divider}
                />

                <select
                  value={selectedPaymentMode}
                  onChange={(e) => setSelectedPaymentMode(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs ${p.inputBg}`}
                >
                  <option value="ALL">All Modes</option>
                  <option value="Cash">Cash</option>
                  {paymentModes.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search records..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`px-3 py-2 border rounded-lg text-xs w-full sm:w-44 ${p.inputBg}`}
                />
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="text-center py-16">
                <p className={`text-sm mb-3 ${p.headerSub}`}>No records found for the selected filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead style={{ background: p.tableHeaderBg }}>
                    <tr>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">#</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Date</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Rec No</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Bill Reference/Sale Invoice No</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Account</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Type</th>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold">Mode</th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold">Cash</th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold">Online</th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold">Total</th>
                      <th className="px-4 py-3.5 text-center text-xs font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((record, idx) => {
                      const cashAmt = parseFloat(record.paid_amount || record.amount || 0);
                      const onlineAmt = parseFloat(record.online_amount || 0);
                      const rowTotal = cashAmt + onlineAmt;

                      return (
                        <tr key={record.id} style={{ borderBottom: `1px solid ${p.divider}` }}>
                          <td className="px-4 py-3 text-xs">{(page - 1) * pageSize + idx + 1}</td>
                          <td className="px-4 py-3 text-xs">{record.invoice_date ? record.invoice_date.split("T")[0] : "-"}</td>
                          <td className="px-4 py-3 text-xs font-semibold">{record.rec_no}</td>
                          <td className="px-4 py-3 text-xs">{record.bill_reference || "-"}</td>
                          <td className="px-4 py-3 text-xs">{record.account_name || "-"}</td>
                          <td className="px-4 py-3 text-xs">
                            <span className={`px-2 py-0.5 rounded-full font-semibold ${record.payment_type === "Credit" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                              {record.payment_type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">{record.payment_mode || "Cash"}</td>
                          <td className="px-4 py-3 text-right text-xs font-medium">₹{cashAmt.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right text-xs font-medium text-indigo-600">₹{onlineAmt.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right text-xs font-bold">₹{rowTotal.toFixed(2)}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex justify-center gap-1.5">
                              {/* Edit */}
                              {!String(record.rec_no || "").startsWith("BILL-") && (
                                <button onClick={() => handleEdit(record)} className="px-2 py-1 rounded text-xs bg-amber-500 text-white flex items-center gap-1" title="Edit">
                                  <FaEdit size={10} /> Edit
                                </button>
                              )}
                              {/* Print A4 */}
                              <button onClick={() => handlePrintA4(record)} className="px-2 py-1 rounded text-xs bg-cyan-600 text-white flex items-center gap-1" title="Print A4">
                                <FaPrint size={10} /> A4
                              </button>
                              {/* Print Thermal */}
                              <button onClick={() => handlePrintThermal(record)} className="px-2 py-1 rounded text-xs bg-orange-600 text-white flex items-center gap-1" title="Print Thermal">
                                <FaPrint size={10} /> Thermal
                              </button>
                                                            {/* WhatsApp */}
                              <button onClick={() => handleWhatsApp(record)} disabled={waSending === record.id} className="px-2 py-1 rounded text-xs bg-green-600 text-white flex items-center gap-1 disabled:opacity-50" title="Send WhatsApp">
                                <FaWhatsapp size={10} /> WA
                              </button>
                              {/* Delete */}
                              {!String(record.rec_no || "").startsWith("BILL-") && (
                                <button onClick={() => handleDelete(record.id)} className="px-2 py-1 rounded text-xs bg-red-600 text-white flex items-center gap-1" title="Delete">
                                  <FaTrash size={10} /> Del
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: p.tableHeaderBg }}>
                      <td colSpan={7} className="px-4 py-3 text-right text-xs font-semibold">Total:</td>
                      <td className="px-4 py-3 text-right text-sm font-bold">
                        ₹{totalCashSum.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-indigo-600">
                        ₹{totalOnlineSum.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold">₹{totalAmount.toFixed(2)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Separated Payment Modes Breakdown Cards Section at the Bottom */}
        {Object.keys(modeBreakdown).length > 0 && (
          <div className="mt-8 p-5 rounded-2xl shadow-xl" style={{ background: p.cardBg, border: p.cardBorder }}>
            <h3 className={`text-base font-bold mb-4 ${p.textPrimary}`}>Payment Modes Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(modeBreakdown).map(([modeName, stats]) => (
                <div key={modeName} className="p-4 rounded-xl border" style={{ borderColor: p.divider, background: p.isLight ? "#f8fafc" : "#0d1520" }}>
                  <p className="text-xs uppercase font-semibold text-blue-500 tracking-wider mb-1">{modeName}</p>
                  <p className={`text-lg font-bold ${p.textPrimary}`}>₹{stats.total.toFixed(2)}</p>
                  <div className={`flex justify-between mt-2 pt-2 border-t text-xs ${p.textMuted}`} style={{ borderColor: p.divider }}>
                    <span>Debit: ₹{stats.debit.toFixed(2)}</span>
                    <span>Credit: ₹{stats.credit.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Popup Modal */}
        {popup.show && (
          <div className={`fixed inset-0 ${p.overlayBg} backdrop-blur-sm flex items-center justify-center z-[100] p-4`}>
            <div className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${popup.type === "success" ? p.successBg : popup.type === "warning" ? p.warningBg : p.errorBg}`}>
              <h3 className={`text-center text-lg font-bold mb-2`}>{popup.title}</h3>
              <p className={`text-center text-sm mb-6 ${p.popupMsgText}`}>{popup.message}</p>
              {popup.type === "delete" ? (
                <div className="flex gap-3">
                  <button onClick={() => popup.bulkDelete ? confirmBulkDelete() : confirmDelete(popup.id)} className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg">Delete</button>
                  <button onClick={() => setPopup((prev) => ({ ...prev, show: false }))} className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-lg ${p.btnSecondary}`}>Cancel</button>
                </div>
              ) : (
                <button onClick={() => setPopup((prev) => ({ ...prev, show: false }))} className="w-full px-4 py-2.5 text-white text-sm font-medium rounded-lg bg-indigo-600">Close</button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}