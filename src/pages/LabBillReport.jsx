import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaTimes,
  FaPencilAlt,
  FaTrash,
  FaFileExcel,
  FaFileCsv,
  FaFilePdf,
  FaChevronLeft,
  FaChevronRight,
  FaPrint,
  FaCalendar,
  FaTag,
  FaClock,
  FaFlask,
  FaFilter,
  FaUser,
  FaSpinner,
  FaWhatsapp,
  FaMoon,
  FaSun,
  FaCheckSquare,
  FaFileInvoice,
  FaVial,
} from "react-icons/fa";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const API = API_BASE;
const PAGE_SIZES = [10, 25, 50, 100];

const todayISO = () => new Date().toISOString().slice(0, 10);

// ✅ FIX: Safe date parser — returns null for invalid/zero dates
function safeParseDateOnly(d) {
  if (!d) return null;
  const s = String(d).trim();
  // Catch MySQL zero dates
  if (s.startsWith("0000-00-00") || s === "" || s === "null") return null;
  const dt = new Date(s);
  if (isNaN(dt.getTime())) return null;
  return dt;
}

function Highlight({ text, term, isLight }) {
  if (!term || !text) return <>{text || "—"}</>;
  const str = String(text);
  const idx = str.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return <>{str}</>;
  return (
    <>
      {str.slice(0, idx)}
      <mark
        style={{
          background: "rgba(59,158,255,0.25)",
          color: isLight ? "#0284c7" : "#93c5fd",
          borderRadius: 3,
          padding: "0 2px",
        }}
      >
        {str.slice(idx, idx + term.length)}
      </mark>
      {str.slice(idx + term.length)}
    </>
  );
}

function getPageNumbers(current, total) {
  const delta = 2;
  const range = [];
  for (
    let i = Math.max(1, current - delta);
    i <= Math.min(total, current + delta);
    i++
  )
    range.push(i);
  return range;
}

const fmtDate = (d) => {
  if (!d) return "—";
  const dt = safeParseDateOnly(d);
  if (!dt) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const fmtDateTime = (d) => {
  if (!d) return null;
  const dt = safeParseDateOnly(d);
  if (!dt) return null;
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};

const cleanPhoneNumber = (mobile) => {
  if (!mobile) return null;
  const digits = String(mobile).replace(/\D/g, "");
  if (digits.length === 10) return "91" + digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length === 11 && digits.startsWith("0"))
    return "91" + digits.slice(1);
  if (digits.length > 10) return "91" + digits.slice(-10);
  return null;
};

function buildExportPDF(filteredBills) {
  const doc = new jsPDF();
  doc.setFontSize(13);
  doc.text("Lab Bill Report", 14, 10);
  doc.setFontSize(8);
  doc.text(`Generated: ${fmtDateTime(new Date())}`, 14, 17);
  autoTable(doc, {
    head: [
      [
        "ID",
        "Trans ID",
        "Patient",
        "Reg No",
        "Mobile",
        "Tests",
        "Total",
        "Status",
        "Updated At",
      ],
    ],
    body: filteredBills.map((b) => [
      b.id,
      b.trans_id || "—",
      b.patient_name,
      b.reg_no,
      b.mobile || "—",
      b.total_tests || 0,
      `Rs.${parseFloat(b.total).toFixed(2)}`,
      b.status || "Pending",
      b.updated_at ? fmtDateTime(b.updated_at) : "—",
    ]),
    startY: 22,
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [33, 150, 243], textColor: 255 },
  });
  return doc;
}

