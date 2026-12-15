import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { FaPrint, FaArrowLeft } from "react-icons/fa";
import { API_BASE } from "../config";

const API = API_BASE;

function buildInvoiceData(billData) {
  return {
    patient: {
      name: billData.patient_name || "—",
      reg_no: billData.reg_no || "—",
      age: billData.age || "—",
      gender: billData.gender || "Male",
      mobile: billData.mobile || "—",
      referred_by: billData.referred_by || "SELF",
      collection_date: billData.collection_date || "—",
      trans_id: billData.trans_id || "—",
      updated_at: billData.updated_at || null,
      subtotal: parseFloat(billData.subtotal || 0),
      discount: parseFloat(billData.discount || 0),
      total: parseFloat(billData.total || 0),
    },
    tests: (billData.items || []).map((test) => ({
      id: test.test_id || test.id,
      test_id: test.test_id || test.id,
      name: test.test_name || test.name,
      category: test.category_name || "GENERAL",
      category_id: test.category_id,
      sub_category_id: test.sub_category_id,
      sub_category:
        test.sub_category_name ||
        test.subcategory_name ||
        test.panel_name ||
        test.sub_cat_name ||
        "GENERAL",
      method: test.method || "",
      result: test.result || "—",
      interpretation: test.interpretation || "",
      units: test.units || "—",
      refer_value_male: test.refer_value_male || "—",
      refer_value_female: test.refer_value_female || "—",
    })),
  };
}

/* ── Barcode ─────────────────────────────────────────────────── */
function BarcodeStatic({ value = "LAB-REPORT" }) {
  const pattern = [
    3, 1, 2, 1, 3, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1,
    3, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 2, 1,
  ];
  let x = 0;
  const bars = [];
  pattern.forEach((w, i) => {
    if (i % 2 === 0) bars.push({ x, w });
    x += w;
  });
  const totalW = x;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2,
      }}
    >
      <svg
        width="150"
        height="54"
        viewBox={`0 0 ${totalW} 40`}
        xmlns="http://www.w3.org/2000/svg"
      >
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={0} width={b.w} height={32} fill="#1a1a2e" />
        ))}
        <text
          x={totalW / 2}
          y={39}
          textAnchor="middle"
          fontSize="4.5"
          fontFamily="monospace"
          fill="#333"
        >
          {value}
        </text>
      </svg>
      <div
        style={{
          fontSize: 7.5,
          color: "#607d8b",
          fontFamily: "monospace",
          textAlign: "center",
          letterSpacing: 0.5,
        }}
      >
        {value}
      </div>
    </div>
  );
}

/* ── QR Code (static visual)
     To make it actually scannable, install qrcode.react and replace this with:
       import QRCode from "qrcode.react";
       <QRCode value={url} size={64} level="M" />
 ─────────────────────────────────────────────────────────────── */
