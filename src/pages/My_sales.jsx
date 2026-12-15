import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiSearch, FiX, FiPrinter, FiCheck } from "react-icons/fi";
import { AiOutlineShopping } from "react-icons/ai";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
  FaCheckSquare,
  FaWhatsapp,
} from "react-icons/fa";
import { HiOutlineDocumentReport } from "react-icons/hi";
import { TbReceiptOff, TbFileInvoice } from "react-icons/tb";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";
import { sendWhatsApp } from "../utils/whatsapp";

export default function MySales() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const pageCheckboxRef = useRef(null);

  const todayStr = () => new Date().toISOString().split("T")[0];

  const [sales, setSales] = useState([]);
  const [filteredSales, setFilteredSales] = useState([]);
  const [payments, setPayments] = useState({});
  // paid at billing time + receipts entered later
  const getPaid = (p) =>
    (parseFloat(p.billing_paid) || 0) + (Number(payments[p.invoice_no]) || 0);
  const thirtyDaysAgo = () => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  };
  const [fromDate, setFromDate] = useState(thirtyDaysAgo());
  const [toDate, setToDate] = useState(todayStr());
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileQuery, setMobileQuery] = useState("");
  const [settleFilter, setSettleFilter] = useState("all"); // all | settled | pending
  const [typeFilter, setTypeFilter] = useState("all"); // all | sales | debit_note

  // ── Customer dropdown state ─────────────────────────────────────────────────
  const [customerQuery, setCustomerQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [custDropOpen, setCustDropOpen] = useState(false);
  const custDropRef = useRef(null);
  // For fixed-position portal dropdown
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  // ── Keyboard nav state ──────────────────────────────────────────────────────
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const dropdownListRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [gstEnabled, setGstEnabled] = useState(true);
  const [showSalesBy, setShowSalesBy] = useState(false);
  const navigate = useNavigate();
  const [printModal, setPrintModal] = useState({ show: false, txn: "" });
  const [companyInfo, setCompanyInfo] = useState({ name: "", mobile: "" });
  const [waSending, setWaSending] = useState("");
  const [payModes, setPayModes] = useState([]);
  const [settleModal, setSettleModal] = useState({ show: false, bill: null, balance: 0 });
  const [settleAmount, setSettleAmount] = useState("");
  const [settleMode, setSettleMode] = useState("Cash");
  const [settleDate, setSettleDate] = useState(todayStr());
  const [settleRemark, setSettleRemark] = useState("");
  const [settleSaving, setSettleSaving] = useState(false);

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
    id: null,
    isBulk: false,
  });

  const t = {
    page: isLight ? "bg-[#f4f6fb]" : "bg-[#0b0f14]",
    card: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    cardHover: isLight ? "hover:bg-[#f8f9fc]" : "hover:bg-[#161c28]",
    thead: isLight ? "bg-[#f0f2f8]" : "bg-[#0e1320]",
    theadBorder: isLight ? "border-[#dde2ef]" : "border-[#1a2235]",
    rowBorder: isLight ? "border-[#eef0f6]" : "border-[#181e2c]",
    rowSel: isLight ? "bg-orange-50" : "bg-orange-950/30",
    txt1: isLight ? "text-[#111827]" : "text-[#e8edf5]",
    txt2: isLight ? "text-[#4b5563]" : "text-[#8a95a8]",
    txt3: isLight ? "text-[#9ca3af]" : "text-[#4e5a6e]",
    input: isLight
      ? "bg-[#f0f2f8] border-[#dde2ef] text-[#111827] placeholder-[#9ca3af]"
      : "bg-[#0d1320] border-[#1e2638] text-[#e8edf5] placeholder-[#4e5a6e]",
    divider: isLight ? "bg-[#dde2ef]" : "bg-[#1e2638]",
    filterBottom: isLight
      ? "border-[#eef0f6] bg-[#f8f9fd]"
      : "border-[#181e2c] bg-[#0d1120]",
    pagination: isLight
      ? "bg-[#f8f9fc] border-[#e4e8f0]"
      : "bg-[#0e1320] border-[#1e2638]",
    pgBtn: isLight
      ? "bg-white border-[#dde2ef] text-[#374151] hover:bg-[#f0f2f8]"
      : "bg-[#111620] border-[#1e2638] text-[#8a95a8] hover:bg-[#161c28]",
    bulkBar: isLight
      ? "bg-orange-50 border-orange-200"
      : "bg-orange-950/40 border-orange-800/50",
    statCard: isLight
      ? "bg-white border-[#e4e8f0]"
      : "bg-[#111620] border-[#1e2638]",
    totalRow: isLight
      ? "bg-[#fff7ed] border-t-2 border-[#fed7aa]"
      : "bg-[#1a100a] border-t-2 border-[#7c2d12]/40",
    dateHeader: isLight
      ? "bg-[#f0f2f8] border-y border-[#dde2ef]"
      : "bg-[#0e1320] border-y border-[#1a2235]",
    dateSubtotal: isLight
      ? "bg-[#fffbf5] border-b-2 border-[#fed7aa]"
      : "bg-[#120e08] border-b-2 border-[#7c2d12]/30",
    dropdownBg: isLight
      ? "bg-white border-[#dde2ef]"
      : "bg-[#111620] border-[#1e2638]",
    dropdownItem: isLight
      ? "hover:bg-[#f0f2f8] text-[#111827]"
      : "hover:bg-[#161c28] text-[#e8edf5]",
    dropdownActive: isLight
      ? "bg-orange-50 text-orange-600 font-semibold"
      : "bg-orange-950/40 text-orange-400 font-semibold",
  };

  const formatDateInput = (date) => {
    if (!date) return "";
    const [y, m, d] = date.split("-");
    return `${m}/${d}/${y}`;
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const [y, m, day] = d.split("-");
    if (!y || !m || !day) return d;
    return `${day}-${m}-${y}`;
  };

  // ── Recalculate dropdown position ───────────────────────────────────────────
  const updateDropdownPos = useCallback(() => {
    if (custDropRef.current) {
      const rect = custDropRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  }, []);

  // ── Close customer dropdown on outside click ────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (custDropRef.current && !custDropRef.current.contains(e.target)) {
        const portalEl = document.getElementById("cust-dropdown-portal");
        if (portalEl && portalEl.contains(e.target)) return;
        setCustDropOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Update position on scroll/resize ────────────────────────────────────────
  useEffect(() => {
    if (custDropOpen) {
      updateDropdownPos();
      window.addEventListener("scroll", updateDropdownPos, true);
      window.addEventListener("resize", updateDropdownPos);
      return () => {
        window.removeEventListener("scroll", updateDropdownPos, true);
        window.removeEventListener("resize", updateDropdownPos);
      };
    }
  }, [custDropOpen, updateDropdownPos]);

  // ── Reset highlight when options change ─────────────────────────────────────
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [customerQuery]);

  // ── Scroll highlighted item into view ───────────────────────────────────────
  useEffect(() => {
    if (highlightedIndex >= 0 && dropdownListRef.current) {
      // +1 because index 0 in DOM is the "All customers" button
      const el = dropdownListRef.current.children[highlightedIndex + 2];
      if (el) el.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex]);

  // ── Unique customer list derived from sales ─────────────────────────────────
  const uniqueCustomers = React.useMemo(() => {
    const names = [
      ...new Set(sales.map((s) => s.customer_name).filter(Boolean)),
    ];
    return names.sort((a, b) => a.localeCompare(b));
  }, [sales]);

  const filteredCustomerOptions = React.useMemo(() => {
    if (!customerQuery.trim()) return uniqueCustomers;
    return uniqueCustomers.filter((n) =>
      n.toLowerCase().includes(customerQuery.toLowerCase()),
    );
  }, [uniqueCustomers, customerQuery]);

  // ── Keyboard handler for the customer input ─────────────────────────────────
  const handleCustomerKeyDown = (e) => {
    // Total options = "All customers" (index -1) + filteredCustomerOptions
    const total = filteredCustomerOptions.length;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!custDropOpen) {
          updateDropdownPos();
          setCustDropOpen(true);
          setHighlightedIndex(0);
          return;
        }
        setHighlightedIndex((prev) => (prev < total - 1 ? prev + 1 : prev));
        break;

      case "ArrowUp":
        e.preventDefault();
        if (!custDropOpen) return;
        setHighlightedIndex((prev) => {
          if (prev <= 0) return -1; // -1 = "All customers"
          return prev - 1;
        });
        break;

      case "Enter":
        e.preventDefault();
        if (!custDropOpen) {
          updateDropdownPos();
          setCustDropOpen(true);
          return;
        }
        if (highlightedIndex === -1) {
          // "All customers" selected
          clearCustomerFilter();
        } else if (
          highlightedIndex >= 0 &&
          highlightedIndex < filteredCustomerOptions.length
        ) {
          handleCustomerSelect(filteredCustomerOptions[highlightedIndex]);
        }
        break;

      case "Escape":
        e.preventDefault();
        setCustDropOpen(false);
        setHighlightedIndex(-1);
        break;

      case "Tab":
        setCustDropOpen(false);
        setHighlightedIndex(-1);
        break;

      default:
        break;
    }
  };

  // ── GROUP filteredSales by invoice_date ─────────────────────────────────────
  const groupByDate = (rows) => {
    const map = {};
    rows.forEach((p) => {
      const key = p.invoice_date ? p.invoice_date.split("T")[0] : "unknown";
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    return Object.keys(map)
      .sort((a, b) => (a > b ? -1 : 1))
      .map((date) => {
        const dateRows = map[date];
        const sub = dateRows.reduce(
          (acc, p) => {
            acc.disc += parseFloat(p.invoice_disc_amt || 0);
            acc.cgst += parseFloat(p.invoice_cgst_amt || 0);
            acc.sgst += parseFloat(p.invoice_sgst_amt || 0);
            acc.igst += parseFloat(p.invoice_igst_amt || 0);
            acc.taxable += parseFloat(p.invoice_taxable || 0);
            acc.tax += parseFloat(p.invoice_tax_amt || 0);
            acc.total += parseFloat(p.paid_amount || 0);
            acc.paid += getPaid(p);
            return acc;
          },
          {
            disc: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            taxable: 0,
            tax: 0,
            total: 0,
            paid: 0,
          },
        );
        return { date, rows: dateRows, subtotals: sub };
      });
  };

  const buildFlatRows = (rows) => {
    const groups = groupByDate(rows);
    const flat = [];
    groups.forEach(({ date, rows: dateRows, subtotals }) => {
      flat.push({
        _type: "dateHeader",
        date,
        count: dateRows.length,
        subtotals,
      });
      dateRows.forEach((p) => flat.push({ _type: "sale", ...p }));
      flat.push({
        _type: "dateSubtotal",
        date,
        count: dateRows.length,
        subtotals,
      });
    });
    return flat;
  };

  const flatRows = buildFlatRows(filteredSales);
  const totalPages = Math.ceil(flatRows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRows = flatRows.slice(startIndex, endIndex);

  const currentSaleRows = currentRows.filter((r) => r._type === "sale");
  const isPageFullySelected =
    currentSaleRows.length > 0 &&
    currentSaleRows.every((s) => selectedIds.has(s.id));
  const isAllSelected =
    filteredSales.length > 0 && selectedIds.size === filteredSales.length;
  const isPageIndeterminate =
    currentSaleRows.some((s) => selectedIds.has(s.id)) && !isPageFullySelected;

  useEffect(() => {
    if (!pageCheckboxRef.current) return;
    pageCheckboxRef.current.indeterminate = isPageIndeterminate;
    pageCheckboxRef.current.checked = isPageFullySelected;
  }, [selectedIds, currentSaleRows, isPageFullySelected, isPageIndeterminate]);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const res = await axios.get(`${API_BASE}/company.php`);
        if (res.data.status === "success" && res.data.data?.length) {
          const c = res.data.data[0];
          setGstEnabled(String(c.gstin_type) !== "1");
          setShowSalesBy(String(c.show_sales_by) === "1");
          setCompanyInfo({
            name: c.company_name || "",
            mobile: c.proprietor_mobile || "",
          });
        }
      } catch {
        /* silent */
      }
    };
    fetchCompany();
    window.addEventListener("companyTypeChanged", fetchCompany);
    return () => window.removeEventListener("companyTypeChanged", fetchCompany);
  }, []);

  const fetchPayments = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/payments_receipts.php?action=get`,
      );
      if (res.data.status === "success" && res.data.data) {
        const paymentsMap = {};
        res.data.data.forEach((payment) => {
        if (payment.payment_type !== "Credit") return;
        if (String(payment.rec_no || "").startsWith("BILL-")) return;
          const billRef = payment.bill_reference || "";
          if (billRef) {
            if (!paymentsMap[billRef]) {
              paymentsMap[billRef] = 0;
            }
            paymentsMap[billRef] += parseFloat(payment.amount || 0);
          }
        });
        setPayments(paymentsMap);
      }
    } catch (err) {
      console.error("Failed to fetch payments:", err);
    }
  };

  const loadSales = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    setMobileQuery("");
    setSelectedCustomer("");
    setCustomerQuery("");
    setSettleFilter("all");
    setTypeFilter("all");
    setSelectedIds(new Set());
    try {
      const res = await axios.get(
        `${API_BASE}/sale.php?from_date=${fromDate}&to_date=${toDate}`,
      );
      if (res.data.status === "success") {
        const sorted = [...res.data.data].sort((a, b) => {
          const da = (a.invoice_date || "").split("T")[0];
          const db = (b.invoice_date || "").split("T")[0];
          return da > db ? -1 : da < db ? 1 : 0;
        });
        setSales(sorted);
        setFilteredSales(sorted);
      } else {
        setSales([]);
        setFilteredSales([]);
        showPopup("error", "API Error", res.data.message || "No data returned");
      }
    } catch (err) {
      showPopup("error", "Error", err.message || "Failed to load sales");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fromDate && toDate) {
      loadSales();
      fetchPayments();
    }
  }, [fromDate, toDate]);

    // load payment modes for the Settle popup
  useEffect(() => {
    axios
      .get(`${API_BASE}/get_payment_mode.php`)
      .then((r) => {
        const names = (r.data || [])
          .map((m) => m.name)
          .filter((n) => n && !/credit/i.test(n));
        setPayModes(names);
      })
      .catch(() => {});
  }, []);

  // when payments change (after Settle), refresh the filtered list
  useEffect(() => {
    setFilteredSales(applyFilters(searchQuery, mobileQuery, selectedCustomer));
  }, [payments]);
  
  const isBillSettled = (p) =>
    parseFloat(p.paid_amount || 0) - getPaid(p) <=
    0.01;

  const applyFilters = (
    query,
    mobile,
    customer,
    source = sales,
    settle = settleFilter,
    type = typeFilter,
  ) => {
    let result = source;
    if (type !== "all") result = result.filter((p) => p.master_data === type);
    if (query.trim()) {
      const s = query.toLowerCase();
      result = result.filter(
        (p) =>
          p.invoice_no?.toLowerCase().includes(s) ||
          p.customer_name?.toLowerCase().includes(s) ||
          p.transaction_number?.toLowerCase().includes(s) ||
          p.place_of_supply?.toLowerCase().includes(s),
      );
    }
    if (mobile.trim()) {
      const m = mobile.toLowerCase();
      result = result.filter((p) =>
        p.customer_mobile?.toLowerCase().includes(m),
      );
    }
    if (customer.trim()) {
      result = result.filter(
        (p) => p.customer_name?.toLowerCase() === customer.toLowerCase(),
      );
    }
    if (settle === "settled") result = result.filter(isBillSettled);
    else if (settle === "pending")
      result = result.filter((p) => !isBillSettled(p));
    return result;
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(applyFilters(query, mobileQuery, selectedCustomer));
  };

  const handleMobileSearch = (mobile) => {
    setMobileQuery(mobile);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(applyFilters(searchQuery, mobile, selectedCustomer));
  };

  const handleSettleFilter = (value) => {
    setSettleFilter(value);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(
      applyFilters(searchQuery, mobileQuery, selectedCustomer, sales, value),
    );
  };


    const handleTypeFilter = (value) => {
    setTypeFilter(value);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(
      applyFilters(searchQuery, mobileQuery, selectedCustomer, sales, settleFilter, value),
    );
  };

  const handleCustomerSelect = (name) => {
    setSelectedCustomer(name);
    setCustomerQuery(name);
    setCustDropOpen(false);
    setHighlightedIndex(-1);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(applyFilters(searchQuery, mobileQuery, name));
  };

  const clearCustomerFilter = () => {
    setSelectedCustomer("");
    setCustomerQuery("");
    setCustDropOpen(false);
    setHighlightedIndex(-1);
    setCurrentPage(1);
    setSelectedIds(new Set());
    setFilteredSales(applyFilters(searchQuery, mobileQuery, ""));
  };

  const toggleSelectPage = () => {
    const next = new Set(selectedIds);
    if (isPageFullySelected) {
      currentSaleRows.forEach((s) => next.delete(s.id));
    } else {
      currentSaleRows.forEach((s) => next.add(s.id));
    }
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSales.map((s) => s.id)));
    }
  };

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const clearSelection = () => setSelectedIds(new Set());

  // ── Dynamic print URL (client code from localStorage) ──
  const buildPrintPath = (txn) => {
    const clientCode = localStorage.getItem("client_code") || "";
    const base = `/reprint/${encodeURIComponent(txn)}`;
    return clientCode ? `${base}/${encodeURIComponent(clientCode)}` : base;
  };

  const handlePrintSelect = (type) => {
    const path = buildPrintPath(printModal.txn);
    setPrintModal({ show: false, txn: "" });
    // A4 / A5 print straight away (same as before); thermal opens the preview
    const auto = type === "thermal" ? "" : "&print=true";
    navigate(`${path}?size=${type}&from=my-sales${auto}`);
  };

    const handleWhatsApp = async (p) => {
    if (waSending) return;
    setWaSending(p.transaction_number);
    const r = await sendWhatsApp({
      action: "send_invoice",
      mobile: p.customer_mobile,
      name: p.customer_name,
      transactionNumber: p.transaction_number,
      companyName: companyInfo.name,
      companyMobile: companyInfo.mobile,
    });
    setWaSending("");
    showPopup(r.ok ? "success" : "error", r.ok ? "Sent!" : "Failed", r.message);
  };

  const showPopup = (type, title, message, id = null, isBulk = false) => {
    setPopup({ show: true, type, title, message, id, isBulk });
    if (type !== "delete")
      setTimeout(
        () => setPopup((p) => ({ ...p, show: false })),
        type === "error" ? 15000 : 3000,
      );
  };

  const confirmDelete = async (id) => {
    try {
          if (popup.isBulk) {
      await Promise.all(
        [...selectedIds].map((sid) =>
          axios.post(`${API_BASE}/sale.php`, { action: "delete", id: sid }),
        ),
      );
        const count = selectedIds.size;
        setPopup((p) => ({ ...p, show: false }));
        clearSelection();
        loadSales();
        showPopup("success", "Deleted!", `${count} sales deleted.`);
      } else {
        const res = await axios.post(`${API_BASE}/sale.php`, {
          action: "delete",
          id,
        });
        if (res.data.status === "success") {
          setPopup((p) => ({ ...p, show: false }));
          loadSales();
          showPopup("success", "Deleted!", "Sale deleted successfully!");
        } else {
          showPopup("error", "Error", res.data.message || "Failed to delete");
        }
      }
    } catch {
      showPopup("error", "Error", "Error deleting sale");
    }
  };

    const openSettle = (p, balance) => {

    setSettleModal({ show: true, bill: p, balance });
    setSettleAmount(balance.toFixed(2));
    setSettleMode(payModes.includes("Cash") ? "Cash" : payModes[0] || "Cash");
    setSettleDate(todayStr());
    setSettleRemark("");
  };

  const saveSettle = async () => {
    const bill = settleModal.bill;
    const amt = parseFloat(settleAmount) || 0;
    if (amt <= 0) {
      showPopup("error", "Invalid amount", "Enter an amount greater than 0.");
      return;
    }
    if (amt > settleModal.balance + 0.01) {
      showPopup(
        "error",
        "Too much",
        `Amount cannot be more than the balance ₹${settleModal.balance.toFixed(2)}.`,
      );
      return;
    }
    let user = {};
    try {
      user = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {}
    setSettleSaving(true);
    try {
      const res = await axios.post(
        `${API_BASE}/payments_receipts.php?action=create`,
        {
          rec_no: `REC-${Date.now()}`,
          invoice_date: settleDate,
          account_name: parseInt(bill.customer_id) || 0,
          customer_name: bill.customer_name || "",
          customer_mobile: bill.customer_mobile || "",
          payment_type: "Credit",
          payment_mode: settleMode,
          amount: amt,
          online_amount: 0,
          remark: settleRemark || `Settled against ${bill.invoice_no}`,
          bill_reference: bill.invoice_no,
          updated_by_id: localStorage.getItem("user_id") || user?.id || 0,
          updated_by_name:
            localStorage.getItem("user_name") || user?.login_name || "",
        },
      );
      if (res.data.status === "success") {
        setSettleModal({ show: false, bill: null, balance: 0 });
        await fetchPayments();
        showPopup(
          "success",
          "Payment saved!",
          `₹${amt.toFixed(2)} received for ${bill.invoice_no}.`,
        );
      } else {
        showPopup("error", "Error", res.data.message || "Failed to save");
      }
    } catch (e) {
      showPopup(
        "error",
        "Error",
        e.response?.data?.message || e.message || "Failed to save payment",
      );
    } finally {
      setSettleSaving(false);
    }
  };

  const totals = filteredSales.reduce(
    (acc, p) => {
      acc.disc += parseFloat(p.invoice_disc_amt || 0);
      acc.cgst += parseFloat(p.invoice_cgst_amt || 0);
      acc.sgst += parseFloat(p.invoice_sgst_amt || 0);
      acc.igst += parseFloat(p.invoice_igst_amt || 0);
      acc.taxable += parseFloat(p.invoice_taxable || 0);
      acc.tax += parseFloat(p.invoice_tax_amt || 0);
      acc.total += parseFloat(p.paid_amount || 0);
      acc.paid += getPaid(p);
      return acc;
    },
    {
      disc: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      taxable: 0,
      tax: 0,
      total: 0,
      paid: 0,
    },
  );

  totals.balance = totals.total - totals.paid;

  const exportToCSV = () => {
    if (!filteredSales.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const headers = [
      "S.No",
      "Txn No",
      "Invoice No",
      "Date",
      "Customer",
      "Mobile",
      "Place of Supply",
      "Disc%",
      "Disc Amt",
      ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
      "Total",
      "Paid",
      "Balance",
    ];
    const rows = filteredSales.map((p, i) => {
      const paid = getPaid(p);
      const total = parseFloat(p.paid_amount || 0);
      const balance = total - paid;
      return [
        i + 1,
        p.transaction_number,
        p.invoice_no,
        fmtDate(p.invoice_date),
        p.customer_name,
        p.customer_mobile || "",
        p.place_of_supply,
        parseFloat(p.invoice_disc_per || 0).toFixed(2),
        parseFloat(p.invoice_disc_amt || 0).toFixed(2),
        ...(gstEnabled
          ? [
              parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
              parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
              parseFloat(p.invoice_igst_amt || 0).toFixed(2),
              parseFloat(p.invoice_taxable || 0).toFixed(2),
              parseFloat(p.invoice_tax_amt || 0).toFixed(2),
            ]
          : []),
        total.toFixed(2),
        paid.toFixed(2),
        balance.toFixed(2),
      ];
    });
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `sales_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully!");
  };

  const exportToExcel = () => {
    if (!filteredSales.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const data = filteredSales.map((p, i) => {
      const paid = getPaid(p);
      const total = parseFloat(p.paid_amount || 0);
      const balance = total - paid;
      return {
        "S.No": i + 1,
        "Txn No": p.transaction_number,
        "Invoice No": p.invoice_no,
        Date: fmtDate(p.invoice_date),
        Customer: p.customer_name,
        Mobile: p.customer_mobile || "",
        "Place of Supply": p.place_of_supply,
        "Disc%": parseFloat(p.invoice_disc_per || 0).toFixed(2),
        "Disc Amt": parseFloat(p.invoice_disc_amt || 0).toFixed(2),
        ...(gstEnabled
          ? {
              CGST: parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
              SGST: parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
              IGST: parseFloat(p.invoice_igst_amt || 0).toFixed(2),
              Taxable: parseFloat(p.invoice_taxable || 0).toFixed(2),
              Tax: parseFloat(p.invoice_tax_amt || 0).toFixed(2),
            }
          : {}),
        Total: total.toFixed(2),
        Paid: paid.toFixed(2),
        Balance: balance.toFixed(2),
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, `sales_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully!");
  };

  const exportToPDF = () => {
    if (!filteredSales.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }

    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pw = doc.internal.pageSize.getWidth();
      
      doc.setFontSize(16);
      doc.text("Sales History Report", pw / 2, 15, { align: "center" });
      
      doc.setFontSize(10);
      doc.text(
        `From: ${formatDateInput(fromDate)}   To: ${formatDateInput(toDate)}`,
        pw / 2,
        22,
        { align: "center" }
      );

      const pdfHead = [
        "S.No",
        "Txn No",
        "Invoice No",
        "Date",
        "Customer",
        "Mobile",
        "Place",
        "Disc%",
        "Disc Amt",
        ...(gstEnabled ? ["CGST", "SGST", "IGST", "Taxable", "Tax"] : []),
        "Total",
        "Paid",
        "Balance",
      ];

      const pdfBody = filteredSales.map((p, i) => {
        const paid = getPaid(p);
        const total = parseFloat(p.paid_amount || 0);
        const balance = total - paid;
        
        const customerName = p.customer_name ? String(p.customer_name) : "-";
        const placeOfSupply = p.place_of_supply ? String(p.place_of_supply) : "-";

        return [
          i + 1,
          p.transaction_number || "-",
          p.invoice_no || "-",
          fmtDate(p.invoice_date),
          customerName !== "-" ? customerName.substring(0, 12) : "-",
          p.customer_mobile || "",
          placeOfSupply !== "-" ? placeOfSupply.substring(0, 10) : "-",
          parseFloat(p.invoice_disc_per || 0).toFixed(2),
          parseFloat(p.invoice_disc_amt || 0).toFixed(2),
          ...(gstEnabled
            ? [
                parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
                parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
                parseFloat(p.invoice_igst_amt || 0).toFixed(2),
                parseFloat(p.invoice_taxable || 0).toFixed(2),
                parseFloat(p.invoice_tax_amt || 0).toFixed(2),
              ]
            : []),
          total.toFixed(2),
          paid.toFixed(2),
          balance.toFixed(2),
        ];
      });

      autoTable(doc, {
        head: [pdfHead],
        body: pdfBody,
        startY: 28,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [234, 88, 12], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 10, right: 5, bottom: 5, left: 5 },
      });

      doc.save(`sales_${fromDate}_to_${toDate}.pdf`);
      showPopup("success", "Exported!", "PDF exported successfully!");
    } catch (error) {
      console.error("PDF generation failed:", error);
      showPopup("error", "Error", "Failed to generate PDF report.");
    }
  };

  // ─── REUSABLE COMPONENTS ────────────────────────────────────────────────────
  const StatCard = ({ label, value, accent }) => (
    <div className={`rounded-xl border px-4 py-3 ${t.statCard}`}>
      <p
        className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${t.txt3}`}
      >
        {label}
      </p>
      <p className="text-[18px] font-bold" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );

  const ActionBtn = ({ onClick, title, color, bg, children }) => (
    <button
      onClick={onClick}
      title={title}
      style={{ background: bg, color }}
      className="h-[27px] px-2 rounded-[7px] flex items-center justify-center gap-1 hover:opacity-70 transition-opacity flex-shrink-0 text-[11px] font-semibold"
    >
      {children}
    </button>
  );

  const popupStyles = {
    success: {
      wrap: isLight
        ? "bg-green-50 border-green-200"
        : "bg-green-950/40 border-green-800/40",
      icon: isLight ? "bg-green-100" : "bg-green-900/40",
      text: isLight ? "text-green-700" : "text-green-300",
    },
    delete: {
      wrap: isLight
        ? "bg-amber-50 border-amber-200"
        : "bg-amber-950/40 border-amber-800/40",
      icon: isLight ? "bg-amber-100" : "bg-amber-900/40",
      text: isLight ? "text-amber-700" : "text-amber-300",
    },
    error: {
      wrap: isLight
        ? "bg-red-50 border-red-200"
        : "bg-red-950/40 border-red-800/40",
      icon: isLight ? "bg-red-100" : "bg-red-900/40",
      text: isLight ? "text-red-700" : "text-red-300",
    },
  };
  const ps = popupStyles[popup.type] || popupStyles.error;

  const GstBadge = () => (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
        gstEnabled
          ? isLight
            ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
            : "bg-emerald-900/30 text-emerald-400 border border-emerald-700/40"
          : isLight
            ? "bg-slate-100 text-slate-500 border border-slate-200"
            : "bg-slate-800/50 text-slate-400 border border-slate-700/40"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${gstEnabled ? "bg-emerald-500" : "bg-slate-400"}`}
      />
      {gstEnabled ? "GST enabled" : "No GST"}
    </span>
  );

  const DateHeaderRow = ({ date, count, subtotals }) => {
    const dateObj = new Date(date + "T00:00:00");
    const dayName = dateObj.toLocaleDateString("en-IN", { weekday: "long" });
    const yesterday = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    })();
    const isToday = date === todayStr();
    const isYesterday = date === yesterday;
    const label = isToday ? "Today" : isYesterday ? "Yesterday" : dayName;
    const colSpan = (gstEnabled ? 20 : 15) + (showSalesBy ? 1 : 0);
    return (
      <tr className={t.dateHeader}>
        <td colSpan={colSpan} className="py-2 px-4">
          <div className="flex items-center gap-3">
            <span
              className="w-1 h-5 rounded-full flex-shrink-0"
              style={{ background: "#ea580c" }}
            />
            <span
              className="text-[13px] font-bold"
              style={{ color: "#ea580c" }}
            >
              {fmtDate(date)}
            </span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isToday
                  ? isLight
                    ? "bg-orange-100 text-orange-600"
                    : "bg-orange-950/40 text-orange-400"
                  : isYesterday
                    ? isLight
                      ? "bg-blue-100 text-blue-600"
                      : "bg-blue-900/40 text-blue-400"
                    : isLight
                      ? "bg-gray-100 text-gray-500"
                      : "bg-[#1e2638] text-[#8a95a8]"
              }`}
            >
              {label}
            </span>
            <span className={`text-[11px] ${t.txt3}`}>
              {count} order{count !== 1 ? "s" : ""}
            </span>
            <span
              className="ml-auto text-[12px] font-bold"
              style={{ color: "#ea580c" }}
            >
              ₹{subtotals.total.toFixed(2)}
            </span>
          </div>
        </td>
      </tr>
    );
  };

  const DateSubtotalRow = ({ subtotals, count }) => (
    <tr className={t.dateSubtotal}>
      <td />
      <td colSpan={8 + (showSalesBy ? 1 : 0)} className={`py-2 px-3 text-[11px] font-bold ${t.txt2}`}>
        Subtotal — {count} order{count !== 1 ? "s" : ""}
      </td>
      <td className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt2}`}>
        —
      </td>
      <td className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}>
        ₹{subtotals.disc.toFixed(2)}
      </td>
      {gstEnabled && (
        <>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.cgst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.sgst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.igst.toFixed(2)}
          </td>
          <td
            className={`py-2 px-3 text-right text-[11px] font-bold ${t.txt1}`}
          >
            ₹{subtotals.taxable.toFixed(2)}
          </td>
          <td
            className="py-2 px-3 text-right text-[11px] font-bold"
            style={{ color: "#10b981" }}
          >
            ₹{subtotals.tax.toFixed(2)}
          </td>
        </>
      )}
      <td
        className="py-2 px-3 text-right text-[11px] font-bold"
        style={{ color: "#ea580c" }}
      >
        ₹{subtotals.total.toFixed(2)}
      </td>
      <td
        className="py-2 px-3 text-right text-[11px] font-bold"
        style={{ color: "#3b82f6" }}
      >
        ₹{subtotals.paid.toFixed(2)}
      </td>
      <td
        className="py-2 px-3 text-right text-[11px] font-bold"
        style={{ color: "#ef4444" }}
      >
        ₹{(subtotals.total - subtotals.paid).toFixed(2)}
      </td>
      <td />
    </tr>
  );

  // ── Portal Dropdown rendered at document body level ─────────────────────────
  const CustomerDropdownPortal = () => {
    if (!custDropOpen) return null;

    const dropBg = isLight ? "#ffffff" : "#111620";
    const dropBorder = isLight ? "#dde2ef" : "#1e2638";
    const dropShadow = isLight
      ? "0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)"
      : "0 8px 32px rgba(0,0,0,0.60), 0 2px 8px rgba(0,0,0,0.40)";

    return (
      <div
        id="cust-dropdown-portal"
        role="listbox"
        aria-label="Customer list"
        style={{
          position: "fixed",
          top: dropdownPos.top,
          left: dropdownPos.left,
          width: dropdownPos.width,
          zIndex: 99999,
          background: dropBg,
          border: `1px solid ${dropBorder}`,
          borderRadius: 12,
          boxShadow: dropShadow,
          overflow: "hidden",
          maxHeight: 260,
        }}
      >
        <div
          ref={dropdownListRef}
          style={{ overflowY: "auto", maxHeight: 260 }}
        >
          {/* All customers option */}
          <button
            role="option"
            aria-selected={!selectedCustomer}
            onMouseDown={(e) => {
              e.preventDefault();
              clearCustomerFilter();
            }}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "9px 12px",
              fontSize: 12,
              cursor: "pointer",
              background:
                highlightedIndex === -1
                  ? isLight
                    ? "rgba(234,88,12,0.15)"
                    : "rgba(234,88,12,0.25)"
                  : !selectedCustomer
                    ? isLight
                      ? "rgba(234,88,12,0.08)"
                      : "rgba(234,88,12,0.15)"
                    : "transparent",
              color: !selectedCustomer
                ? "#ea580c"
                : isLight
                  ? "#111827"
                  : "#e8edf5",
              fontWeight: !selectedCustomer ? 700 : 400,
              border: "none",
              outline: highlightedIndex === -1 ? `2px solid #ea580c` : "none",
              outlineOffset: -2,
              transition: "background 0.15s",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
            onMouseEnter={() => setHighlightedIndex(-1)}
          >
            <span style={{ opacity: 0.6, fontSize: 11 }}>✓</span>
            All customers
          </button>

          {/* Divider */}
          <div
            style={{ height: 1, margin: "0 10px", background: dropBorder }}
          />

          {/* Customer list options */}
          {filteredCustomerOptions.length === 0 ? (
            <div
              style={{
                padding: "12px",
                textAlign: "center",
                fontSize: 11,
                color: isLight ? "#9ca3af" : "#4e5a6e",
              }}
            >
              No customers found
            </div>
          ) : (
            filteredCustomerOptions.map((name, idx) => {
              const isActive = selectedCustomer === name;
              const isHighlighted = highlightedIndex === idx;
              return (
                <button
                  key={name}
                  role="option"
                  aria-selected={isActive}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleCustomerSelect(name);
                  }}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "9px 12px",
                    fontSize: 12,
                    cursor: "pointer",
                    background: isHighlighted
                      ? isLight
                        ? "rgba(234,88,12,0.15)"
                        : "rgba(234,88,12,0.25)"
                      : isActive
                        ? isLight
                          ? "rgba(234,88,12,0.08)"
                          : "rgba(234,88,12,0.15)"
                        : "transparent",
                    color: isActive
                      ? "#ea580c"
                      : isLight
                        ? "#111827"
                        : "#e8edf5",
                    fontWeight: isActive ? 700 : 400,
                    border: "none",
                    outline: isHighlighted ? `2px solid #ea580c` : "none",
                    outlineOffset: -2,
                    transition: "background 0.15s",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {isActive && (
                    <span style={{ color: "#ea580c", fontSize: 11 }}>✓</span>
                  )}
                  {name}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${t.page}`}>
      {/* ── Portal dropdown rendered outside any overflow-hidden parent ── */}
      <CustomerDropdownPortal />

      {/* PAGE HEADER */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isLight ? "bg-orange-100" : "bg-orange-900/40"}`}
        >
          <AiOutlineShopping
            className={`text-xl ${isLight ? "text-orange-600" : "text-orange-400"}`}
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className={`text-[17px] font-bold leading-tight ${t.txt1}`}>
              Sales Orders
            </h1>
            <GstBadge />
          </div>
          <p className={`text-[12px] ${t.txt3}`}>
            {filteredSales.length} records
            {filteredSales.length > 0 && (
              <span className="ml-2 font-semibold" style={{ color: "#ea580c" }}>
                · ₹{totals.total.toFixed(2)} | Paid: ₹{totals.paid.toFixed(2)} |
                Balance: ₹{totals.balance.toFixed(2)}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* STAT CARDS */}
      {filteredSales.length > 0 && (
        <div
          className={`grid gap-3 mb-4 ${gstEnabled ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
        >
          <StatCard
            label="Orders"
            value={filteredSales.length}
            accent={isLight ? "#c2410c" : "#fb923c"}
          />
          <StatCard
            label="Total amount"
            value={`₹${totals.total.toFixed(2)}`}
            accent="#ea580c"
          />
          <StatCard
            label="Paid"
            value={`₹${totals.paid.toFixed(2)}`}
            accent="#3b82f6"
          />
          <StatCard
            label="Balance"
            value={`₹${totals.balance.toFixed(2)}`}
            accent={totals.balance > 0 ? "#ef4444" : "#10b981"}
          />
        </div>
      )}

      {/* FILTER CARD */}
      <div className={`rounded-xl border mb-4 ${t.card}`}>
        <div className="flex items-center gap-2 flex-wrap p-3">
          {/* General Search */}
          <div
            className={`flex items-center gap-2 flex-1 min-w-[150px] rounded-lg border px-3 py-[9px] ${t.input}`}
          >
            <FiSearch size={14} className="flex-shrink-0 opacity-40" />
            <input
              type="text"
              placeholder="Search invoice, txn ID…"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-transparent text-[13px] outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearch("")}
                className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity"
              >
                <FiX size={13} />
              </button>
            )}
          </div>

          {/* ── Customer Dropdown Search ── */}
          <div ref={custDropRef} className="relative flex-1 min-w-[160px]">
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-[9px] cursor-pointer ${t.input} ${
                selectedCustomer
                  ? isLight
                    ? "border-orange-400 bg-orange-50"
                    : "border-orange-600 bg-orange-950/20"
                  : ""
              }`}
              onClick={() => {
                updateDropdownPos();
                setCustDropOpen((v) => !v);
              }}
            >
              {/* person icon */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="flex-shrink-0 opacity-40"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <input
                type="text"
                placeholder="Search customer…"
                value={customerQuery}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={custDropOpen}
                aria-autocomplete="list"
                onChange={(e) => {
                  setCustomerQuery(e.target.value);
                  updateDropdownPos();
                  setCustDropOpen(true);
                  if (!e.target.value.trim()) {
                    setSelectedCustomer("");
                    setFilteredSales(
                      applyFilters(searchQuery, mobileQuery, ""),
                    );
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  updateDropdownPos();
                  setCustDropOpen(true);
                }}
                onKeyDown={handleCustomerKeyDown}
                className="w-full bg-transparent text-[13px] outline-none"
              />
              {selectedCustomer && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    clearCustomerFilter();
                  }}
                  className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity"
                  title="Clear customer filter"
                >
                  <FiX size={13} />
                </button>
              )}
              {/* chevron */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`flex-shrink-0 opacity-30 transition-transform ${custDropOpen ? "rotate-180" : ""}`}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>

          {/* Mobile Search */}
          <div
            className={`flex items-center gap-2 flex-1 min-w-[140px] rounded-lg border px-3 py-[9px] ${t.input}`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="flex-shrink-0 opacity-40"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <input
              type="text"
              placeholder="Search mobile…"
              value={mobileQuery}
              onChange={(e) => handleMobileSearch(e.target.value)}
              className="w-full bg-transparent text-[13px] outline-none"
            />
            {mobileQuery && (
              <button
                onClick={() => handleMobileSearch("")}
                className="opacity-40 hover:opacity-70 flex-shrink-0 transition-opacity"
              >
                <FiX size={13} />
              </button>
            )}
          </div>

          {/* Settled / Not settled filter */}
          <select
            value={settleFilter}
            onChange={(e) => handleSettleFilter(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`rounded-lg border px-2.5 py-[9px] text-[13px] outline-none cursor-pointer min-w-[130px] ${t.input}`}
          >
            <option value="all">All bills</option>
            <option value="settled">Settled</option>
            <option value="pending">Not settled</option>
          </select>

            <select
            value={typeFilter}
            onChange={(e) => handleTypeFilter(e.target.value)}
            style={{ colorScheme: isLight ? "light" : "dark" }}
            className={`rounded-lg border px-2.5 py-[9px] text-[13px] outline-none cursor-pointer min-w-[170px] ${t.input}`}
          >
            <option value="all">All types</option>
            <option value="sales">Sale</option>
            <option value="debit_note">Debit Note (Sale Return)</option>
          </select>

          <div
            className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`}
          />

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              From
            </span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-orange-500 transition-colors ${t.input}`}
            />
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span
              className={`text-[11px] font-medium whitespace-nowrap ${t.txt3}`}
            >
              To
            </span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ width: 132, colorScheme: isLight ? "light" : "dark" }}
              className={`rounded-lg border px-2.5 py-[8px] text-[12px] outline-none focus:border-orange-500 transition-colors ${t.input}`}
            />
          </div>

          <div
            className={`hidden sm:block w-px h-7 flex-shrink-0 ${t.divider}`}
          />

          <div className="flex items-center gap-1 flex-shrink-0">
            {[
              { label: "Today", days: 0 },
              { label: "7D", days: 7 },
              { label: "30D", days: 30 },
              { label: "90D", days: 90 },
            ].map(({ label, days }) => (
              <button
                key={label}
                onClick={() => {
                  const d = new Date();
                  if (days > 0) d.setDate(d.getDate() - days);
                  setFromDate(d.toISOString().split("T")[0]);
                  setToDate(todayStr());
                }}
                className={`px-2.5 py-[6px] rounded-lg text-[11px] font-semibold border transition hover:opacity-80 ${t.pgBtn}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Active customer filter badge */}
        {selectedCustomer && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 border-t text-[11px] ${t.filterBottom}`}
          >
            <span className={t.txt3}>Filtered by customer:</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold ${
                isLight
                  ? "bg-orange-100 text-orange-700 border border-orange-200"
                  : "bg-orange-900/40 text-orange-400 border border-orange-700/40"
              }`}
            >
              {selectedCustomer}
              <button
                onClick={clearCustomerFilter}
                className="hover:opacity-70 transition-opacity"
              >
                <FiX size={10} />
              </button>
            </span>
          </div>
        )}

        <div
          className={`flex items-center gap-2 px-3 py-2.5 border-t ${t.filterBottom}`}
        >
          <span className={`text-[11px] font-medium mr-1 ${t.txt3}`}>
            Export as
          </span>
          {[
            {
              label: "CSV",
              icon: <FaFileCsv size={11} />,
              fn: exportToCSV,
              color: "#16a34a",
              bg: "rgba(34,197,94,0.12)",
              border: "rgba(34,197,94,0.3)",
            },
            {
              label: "Excel",
              icon: <FaFileExcel size={11} />,
              fn: exportToExcel,
              color: "#059669",
              bg: "rgba(16,185,129,0.12)",
              border: "rgba(16,185,129,0.3)",
            },
            {
              label: "PDF",
              icon: <FaFilePdf size={11} />,
              fn: exportToPDF,
              color: "#dc2626",
              bg: "rgba(239,68,68,0.12)",
              border: "rgba(239,68,68,0.3)",
            },
          ].map(({ label, icon, fn, color, bg, border }) => (
            <button
              key={label}
              onClick={fn}
              disabled={!filteredSales.length}
              style={{ background: bg, color, border: `0.5px solid ${border}` }}
              className="flex items-center gap-1.5 px-3 py-[6px] rounded-lg text-[12px] font-semibold transition hover:opacity-75 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>

      {/* BULK ACTION BAR */}
      {selectedIds.size > 0 && (
        <div
          className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border mb-4 ${t.bulkBar}`}
        >
          <span
            className="flex items-center gap-2 text-[13px] font-semibold"
            style={{ color: "#ea580c" }}
          >
            <FaCheckSquare size={13} />
            {selectedIds.size} row{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
              isAllSelected
                ? isLight
                  ? "bg-green-100 text-green-700"
                  : "bg-green-900/40 text-green-300"
                : isLight
                  ? "bg-orange-100 text-orange-700"
                  : "bg-orange-800/50 text-orange-300"
            }`}
          >
            {isAllSelected
              ? `All ${filteredSales.length} sales`
              : `${selectedIds.size} of ${filteredSales.length}`}
          </span>
          {!isAllSelected && (
            <button
              onClick={toggleSelectAll}
              className={`text-[12px] px-2.5 py-1 rounded-lg border font-medium transition ${
                isLight
                  ? "border-green-300 text-green-700 hover:bg-green-50"
                  : "border-green-500/40 text-green-400 hover:bg-green-900/30"
              }`}
            >
              Select all {filteredSales.length}
            </button>
          )}
          {isAllSelected && (
            <button
              onClick={clearSelection}
              className={`text-[12px] px-2.5 py-1 rounded-lg border font-medium transition ${
                isLight
                  ? "border-slate-300 text-slate-600 hover:bg-slate-100"
                  : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"
              }`}
            >
              Deselect all
            </button>
          )}
          <button
            onClick={() =>
              showPopup(
                "delete",
                "Delete Selected",
                `Delete ${selectedIds.size} sale(s)?`,
                null,
                true,
              )
            }
            style={{
              background: "rgba(239,68,68,0.12)",
              color: "#ef4444",
              border: "0.5px solid rgba(239,68,68,0.3)",
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold hover:opacity-80 transition"
          >
            <FiTrash size={11} /> Delete selected
          </button>
          <button
            onClick={clearSelection}
            className={`ml-auto flex items-center gap-1 text-[12px] transition hover:opacity-70 ${t.txt3}`}
          >
            <FiX size={12} /> Clear
          </button>
        </div>
      )}

      {/* POPUP MODAL */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
          <div
            className={`rounded-2xl border w-full max-w-[340px] p-6 ${ps.wrap}`}
          >
            <div className="flex justify-center mb-4">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center ${ps.icon}`}
              >
                {popup.type === "success" && (
                  <svg
                    className={`w-7 h-7 ${ps.text}`}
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
                    className={`w-7 h-7 ${ps.text}`}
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
                    className={`w-7 h-7 ${ps.text}`}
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
              className={`text-center text-[17px] font-bold mb-1.5 ${ps.text}`}
            >
              {popup.title}
            </h3>
            <p className={`text-center text-[13px] mb-5 ${t.txt2}`}>
              {popup.message}
            </p>
            {popup.type === "delete" ? (
              <div className="flex gap-2">
                <button
                  onClick={() => confirmDelete(popup.id)}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold rounded-xl transition"
                >
                  Delete
                </button>
                <button
                  onClick={() => setPopup((p) => ({ ...p, show: false }))}
                  className={`flex-1 py-2.5 text-[13px] font-semibold rounded-xl transition ${
                    isLight
                      ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                      : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
                  }`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPopup((p) => ({ ...p, show: false }))}
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-semibold rounded-xl transition"
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      {/* PRINT TYPE MODAL */}
      {printModal.show && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4"
          onClick={() => setPrintModal({ show: false, txn: "" })}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`rounded-2xl border w-full max-w-[320px] p-5 ${t.card}`}
          >
            <h3 className={`text-center text-[15px] font-bold mb-1 ${t.txt1}`}>
              Select Print Type
            </h3>
            <p className={`text-center text-[10px] font-mono mb-4 ${t.txt3}`}>
              {printModal.txn}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "a4", label: "A4", color: "#0ea5e9" },
                { key: "a5", label: "A5", color: "#8b5cf6" },
                { key: "thermal", label: "Thermal", color: "#a855f7" },
              ].map(({ key, label, color }) => (
                <button
                  key={key}
                  onClick={() => handlePrintSelect(key)}
                  style={{ background: `${color}1f`, color, border: `1px solid ${color}55` }}
                  className="py-3 rounded-xl text-[13px] font-bold hover:opacity-75 transition"
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPrintModal({ show: false, txn: "" })}
              className={`w-full mt-3 py-2 text-[12px] font-semibold rounded-xl transition ${
                isLight
                  ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                  : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
              }`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* SETTLE PAYMENT MODAL */}
      {settleModal.show && settleModal.bill && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4"
          onClick={() =>
            !settleSaving &&
            setSettleModal({ show: false, bill: null, balance: 0 })
          }
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`rounded-2xl border w-full max-w-[360px] p-5 ${t.card}`}
          >
            <h3 className={`text-center text-[15px] font-bold mb-1 ${t.txt1}`}>
              Settle Payment
            </h3>
            <p className={`text-center text-[11px] mb-3 ${t.txt3}`}>
              {settleModal.bill.invoice_no} · {settleModal.bill.customer_name}
            </p>

            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
              <div className={`rounded-lg border py-2 ${t.statCard}`}>
                <p className={`text-[10px] ${t.txt3}`}>Total</p>
                <p className="text-[13px] font-bold" style={{ color: "#ea580c" }}>
                  ₹{parseFloat(settleModal.bill.paid_amount || 0).toFixed(2)}
                </p>
              </div>
              <div className={`rounded-lg border py-2 ${t.statCard}`}>
                <p className={`text-[10px] ${t.txt3}`}>Paid</p>
                <p className="text-[13px] font-bold" style={{ color: "#3b82f6" }}>
                  ₹
                  {(
                    parseFloat(settleModal.bill.paid_amount || 0) -
                    settleModal.balance
                  ).toFixed(2)}
                </p>
              </div>
              <div className={`rounded-lg border py-2 ${t.statCard}`}>
                <p className={`text-[10px] ${t.txt3}`}>Balance</p>
                <p className="text-[13px] font-bold" style={{ color: "#ef4444" }}>
                  ₹{settleModal.balance.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div>
                <label className={`text-[11px] font-medium ${t.txt3}`}>
                  Amount received
                </label>
                <input
                  type="number"
                  step="any"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  className={`w-full rounded-lg border px-3 py-2 text-[13px] outline-none ${t.input}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`text-[11px] font-medium ${t.txt3}`}>
                    Payment mode
                  </label>
                  <select
                    value={settleMode}
                    onChange={(e) => setSettleMode(e.target.value)}
                    style={{ colorScheme: isLight ? "light" : "dark" }}
                    className={`w-full rounded-lg border px-2.5 py-2 text-[13px] outline-none ${t.input}`}
                  >
                    {(payModes.length ? payModes : ["Cash"]).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`text-[11px] font-medium ${t.txt3}`}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    style={{ colorScheme: isLight ? "light" : "dark" }}
                    className={`w-full rounded-lg border px-2.5 py-2 text-[13px] outline-none ${t.input}`}
                  />
                </div>
              </div>
              <div>
                <label className={`text-[11px] font-medium ${t.txt3}`}>
                  Remark (optional)
                </label>
                <input
                  type="text"
                  value={settleRemark}
                  onChange={(e) => setSettleRemark(e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 text-[13px] outline-none ${t.input}`}
                />
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={saveSettle}
                disabled={settleSaving}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[13px] font-semibold rounded-xl transition"
              >
                {settleSaving ? "Saving..." : "Save Payment"}
              </button>
              <button
                onClick={() =>
                  setSettleModal({ show: false, bill: null, balance: 0 })
                }
                disabled={settleSaving}
                className={`flex-1 py-2.5 text-[13px] font-semibold rounded-xl transition ${
                  isLight
                    ? "bg-gray-200 hover:bg-gray-300 text-gray-800"
                    : "bg-[#1e2638] hover:bg-[#252f45] text-[#e8edf5]"
                }`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className={`rounded-xl border overflow-hidden ${t.card}`}>
        <div className="overflow-x-auto">
          <table
            className="w-full text-[12.5px]"
            style={{ minWidth: gstEnabled ? 1700 : 1100 }}
          >
            <thead className={`${t.thead} border-b ${t.theadBorder}`}>
              <tr>
                <th className="py-3 px-3 text-center w-10">
                  <input
                    ref={pageCheckboxRef}
                    type="checkbox"
                    onChange={toggleSelectPage}
                    className="w-[15px] h-[15px] rounded cursor-pointer"
                    style={{ accentColor: "#ea580c" }}
                  />
                </th>
                {[
                  "#",
                  "Txn No",
                  "Invoice No",
                  "Date",
                  "Customer",
                  "Mobile",
                  "Place",
                  ...(showSalesBy ? ["Sales By"] : []),
                ].map((h) => (
                  <th
                    key={h}
                    className={`text-left py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                  >
                    {h}
                  </th>
                ))}
                {["Disc%", "Disc Amt"].map((h) => (
                  <th
                    key={h}
                    className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                  >
                    {h}
                  </th>
                ))}
                {gstEnabled &&
                  ["CGST", "SGST", "IGST", "Taxable", "Tax"].map((h) => (
                    <th
                      key={h}
                      className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                    >
                      {h}
                    </th>
                  ))}
                <th
                  className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                >
                  Total
                </th>
                <th
                  className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                  style={{ color: "#3b82f6" }}
                >
                  Paid
                </th>
                <th
                  className={`text-right py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                  style={{ color: "#ef4444" }}
                >
                  Balance
                </th>
                <th
                  className={`text-center py-3 px-3 text-[11px] font-semibold uppercase tracking-wide ${t.txt3}`}
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={(gstEnabled ? 20 : 15) + (showSalesBy ? 1 : 0)}
                    className="text-center py-16"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div
                        className="animate-spin rounded-full h-8 w-8 border-2 border-t-transparent"
                        style={{
                          borderColor: "#ea580c",
                          borderTopColor: "transparent",
                        }}
                      />
                      <span className={`text-[12px] ${t.txt3}`}>
                        Loading sales…
                      </span>
                    </div>
                  </td>
                </tr>
              ) : currentRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={gstEnabled ? 20 : 15}
                    className="text-center py-16"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <HiOutlineDocumentReport
                        className={`text-4xl ${t.txt3}`}
                      />
                      <p className={`text-[13px] ${t.txt3}`}>
                        No sales found for {fmtDate(fromDate)} –{" "}
                        {fmtDate(toDate)}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {currentRows.map((row) => {
                    if (row._type === "dateHeader") {
                      return (
                        <DateHeaderRow
                          key={`dh-${row.date}`}
                          date={row.date}
                          count={row.count}
                          subtotals={row.subtotals}
                        />
                      );
                    }
                    if (row._type === "dateSubtotal") {
                      return (
                        <DateSubtotalRow
                          key={`ds-${row.date}`}
                          subtotals={row.subtotals}
                          count={row.count}
                        />
                      );
                    }

                    const p = row;
                    const isSel = selectedIds.has(p.id);
                    const saleSerial =
                      filteredSales.findIndex((s) => s.id === p.id) + 1;
                    const paidAmount =getPaid(p);
                    const totalAmount = parseFloat(p.paid_amount || 0);
                    const balanceAmount = totalAmount - paidAmount;

                    return (
                      <tr
                        key={p.id}
                        className={`border-b transition-colors ${t.rowBorder} ${isSel ? t.rowSel : t.cardHover}`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleRow(p.id)}
                            className="w-[15px] h-[15px] rounded cursor-pointer"
                            style={{ accentColor: "#ea580c" }}
                          />
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt3}`}>
                          {saleSerial}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[11px] ${t.txt2}`}
                        >
                          {p.transaction_number}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className="font-semibold"
                            style={{ color: "#ea580c" }}
                          >
                            {p.invoice_no}
                          </span>
                          {p.master_data === "debit_note" && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md font-bold bg-orange-100 text-orange-600">
                              DN
                            </span>
                          )}
                        </td>
                        <td className={`py-2.5 px-3 ${t.txt2}`}>
                          {fmtDate(p.invoice_date)}
                        </td>
                        <td className={`py-2.5 px-3 font-medium ${t.txt1}`}>
                          {p.customer_name}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-mono text-[11px] ${t.txt2}`}
                        >
                          {p.customer_mobile || (
                            <span className={t.txt3}>—</span>
                          )}
                        </td>
                        <td className={`py-2.5 px-3 ${t.txt2}`}>
                          {p.place_of_supply}
                        </td>
                                                {showSalesBy && (
                          <td className={`py-2.5 px-3 ${t.txt2}`}>
                            {p.sales_by_name || <span className={t.txt3}>—</span>}
                          </td>
                        )}
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                          {parseFloat(p.invoice_disc_per || 0).toFixed(2)}%
                        </td>
                        <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                          ₹{parseFloat(p.invoice_disc_amt || 0).toFixed(2)}
                        </td>
                        {gstEnabled && (
                          <>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_cgst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_sgst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_igst_amt || 0).toFixed(2)}
                            </td>
                            <td className={`py-2.5 px-3 text-right ${t.txt2}`}>
                              ₹{parseFloat(p.invoice_taxable || 0).toFixed(2)}
                            </td>
                            <td
                              className="py-2.5 px-3 text-right font-medium"
                              style={{ color: "#10b981" }}
                            >
                              ₹{parseFloat(p.invoice_tax_amt || 0).toFixed(2)}
                            </td>
                          </>
                        )}
                        <td
                          className={`py-2.5 px-3 text-right font-bold ${t.txt1}`}
                        >
                          ₹{totalAmount.toFixed(2)}
                        </td>
                        <td
                          className="py-2.5 px-3 text-right font-bold"
                          style={{ color: "#3b82f6" }}
                        >
                          ₹{paidAmount.toFixed(2)}
                        </td>
                        <td
                          className="py-2.5 px-3 text-right font-bold"
                          style={{
                            color: balanceAmount > 0 ? "#ef4444" : "#10b981",
                          }}
                        >
                          ₹{balanceAmount.toFixed(2)}
                          <div>
                            {(() => {
                              const st =
                                balanceAmount <= 0.01
                                  ? "settled"
                                  : paidAmount > 0
                                    ? "partial"
                                    : "pending";
                              const cfg = {
                                settled: {
                                  label: "Settled",
                                  color: "#10b981",
                                  bg: "rgba(16,185,129,0.12)",
                                },
                                partial: {
                                  label: "Partial",
                                  color: "#f59e0b",
                                  bg: "rgba(245,158,11,0.12)",
                                },
                                pending: {
                                  label: "Not settled",
                                  color: "#ef4444",
                                  bg: "rgba(239,68,68,0.12)",
                                },
                              }[st];
                              return (
                                <span
                                  style={{
                                    display: "inline-block",
                                    marginTop: 2,
                                    padding: "1px 7px",
                                    borderRadius: 999,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: cfg.color,
                                    background: cfg.bg,
                                  }}
                                >
                                  {cfg.label}
                                </span>
                              );
                            })()}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex gap-1 justify-center flex-wrap">
                            <ActionBtn
                              onClick={() =>
                                navigate(
                                  `/sales?transaction_number=${p.transaction_number}`,
                                )
                              }
                              title="Edit"
                              color="#3b82f6"
                              bg={
                                isLight
                                  ? "rgba(59,130,246,0.1)"
                                  : "rgba(59,130,246,0.15)"
                              }
                            >
                              <FiEdit size={11} />
                            </ActionBtn>
                            
                                                        <ActionBtn
                              onClick={() =>
                                navigate(`${buildPrintPath(p.transaction_number)}?size=a4&from=my-sales`)
                              }
                              title="Print"
                              color="#0ea5e9"
                              bg={
                                isLight
                                  ? "rgba(14,165,233,0.1)"
                                  : "rgba(14,165,233,0.15)"
                              }
                            >
                              <FiPrinter size={12} />
                            </ActionBtn>

                                                        <ActionBtn
                              onClick={() => handleWhatsApp(p)}
                              title="Send WhatsApp"
                              color="#16a34a"
                              bg={
                                isLight
                                  ? "rgba(34,197,94,0.1)"
                                  : "rgba(34,197,94,0.15)"
                              }
                            >
                              <FaWhatsapp size={12} />
                            </ActionBtn>
                           

                                                       {balanceAmount > 0.01 &&
                              p.master_data === "sales" && (
                                <ActionBtn
                                  onClick={() => openSettle(p, balanceAmount)}
                                  title="Settle payment"
                                  color="#f59e0b"
                                  bg={
                                    isLight
                                      ? "rgba(245,158,11,0.12)"
                                      : "rgba(245,158,11,0.18)"
                                  }
                                >
                                  <FiCheck size={11} /> Settle
                                </ActionBtn>
                              )}

                              
                            <ActionBtn
                              onClick={() =>
                                showPopup(
                                  "delete",
                                  "Confirm Delete",
                                  "Delete this sale?",
                                  p.id,
                                )
                              }
                              title="Delete"
                              color="#ef4444"
                              bg={
                                isLight
                                  ? "rgba(239,68,68,0.1)"
                                  : "rgba(239,68,68,0.15)"
                              }
                            >
                              <FiTrash size={11} />
                            </ActionBtn>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* GRAND TOTAL ROW */}
                  <tr className={t.totalRow}>
                    <td />
                    <td
                      colSpan={8 + (showSalesBy ? 1 : 0)}
                      className={`py-3 px-3 text-[12px] font-bold ${t.txt1}`}
                    >
                      Grand Total — {filteredSales.length} records
                    </td>
                    <td
                      className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt2}`}
                    >
                      —
                    </td>
                    <td
                      className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                    >
                      ₹{totals.disc.toFixed(2)}
                    </td>
                    {gstEnabled && (
                      <>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.cgst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.sgst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.igst.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right text-[12px] font-bold ${t.txt1}`}
                        >
                          ₹{totals.taxable.toFixed(2)}
                        </td>
                        <td
                          className="py-3 px-3 text-right text-[12px] font-bold"
                          style={{ color: "#10b981" }}
                        >
                          ₹{totals.tax.toFixed(2)}
                        </td>
                      </>
                    )}
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: "#ea580c" }}
                    >
                      ₹{totals.total.toFixed(2)}
                    </td>
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{ color: "#3b82f6" }}
                    >
                      ₹{totals.paid.toFixed(2)}
                    </td>
                    <td
                      className="py-3 px-3 text-right text-[12px] font-bold"
                      style={{
                        color: totals.balance > 0 ? "#ef4444" : "#10b981",
                      }}
                    >
                      ₹{totals.balance.toFixed(2)}
                    </td>
                    <td />
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {flatRows.length > itemsPerPage && (
          <div
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t ${t.pagination}`}
          >
            <p className={`text-[12px] ${t.txt3}`}>
              Showing{" "}
              <span className="font-semibold" style={{ color: "#ea580c" }}>
                {startIndex + 1}
              </span>
              {" – "}
              <span className="font-semibold" style={{ color: "#ea580c" }}>
                {Math.min(endIndex, flatRows.length)}
              </span>
              {" of "}
              <span className="font-semibold" style={{ color: "#ea580c" }}>
                {filteredSales.length}
              </span>
              {" sales"}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
              >
                <FaChevronLeft size={9} /> Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                const page =
                  totalPages <= 7
                    ? i + 1
                    : currentPage <= 4
                      ? i + 1
                      : currentPage >= totalPages - 3
                        ? totalPages - 6 + i
                        : currentPage - 3 + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-[12px] font-medium transition border ${t.pgBtn}`}
                    style={
                      currentPage === page
                        ? {
                            background: "#ea580c",
                            color: "#fff",
                            borderColor: "#ea580c",
                          }
                        : {}
                    }
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, currentPage + 1))
                }
                disabled={currentPage === totalPages}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium disabled:opacity-40 transition ${t.pgBtn}`}
              >
                Next <FaChevronRight size={9} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}