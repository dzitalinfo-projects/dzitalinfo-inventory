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
} from "react-icons/fa";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE } from "../config";

const API = API_BASE;
const ITEMS_PER_PAGE = 10;

function Highlight({ text, term }) {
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
          color: "#93c5fd",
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
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [];
  if (current <= 4) pages.push(1, 2, 3, 4, 5, "...", total);
  else if (current >= total - 3)
    pages.push(1, "...", total - 4, total - 3, total - 2, total - 1, total);
  else pages.push(1, "...", current - 1, current, current + 1, "...", total);
  return pages;
}

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};
const fmtDateTime = (d) => {
  if (!d) return null;
  return new Date(d).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};
const fmtTime = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};

// ════════════════════════════════════════════════════════════════
// 🎯 CLEAN PHONE NUMBER EXTRACTOR
// ════════════════════════════════════════════════════════════════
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

// ── Export PDF (list view) ───────────────────────────────────────────────────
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
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [sharingId, setSharingId] = useState(null);
  const [company, setCompany] = useState(null);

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
  }, [bills, searchTerm, dateFrom, dateTo]);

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
    if (dateFrom)
      f = f.filter((b) => new Date(b.collection_date) >= new Date(dateFrom));
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      f = f.filter((b) => new Date(b.collection_date) <= to);
    }
    setFilteredBills(f);
  };

  const handlePrint = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`);
      const billData = await res.json();
      navigate("/invoice", { state: { billData, autoPrint: true } });
    } catch (e) {
      alert("Failed to load bill for printing");
    }
  };

  // ════════════════════════════════════════════════════════════
  // 🎯 WHATSAPP SHARE — invoice link → patient's chat
  // No PDF upload needed! Just send the invoice page link.
  // ════════════════════════════════════════════════════════════
  const handleWhatsAppShare = async (bill) => {
    if (sharingId) return;

    const cleanPhone = cleanPhoneNumber(bill.mobile);
    if (!cleanPhone) {
      alert(
        `❌ Invalid phone number: ${bill.mobile}\n\nPlease check the mobile number.`,
      );
      return;
    }
    if (!bill.trans_id) {
      alert("❌ No Trans ID found for this bill!");
      return;
    }

    setSharingId(bill.id);

    try {
      // ✅ Build the invoice link using current PC's IP + port
      // window.location.hostname auto-detects: 192.168.x.x or localhost
      const localIP = window.location.hostname;
      const port = window.location.port ? `:${window.location.port}` : "";
      const basePath = window.location.pathname
        .split("/")
        .slice(0, 2)
        .join("/");
      const reportUrl = `http://${localIP}${port}${basePath}/invoice/${bill.trans_id}`;

      // ✅ WhatsApp message with clickable link
      const labName = company?.company_name || "Diagnostic Laboratory";
      const msg =
        `🏥 *${labName}*\n\n` +
        `📋 *Your Lab Report is Ready!*\n\n` +
        `👤 Patient  : *${bill.patient_name}*\n` +
        `🔖 Reg No   : ${bill.reg_no || "—"}\n` +
        `🏷️ Trans ID  : ${bill.trans_id}\n` +
        `📅 Date     : ${fmtDate(bill.collection_date)}\n\n` +
        `🔗 *Tap to open your Report:*\n\n` +
        `${reportUrl}\n\n` +
        `⚠️ _For reference only. Please consult your doctor._`;

      // ✅ Open WhatsApp directly to patient's number
      window.open(
        `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`,
        "_blank",
      );
    } catch (e) {
      console.error(e);
      alert("❌ Error: " + e.message);
    } finally {
      setSharingId(null);
    }
  };

  const deleteBill = async (billId) => {
    if (!window.confirm("Are you sure you want to delete this bill?")) return;
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) fetchBills();
      else alert("Error: " + (data.error || "Could not delete bill"));
    } catch (e) {
      alert("Server error");
    }
  };

  const handleEdit = async (billId) => {
    try {
      const res = await fetch(`${API}/lab_bill.php?id=${billId}`);
      const billData = await res.json();
      navigate("/lab-bill", { state: { editData: billData } });
    } catch (e) {
      alert("Failed to load bill data");
    }
  };

  const totalPages = Math.ceil(filteredBills.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentBills = filteredBills.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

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
    const rows = filteredBills.map((b) => [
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
    const rows = filteredBills.map((b) => [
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
    buildExportPDF(filteredBills).save(
      `lab_bills_${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  const V = {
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
    t0: "#f0f4ff",
    t1: "#9aaac5",
    t2: "#4e607c",
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Outfit:wght@400;500;600&display=swap');
        .lbr-root{font-family:'Outfit',sans-serif;background:${V.bg0};color:${V.t0};min-height:100vh;}
        .lbr-root *{box-sizing:border-box;}
        .lbr-root ::-webkit-scrollbar{width:4px;height:4px;}
        .lbr-root ::-webkit-scrollbar-thumb{background:${V.bg3};border-radius:4px;}
        .lbr-wrap{max-width:1300px;margin:0 auto;padding:24px 20px 48px;}
        .lbr-header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px;gap:12px;flex-wrap:wrap;}
        .lbr-brand{display:flex;align-items:center;gap:12px;}
        .lbr-brand-icon{width:38px;height:38px;border-radius:10px;background:linear-gradient(135deg,#14356b,#0a1f40);border:1px solid rgba(59,158,255,0.28);display:flex;align-items:center;justify-content:center;color:${V.accent};flex-shrink:0;}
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
        .lbr-export-row{display:flex;gap:8px;flex-wrap:wrap;}
        .lbr-exp-btn{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:none;font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .15s;}
        .lbr-exp-btn:disabled{opacity:.4;cursor:not-allowed;}
        .lbr-table-card{background:${V.bg1};border:1px solid ${V.border};border-radius:14px;overflow:hidden;}
        .lbr-tbl-wrap{overflow-x:auto;}
        .lbr-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:600px;}
        .lbr-tbl th{text-align:left;font-size:10px;font-weight:700;color:${V.t2};padding:11px 14px;border-bottom:1px solid ${V.border};background:${V.bg2};text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;}
        .lbr-tbl td{padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.04);vertical-align:middle;}
        .lbr-tbl tr:last-child td{border-bottom:none;}
        .lbr-tbl tr:hover td{background:rgba(255,255,255,0.015);}
        .lbr-reg-tag{display:inline-flex;align-items:center;font-size:10px;font-weight:700;background:${V.accentDim};color:${V.accent};border:1px solid rgba(59,158,255,0.18);border-radius:5px;padding:2px 8px;}
        .lbr-trans{display:flex;align-items:center;gap:5px;font-size:11px;color:${V.amber};font-family:monospace;font-weight:700;}
        .lbr-tests-pill{display:inline-flex;align-items:center;background:${V.bg3};color:${V.t1};border:1px solid ${V.border};border-radius:20px;padding:2px 9px;font-size:11px;font-weight:700;}
        .lbr-price{font-weight:700;color:${V.green};}
        .lbr-upd{display:flex;align-items:center;gap:5px;font-size:11px;color:#a78bfa;font-weight:500;}
        .lbr-action-btns{display:flex;gap:5px;justify-content:center;}
        .lbr-action-btn{width:30px;height:30px;border-radius:7px;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .14s;}
        .lbr-action-btn:disabled{opacity:.45;cursor:not-allowed;}
        .lbr-pager{padding:14px 18px;border-top:1px solid ${V.border};background:${V.bg2};display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;}
        .lbr-pager-info{font-size:12px;color:${V.t2};}
        .lbr-pager-btns{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
        .lbr-pg-btn{padding:6px 12px;border-radius:7px;border:none;background:${V.bg3};color:${V.t1};font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .14s;display:flex;align-items:center;gap:5px;}
        .lbr-pg-btn:hover:not(:disabled){background:#1a2a40;color:${V.t0};}
        .lbr-pg-btn:disabled{opacity:.35;cursor:not-allowed;}
        .lbr-pg-num{width:30px;height:30px;border-radius:7px;border:none;background:${V.bg3};color:${V.t1};font-size:12px;font-weight:600;cursor:pointer;font-family:'Outfit',sans-serif;transition:all .14s;display:flex;align-items:center;justify-content:center;}
        .lbr-pg-num:hover{background:#1a2a40;color:${V.t0};}
        .lbr-pg-num.active{background:${V.accent};color:#fff;}
        .lbr-pg-dots{color:${V.t2};font-size:12px;padding:0 3px;}
        .lbr-empty{padding:48px 20px;text-align:center;}
        .lbr-empty-ico{width:52px;height:52px;border-radius:14px;background:${V.bg2};border:1px solid ${V.border};display:flex;align-items:center;justify-content:center;color:${V.t2};margin:0 auto 12px;}
        .lbr-empty-title{font-size:16px;font-weight:600;color:${V.t1};margin-bottom:6px;}
        .lbr-empty-sub{font-size:13px;color:${V.t2};}
        .lbr-spin{animation:lbr-spin .8s linear infinite;}
        @keyframes lbr-spin{to{transform:rotate(360deg)}}
        @media(max-width:900px){.hide-md{display:none !important;}}
        @media(max-width:640px){.hide-sm{display:none !important;}.lbr-tbl{min-width:400px;}.lbr-date-inp{width:130px;}}
      `}</style>

      {/* ── Sharing overlay ── */}
      {sharingId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(5,8,15,0.88)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            gap: 14,
          }}
        >
          <FaSpinner size={36} color="#3b9eff" className="lbr-spin" />
          <div
            style={{
              color: "#f0f4ff",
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
              color: "#4e607c",
              fontSize: 12,
              fontFamily: "Outfit,sans-serif",
            }}
          >
            Building report link...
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
                {searchTerm && (
                  <button
                    className="lbr-srch-clear"
                    onClick={() => setSearchTerm("")}
                  >
                    <FaTimes size={11} />
                  </button>
                )}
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
              {(dateFrom || dateTo) && (
                <button
                  className="lbr-clear-btn"
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                  }}
                >
                  <FaFilter size={9} style={{ marginRight: 5 }} /> Clear
                </button>
              )}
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
                style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
                onClick={exportToCSV}
                disabled={!filteredBills.length}
              >
                <FaFileCsv size={12} /> CSV
              </button>
              <button
                className="lbr-exp-btn"
                style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
                onClick={exportToExcel}
                disabled={!filteredBills.length}
              >
                <FaFileExcel size={12} /> Excel
              </button>
              <button
                className="lbr-exp-btn"
                style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
                onClick={exportToPDF}
                disabled={!filteredBills.length}
              >
                <FaFilePdf size={12} /> PDF
              </button>
            </div>
          </div>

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
                        <th style={{ width: 40 }}>#</th>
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
                        <th style={{ textAlign: "center" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentBills.map((bill, idx) => (
                        <tr key={bill.id}>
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
                              <Highlight text={bill.reg_no} term={searchTerm} />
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
                            <Highlight text={bill.mobile} term={searchTerm} />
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
                            {fmtDate(bill.collection_date)}
                          </td>
                          <td className="hide-md">
                            {bill.updated_at ? (
                              <div className="lbr-upd">
                                <FaClock size={10} style={{ flexShrink: 0 }} />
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
                              {/* Print */}
                              <button
                                className="lbr-action-btn"
                                style={{
                                  background: "rgba(59,158,255,0.12)",
                                  color: V.accent,
                                }}
                                onClick={() => handlePrint(bill.id)}
                                title="Print Invoice"
                              >
                                <FaPrint size={11} />
                              </button>
                              {/* WhatsApp */}
                              <button
                                className="lbr-action-btn"
                                style={{
                                  background: "rgba(37,211,102,0.12)",
                                  color: "#25d366",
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
                              {/* Edit */}
                              <button
                                className="lbr-action-btn"
                                style={{
                                  background: V.amberDim,
                                  color: V.amber,
                                }}
                                onClick={() => handleEdit(bill.id)}
                                title="Edit"
                              >
                                <FaPencilAlt size={11} />
                              </button>
                              {/* Delete */}
                              <button
                                className="lbr-action-btn"
                                style={{ background: V.redDim, color: V.red }}
                                onClick={() => deleteBill(bill.id)}
                                title="Delete"
                              >
                                <FaTrash size={11} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="lbr-pager">
                  <div className="lbr-pager-info">
                    Showing {startIdx + 1}–
                    {Math.min(startIdx + ITEMS_PER_PAGE, filteredBills.length)}{" "}
                    of {filteredBills.length} bills
                    {searchTerm && (
                      <span style={{ color: V.accent, marginLeft: 6 }}>
                        · filtered
                      </span>
                    )}
                  </div>
                  <div className="lbr-pager-btns">
                    <button
                      className="lbr-pg-btn"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <FaChevronLeft size={10} /> Prev
                    </button>
                    {pageNumbers.map((page, i) =>
                      page === "..." ? (
                        <span key={`d${i}`} className="lbr-pg-dots">
                          …
                        </span>
                      ) : (
                        <button
                          key={page}
                          className={`lbr-pg-num${currentPage === page ? " active" : ""}`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                      ),
                    )}
                    <button
                      className="lbr-pg-btn"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next <FaChevronRight size={10} />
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