function QRCodeStatic() {
  const cells = [
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    [1, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    [0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1],
    [1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1],
    [0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0],
    [1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    [1, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1],
  ];
  const cs = 3,
    size = 21;
  return (
    <svg
      width={size * cs}
      height={size * cs}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="100%" height="100%" fill="white" />
      {cells.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={c * cs}
              y={r * cs}
              width={cs}
              height={cs}
              fill="#000"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

/* ── Quality / Verified Stamp ────────────────────────────────── */
function VerifiedStamp() {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 70 70"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle
        cx="35"
        cy="35"
        r="32"
        fill="none"
        stroke="#2e7d32"
        strokeWidth="2"
        strokeDasharray="4 2"
      />
      <circle
        cx="35"
        cy="35"
        r="27"
        fill="#e8f5e9"
        stroke="#2e7d32"
        strokeWidth="1.5"
      />
      <polyline
        points="16,35 27,46 52,22"
        fill="none"
        stroke="#2e7d32"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path id="vsTopArc" d="M 10,35 A 25,25 0 0,1 60,35" fill="none" />
      <text
        fontSize="6.5"
        fontWeight="700"
        fontFamily="Arial"
        fill="#1b5e20"
        letterSpacing="1"
      >
        <textPath href="#vsTopArc" startOffset="3%">
          QUALITY CONTROL
        </textPath>
      </text>
      <path id="vsBotArc" d="M 60,38 A 25,25 0 0,1 10,38" fill="none" />
      <text
        fontSize="6.5"
        fontWeight="700"
        fontFamily="Arial"
        fill="#1b5e20"
        letterSpacing="1"
      >
        <textPath href="#vsBotArc" startOffset="15%">
          APPROVED
        </textPath>
      </text>
    </svg>
  );
}

/* ════════════════════════════════════════════════════════════════
   MAIN COMPONENT
 ════════════════════════════════════════════════════════════════ */
export default function LabInvoicePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { transId } = useParams(); // works for /invoice/:transId AND /lab-report/:transId

  const isPublicLink = !!transId;

  const [company, setCompany] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [loading, setLoading] = useState(true);

  // The public URL that the QR should encode — always uses /lab-report/ path
  const getInvoiceUrl = (tid) => `${window.location.origin}/lab-report/${tid}`;

  useEffect(() => {
    fetch(`${API}/company.php?action=list`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success" && d.data?.length > 0) setCompany(d.data[0]);
      })
      .catch(() => {});

    if (transId) {
      fetch(`${API}/lab_bill.php?trans_id=${transId}`)
        .then((r) => r.json())
        .then((bd) => {
          if (!bd?.patient_name) {
            setLoading(false);
            return;
          }
          setInvoiceData(buildInvoiceData(bd));
          setLoading(false);
        })
        .catch(() => setLoading(false));
      return;
    }

    const billData = location.state?.billData;
    if (billData && billData.trans_id) {
      fetch(`${API}/lab_bill.php?trans_id=${billData.trans_id}`)
        .then((r) => r.json())
        .then((fresh) => {
          setInvoiceData(
            buildInvoiceData(fresh?.patient_name ? fresh : billData),
          );
          setLoading(false);
        })
        .catch(() => {
          setInvoiceData(buildInvoiceData(billData));
          setLoading(false);
        });
      return;
    }
    if (billData) setInvoiceData(buildInvoiceData(billData));
    setLoading(false);
  }, [transId]);

  if (loading)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#eef0f4",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 14,
          fontFamily: "DM Sans,sans-serif",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            border: "3px solid #d1d5db",
            borderTop: "3px solid #1d4ed8",
            borderRadius: "50%",
            animation: "inv-spin .8s linear infinite",
          }}
        />
        <div style={{ color: "#374151", fontSize: 15, fontWeight: 600 }}>
          Loading Report...
        </div>
        <div style={{ color: "#9ca3af", fontSize: 12 }}>
          Trans ID: {transId}
        </div>
        <style>{`@keyframes inv-spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );

  if (!invoiceData)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#eef0f4",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 10,
          fontFamily: "DM Sans,sans-serif",
        }}
      >
        <div style={{ fontSize: 40 }}>❌</div>
        <div style={{ color: "#b91c1c", fontSize: 18, fontWeight: 700 }}>
          Report Not Found
        </div>
        <div style={{ color: "#6b7280", fontSize: 13 }}>
          Trans ID "{transId}" does not exist or has been removed.
        </div>
      </div>
    );

  const gender = invoiceData.patient.gender || "Male";
  const isFemale = gender.toLowerCase() === "female";

  const fmtDate = (d) => {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return d;
    }
  };
  const fmtDateTime = (d) => {
    if (!d) return null;
    try {
      return new Date(d).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return d;
    }
  };
  const fmtTime = (d) => {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const collectionDate = fmtDate(invoiceData.patient.collection_date);
  const collectionTime = fmtTime(invoiceData.patient.collection_date);
  const reportedDate = invoiceData.patient.updated_at
    ? fmtDate(invoiceData.patient.updated_at)
    : collectionDate;
  const reportedTime = invoiceData.patient.updated_at
    ? fmtTime(invoiceData.patient.updated_at)
    : collectionTime;

  const grouped = {};
  invoiceData.tests.forEach((test) => {
    const cat = test.category || "GENERAL";
    const subCatId = test.sub_category_id || "GENERAL";
    const subCatNm = test.sub_category || "GENERAL";
    if (!grouped[cat]) grouped[cat] = {};
    if (!grouped[cat][subCatId])
      grouped[cat][subCatId] = { name: subCatNm, tests: [] };
    grouped[cat][subCatId].tests.push(test);
  });

  const handlePrint = () => {
    const root = document.getElementById("inv-print-root");
    if (!root) {
      window.print();
      return;
    }
    const hidden = [];
    let node = root;
    while (node && node !== document.body) {
      const parent = node.parentElement;
      if (parent)
        Array.from(parent.children).forEach((child) => {
          if (child !== node) {
            child.classList.add("inv-hide-for-print");
            hidden.push(child);
          }
        });
      node = parent;
    }
    window.print();
    hidden.forEach((el) => el.classList.remove("inv-hide-for-print"));
  };

  const barcodeValue = `${invoiceData.patient.reg_no}-${invoiceData.patient.trans_id}`;
  const invoiceUrl = getInvoiceUrl(invoiceData.patient.trans_id);
  const showLogo = company?.show_logo === "1" || company?.show_logo === 1;
  const logoSrc =
    showLogo && company?.company_logo ? company.company_logo : null;

  return (
    <div className="inv-root" id="inv-print-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;600;700&family=DM+Sans:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        .inv-hide-for-print{display:none !important}
        .inv-root{font-family:'DM Sans',Arial,sans-serif;background:#eef0f4;min-height:100vh;padding:20px 16px 40px}
        .inv-topbar{display:flex;gap:10px;justify-content:center;margin-bottom:22px}
        .inv-btn{display:flex;align-items:center;gap:7px;padding:9px 18px;border-radius:7px;border:1px solid #d0d5dd;background:#fff;color:#374151;font-size:13px;font-weight:600;cursor:pointer;transition:all .18s;font-family:'DM Sans',sans-serif}
        .inv-btn:hover{background:#f3f4f6;border-color:#9ca3af}
        .inv-btn-primary{background:#1d4ed8;color:#fff;border-color:#1d4ed8}
        .inv-btn-primary:hover{background:#1558b0}
        .inv-page{width:100%;max-width:780px;margin:0 auto;background:#fff;box-shadow:0 2px 20px rgba(0,0,0,.12);padding:20px 28px 28px;color:#1a1a2e;font-size:11px;line-height:1.5}

        /* Header */
        .inv-header{display:flex;align-items:center;justify-content:space-between;border-bottom:3px double #1a3a7c;padding-bottom:10px;margin-bottom:10px;gap:12px}
        .inv-header-left{display:flex;align-items:center;min-width:80px}
        .inv-logo-img{width:72px;height:72px;object-fit:contain;border-radius:6px}
        .inv-logo-placeholder{width:72px;height:72px}
        .inv-header-center{flex:1;text-align:center}
        .inv-lab-name{font-family:'Source Serif 4',serif;font-size:22px;font-weight:700;color:#1a3a7c;letter-spacing:1px;text-transform:uppercase}
        .inv-lab-tagline{font-size:10px;color:#555;margin:2px 0 3px;font-style:italic}
        .inv-lab-contact{font-size:10px;color:#444}
        .inv-lab-contact span{margin:0 4px;color:#aaa}
        .inv-header-right{text-align:right;font-size:9.5px;color:#555;min-width:140px}
        .inv-header-right div{margin-bottom:2px}

        .inv-report-title{background:#1a3a7c;color:#fff;text-align:center;font-size:11px;font-weight:700;letter-spacing:2px;padding:5px;margin-bottom:10px;text-transform:uppercase}

        /* Patient table */
        .inv-patient-table{width:100%;border:1.5px solid #90a4ae;border-collapse:collapse;margin-bottom:12px;font-size:10.5px}
        .inv-patient-table td{padding:4px 9px;border:1px solid #cfd8dc;vertical-align:top}
        .inv-pt-label{font-weight:700;color:#37474f;white-space:nowrap;width:1%;background:#f5f7fa}
        .inv-pt-colon{color:#90a4ae;width:1%;padding-left:2px;padding-right:4px;background:#f5f7fa}
        .inv-pt-value{color:#1a1a2e;font-weight:500}
        .inv-pt-value.bold{font-weight:700;color:#0d1b3e}

        /* Tests */
        .inv-cat-band{background:#1a3a7c;color:#fff;font-size:11.5px;font-weight:700;padding:6px 12px;letter-spacing:1.5px;text-transform:uppercase;margin-top:12px}
        .inv-subcat-head{background:#e3f2fd;color:#0d47a1;font-size:10px;font-weight:700;padding:4px 12px;letter-spacing:.5px;text-transform:uppercase;border-left:3px solid #1565c0;border-bottom:1px solid #bbdefb}
        .inv-test-table{width:100%;border-collapse:collapse;font-size:10.5px;border:1.5px solid #90a4ae;border-top:none}
        .inv-test-table th{background:#e8eaf6;color:#1a237e;padding:5px 8px;text-align:left;font-weight:700;border:1px solid #c5cae9;border-bottom:2px solid #1a3a7c;font-size:10px;letter-spacing:.3px;text-transform:uppercase}
        .inv-test-table td{padding:5px 8px;border:1px solid #dde;vertical-align:middle;color:#263238}
        .inv-test-table tr:nth-child(even) td{background:#fafbff}
        .inv-test-name{font-weight:700;color:#1a237e;font-size:10.5px}
        .inv-test-method{font-size:9px;color:#78909c;font-style:italic;display:block;margin-top:1px}
        .inv-result{font-weight:700;color:#b45309;font-size:11px}
        .inv-ref-val{font-size:10px;color:#37474f;white-space:pre-wrap}
        .inv-ref-label{font-size:9px;color:#90a4ae;font-weight:700;display:block;margin-bottom:1px;text-transform:uppercase}
        .inv-interp{background:#fffde7;border:1px solid #ffe082;border-left:4px solid #f59e0b;border-top:none;padding:8px 12px;font-size:10px;border-bottom:1.5px solid #90a4ae}
        .inv-interp-title{font-weight:700;color:#1a3a7c;font-size:9px;text-transform:uppercase;margin-bottom:3px;letter-spacing:.5px}
        .inv-interp-text{color:#555;line-height:1.65}
        .inv-cat-section{margin-bottom:14px}

        /* ══ FOOTER ══════════════════════════════════════════════ */
        .inv-footer{margin-top:14px;padding-top:10px;border-top:2px solid #1a3a7c}

        /* Main footer row: LEFT codes | RIGHT barcode */
        .inv-footer-main-row{
          display:flex;
          align-items:flex-end;
          justify-content:space-between;
          gap:10px;
          margin-bottom:10px;
        }

        /* LEFT: stamp + QR side by side */
        .inv-left-codes{
          display:flex;
          flex-direction:row;
          align-items:flex-end;
          gap:10px;
        }
        .inv-qr-wrap{
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:3px;
        }
        .inv-qr-label{
          font-size:7px;
          color:#607d8b;
          font-family:monospace;
          text-align:center;
          letter-spacing:.4px;
        }

        /* RIGHT: barcode */
        .inv-right-barcode{
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:2px;
        }

        /* Disclaimer — full width, below the codes row */
        .inv-footer-note{
          font-size:9px;color:#607d8b;line-height:1.6;
          border:1px solid #b0bec5;padding:5px 10px;background:#fafafa;
          width:100%;
        }
        .inv-footer-note strong{color:#b91c1c}
        .inv-fn-label{display:block;font-weight:700;text-decoration:underline;color:#37474f;margin-bottom:3px;font-size:9.5px}

        .inv-gen{text-align:center;font-size:8.5px;color:#90a4ae;border-top:1px solid #e0e0e0;padding-top:5px;margin-top:6px}

        @media(max-width:600px){
          .inv-root{padding:10px 6px 24px}
          .inv-page{padding:14px 12px 20px;font-size:10px}
          .inv-lab-name{font-size:16px}
          .inv-footer-main-row{flex-direction:column;align-items:center}
          .inv-left-codes{justify-content:center}
        }
        @page{size:A4 portrait;margin:8mm 10mm}
        @media print{
          .no-print{display:none !important}
          html,body{background:white !important;margin:0 !important;padding:0 !important}
          .inv-root{background:white !important;padding:0 !important}
          .inv-page{width:100% !important;max-width:none !important;margin:0 !important;padding:4px 6px !important;box-shadow:none !important;font-size:9.5px !important}
          .inv-lab-name{font-size:18px !important}
          .inv-cat-section,.inv-interp,.inv-patient-table,.inv-footer{page-break-inside:avoid}
          .inv-cat-band,.inv-subcat-head{page-break-after:avoid}
        }
      `}</style>

      {!isPublicLink && (
        <div className="inv-topbar no-print">
          <button className="inv-btn" onClick={() => navigate(-1)}>
            <FaArrowLeft size={11} /> Back
          </button>
          <button className="inv-btn inv-btn-primary" onClick={handlePrint}>
            <FaPrint size={11} /> Print (A4)
          </button>
        </div>
      )}
      {isPublicLink && (
        <div className="inv-topbar no-print">
          <button className="inv-btn inv-btn-primary" onClick={handlePrint}>
            <FaPrint size={11} /> Print / Save as PDF
          </button>
        </div>
      )}

      <div className="inv-page">
        {/* ══ HEADER ══ */}
        <div className="inv-header">
          <div className="inv-header-left">
            {logoSrc ? (
              <img src={logoSrc} alt="Lab Logo" className="inv-logo-img" />
            ) : (
              <div className="inv-logo-placeholder" />
            )}
          </div>
          <div className="inv-header-center">
            <div className="inv-lab-name">
              {company?.company_name || "DIAGNOSTIC LABORATORY"}
            </div>
            <div className="inv-lab-tagline">
              Complete Blood &amp; Clinical Testing Services
            </div>
            <div className="inv-lab-contact">
              {company?.adress && <span>{company.adress}</span>}
              {company?.city && (
                <>
                  <span>·</span>
                  <span>{company.city}</span>
                </>
              )}
              {company?.state && (
                <>
                  <span>·</span>
                  <span>{company.state}</span>
                </>
              )}
              {company?.proprietor_mobile && (
                <>
                  <span>·</span>
                  <span>Ph: {company.proprietor_mobile}</span>
                </>
              )}
            </div>
          </div>
          <div className="inv-header-right">
            {company?.drug_license && (
              <div>
                <strong>DL No:</strong> {company.drug_license}
              </div>
            )}
            {company?.gstin_number && (
              <div>
                <strong>GSTIN:</strong> {company.gstin_number}
              </div>
            )}
          </div>
        </div>

        <div className="inv-report-title">Laboratory Investigation Report</div>

        {/* ══ PATIENT INFO ══ */}
        <table className="inv-patient-table">
          <tbody>
            <tr>
              <td className="inv-pt-label">Name</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value bold" style={{ minWidth: 130 }}>
                {invoiceData.patient.name}
              </td>
              <td className="inv-pt-label">Reg No</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value bold">
                {invoiceData.patient.reg_no}
              </td>
            </tr>
            <tr>
              <td className="inv-pt-label">Age / Gender</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">
                {invoiceData.patient.age} Yrs / {invoiceData.patient.gender}
              </td>
              <td className="inv-pt-label">Lab Serial</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">{invoiceData.patient.trans_id}</td>
            </tr>
            <tr>
              <td className="inv-pt-label">Referred By</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">
                {invoiceData.patient.referred_by &&
                invoiceData.patient.referred_by !== "SELF"
                  ? `Dr. ${invoiceData.patient.referred_by}`
                  : "SELF"}
              </td>
              <td className="inv-pt-label">Collected On</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">
                {collectionDate}&nbsp;&nbsp;/&nbsp;&nbsp;{collectionTime}
              </td>
            </tr>
            <tr>
              <td className="inv-pt-label">Mobile</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">{invoiceData.patient.mobile}</td>
              <td className="inv-pt-label">Received On</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">
                {reportedDate}&nbsp;&nbsp;/&nbsp;&nbsp;{reportedTime}
              </td>
            </tr>
            <tr>
              <td className="inv-pt-label">Sample</td>
              <td className="inv-pt-colon">:</td>
              <td className="inv-pt-value">Whole Blood</td>
              <td className="inv-pt-label">Report</td>
              <td className="inv-pt-colon">:</td>
              <td
                className="inv-pt-value"
                style={{ fontWeight: 700, color: "#1a3a7c" }}
              >
                Final Report
              </td>
            </tr>
          </tbody>
        </table>

        {/* ══ TEST RESULTS ══ */}
        {Object.entries(grouped).map(([category, subCategories]) => {
          const interps = Object.values(subCategories)
            .flatMap((s) => s.tests)
            .filter(
              (t) =>
                t.interpretation &&
                t.interpretation !== "—" &&
                t.interpretation.trim() !== "",
            )
            .map((t) => t.interpretation);
          return (
            <div key={category} className="inv-cat-section">
              <div className="inv-cat-band">{category.toUpperCase()}</div>
              {Object.entries(subCategories).map(([subCatId, subCatData]) => (
                <div key={subCatId}>
                  <div className="inv-subcat-head">
                    {subCatData.name.toUpperCase()}
                  </div>
                  <table className="inv-test-table">
                    <thead>
                      <tr>
                        <th style={{ width: "36%" }}>Test Description</th>
                        <th style={{ width: "13%" }}>Result</th>
                        <th style={{ width: "11%" }}>Units</th>
                        <th style={{ width: "40%" }}>
                          Biological Ref. Intervals
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {subCatData.tests.map((test) => {
                        const refVal = isFemale
                          ? test.refer_value_female
                          : test.refer_value_male;
                        const hasGenderRef =
                          test.refer_value_male !== "—" &&
                          test.refer_value_female !== "—" &&
                          test.refer_value_male !== test.refer_value_female;
                        return (
                          <tr key={test.id}>
                            <td>
                              <span className="inv-test-name">{test.name}</span>
                              {test.method && (
                                <span className="inv-test-method">
                                  (Method: {test.method})
                                </span>
                              )}
                            </td>
                            <td className="inv-result">{test.result}</td>
                            <td>{test.units}</td>
                            <td>
                              {hasGenderRef ? (
                                <span className="inv-ref-val">
                                  <span className="inv-ref-label">
                                    {gender}:
                                  </span>
                                  {refVal}
                                </span>
                              ) : (
                                <span className="inv-ref-val">{refVal}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
              {interps.length > 0 && (
                <div className="inv-interp">
                  <div className="inv-interp-title">Interpretation:</div>
                  <div className="inv-interp-text">{interps.join(" ")}</div>
                </div>
              )}
            </div>
          );
        })}

        {/* ══ FOOTER ══ */}
        <div className="inv-footer">
          {/*
           ┌─────────────────────────────┬──────────────────────┐
           │  [Stamp]  [QR]   (LEFT)     │   [Barcode]  (RIGHT) │
           └─────────────────────────────┴──────────────────────┘
          */}
          <div className="inv-footer-main-row">
            {/* LEFT — Quality stamp + QR */}
            <div className="inv-left-codes">
              <VerifiedStamp />
              <div className="inv-qr-wrap">
                <QRCodeStatic />
                {/*
                  ── To make QR actually scannable, do:
                     npm install qrcode.react
                     import QRCode from "qrcode.react";
                     Replace <QRCodeStatic/> with: <QRCode value={invoiceUrl} size={63} level="M"/>
                     invoiceUrl = getInvoiceUrl(invoiceData.patient.trans_id)
                     which equals: window.location.origin + "/lab-report/" + trans_id
                */}
                <div className="inv-qr-label">
                  Scan to verify &amp; view report
                </div>
              </div>
            </div>

            {/* RIGHT — Barcode */}
            <div className="inv-right-barcode">
              <BarcodeStatic value={barcodeValue} />
            </div>
          </div>

          {/* BELOW — Disclaimer (full width) */}
          <div className="inv-footer-note">
            <span className="inv-fn-label">Please Note</span>
            <strong>NOT FOR MEDICO-LEGAL PURPOSE.</strong> EACH REPORT NEEDS TO
            BE CORRELATED CLINICALLY FOR A FINAL DIAGNOSIS. IN CASE OF ANY
            DISCREPANCY IN REPORT DUE TO TYPING ERROR KINDLY GET IT RECTIFIED
            IMMEDIATELY. This is a computer-generated report. For queries,
            contact the lab reception.
          </div>

          <div className="inv-gen">
            Generated: {new Date().toLocaleString("en-IN")} &nbsp;|&nbsp; Reg
            No: {invoiceData.patient.reg_no} &nbsp;|&nbsp; Trans ID:{" "}
            {invoiceData.patient.trans_id}
            {invoiceData.patient.updated_at && (
              <>
                {" "}
                &nbsp;|&nbsp; Last Updated:{" "}
                {fmtDateTime(invoiceData.patient.updated_at)}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
