import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  FiSearch,
  FiBookOpen,
  FiAlertCircle,
  FiCheckCircle,
  FiCalendar,
  FiUser,
  FiPrinter, 
} from "react-icons/fi";
import { FaFileCsv, FaFileExcel, FaFilePdf, FaWhatsapp } from "react-icons/fa";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useTheme } from "../context/ThemeContext";
import { sendWhatsApp } from "../utils/whatsapp";

const TAB_COLOR = "#10b981";

function fmtNum(n) {
  return parseFloat(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  });
}

// Convert any image (png, jpg, webp, gif) to a PNG data URL so jsPDF can always draw it
function toPngDataUrl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 300;
      canvas.height = img.naturalHeight || 300;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve("");
    img.src = src;
  });
}
// ─── ALERT MODAL ──────────────────────────────────────────────────────────────
function AlertModal({ isOpen, type, title, message, onClose, theme }) {
  const isLight = theme === "light";
  if (!isOpen) return null;
  const isError = type === "error";
  const isSuccess = type === "success";
  const bgColor = isError ? "#fee2e2" : isSuccess ? "#dcfce7" : "#fef3c7";
  const borderColor = isError ? "#fecaca" : isSuccess ? "#bbf7d0" : "#fcd34d";
  const textColor = isError ? "#dc2626" : isSuccess ? "#16a34a" : "#d97706";
  const IconComponent = isError ? FiAlertCircle : FiCheckCircle;
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div
        className={`${isLight ? "bg-white" : "bg-[#1a1f26]"} rounded-2xl shadow-2xl border-2 w-full max-w-sm p-6`}
        style={{ borderColor }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 rounded-full" style={{ background: bgColor }}>
            <IconComponent size={24} style={{ color: textColor }} />
          </div>
          <h2
            className="text-lg font-bold"
            style={{ color: isLight ? "#1e293b" : "#f1f5f9" }}
          >
            {title}
          </h2>
        </div>
        <p
          className="mb-6 text-sm leading-relaxed"
          style={{ color: isLight ? "#475569" : "#cbd5e1" }}
        >
          {message}
        </p>
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition"
            style={{ background: textColor }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function AccountLedger() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [showAccList, setShowAccList] = useState(false);
  const [fromDate, setFromDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [toDate, setToDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [ledgerData, setLedgerData] = useState([]);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [openingLabel, setOpeningLabel] = useState("");
  const [openingCredit, setOpeningCredit] = useState(0);
  const [openingDebit, setOpeningDebit] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);
  const [totalDebit, setTotalDebit] = useState(0);
  const [netClosing, setNetClosing] = useState(0);
  const [loading, setLoading] = useState(false);
  const [companyInfo, setCompanyInfo] = useState({ name: "", mobile: "" });
  const [waSending, setWaSending] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    type: "error",
    title: "",
    message: "",
  });

  const showAlert = ({ type, title, message }) =>
    setAlertModal({ isOpen: true, type, title, message });
  const closeAlert = () =>
    setAlertModal((prev) => ({ ...prev, isOpen: false }));

  // ── Theme tokens ───────────────────────────────────────────────
  const p = {
    pageBg: isLight
      ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
      : "linear-gradient(to bottom, #0b1116, #0f1419, #0b1116)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight ? "#ffffff" : "#0f1419",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #1e2d3d",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-700" : "text-slate-300",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#111820]",
    tableRowHover: isLight ? "hover:bg-emerald-50" : "hover:bg-[#161b22]",
    borderDivider: isLight ? "border-slate-200" : "border-slate-800",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
      : "bg-[#0a0f14] border-slate-700 text-white placeholder-slate-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    textPrimary: isLight ? "text-slate-900" : "text-white",
    textSecondary: isLight ? "text-slate-600" : "text-slate-300",
    filterBar: isLight
      ? "bg-white border-slate-200"
      : "bg-[#0f1419] border-slate-800",
    paginationBg: isLight ? "rgba(248,250,252,0.8)" : "rgba(13,18,24,0.8)",
    openingRow: isLight ? "bg-amber-50" : "bg-amber-900/10",
    totalRow: isLight ? "bg-slate-100" : "bg-[#0d1218]",
  };

  useEffect(() => {
    fetchAccounts();
    fetchCompany();
  }, []);

  const fetchAccounts = async () => {
    try {
      const res = await axios.get(`${API_BASE}/accounts.php?action=get`);
      if (res.data.status === "success") setAccounts(res.data.data || []);
    } catch (err) {
      console.error("Error fetching accounts:", err.message);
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
          address: [c.adress, c.city, c.state].filter(Boolean).join(", "),
          itemMode: String(c.purchase_item_mode ?? "1"),
        });

if (String(c.show_qr) === "1") {
  try {
    const q = await axios.get(`${API_BASE}/company.php?action=qr_data`);
    if (q.data.status === "success" && q.data.data) {
      const png = await toPngDataUrl(q.data.data);
      if (png) setCompanyInfo((prev) => ({ ...prev, qr: png }));
    } else {
      console.warn("QR not loaded:", q.data.debug);
    }
      } catch (e) {
        console.error("QR load failed:", e.message);
      }
    }
          }
        } catch (err) {
          console.error("Error fetching company:", err.message);
        }
      };

  const fetchLedger = async () => {
    if (!fromDate || !toDate) {
      showAlert({
        type: "error",
        title: "Missing Dates",
        message: "Please select both From and To dates.",
      });
      return;
    }
    try {
      setLoading(true);
      setFetched(false);

      const url =
        `${API_BASE}/payments_receipts.php` +
        `?key=pharmacy_key&pswd=phar@123&transac=get_accountledger` +
        `&from=${fromDate}&to=${toDate}` +
        (selectedAccount ? `&account_id=${selectedAccount}` : "");

      const res = await axios.get(url);

      if (res.data.status === "success") {
        const d = res.data;
        setLedgerData(d.data || []);
        setOpeningBalance(parseFloat(d.opening_balance || 0));
        setOpeningLabel(d.opening_label || "");
        setOpeningCredit(parseFloat(d.opening_credit || 0));
        setOpeningDebit(parseFloat(d.opening_debit || 0));
        setTotalCredit(parseFloat(d.total_credit || 0));
        setTotalDebit(parseFloat(d.total_debit || 0));
        setNetClosing(parseFloat(d.net_closing || 0));
        setFetched(true);
      } else {
        showAlert({
          type: "error",
          title: "Fetch Failed",
          message: res.data.message || "Failed to fetch ledger.",
        });
        setLedgerData([]);
      }
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error",
        message: "Error fetching ledger: " + err.message,
      });
      setLedgerData([]);
    } finally {
      setLoading(false);
    }
  };

  const selectedAccountName =
    accounts.find((a) => String(a.id) === String(selectedAccount))
      ?.account_name || "All Accounts";

    const handleWhatsApp = async () => {
    if (!selectedAccount) {
      showAlert({
        type: "error",
        title: "Select Account",
        message: "Please select a specific account to send the ledger on WhatsApp.",
      });
      return;
    }
    const acc = accounts.find((a) => String(a.id) === String(selectedAccount));
    setWaSending(true);
    const r = await sendWhatsApp({
      action: "send_ledger",
      mobile: acc?.mobile_number,
      name: acc?.account_name,
      transactionNumber: selectedAccount,
      balancePay: Math.abs(netClosing).toFixed(2),
      companyName: companyInfo.name,
      companyMobile: companyInfo.mobile,
    });
    setWaSending(false);
    showAlert({
      type: r.ok ? "success" : "error",
      title: r.ok ? "Sent" : "Failed",
      message: r.message,
    });
  };

  // Payment mode totals, from cash_amount / online_amount sent by the server
  const modeTotals = useMemo(() => {
    const totals = {};
    ledgerData.forEach((row) => {
      if (Number(row.master_data_id) !== 4) return;
      const cash = parseFloat(row.cash_amount) || 0;
      const online = parseFloat(row.online_amount) || 0;
      if (cash > 0) totals["CASH"] = (totals["CASH"] || 0) + cash;
      if (online > 0) {
        const mode = (row.payment_mode || "ONLINE").trim().toUpperCase();
        totals[mode] = (totals[mode] || 0) + online;
      }
    });
    return Object.entries(totals);
  }, [ledgerData]);


  const balanceColor = (val) => {
    const n = parseFloat(val || 0);
    if (n > 0) return "#10b981";
    if (n < 0) return "#ef4444";
    return isLight ? "#64748b" : "#94a3b8";
  };

  // ── Exports ────────────────────────────────────────────────────
  const buildRows = () => [
    ["S.No", "Date", "Narration", "Invoice No", "Credit", "Debit", "Closing"],
    [
      "",
      "",
      openingLabel || "Opening Balance",
      "",
      parseFloat(openingCredit).toFixed(2),
      parseFloat(openingDebit).toFixed(2),
      parseFloat(openingBalance).toFixed(2),
    ],
    ...ledgerData.map((row, i) => [
      i + 1,
      row.invoice_date || "-",
      row.narration || "-",
      row.invoice_no || "-",
      parseFloat(row.credit || 0).toFixed(2),
      parseFloat(row.debit || 0).toFixed(2),
      parseFloat(row.closing || 0).toFixed(2),
    ]),
    [
      "",
      "",
      "Net Balance",
      "",
      parseFloat(totalCredit).toFixed(2),
      parseFloat(totalDebit).toFixed(2),
      parseFloat(netClosing).toFixed(2),
    ],
  ];

  const exportCSV = () => {
    if (!fetched) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Fetch data first.",
      });
      return;
    }
    const csv = buildRows()
      .map((r) => r.map((c) => `"${c}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `ledger_${fromDate}_to_${toDate}.csv`;
    a.click();
  };

  const exportExcel = () => {
    if (!fetched) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Fetch data first.",
      });
      return;
    }
    
    const data = [
      {
        "S.No": "",
        "Date": "",
        "Narration": openingLabel || "Opening Balance",
        "Invoice No": "",
        "Credit": parseFloat(openingCredit).toFixed(2),
        "Debit": parseFloat(openingDebit).toFixed(2),
        "Closing": parseFloat(openingBalance).toFixed(2)
      },
      ...ledgerData.map((row, i) => ({
        "S.No": i + 1,
        "Date": row.invoice_date || "-",
        "Narration": row.narration || "-",
        "Invoice No": row.invoice_no || "-",
        "Credit": parseFloat(row.credit || 0).toFixed(2),
        "Debit": parseFloat(row.debit || 0).toFixed(2),
        "Closing": parseFloat(row.closing || 0).toFixed(2)
      })),
      {
        "S.No": "",
        "Date": "",
        "Narration": "Net Balance",
        "Invoice No": "",
        "Credit": parseFloat(totalCredit).toFixed(2),
        "Debit": parseFloat(totalDebit).toFixed(2),
        "Closing": parseFloat(netClosing).toFixed(2)
      }
    ];

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ledger Data");
    XLSX.writeFile(wb, `ledger_${fromDate}_to_${toDate}.xlsx`);
  };

    // ── Tally-style ledger PDF: only when Item-wise Purchase is OFF and one account is selected ──
  const useTallyFormat = companyInfo.itemMode === "0";

  
  const tallyDate = (s) => {
    if (!s) return "";
    const [y, m, d] = String(s).substring(0, 10).split("-");
    const mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][parseInt(m, 10) - 1];
    if (!y || !mon) return String(s);
    return `${parseInt(d, 10)}-${mon}-${y.slice(2)}`;
  };


      const finishPdf = (doc, mode) => {
      if (mode !== "print") {
        doc.save(`ledger_${fromDate}_to_${toDate}.pdf`);
        return;
      }
      const url = doc.output("bloburl");
      const iframe = document.createElement("iframe");
      iframe.style.cssText =
        "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
      iframe.src = url;
      iframe.onload = () => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (e) {
          window.open(url, "_blank");
        }
      };
      document.body.appendChild(iframe);
      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(url);
      }, 120000);
    };


    const exportTallyPDF = (mode = "save") => {
    const doc = new jsPDF("p", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    const acc = accounts.find((a) => String(a.id) === String(selectedAccount));
    const partyName = (acc?.account_name || selectedAccountName).toUpperCase();
    const isAll = !selectedAccount;
    const period = `${tallyDate(fromDate)} to ${tallyDate(toDate)}`;
    const center = (t, yy) => doc.text(t, pw / 2, yy, { align: "center" });
    const amt = (v) => (v > 0 ? fmtNum(v) : "");
    const ROW_H = 6;
    const HEAD_H = 6;
    const BOTTOM = ph - 12;

    // ---- Page 1 header: company + party block ----
    let y = 12;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    center((companyInfo.name || "").toUpperCase(), y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    y += 5;
    if (companyInfo.address) {
      doc.splitTextToSize(companyInfo.address, pw - 50).forEach((l) => {
        center(l, y);
        y += 4.5;
      });
    }
    if (companyInfo.mobile) {
      center(`Cell No: ${companyInfo.mobile}`, y);
      y += 4.5;
    }
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    center(partyName, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    center("Ledger Account", y);
    y += 4.5;
    const partyAddr = [acc?.adress, acc?.city, acc?.state].filter(Boolean).join(", ");
    if (partyAddr) {
      doc.splitTextToSize(partyAddr, pw - 50).forEach((l) => {
        center(l, y);
        y += 4.5;
      });
    }
    if (acc?.mobile_number) {
      center(String(acc.mobile_number), y);
      y += 4.5;
    }
    center(period, y);
    y += 8;
    const tableY1 = y; // where the table starts on page 1
    const tableYN = 19; // where the table starts on the other pages

    // ---- Build all rows ----
    const typeMap = { 2: "Purchase", 3: "Sale", 5: "Credit Note", 6: "Debit Note" };
    const counterMap = { 2: "PURCHASE", 3: "SALES", 5: "SALES", 6: "PURCHASE" };
    const rows = [];

    const ob = parseFloat(openingBalance) || 0;
    if (ob !== 0) {
      rows.push({
        date: "",
        side: ob < 0 ? "To" : "By",
        name: "Opening Balance",
        vtype: "",
        vno: "",
        dr: ob < 0 ? -ob : 0,
        cr: ob > 0 ? ob : 0,
      });
    }

    ledgerData.forEach((row) => {
      const id = Number(row.master_data_id);
      const debit = parseFloat(row.debit) || 0;
      const credit = parseFloat(row.credit) || 0;
      const date = tallyDate(row.invoice_date);
      const vno = row.invoice_no || "";
      const party = String(row.customer_name || "WALK-IN CUSTOMER").toUpperCase().slice(0, 30);

      if (id === 4 && !isAll) {
        const vtype = credit > 0 ? "Receipt" : "Payment";
        const side = credit > 0 ? "By" : "To";
        const cash = parseFloat(row.cash_amount) || 0;
        const online = parseFloat(row.online_amount) || 0;
        const parts = [];
        if (cash > 0) parts.push(["CASH", cash]);
        if (online > 0)
          parts.push([(row.payment_mode || "ONLINE").trim().toUpperCase(), online]);
        if (!parts.length) parts.push(["CASH", credit || debit]);
        parts.forEach(([nm, a]) =>
          rows.push({
            date,
            side,
            name: nm,
            vtype,
            vno,
            dr: debit > 0 ? a : 0,
            cr: credit > 0 ? a : 0,
          }),
        );
      } else {
        rows.push({
          date,
          side: debit > 0 ? "To" : "By",
          name: isAll ? party : counterMap[id] || "",
          vtype: typeMap[id] || (id === 4 ? (credit > 0 ? "Receipt" : "Payment") : ""),
          vno,
          dr: debit,
          cr: credit,
        });
      }
    });

    // ---- Closing balance + totals ----
    const D = rows.reduce((s, r) => s + r.dr, 0);
    const C = rows.reduce((s, r) => s + r.cr, 0);
    const diff = Math.round((D - C) * 100) / 100;
    const grand = Math.max(D, C);
    const allRows = [...rows];
    if (diff > 0)
      allRows.push({ final: "closing", side: "By", name: "Closing Balance", dr: 0, cr: diff });
    else if (diff < 0)
      allRows.push({ final: "closing", side: "To", name: "Closing Balance", dr: -diff, cr: 0 });
    allRows.push({ final: "total", dr: grand, cr: grand });

    // ---- Page by page (Carried Over / Brought Forward) ----
    const cap1 = Math.floor((BOTTOM - tableY1 - HEAD_H) / ROW_H) - 1;
    const capN = Math.floor((BOTTOM - tableYN - HEAD_H) / ROW_H) - 2;
    let i = 0;
    let pageNo = 1;
    let cumD = 0;
    let cumC = 0;

    while (i < allRows.length) {
      const chunk = allRows.slice(i, i + (pageNo === 1 ? cap1 : capN));
      i += chunk.length;
      const isLast = i >= allRows.length;

      if (pageNo > 1) {
        doc.addPage();
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text((companyInfo.name || "").toUpperCase(), 10, 12);
        doc.setFont("helvetica", "normal");
        doc.text(partyName, 10, 17);
        const w = doc.getTextWidth(partyName);
        doc.text(`   Ledger Account : ${period}`, 10 + w, 17);
        doc.text(`Page ${pageNo}`, pw - 10, 17, { align: "right" });
      } else {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text("Page 1", pw - 10, tableY1 - 1.5, { align: "right" });
      }

      const body = [];
      const meta = [];
      let lastDate = "";

      if (pageNo > 1) {
        body.push(["", "", "Brought Forward", "", "", amt(cumD), amt(cumC)]);
        meta.push("bf");
      }

      chunk.forEach((r) => {
        if (r.final === "total") {
          body.push(["", "", "", "", "", fmtNum(r.dr), fmtNum(r.cr)]);
          meta.push("total");
        } else if (r.final === "closing") {
          body.push(["", r.side, r.name, "", "", amt(r.dr), amt(r.cr)]);
          meta.push("closing");
        } else {
          const showDate = r.date && r.date !== lastDate ? r.date : "";
          if (r.date) lastDate = r.date;
          cumD += r.dr;
          cumC += r.cr;
          body.push([showDate, r.side, r.name, r.vtype, r.vno, amt(r.dr), amt(r.cr)]);
          meta.push("row");
        }
      });

      if (!isLast) {
        body.push(["", "", "Carried Over", "", "", amt(cumD), amt(cumC)]);
        meta.push("co");
      }

      autoTable(doc, {
        head: [
          [
            { content: "Date", colSpan: 2, styles: { halign: "center" } },
            { content: "Particulars", styles: { halign: "left" } },
            "Vch Type",
            "Vch No.",
            "Debit",
            "Credit",
          ],
        ],
        body,
        startY: pageNo === 1 ? tableY1 : tableYN,
        theme: "plain",
        styles: { fontSize: 8, cellPadding: 1.2, textColor: [0, 0, 0] },
        headStyles: {
          fontStyle: "bold",
          lineColor: [0, 0, 0],
          lineWidth: { top: 0.3, bottom: 0.3, left: 0, right: 0 },
        },
        columnStyles: {
          0: { cellWidth: 19, halign: "right" },
          1: { cellWidth: 8 },
          2: { cellWidth: 56, fontStyle: "bold" },
          3: { cellWidth: 28 },
          4: { cellWidth: 31 },
          5: { cellWidth: 24, halign: "right" },
          6: { cellWidth: 24, halign: "right" },
        },
        margin: { top: tableYN, left: 10, right: 10, bottom: 12 },
        didParseCell: (d) => {
          if (d.section === "head") {
            if (d.column.index >= 5) d.cell.styles.halign = "right";
            return;
          }
          const m = meta[d.row.index];
          if ((m === "bf" || m === "co") && d.column.index === 2) {
            d.cell.styles.fontStyle = "normal";
          }
          if (m === "co" && d.column.index >= 5) {
            d.cell.styles.lineColor = [0, 0, 0];
            d.cell.styles.lineWidth = { top: 0.3, bottom: 0, left: 0, right: 0 };
          }
          if (m === "total" && d.column.index >= 5) {
            d.cell.styles.fontStyle = "bold";
            d.cell.styles.lineColor = [0, 0, 0];
            d.cell.styles.lineWidth = { top: 0.3, bottom: 0.3, left: 0, right: 0 };
          }
        },
      });


      if (isLast && companyInfo.qr) {
        try {
          let qy = doc.lastAutoTable.finalY + 6;
          if (qy + 38 > ph - 10) {
            doc.addPage();
            qy = 20;
          }
          doc.rect(10, qy, 30, 30);
          doc.addImage(companyInfo.qr, "PNG", 11, qy + 1, 28, 28);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7);
          doc.text("Scan to pay", 25, qy + 34, { align: "center" });
        } catch (e) {
          console.error("QR draw failed:", e);
        }
      }

      pageNo += 1;
    }

    finishPdf(doc, mode);
  };

  const exportPDF = (mode = "save") => {
    if (!fetched) {
      showAlert({
        type: "error",
        title: "No Data",
        message: "Fetch data first.",
      });
      return;
    }

        if (useTallyFormat) {
      try {
    exportTallyPDF(mode);
      } catch (error) {
        console.error("Tally PDF failed:", error);
        showAlert({
          type: "error",
          title: "Export Error",
          message: "Failed to create the ledger PDF.",
        });
      }
      return;
    }

    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pw = doc.internal.pageSize.getWidth();
      
      doc.setFontSize(16);
      doc.text("Account Ledger Report", pw / 2, 15, { align: "center" });
      
      doc.setFontSize(10);
      doc.text(
        `Account: ${selectedAccountName.toUpperCase()}   |   Period: ${fromDate} To ${toDate}`,
        pw / 2,
        22,
        { align: "center" }
      );

      const pdfHead = ["S.No", "Date", "Narration", "Invoice No", "Credit", "Debit", "Closing"];
      
      const pdfBody = [
        [
          "",
          "",
          openingLabel || "Opening Balance",
          "",
          parseFloat(openingCredit) > 0 ? fmtNum(openingCredit) : "—",
          parseFloat(openingDebit) > 0 ? fmtNum(openingDebit) : "—",
          fmtNum(openingBalance)
        ],
        ...ledgerData.map((row, i) => [
          i + 1,
          row.invoice_date || "—",
          row.narration || "—",
          row.invoice_no || "—",
          parseFloat(row.credit || 0) > 0 ? fmtNum(row.credit) : "—",
          parseFloat(row.debit || 0) > 0 ? fmtNum(row.debit) : "—",
          fmtNum(row.closing)
        ]),
        [
          "",
          "",
          "Net Balance :",
          "",
          fmtNum(totalCredit),
          fmtNum(totalDebit),
          fmtNum(netClosing)
        ]
      ];

      autoTable(doc, {
        head: [pdfHead],
        body: pdfBody,
        startY: 28,
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 10, right: 10, bottom: 10, left: 10 },
        didParseCell: (cellData) => {
        if (cellData.section !== "body") return;

        if (cellData.row.index === 0) {
          cellData.cell.styles.fontStyle = "bold";
          cellData.cell.styles.fillColor = [254, 249, 195];
        }
        if (cellData.row.index === pdfBody.length - 1) {
          cellData.cell.styles.fontStyle = "bold";
          cellData.cell.styles.fillColor = [209, 250, 229];
        }
      }
      });

      // Company payment QR at the end of the report
      if (companyInfo.qr) {
        try {
          const phPage = doc.internal.pageSize.getHeight();
          let qy = doc.lastAutoTable.finalY + 6;
          if (qy + 38 > phPage - 10) {
            doc.addPage();
            qy = 20;
          }
          doc.rect(10, qy, 30, 30);
          doc.addImage(companyInfo.qr, "PNG", 11, qy + 1, 28, 28);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7);
          doc.text("Scan to pay", 25, qy + 34, { align: "center" });
        } catch (e) {
          console.error("QR draw failed:", e);
        }
      }

      finishPdf(doc, mode);
    } catch (error) {
      console.error("PDF generation crashed:", error);
      showAlert({
        type: "error",
        title: "Export Error",
        message: "Failed to construct native layout parameters into PDF framework binary streams."
      });
    }
  };

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          body { background: white !important; color: #000 !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <AlertModal
        isOpen={alertModal.isOpen}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        onClose={closeAlert}
        theme={theme}
      />

      {/* ── PAGE HEADER ── */}
      <div className="mb-5 no-print">
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2.5 rounded-lg"
            style={{ background: `${TAB_COLOR}22` }}
          >
            <FiBookOpen className="text-xl" style={{ color: TAB_COLOR }} />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${p.headerText}`}>
              Account Ledger
            </h1>
            <p className={`text-xs sm:text-sm ${p.headerSubText}`}>
              View account-wise transactions by date range
            </p>
          </div>
        </div>
      </div>

      {/* ── FILTER BAR ── */}
      <div
        className={`border rounded-lg p-3 mb-4 flex flex-wrap gap-3 items-end no-print ${p.filterBar}`}
      >
        {/* From Date */}
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label
            className={`text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 ${p.textMuted}`}
          >
            <FiCalendar size={10} style={{ color: TAB_COLOR }} /> From
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${p.inputBg}`}
            style={{
              colorScheme: isLight ? "light" : "dark",
              focusRingColor: TAB_COLOR,
            }}
          />
        </div>

        {/* To Date */}
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label
            className={`text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 ${p.textMuted}`}
          >
            <FiCalendar size={10} style={{ color: TAB_COLOR }} /> To
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${p.inputBg}`}
            style={{ colorScheme: isLight ? "light" : "dark" }}
          />
        </div>

        {/* Account Select */}
        <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
          <label
            className={`text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 ${p.textMuted}`}
          >
            <FiUser size={10} style={{ color: TAB_COLOR }} /> Account
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="All Accounts (type to search...)"
              value={accountSearch}
              onChange={(e) => {
                setAccountSearch(e.target.value);
                setShowAccList(true);
                if (e.target.value === "") setSelectedAccount("");
              }}
              onFocus={(e) => {
                e.target.select();
                setShowAccList(true);
              }}
              onBlur={() => setTimeout(() => setShowAccList(false), 150)}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${p.inputBg}`}
            />
            {showAccList && (
              <div
                className={`absolute z-50 w-full mt-1 rounded-lg shadow-lg max-h-56 overflow-y-auto border ${
                  isLight
                    ? "bg-white border-slate-200"
                    : "bg-[#0f1419] border-slate-700"
                }`}
              >
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSelectedAccount("");
                    setAccountSearch("");
                    setShowAccList(false);
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer font-semibold ${p.textSecondary} ${p.tableRowHover}`}
                >
                  All Accounts
                </div>
                {accounts
                  .filter((a) =>
                    (a.account_name || "")
                      .toLowerCase()
                      .includes(accountSearch.toLowerCase()),
                  )
                  .slice(0, 50)
                  .map((acc) => (
                    <div
                      key={acc.id}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedAccount(String(acc.id));
                        setAccountSearch(acc.account_name);
                        setShowAccList(false);
                      }}
                      className={`px-3 py-2 text-sm cursor-pointer ${p.textPrimary} ${p.tableRowHover}`}
                    >
                      {acc.account_name}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Fetch Button */}
        <button
          onClick={fetchLedger}
          disabled={loading}
          className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold text-white transition disabled:opacity-50"
          style={{ background: TAB_COLOR }}
        >
          <FiSearch size={14} />
          {loading ? "Loading…" : "Fetch Data"}
        </button>

        {/* Export buttons — only when data is fetched */}
        {fetched && (
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-green-500/30"
              style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
            >
              <FaFileCsv size={12} /> CSV
            </button>
            <button
              onClick={exportExcel}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-emerald-500/30"
              style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
            >
              <FaFileExcel size={12} /> Excel
            </button>
            <button
              onClick={() => exportPDF()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-red-500/30"
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            >
              <FaFilePdf size={12} /> PDF
            </button>

            <button
              onClick={() => exportPDF("print")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-sky-500/30"
              style={{ background: "rgba(14,165,233,0.1)", color: "#0ea5e9" }}
            >
              <FiPrinter size={12} /> Print
            </button>
                        
            <button
              onClick={handleWhatsApp}
              disabled={waSending}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-transparent text-xs font-semibold transition hover:border-green-500/30 disabled:opacity-50"
              style={{ background: "rgba(34,197,94,0.1)", color: "#16a34a" }}
            >
              <FaWhatsapp size={12} /> {waSending ? "Sending…" : "WhatsApp"}
            </button>
          </div>
        )}
      </div>

      {/* ── SUMMARY CARDS — shown after fetch ── */}
      {fetched && !loading && (
        <div className="grid grid-cols-3 gap-3 mb-4 no-print">
          {[
            { label: "Total Credit", value: totalCredit, color: "#10b981" },
            { label: "Total Debit", value: totalDebit, color: "#ef4444" },
            {
              label: "Net Closing",
              value: netClosing,
              color: balanceColor(netClosing),
            },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-xl px-4 py-3 border"
              style={{ background: p.cardBg, border: p.cardBorder }}
            >
              <p
                className={`text-[10px] uppercase font-semibold tracking-wider mb-1 ${p.textMuted}`}
              >
                {label}
              </p>
              <p className="text-lg font-bold" style={{ color }}>
                ₹{fmtNum(value)}
              </p>
            </div>
          ))}
        </div>
      )}


            {fetched && !loading && modeTotals.length > 0 && (
        <div className="mb-4 no-print">
          <p className={`text-[10px] uppercase font-semibold tracking-wider mb-2 ${p.textMuted}`}>
            Payments by Mode
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {modeTotals.map(([mode, amt]) => (
              <div
                key={mode}
                className="rounded-xl px-4 py-3 border"
                style={{ background: p.cardBg, border: p.cardBorder }}
              >
                <p className={`text-[10px] uppercase font-semibold tracking-wider mb-1 ${p.textMuted}`}>
                  {mode}
                </p>
                <p className="text-lg font-bold" style={{ color: TAB_COLOR }}>
                  ₹{fmtNum(amt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* ── LOADING ── */}
      {loading && (
        <div className="flex justify-center py-16 no-print">
          <div
            className="animate-spin rounded-full h-8 w-8 border-b-2"
            style={{ borderColor: TAB_COLOR }}
          />
        </div>
      )}

      {/* ── EMPTY STATE ── */}
      {!loading && !fetched && (
        <div
          className="rounded-xl flex flex-col items-center justify-center py-16 no-print"
          style={{ background: p.cardBg, border: p.cardBorder }}
        >
          <FiBookOpen size={32} style={{ color: TAB_COLOR, opacity: 0.4 }} />
          <p className={`mt-3 text-sm ${p.textMuted}`}>
            Select a date range and click Fetch Data
          </p>
        </div>
      )}

      {/* ── LEDGER TABLE ── */}
      {!loading && fetched && (
        <>
          {/* Print title */}
          <div
            className="hidden print:block text-center mb-3 text-sm font-semibold"
            style={{ color: "#059669" }}
          >
            ACCOUNT LEDGER — {selectedAccountName.toUpperCase()} | {fromDate} TO{" "}
            {toDate}
          </div>

          {/* Period label */}
          <div className={`mb-2 text-xs font-semibold no-print ${p.textMuted}`}>
            <span style={{ color: TAB_COLOR }}>{selectedAccountName}</span> ·{" "}
            {fromDate} to {toDate} · {ledgerData.length} transaction
            {ledgerData.length !== 1 ? "s" : ""}
          </div>

          <div
            className="rounded-xl overflow-hidden flex flex-col"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm" style={{ minWidth: 750 }}>
                {/* HEAD */}
                <thead
                  style={{ background: p.tableHeaderBg }}
                  className={`${p.tableHeaderText} uppercase text-xs font-semibold sticky top-0 z-10`}
                >
                  <tr>
                    {[
                      "S.No",
                      "Date",
                      "Narration",
                      "Invoice No",
                      "Credit",
                      "Debit",
                      "Closing",
                    ].map((h, i) => (
                      <th
                        key={h}
                        className={`py-3 px-3 border-b ${p.borderDivider} ${i >= 4 ? "text-right" : "text-left"} ${i === 0 ? "w-12" : ""}`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {/* Opening Balance Row */}
                  <tr className={`border-b ${p.borderDivider} ${p.openingRow}`}>
                    <td
                      className={`py-3 px-3 text-xs ${p.textMuted}`}
                      colSpan={2}
                    ></td>
                    <td
                      className={`py-3 px-3 text-xs font-semibold`}
                      style={{ color: "#d97706" }}
                    >
                      {openingLabel || "Opening Balance"}
                    </td>
                    <td className={`py-3 px-3 text-xs ${p.textMuted}`}></td>
                    <td
                      className="py-3 px-3 text-xs text-right font-medium"
                      style={{ color: "#10b981" }}
                    >
                      {openingCredit > 0 ? fmtNum(openingCredit) : "—"}
                    </td>
                    <td
                      className="py-3 px-3 text-xs text-right font-medium"
                      style={{ color: "#ef4444" }}
                    >
                      {openingDebit > 0 ? fmtNum(openingDebit) : "—"}
                    </td>
                    <td
                      className="py-3 px-3 text-xs text-right font-bold"
                      style={{ color: balanceColor(openingBalance) }}
                    >
                      ₹{fmtNum(openingBalance)}
                    </td>
                  </tr>

                  {/* Transaction Rows */}
                  {ledgerData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className={`text-center py-12 text-sm ${p.textMuted}`}
                      >
                        No transactions in this date range
                      </td>
                    </tr>
                  ) : (
                    ledgerData.map((row, idx) => {
                      const credit = parseFloat(row.credit || 0);
                      const debit = parseFloat(row.debit || 0);
                      const closing = parseFloat(row.closing || 0);
                      const isEven = idx % 2 === 0;
                      return (
                        <tr
                          key={idx}
                          className={`border-b ${p.borderDivider} ${p.tableRowHover} transition-colors ${isEven ? p.tableRowEven : p.tableRowOdd}`}
                        >
                          <td className={`py-2.5 px-3 text-xs ${p.textMuted}`}>
                            {idx + 1}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-xs ${p.textSecondary} whitespace-nowrap`}
                          >
                            {row.invoice_date || "—"}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-xs font-medium ${p.textPrimary}`}
                          >
                            {row.narration || "—"}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-xs ${p.textSecondary}`}
                          >
                            {row.invoice_no || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-right font-medium">
                            {credit > 0 ? (
                              <span style={{ color: "#10b981" }}>
                                {fmtNum(credit)}
                              </span>
                            ) : (
                              <span className={p.textMuted}>—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-right font-medium">
                            {debit > 0 ? (
                              <span style={{ color: "#ef4444" }}>
                                {fmtNum(debit)}
                              </span>
                            ) : (
                              <span className={p.textMuted}>—</span>
                            )}
                          </td>
                          <td
                            className="py-2.5 px-3 text-xs text-right font-bold"
                            style={{ color: balanceColor(closing) }}
                          >
                            ₹{fmtNum(closing)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

                {/* TOTALS FOOTER */}
                <tfoot>
                  <tr
                    className={`border-t-2 ${p.borderDivider} font-bold text-xs ${p.totalRow}`}
                  >
                    <td
                      colSpan={4}
                      className={`py-3 px-3 text-right ${p.textMuted}`}
                    >
                      Net Balance :
                    </td>
                    <td
                      className="py-3 px-3 text-right"
                      style={{ color: "#10b981" }}
                    >
                      ₹{fmtNum(totalCredit)}
                    </td>
                    <td
                      className="py-3 px-3 text-right"
                      style={{ color: "#ef4444" }}
                    >
                      ₹{fmtNum(totalDebit)}
                    </td>
                    <td
                      className="py-3 px-3 text-right font-bold"
                      style={{ color: balanceColor(netClosing) }}
                    >
                      ₹{fmtNum(netClosing)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}