export default function LabBillReport() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState(todayISO());
  const [dateTo, setDateTo] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sharingId, setSharingId] = useState(null);
  const [company, setCompany] = useState(null);

  const [selected, setSelected] = useState(new Set());

  const [popup, setPopup] = useState({
    show: false,
    type: "",
    title: "",
    message: "",
    id: null,
    bulkDelete: false,
  });

  useEffect(() => {
    fetchBills();
    fetch(`${API}/company.php?action=list`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success" && d.data?.length > 0) setCompany(d.data[0]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    filterBills();
    setCurrentPage(1);
    setSelected(new Set());
  }, [bills, searchTerm, dateFrom, dateTo]);

  useEffect(() => {
    setCurrentPage(1);
    setSelected(new Set());
  }, [pageSize]);

  const fetchBills = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/lab_bill.php`);
      const data = await res.json();
      setBills(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      alert("Failed to fetch bills");
    } finally {
      setLoading(false);
    }
  };

  const filterBills = () => {
    let f = bills;

    // ── Text search ──────────────────────────────────────────────────────────
    if (searchTerm.trim()) {
      const t = searchTerm.toLowerCase();
      f = f.filter(
        (b) =>
          b.patient_name?.toLowerCase().includes(t) ||
          b.reg_no?.toLowerCase().includes(t) ||
          b.mobile?.includes(t) ||
          b.trans_id?.toLowerCase().includes(t),
      );
    }

    // ── Date filter ──────────────────────────────────────────────────────────
    // ✅ FIX: Bills with invalid/zero collection_date (0000-00-00) are
    //         ALWAYS shown — we never hide data just because the date is bad.
    //         Only filter out a bill if it has a *valid* date that falls
    //         outside the selected range.
    if (dateFrom || dateTo) {
      const fromDate = dateFrom ? new Date(dateFrom + "T00:00:00") : null;
      const toDate = dateTo ? new Date(dateTo + "T23:59:59") : null;

      f = f.filter((b) => {
        const billDate = safeParseDateOnly(b.collection_date);

        // ✅ If date is invalid/zero → always include (don't hide the bill)
        if (!billDate) return true;

        if (fromDate && billDate < fromDate) return false;
        if (toDate && billDate > toDate) return false;
        return true;
      });
    }

    setFilteredBills(f);
  };

  const handlePrint = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const billData = await res.json();
      if (!billData || Object.keys(billData).length === 0)
        throw new Error("Bill data is empty");
      navigate("/invoice", { state: { billData, autoPrint: true } });
    } catch (e) {
      alert(`Failed to load bill for printing: ${e.message}`);
    }
  };

  const handleBillEdit = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const billData = await res.json();
      if (!billData || Object.keys(billData).length === 0)
        throw new Error("Bill data is empty");
      const editData = {
        id: billData.id,
        bill_no: billData.reg_no || billData.bill_no,
        reg_no: billData.reg_no || billData.bill_no,
        patient_name: billData.patient_name,
        age: billData.age,
        gender: billData.gender,
        mobile: billData.mobile,
        referred_by: billData.referred_by,
        collection_date: billData.collection_date,
        subtotal: billData.subtotal,
        discount: billData.discount,
        total: billData.total,
        items: billData.items || [],
      };
      navigate("/lab-bill", { state: { editData, editMode: "bill" } });
    } catch (e) {
      alert(`Failed to load bill data: ${e.message}`);
    }
  };

  const handleResultEdit = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const billData = await res.json();
      if (!billData || Object.keys(billData).length === 0)
        throw new Error("Bill data is empty");
      const editData = {
        id: billData.id,
        bill_no: billData.reg_no || billData.bill_no,
        reg_no: billData.reg_no || billData.bill_no,
        patient_name: billData.patient_name,
        age: billData.age,
        gender: billData.gender,
        mobile: billData.mobile,
        referred_by: billData.referred_by,
        collection_date: billData.collection_date,
        subtotal: billData.subtotal,
        discount: billData.discount,
        total: billData.total,
        items: billData.items || [],
      };
      navigate("/lab-bill", { state: { editData, editMode: "result" } });
    } catch (e) {
      alert(`Failed to load bill data: ${e.message}`);
    }
  };

  const handleEdit = handleBillEdit;

  const handleWhatsAppShare = async (bill) => {
    if (sharingId) return;
    const cleanPhone = cleanPhoneNumber(bill.mobile);
    if (!cleanPhone) {
      alert(`❌ Invalid phone number: ${bill.mobile}`);
      return;
    }
    if (!bill.trans_id) {
      alert("❌ No Trans ID found for this bill!");
      return;
    }
    setSharingId(bill.id);
    try {
      const localIP = window.location.hostname;
      const port = window.location.port ? `:${window.location.port}` : "";
      const basePath = window.location.pathname
        .split("/")
        .slice(0, 2)
        .join("/");
      const reportUrl = `http://${localIP}${port}${basePath}/invoice/${bill.trans_id}`;
      const labName = company?.company_name || "Diagnostic Laboratory";
      const msg =
        `🏥 *${labName}*\n\n📋 *Your Lab Report is Ready!*\n\n` +
        `👤 Patient  : *${bill.patient_name}*\n` +
        `🔖 Reg No   : ${bill.reg_no || "—"}\n` +
        `🏷️ Trans ID  : ${bill.trans_id}\n` +
        `📅 Date     : ${fmtDate(bill.collection_date)}\n\n` +
        `🔗 *Tap to open your Report:*\n\n${reportUrl}\n\n` +
        `⚠️ _For reference only. Please consult your doctor._`;
      window.open(
        `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
        "_blank",
      );
    } catch (e) {
      alert("❌ Error: " + e.message);
    } finally {
      setSharingId(null);
    }
  };

  const handleDelete = (billId) => {
    setPopup({
      show: true,
      type: "delete",
      title: "Delete Bill?",
      message: "This action cannot be undone.",
      id: billId,
      bulkDelete: false,
    });
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) return;
    setPopup({
      show: true,
      type: "delete",
      title: `Delete ${selected.size} Bills?`,
      message: "This action cannot be undone.",
      bulkDelete: true,
    });
  };

  const confirmDelete = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      setPopup((prev) => ({ ...prev, show: false }));
      if (data.success) fetchBills();
      else alert("Error: " + (data.error || "Could not delete bill"));
    } catch (e) {
      alert("Server error");
    }
  };

  const confirmBulkDelete = async () => {
    try {
      await Promise.all(
        Array.from(selected).map((id) =>
          fetch(`${API}/lab_bill.php?id=${id}`, { method: "DELETE" }),
        ),
      );
      setSelected(new Set());
      setPopup((prev) => ({ ...prev, show: false }));
      fetchBills();
    } catch (e) {
      alert("Server error during bulk delete");
    }
  };

  const totalPages = Math.max(1, Math.ceil(filteredBills.length / pageSize));
  const startIdx = (currentPage - 1) * pageSize;
  const currentBills = filteredBills.slice(startIdx, startIdx + pageSize);
  const pageNumbers = getPageNumbers(currentPage, totalPages);
  const goTo = (p) => setCurrentPage(Math.min(Math.max(1, p), totalPages));

  const toggleOne = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const isPageFullySelected =
    currentBills.length > 0 && currentBills.every((b) => selected.has(b.id));
  const isAllSelected =
    filteredBills.length > 0 && selected.size === filteredBills.length;
  const isIndeterminate = selected.size > 0 && !isPageFullySelected;

  const toggleSelectPage = () => {
    const next = new Set(selected);
    if (isPageFullySelected) {
      currentBills.forEach((b) => next.delete(b.id));
    } else {
      currentBills.forEach((b) => next.add(b.id));
    }
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredBills.map((b) => b.id)));
    }
  };

  const exportData =
    selected.size > 0
      ? filteredBills.filter((b) => selected.has(b.id))
      : filteredBills;

  const exportToCSV = () => {
    const headers = [
      "ID",
      "Trans ID",
      "Reg No",
      "Patient Name",
      "Age",
      "Gender",
      "Mobile",
      "Referred By",
      "Tests",
      "Subtotal",
      "Discount",
      "Total",
      "Status",
      "Date",
      "Updated At",
    ];
    const rows = exportData.map((b) => [
      b.id,
      b.trans_id || "—",
      b.reg_no,
      b.patient_name,
      b.age,
      b.gender,
      b.mobile,
      b.referred_by || "Self",
      b.total_tests || 0,
      parseFloat(b.subtotal).toFixed(2),
      parseFloat(b.discount).toFixed(2),
      parseFloat(b.total).toFixed(2),
      b.status || "Pending",
      fmtDate(b.collection_date),
      b.updated_at ? fmtDateTime(b.updated_at) : "—",
    ]);
    let csv = headers.join(",") + "\n";
    rows.forEach((r) => {
      csv += r.map((c) => `"${c}"`).join(",") + "\n";
    });
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `lab_bills_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const exportToExcel = () => {
    const headers = [
      "ID",
      "Trans ID",
      "Reg No",
      "Patient Name",
      "Age",
      "Gender",
      "Mobile",
      "Referred By",
      "Tests",
      "Subtotal",
      "Discount",
      "Total",
      "Status",
      "Date",
      "Updated At",
    ];
    const rows = exportData.map((b) => [
      b.id,
      b.trans_id || "—",
      b.reg_no,
      b.patient_name,
      b.age,
      b.gender,
      b.mobile,
      b.referred_by || "Self",
      b.total_tests || 0,
      parseFloat(b.subtotal).toFixed(2),
      parseFloat(b.discount).toFixed(2),
      parseFloat(b.total).toFixed(2),
      b.status || "Pending",
      fmtDate(b.collection_date),
      b.updated_at ? fmtDateTime(b.updated_at) : "—",
    ]);
    let html = "<table border='1'><thead><tr>";
    headers.forEach((h) => (html += `<th>${h}</th>`));
    html += "</tr></thead><tbody>";
    rows.forEach((r) => {
      html += "<tr>";
      r.forEach((c) => (html += `<td>${c}</td>`));
      html += "</tr>";
    });
    html += "</tbody></table>";
    const link = document.createElement("a");
    link.href =
      "data:application/vnd.ms-excel;charset=utf-8," + encodeURIComponent(html);
    link.download = `lab_bills_${new Date().toISOString().slice(0, 10)}.xls`;
    link.click();
  };

  const exportToPDF = () => {
    buildExportPDF(exportData).save(
      `lab_bills_${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  const V_LIGHT = {
    bg0: "#f8fafc",
    bg1: "#ffffff",
    bg2: "#f1f5f9",
    bg3: "#e2e8f0",
    border: "rgba(0,0,0,0.08)",
    borderH: "rgba(2,132,199,0.3)",
    accent: "#0284c7",
    accentDim: "rgba(2,132,199,0.1)",
    green: "#16a34a",
    amber: "#b45309",
    amberDim: "rgba(180,83,9,0.1)",
    red: "#dc2626",
    redDim: "rgba(220,38,38,0.1)",
    purple: "#7c3aed",
    purpleDim: "rgba(124,58,237,0.1)",
    t0: "#0f172a",
    t1: "#475569",
    t2: "#94a3b8",
    selBg: "rgba(2,132,199,0.06)",
    selBorder: "rgba(2,132,199,0.25)",
    selText: "#0284c7",
    selBadgeBg: "rgba(2,132,199,0.12)",
  };
  const V_DARK = {
    bg0: "#05080f",
    bg1: "#090e19",
    bg2: "#0e1525",
    bg3: "#141d30",
    border: "rgba(255,255,255,0.07)",
    borderH: "rgba(99,179,237,0.3)",
    accent: "#3b9eff",
    accentDim: "rgba(59,158,255,0.1)",
    green: "#2dd98f",
    amber: "#f5a623",
    amberDim: "rgba(245,166,35,0.1)",
    red: "#ff5c5c",
    redDim: "rgba(255,92,92,0.1)",
    purple: "#a78bfa",
    purpleDim: "rgba(167,139,250,0.1)",
    t0: "#f0f4ff",
    t1: "#9aaac5",
    t2: "#4e607c",
    selBg: "rgba(59,158,255,0.08)",
    selBorder: "rgba(59,158,255,0.25)",
    selText: "#3b9eff",
    selBadgeBg: "rgba(59,158,255,0.15)",
  };
  const V = isLight ? V_LIGHT : V_DARK;

  // ── Count of bills hidden due to invalid date ─────────────────────────────
  const invalidDateCount = bills.filter(
    (b) => !safeParseDateOnly(b.collection_date),
  ).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Outfit:wght@400;500;600&display=swap');
        .lbr-root{font-family:'Outfit',sans-serif;background:${V.bg0};color:${V.t0};min-height:100vh;transition:background-color .3s,color .3s;}
        .lbr-root *{box-sizing:border-box;}
        .lbr-root ::-webkit-scrollbar{width:4px;height:4px;}
        .lbr-root ::-webkit-scrollbar-thumb{background:${V.bg3};border-radius:4px;}
        .lbr-wrap{max-width:1300px;margin:0 auto;padding:24px 20px 48px;}
        .lbr-header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px;gap:12px;flex-wrap:wrap;}
        .lbr-brand{display:flex;align-items:center;gap:12px;}
        .lbr-brand-icon{width:38px;height:38px;border-radius:10px;background:${isLight ? "rgba(2,132,199,0.1)" : "linear-gradient(135deg,#14356b,#0a1f40)"};border:1px solid ${V.accent};display:flex;align-items:center;justify-content:center;color:${V.accent};flex-shrink:0;}
        .lbr-title{font-family:'Syne',sans-serif;font-size:20px;font-weight:700;color:${V.t0};}
        .lbr-sub{font-size:12px;color:${V.t2};margin-top:2px;}
        .lbr-controls{background:${V.bg1};border:1px solid ${V.border};border-radius:14px;padding:16px 18px;margin-bottom:16px;display:flex;flex-direction:column;gap:12px;}
        .lbr-ctrl-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
        .lbr-srch-wrap{position:relative;flex:1;min-width:200px;}
        .lbr-srch-ico{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:${V.t2};pointer-events:none;}
        .lbr-srch-clear{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;color:${V.t2};cursor:pointer;padding:3px;display:flex;align-items:center;}
        .lbr-srch-clear:hover{color:${V.t0};}
        .lbr-inp{width:100%;background:${V.bg0};border:1px solid ${V.border};border-radius:8px;padding:9px 12px;color:${V.t0};font-family:'Outfit',sans-serif;font-size:13px;outline:none;transition:border-color .15s;}
        .lbr-inp:focus{border-color:${V.accent};}
        .lbr-srch-inp{padding-left:33px !important;padding-right:32px !important;}
        .lbr-date-wrap{position:relative;}
        .lbr-date-ico{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:${V.t2};pointer-events:none;}
        .lbr-date-inp{padding-left:30px !important;width:152px;}
        .lbr-clear-btn{background:none;border:1px solid ${V.border};color:${V.t2};padding:8px 14px;border-radius:8px;font-size:12px;font-weight:500;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .15s;white-space:nowrap;}
        .lbr-clear-btn:hover{border-color:${V.borderH};color:${V.t0};}
        .lbr-result-hint{font-size:12px;color:${V.accent};}
        .lbr-export-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
        .lbr-exp-btn{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:none;font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .15s;}
        .lbr-exp-btn:disabled{opacity:.4;cursor:not-allowed;}
        .lbr-export-hint{font-size:11px;color:${V.t2};margin-left:4px;}
        .lbr-table-card{background:${V.bg1};border:1px solid ${V.border};border-radius:14px;overflow:hidden;}
        .lbr-tbl-wrap{overflow-x:auto;}
        .lbr-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:600px;}
        .lbr-tbl th{text-align:left;font-size:10px;font-weight:700;color:${V.t2};padding:11px 14px;border-bottom:1px solid ${V.border};background:${V.bg2};text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;}
        .lbr-tbl td{padding:11px 14px;border-bottom:1px solid ${V.border};vertical-align:middle;}
        .lbr-tbl tr:last-child td{border-bottom:none;}
        .lbr-tbl tr:hover td{background:${isLight ? "rgba(2,132,199,0.03)" : "rgba(255,255,255,0.015)"};}
        .lbr-tbl tr.lbr-selected td{background:${V.selBg} !important;}
        .lbr-reg-tag{display:inline-flex;align-items:center;font-size:10px;font-weight:700;background:${V.accentDim};color:${V.accent};border:1px solid ${isLight ? "rgba(2,132,199,0.2)" : "rgba(59,158,255,0.18)"};border-radius:5px;padding:2px 8px;}
        .lbr-trans{display:flex;align-items:center;gap:5px;font-size:11px;color:${V.amber};font-family:monospace;font-weight:700;}
        .lbr-tests-pill{display:inline-flex;align-items:center;background:${V.bg3};color:${V.t1};border:1px solid ${V.border};border-radius:20px;padding:2px 9px;font-size:11px;font-weight:700;}
        .lbr-price{font-weight:700;color:${V.green};}
        .lbr-upd{display:flex;align-items:center;gap:5px;font-size:11px;color:#a78bfa;font-weight:500;}
        .lbr-action-btns{display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;}
        .lbr-action-btn{height:30px;border-radius:7px;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .14s;padding:0 8px;gap:5px;font-size:11px;font-weight:600;font-family:'Outfit',sans-serif;white-space:nowrap;}
        .lbr-action-btn-icon{width:30px;height:30px;border-radius:7px;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .14s;}
        .lbr-action-btn:disabled,.lbr-action-btn-icon:disabled{opacity:.35;cursor:not-allowed;filter:grayscale(0.4);}
        .lbr-action-btn:hover:not(:disabled),.lbr-action-btn-icon:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px);}

        .lbr-sel-banner{background:${V.selBg};border:1px solid ${V.selBorder};border-radius:11px;padding:10px 16px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;}
        .lbr-sel-info{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
        .lbr-sel-label{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:${V.selText};}
        .lbr-sel-badge{font-size:11px;font-weight:600;background:${V.selBadgeBg};color:${V.selText};border-radius:20px;padding:2px 10px;}
        .lbr-sel-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;}
        .lbr-sel-btn{font-size:12px;font-weight:500;border-radius:7px;border:1px solid;padding:5px 12px;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .15s;}
        .lbr-sel-btn-all{border-color:${V.green};color:${V.green};background:transparent;}
        .lbr-sel-btn-all:hover{background:${isLight ? "rgba(22,163,74,0.08)" : "rgba(45,217,143,0.1)"};}
        .lbr-sel-btn-clear{border-color:${V.border};color:${V.t1};background:transparent;}
        .lbr-sel-btn-clear:hover{border-color:${V.borderH};color:${V.t0};}
        .lbr-sel-btn-del{border-color:${V.red};color:#fff;background:${V.red};}
        .lbr-sel-btn-del:hover{opacity:.85;}

        .lbr-pager{padding:14px 18px;border-top:1px solid ${V.border};background:${V.bg2};display:flex;flex-direction:column;gap:10px;}
        .lbr-pager-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;}
        .lbr-pager-info{font-size:12px;color:${V.t2};}
        .lbr-pager-info b{color:${V.t0};}
        .lbr-page-size-row{display:flex;align-items:center;gap:8px;}
        .lbr-page-size-label{font-size:12px;color:${V.t2};}
        .lbr-page-size-sel{background:${V.bg3};border:1px solid ${V.border};border-radius:7px;padding:5px 10px;color:${V.t0};font-family:'Outfit',sans-serif;font-size:12px;font-weight:600;outline:none;cursor:pointer;}
        .lbr-pager-btns{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center;}
        .lbr-pg-btn{padding:6px 10px;border-radius:7px;border:none;background:${V.bg3};color:${V.t1};font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .14s;display:flex;align-items:center;gap:5px;}
        .lbr-pg-btn:hover:not(:disabled){background:${isLight ? "#cbd5e1" : "#1a2a40"};color:${V.t0};}
        .lbr-pg-btn:disabled{opacity:.35;cursor:not-allowed;}
        .lbr-pg-num{width:30px;height:30px;border-radius:7px;border:none;background:${V.bg3};color:${V.t1};font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .14s;display:flex;align-items:center;justify-content:center;}
        .lbr-pg-num:hover{background:${isLight ? "#cbd5e1" : "#1a2a40"};color:${V.t0};}
        .lbr-pg-num.active{background:${V.accent};color:#fff;}
        .lbr-pg-dots{color:${V.t2};font-size:12px;padding:0 3px;}
        .lbr-empty{padding:48px 20px;text-align:center;}
        .lbr-empty-ico{width:52px;height:52px;border-radius:14px;background:${V.bg2};border:1px solid ${V.border};display:flex;align-items:center;justify-content:margin:0 auto 12px;}
        .lbr-empty-title{font-size:16px;font-weight:600;color:${V.t1};margin-bottom:6px;}
        .lbr-empty-sub{font-size:13px;color:${V.t2};}
        .lbr-spin{animation:lbr-spin .8s linear infinite;}
        @keyframes lbr-spin{to{transform:rotate(360deg)}}
        @media(max-width:900px){.hide-md{display:none !important;}}
        @media(max-width:640px){.hide-sm{display:none !important;}.lbr-tbl{min-width:400px;}.lbr-date-inp{width:130px;}}

        .lbr-popup-overlay{position:fixed;inset:0;background:${isLight ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.7)"};display:flex;align-items:center;justify-content:center;z-index:200;padding:16px;}
        .lbr-popup{background:${V.bg1};border:1px solid ${V.border};border-radius:16px;padding:28px 24px 20px;max-width:360px;width:100%;text-align:center;}
        .lbr-popup-ico{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;}
        .lbr-popup-title{font-size:17px;font-weight:700;color:${V.t0};margin-bottom:7px;}
        .lbr-popup-msg{font-size:13px;color:${V.t1};margin-bottom:20px;}
        .lbr-popup-btns{display:flex;gap:10px;}
        .lbr-popup-del{flex:1;padding:10px;border-radius:9px;border:none;background:${V.red};color:#fff;font-size:13px;font-weight:700;cursor:pointer;font-family:'Outfit',sans-serif;}
        .lbr-popup-cancel{flex:1;padding:10px;border-radius:9px;border:1px solid ${V.border};background:transparent;color:${V.t1};font-size:13px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;}
        .lbr-popup-cancel:hover{border-color:${V.borderH};color:${V.t0};}

        .lbr-btn-wrap{position:relative;display:inline-flex;}
        .lbr-btn-wrap .lbr-tooltip{
          display:none;position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);
          background:${isLight ? "#1e293b" : "#0f172a"};color:#f1f5f9;font-size:10px;font-weight:500;
          white-space:nowrap;padding:4px 8px;border-radius:5px;pointer-events:none;z-index:999;
          font-family:'Outfit',sans-serif;
        }
        .lbr-btn-wrap .lbr-tooltip::after{
          content:'';position:absolute;top:100%;left:50%;transform:translateX(-50%);
          border:4px solid transparent;border-top-color:${isLight ? "#1e293b" : "#0f172a"};
        }
        .lbr-btn-wrap:hover .lbr-tooltip{display:block;}

        /* ✅ Badge for bills with no valid date */
        .lbr-nodate-badge{
          display:inline-flex;align-items:center;gap:4px;
          font-size:10px;font-weight:700;
          color:${V.amber};
          background:${V.amberDim};
          border:1px solid ${isLight ? "rgba(180,83,9,0.25)" : "rgba(245,166,35,0.25)"};
          border-radius:5px;padding:2px 7px;
        }
      `}</style>

      {/* WhatsApp sharing overlay */}
      {sharingId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: isLight
              ? "rgba(248,250,252,0.88)"
              : "rgba(5,8,15,0.88)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            gap: 14,
          }}
        >
          <FaSpinner size={36} color={V.accent} className="lbr-spin" />
          <div
            style={{
              color: V.t0,
              fontSize: 15,
              fontWeight: 600,
              fontFamily: "Outfit,sans-serif",
            }}
          >
            Opening WhatsApp for{" "}
            {bills.find((b) => b.id === sharingId)?.patient_name}...
          </div>
          <div
            style={{
              color: V.t2,
              fontSize: 12,
              fontFamily: "Outfit,sans-serif",
            }}
          >
            Building report link...
          </div>
        </div>
      )}

      {/* Delete confirm popup */}
      {popup.show && (
        <div className="lbr-popup-overlay">
          <div className="lbr-popup">
            <div className="lbr-popup-ico" style={{ background: V.redDim }}>
              <FaTrash size={20} color={V.red} />
            </div>
            <div className="lbr-popup-title">{popup.title}</div>
            <div className="lbr-popup-msg">{popup.message}</div>
            <div className="lbr-popup-btns">
              <button
                className="lbr-popup-del"
                onClick={() =>
                  popup.bulkDelete
                    ? confirmBulkDelete()
                    : confirmDelete(popup.id)
                }
              >
                {popup.bulkDelete ? "Delete All" : "Delete"}
              </button>
              <button
                className="lbr-popup-cancel"
                onClick={() => setPopup((p) => ({ ...p, show: false }))}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="lbr-root">
        <div className="lbr-wrap">
          {/* Header */}
          <div className="lbr-header">
            <div className="lbr-brand">
              <div className="lbr-brand-icon">
                <FaFlask size={16} />
              </div>
              <div>
                <div className="lbr-title">Lab Bill Reports</div>
                <div className="lbr-sub">
                  Manage all lab bills · Total: {bills.length} bills
                  {/* ✅ Warn if some bills have no valid date */}
                  {invalidDateCount > 0 && (
                    <span
                      style={{ marginLeft: 10 }}
                      className="lbr-nodate-badge"
                    >
                      ⚠ {invalidDateCount} bill{invalidDateCount > 1 ? "s" : ""}{" "}
                      with missing date — still shown
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lbr-controls">
            <div className="lbr-ctrl-row">
              <div className="lbr-srch-wrap">
                <FaSearch size={11} className="lbr-srch-ico" />
                <input
                  className="lbr-inp lbr-srch-inp"
                  placeholder="Search by name, reg no, mobile, trans ID…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="lbr-date-wrap">
                <FaCalendar size={10} className="lbr-date-ico" />
                <input
                  type="date"
                  className="lbr-inp lbr-date-inp"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="lbr-date-wrap">
                <FaCalendar size={10} className="lbr-date-ico" />
                <input
                  type="date"
                  className="lbr-inp lbr-date-inp"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </div>

            {searchTerm && (
              <div className="lbr-result-hint">
                {filteredBills.length} result
                {filteredBills.length !== 1 ? "s" : ""} for "{searchTerm}"
              </div>
            )}

            <div className="lbr-export-row">
              <button
                className="lbr-exp-btn"
                style={{
                  background: isLight
                    ? "rgba(34,197,94,0.1)"
                    : "rgba(34,197,94,0.1)",
                  color: isLight ? "#16a34a" : "#2dd98f",
                }}
                onClick={exportToCSV}
                disabled={!filteredBills.length}
              >
                <FaFileCsv size={12} /> CSV
              </button>
              <button
                className="lbr-exp-btn"
                style={{
                  background: isLight
                    ? "rgba(22,163,74,0.1)"
                    : "rgba(16,185,129,0.1)",
                  color: isLight ? "#059669" : "#10b981",
                }}
                onClick={exportToExcel}
                disabled={!filteredBills.length}
              >
                <FaFileExcel size={12} /> Excel
              </button>
              <button
                className="lbr-exp-btn"
                style={{
                  background: isLight
                    ? "rgba(220,38,38,0.1)"
                    : "rgba(239,68,68,0.1)",
                  color: isLight ? "#dc2626" : "#ef4444",
                }}
                onClick={exportToPDF}
                disabled={!filteredBills.length}
              >
                <FaFilePdf size={12} /> PDF
              </button>
              {selected.size > 0 && (
                <span className="lbr-export-hint">
                  · exporting {selected.size} selected
                </span>
              )}
            </div>
          </div>

          {/* Selection Banner */}
          {selected.size > 0 && (
            <div className="lbr-sel-banner">
              <div className="lbr-sel-info">
                <span className="lbr-sel-label">
                  <FaCheckSquare size={13} /> {selected.size} selected
                </span>
                <span className="lbr-sel-badge">
                  {isAllSelected
                    ? `All ${filteredBills.length} bills`
                    : `${selected.size} of ${filteredBills.length}`}
                </span>
              </div>
              <div className="lbr-sel-actions">
                {!isAllSelected && (
                  <button
                    className="lbr-sel-btn lbr-sel-btn-all"
                    onClick={toggleSelectAll}
                  >
                    Select all {filteredBills.length}
                  </button>
                )}
                <button
                  className="lbr-sel-btn lbr-sel-btn-del"
                  onClick={handleBulkDelete}
                >
                  <FaTrash size={10} style={{ marginRight: 5 }} /> Delete (
                  {selected.size})
                </button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="lbr-table-card">
            {loading ? (
              <div className="lbr-empty">
                <div className="lbr-empty-ico">
                  <FaFlask size={20} />
                </div>
                <div className="lbr-empty-title">Loading bills…</div>
              </div>
            ) : currentBills.length > 0 ? (
              <>
                <div className="lbr-tbl-wrap">
                  <table className="lbr-tbl">
                    <thead>
                      <tr>
                        <th style={{ width: 38 }}>
                          <input
                            type="checkbox"
                            checked={isPageFullySelected}
                            ref={(el) => {
                              if (el)
                                el.indeterminate =
                                  isIndeterminate &&
                                  currentBills.some((b) => selected.has(b.id));
                            }}
                            onChange={toggleSelectPage}
                            style={{
                              width: 14,
                              height: 14,
                              cursor: "pointer",
                              accentColor: V.accent,
                            }}
                            title="Select / deselect this page"
                          />
                        </th>
                        <th style={{ width: 36 }}>#</th>
                        <th>Patient</th>
                        <th className="hide-sm">Reg No</th>
                        <th className="hide-md">Trans ID</th>
                        <th className="hide-md">Mobile</th>
                        <th style={{ textAlign: "center" }}>Tests</th>
                        <th style={{ textAlign: "right" }}>Total</th>
                        <th className="hide-sm">Date</th>
                        <th className="hide-md" style={{ color: "#a78bfa" }}>
                          Updated At
                        </th>
                        <th style={{ textAlign: "center", minWidth: 300 }}>
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentBills.map((bill, idx) => {
                        const hasResults = !!parseInt(bill.has_results || 0);
                        // ✅ Flag bills with no valid date so user knows
                        const hasValidDate = !!safeParseDateOnly(
                          bill.collection_date,
                        );

                        return (
                          <tr
                            key={bill.id}
                            className={
                              selected.has(bill.id) ? "lbr-selected" : ""
                            }
                          >
                            <td>
                              <input
                                type="checkbox"
                                checked={selected.has(bill.id)}
                                onChange={() => toggleOne(bill.id)}
                                style={{
                                  width: 14,
                                  height: 14,
                                  cursor: "pointer",
                                  accentColor: V.accent,
                                }}
                              />
                            </td>
                            <td
                              style={{
                                color: V.t2,
                                fontWeight: 600,
                                fontSize: 11,
                              }}
                            >
                              {startIdx + idx + 1}
                            </td>
                            <td>
                              <div
                                style={{
                                  fontWeight: 600,
                                  color: V.t0,
                                  fontSize: 13,
                                }}
                              >
                                <Highlight
                                  text={bill.patient_name}
                                  term={searchTerm}
                                  isLight={isLight}
                                />
                              </div>
                              {bill.referred_by && (
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: V.t2,
                                    marginTop: 2,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <FaUser size={9} /> {bill.referred_by}
                                </div>
                              )}
                            </td>
                            <td className="hide-sm">
                              <span className="lbr-reg-tag">
                                <Highlight
                                  text={bill.reg_no}
                                  term={searchTerm}
                                  isLight={isLight}
                                />
                              </span>
                            </td>
                            <td className="hide-md">
                              {bill.trans_id ? (
                                <div className="lbr-trans">
                                  <FaTag
                                    size={9}
                                    style={{ color: V.amber, flexShrink: 0 }}
                                  />
                                  <Highlight
                                    text={bill.trans_id}
                                    term={searchTerm}
                                    isLight={isLight}
                                  />
                                </div>
                              ) : (
                                <span style={{ color: V.t2, fontSize: 11 }}>
                                  —
                                </span>
                              )}
                            </td>
                            <td
                              className="hide-md"
                              style={{ color: V.t1, fontSize: 12 }}
                            >
                              <Highlight
                                text={bill.mobile}
                                term={searchTerm}
                                isLight={isLight}
                              />
                            </td>
                            <td style={{ textAlign: "center" }}>
                              <span className="lbr-tests-pill">
                                {bill.total_tests || 0}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <span className="lbr-price">
                                ₹{parseFloat(bill.total).toFixed(2)}
                              </span>
                            </td>
                            <td
                              className="hide-sm"
                              style={{ color: V.t1, fontSize: 12 }}
                            >
                              {hasValidDate ? (
                                fmtDate(bill.collection_date)
                              ) : (
                                // ✅ Show "No date" badge instead of hiding
                                <span
                                  className="lbr-nodate-badge"
                                  title="Collection date not set — please edit this bill to add a date"
                                >
                                  ⚠ No date
                                </span>
                              )}
                            </td>
                            <td className="hide-md">
                              {bill.updated_at ? (
                                <div className="lbr-upd">
                                  <FaClock
                                    size={10}
                                    style={{ flexShrink: 0 }}
                                  />
                                  {fmtDateTime(bill.updated_at)}
                                </div>
                              ) : (
                                <span style={{ color: V.t2, fontSize: 11 }}>
                                  —
                                </span>
                              )}
                            </td>
                            <td>
                              <div className="lbr-action-btns">
                                {/* ── REPORT (Print) ── */}
                                <button
                                  className="lbr-action-btn"
                                  style={{
                                    background: V.accentDim,
                                    color: V.accent,
                                  }}
                                  onClick={() => handlePrint(bill.id)}
                                  title="Print Report"
                                >
                                  <FaPrint size={10} />
                                  Report
                                </button>

                                {/* ── WhatsApp ── */}
                                <button
                                  className="lbr-action-btn-icon"
                                  style={{
                                    background: isLight
                                      ? "rgba(22,163,74,0.1)"
                                      : "rgba(37,211,102,0.12)",
                                    color: isLight ? "#16a34a" : "#25d366",
                                  }}
                                  onClick={() => handleWhatsAppShare(bill)}
                                  disabled={!!sharingId}
                                  title="Share via WhatsApp"
                                >
                                  {sharingId === bill.id ? (
                                    <FaSpinner size={11} className="lbr-spin" />
                                  ) : (
                                    <FaWhatsapp size={13} />
                                  )}
                                </button>

                                {/* ── BILL EDIT ── */}
                                <div className="lbr-btn-wrap">
                                  <button
                                    className="lbr-action-btn"
                                    style={{
                                      background: hasResults
                                        ? V.bg3
                                        : V.amberDim,
                                      color: hasResults ? V.t2 : V.amber,
                                    }}
                                    onClick={() =>
                                      !hasResults && handleBillEdit(bill.id)
                                    }
                                    disabled={hasResults}
                                    title={
                                      hasResults
                                        ? "Results already entered — bill locked"
                                        : "Edit Bill (tests & patient info)"
                                    }
                                  >
                                    <FaFileInvoice size={10} />
                                    Bill
                                  </button>
                                  {hasResults && (
                                    <span className="lbr-tooltip">
                                      Locked — results entered
                                    </span>
                                  )}
                                </div>

                                {/* ── RESULT EDIT ── */}
                                <button
                                  className="lbr-action-btn"
                                  style={{
                                    background: V.purpleDim,
                                    color: V.purple,
                                  }}
                                  onClick={() => handleResultEdit(bill.id)}
                                  title="Edit Result Report"
                                >
                                  <FaVial size={10} />
                                  Result
                                </button>

                                {/* ── INVOICE ── */}
                                <button
                                  className="lbr-action-btn"
                                  style={{
                                    background: isLight
                                      ? "rgba(139,92,246,0.1)"
                                      : "rgba(167,139,250,0.1)",
                                    color: isLight ? "#8b5cf6" : "#a78bfa",
                                  }}
                                  onClick={() =>
                                    navigate(
                                      `/lab-bill-invoice/${bill.trans_id}`,
                                    )
                                  }
                                  title="View Bill Invoice"
                                >
                                  <FaFileInvoice size={10} />
                                  Invoice
                                </button>

                                {/* ── DELETE ── */}
                                <button
                                  className="lbr-action-btn-icon"
                                  style={{ background: V.redDim, color: V.red }}
                                  onClick={() => handleDelete(bill.id)}
                                  title="Delete"
                                >
                                  <FaTrash size={11} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="lbr-pager">
                  <div className="lbr-pager-top">
                    <div className="lbr-pager-info">
                      Showing <b>{startIdx + 1}</b>–
                      <b>
                        {Math.min(startIdx + pageSize, filteredBills.length)}
                      </b>{" "}
                      of <b>{filteredBills.length}</b> bills
                      {searchTerm && (
                        <span style={{ color: V.accent, marginLeft: 6 }}>
                          · filtered
                        </span>
                      )}
                    </div>
                    <div className="lbr-page-size-row">
                      <span className="lbr-page-size-label">
                        Rows per page:
                      </span>
                      <select
                        className="lbr-page-size-sel"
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
                  <div className="lbr-pager-btns">
                    <button
                      className="lbr-pg-btn"
                      onClick={() => goTo(1)}
                      disabled={currentPage === 1}
                      title="First page"
                    >
                      «
                    </button>
                    <button
                      className="lbr-pg-btn"
                      onClick={() => goTo(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <FaChevronLeft size={10} /> Prev
                    </button>
                    {pageNumbers.map((page) => (
                      <button
                        key={page}
                        className={`lbr-pg-num${currentPage === page ? " active" : ""}`}
                        onClick={() => goTo(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      className="lbr-pg-btn"
                      onClick={() => goTo(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next <FaChevronRight size={10} />
                    </button>
                    <button
                      className="lbr-pg-btn"
                      onClick={() => goTo(totalPages)}
                      disabled={currentPage === totalPages}
                      title="Last page"
                    >
                      »
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="lbr-empty">
                <div className="lbr-empty-ico">
                  <FaFlask size={20} />
                </div>
                <div className="lbr-empty-title">
                  {searchTerm
                    ? `No results for "${searchTerm}"`
                    : "No bills found"}
                </div>
                <div className="lbr-empty-sub">
                  {searchTerm
                    ? "Try a different search term"
                    : dateFrom || dateTo
                      ? "No bills for this date range"
                      : "Create your first lab bill"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
