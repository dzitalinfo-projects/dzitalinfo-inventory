import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { FaPrint, FaArrowLeft } from "react-icons/fa";
import { API_BASE } from "../config";

const API = API_BASE;

// ── Helper: build invoiceData from raw billData ──────────────────────────────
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
      id: test.id || test.sub_category_id,
      name: test.test_name || test.name,
      header: test.header || "",
      category: test.category_name,
      category_id: test.category_id,
      method: test.method || "",
      result: test.result || "—",
      interpretation: test.interpretation || "",
      units: test.units || "—",
      refer_value_male: test.refer_value_male || "—",
      refer_value_female: test.refer_value_female || "—",
    })),
  };
}

// ── Barcode SVG ──────────────────────────────────────────────────────────────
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
    <svg
      width="120"
      height="46"
      viewBox={`0 0 ${totalW} 40`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={32} fill="#000" />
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
  );
}

// ── QR Code SVG ──────────────────────────────────────────────────────────────
function QRCodeStatic() {
  const size = 21;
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
  const cs = 3;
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

// ── Quality Control Stamp ────────────────────────────────────────────────────
function QualityStamp() {
  return (
    <svg
      width="68"
      height="68"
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
      <path id="topArc" d="M 10,35 A 25,25 0 0,1 60,35" fill="none" />
      <text
        fontSize="6.5"
        fontWeight="700"
        fontFamily="Arial"
        fill="#1b5e20"
        letterSpacing="1"
      >
        <textPath href="#topArc" startOffset="5%">
          QUALITY CONTROL
        </textPath>
      </text>
      <path id="botArc" d="M 60,38 A 25,25 0 0,1 10,38" fill="none" />
      <text
        fontSize="6.5"
        fontWeight="700"
        fontFamily="Arial"
        fill="#1b5e20"
        letterSpacing="1"
      >
        <textPath href="#botArc" startOffset="15%">
          APPROVED
        </textPath>
      </text>
    </svg>
  );
}

// ── Dr. D.S.S. Raju signature ────────────────────────────────────────────────
function SignatureDSSRaju() {
  return (
    <svg
      width="240"
      height="80"
      viewBox="0 0 290 130"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M 60,110 L 60,55 C 60,55 62,52 66,53 C 80,55 88,68 87,82 C 86,98 76,112 62,111 Z"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="93" cy="110" r="2" fill="#1a1a2e" />
      <path
        d="M 102,72 C 118,62 128,68 122,80 C 116,90 102,94 108,106 C 114,118 130,114 136,106"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="141" cy="110" r="2" fill="#1a1a2e" />
      <path
        d="M 150,72 C 166,62 176,68 170,80 C 164,90 150,94 156,106 C 162,118 178,114 184,106"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="189" cy="110" r="2" fill="#1a1a2e" />
      <path
        d="M 196,110 L 196,55 C 196,55 215,55 218,68 C 221,80 210,88 196,88 C 204,88 215,110 222,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 236,88 C 236,76 250,73 254,82 C 258,92 252,108 242,107 C 236,106 232,110 236,88"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 254,82 L 255,110"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 263,74 L 263,115 C 263,122 254,124 250,120"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="263" cy="65" r="2.5" fill="#1a1a2e" />
      <path
        d="M 270,76 C 270,95 275,110 281,105 C 287,100 286,76 286,76"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 286,76 L 286,110"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 58,120 Q 165,130 290,118"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.25"
      />
    </svg>
  );
}

// ── Dr. P. Urmila Devi signature ─────────────────────────────────────────────
function SignatureUrmilaDeviProfessional() {
  return (
    <svg
      width="240"
      height="80"
      viewBox="0 0 640 130"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M 390,110 L 390,52 C 390,52 408,52 412,65 C 416,78 406,86 390,84"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="417" cy="110" r="2" fill="#1a1a2e" />
      <path
        d="M 424,58 C 424,85 428,108 436,104 C 444,100 444,58 444,58"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M 446,82 L 446,108 C 452,92 460,84 466,86"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 468,86 L 468,108 C 468,96 476,82 482,88 L 482,108 C 482,96 490,82 496,88 L 496,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 500,82 L 500,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="500" cy="73" r="2.2" fill="#1a1a2e" />
      <path
        d="M 505,52 L 505,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 516,88 C 516,76 530,74 532,84 C 534,94 528,108 518,107 C 512,106 510,110 516,88"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 532,84 L 532,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 542,108 L 542,62 C 542,62 558,62 562,76 C 566,90 558,108 543,108 Z"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 568,92 L 584,92 C 584,80 574,74 568,82 C 562,90 566,110 576,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 588,78 L 596,110 L 604,78"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 608,82 L 608,108"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="608" cy="73" r="2.2" fill="#1a1a2e" />
      <path
        d="M 388,122 Q 495,134 614,120"
        fill="none"
        stroke="#1a1a2e"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.25"
      />
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════════════════
export default function LabInvoicePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { transId } = useParams(); // ✅ from WhatsApp link /invoice/:transId

  const isPublicLink = !!transId; // true = opened via WhatsApp link

  const [company, setCompany] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Always fetch company info
    fetch(`${API}/company.php?action=list`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success" && d.data?.length > 0) setCompany(d.data[0]);
      })
      .catch(() => {});

    // ✅ Came via WhatsApp link → fetch by trans_id from URL
    if (transId) {
      fetch(`${API}/lab_bill.php?trans_id=${transId}`)
        .then((r) => r.json())
        .then((billData) => {
          if (!billData?.patient_name) {
            setLoading(false);
            return;
          }
          setInvoiceData(buildInvoiceData(billData));
          setLoading(false);
        })
        .catch(() => setLoading(false));
      return;
    }

    // ✅ Came via navigate with state (existing print/view behavior)
    const billData = location.state?.billData;
    if (billData) {
      setInvoiceData(buildInvoiceData(billData));
    }
    setLoading(false);
  }, [transId]);

  // ── Loading spinner ──────────────────────────────────────────────────────
  if (loading) {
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
          fontFamily: "DM Sans, sans-serif",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            border: "3px solid #d1d5db",
            borderTop: "3px solid #1d4ed8",
            borderRadius: "50%",
            animation: "inv-spin 0.8s linear infinite",
          }}
        />
        <div style={{ color: "#374151", fontSize: 15, fontWeight: 600 }}>
          Loading Report...
        </div>
        <div style={{ color: "#9ca3af", fontSize: 12 }}>
          Trans ID: {transId}
        </div>
        <style>{`@keyframes inv-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  // ── Not found ────────────────────────────────────────────────────────────
  if (!invoiceData) {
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
          fontFamily: "DM Sans, sans-serif",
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
  }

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
    : fmtDate(invoiceData.patient.collection_date);
  const reportedTime = invoiceData.patient.updated_at
    ? fmtTime(invoiceData.patient.updated_at)
    : collectionTime;

  const grouped = {};
  invoiceData.tests.forEach((test) => {
    const hdr = (test.header || "GENERAL").toUpperCase();
    const cat = test.category || "GENERAL";
    if (!grouped[hdr]) grouped[hdr] = {};
    if (!grouped[hdr][cat]) grouped[hdr][cat] = [];
    grouped[hdr][cat].push(test);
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
      if (parent) {
        Array.from(parent.children).forEach((child) => {
          if (child !== node) {
            child.classList.add("inv-hide-for-print");
            hidden.push(child);
          }
        });
      }
      node = parent;
    }
    window.print();
    hidden.forEach((el) => el.classList.remove("inv-hide-for-print"));
  };

  const barcodeValue = `${invoiceData.patient.reg_no}-${invoiceData.patient.trans_id}`;

  return (
    <div className="inv-root" id="inv-print-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;600;700&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .inv-hide-for-print { display: none !important; }
        .inv-root { font-family: 'DM Sans', Arial, sans-serif; background: #eef0f4; min-height: 100vh; padding: 20px 16px 40px; }
        .inv-topbar { display: flex; gap: 10px; justify-content: center; margin-bottom: 22px; }
        .inv-btn { display: flex; align-items: center; gap: 7px; padding: 9px 18px; border-radius: 7px; border: 1px solid #d0d5dd; background: #fff; color: #374151; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.18s; font-family: 'DM Sans', sans-serif; }
        .inv-btn:hover { background: #f3f4f6; border-color: #9ca3af; }
        .inv-btn-primary { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }
        .inv-btn-primary:hover { background: #1558b0; }
        .inv-page { width: 100%; max-width: 780px; margin: 0 auto; background: #fff; box-shadow: 0 2px 20px rgba(0,0,0,0.12); padding: 20px 28px 28px; color: #1a1a2e; font-size: 11px; line-height: 1.5; }
        .inv-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px double #1a3a7c; padding-bottom: 10px; margin-bottom: 10px; gap: 12px; }
        .inv-header-center { flex: 1; text-align: center; }
        .inv-lab-name { font-family: 'Source Serif 4', serif; font-size: 22px; font-weight: 700; color: #1a3a7c; letter-spacing: 1px; text-transform: uppercase; }
        .inv-lab-tagline { font-size: 10px; color: #555; margin: 2px 0 3px; font-style: italic; }
        .inv-lab-contact { font-size: 10px; color: #444; }
        .inv-lab-contact span { margin: 0 4px; color: #aaa; }
        .inv-header-right { text-align: right; font-size: 9.5px; color: #555; min-width: 140px; }
        .inv-header-right div { margin-bottom: 2px; }
        .inv-report-title { background: #1a3a7c; color: #fff; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 2px; padding: 5px; margin-bottom: 10px; text-transform: uppercase; }
        .inv-patient-table { width: 100%; border: 1.5px solid #90a4ae; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5px; }
        .inv-patient-table td { padding: 4px 9px; border: 1px solid #cfd8dc; vertical-align: top; }
        .inv-pt-label { font-weight: 700; color: #37474f; white-space: nowrap; width: 1%; background: #f5f7fa; }
        .inv-pt-colon { color: #90a4ae; width: 1%; padding-left: 2px; padding-right: 4px; background: #f5f7fa; }
        .inv-pt-value { color: #1a1a2e; font-weight: 500; }
        .inv-pt-value.bold { font-weight: 700; color: #0d1b3e; }
        .inv-hdr-band { background: #1a3a7c; color: #fff; font-size: 11.5px; font-weight: 700; padding: 6px 12px; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 12px; }
        .inv-cat-subhead { background: #e3f2fd; color: #0d47a1; font-size: 10px; font-weight: 700; padding: 4px 12px; letter-spacing: 0.5px; text-transform: uppercase; border-left: 3px solid #1565c0; border-bottom: 1px solid #bbdefb; }
        .inv-test-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1.5px solid #90a4ae; border-top: none; }
        .inv-test-table th { background: #e8eaf6; color: #1a237e; padding: 5px 8px; text-align: left; font-weight: 700; border: 1px solid #c5cae9; border-bottom: 2px solid #1a3a7c; font-size: 10px; letter-spacing: 0.3px; text-transform: uppercase; }
        .inv-test-table td { padding: 5px 8px; border: 1px solid #dde; vertical-align: middle; color: #263238; }
        .inv-test-table tr:nth-child(even) td { background: #fafbff; }
        .inv-test-name { font-weight: 700; color: #1a237e; font-size: 10.5px; }
        .inv-test-method { font-size: 9px; color: #78909c; font-style: italic; display: block; margin-top: 1px; }
        .inv-result { font-weight: 700; color: #b45309; font-size: 11px; }
        .inv-ref-val { font-size: 10px; color: #37474f; white-space: pre-wrap; }
        .inv-ref-label { font-size: 9px; color: #90a4ae; font-weight: 700; display: block; margin-bottom: 1px; text-transform: uppercase; }
        .inv-interp { background: #fffde7; border: 1px solid #ffe082; border-left: 4px solid #f59e0b; border-top: none; padding: 8px 12px; font-size: 10px; border-bottom: 1.5px solid #90a4ae; }
        .inv-interp-title { font-weight: 700; color: #1a3a7c; font-size: 9px; text-transform: uppercase; margin-bottom: 3px; letter-spacing: 0.5px; }
        .inv-interp-text { color: #555; line-height: 1.65; }
        .inv-hdr-section { margin-bottom: 14px; }
        .inv-footer { margin-top: 14px; padding-top: 10px; border-top: 2px solid #1a3a7c; }
        .inv-sigs-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin-bottom: 14px; padding: 12px 10px 0; }
        .inv-sig-block { display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .inv-sig-art { display: flex; align-items: flex-end; justify-content: center; height: 54px; }
        .inv-sig-name { font-size: 10px; font-weight: 700; color: #1a3a7c; text-align: center; line-height: 1.4; margin-top: 4px; }
        .inv-sig-qual { font-size: 9px; color: #37474f; text-align: center; font-style: italic; line-height: 1.4; }
        .inv-sig-role { font-size: 9px; color: #607d8b; text-align: center; line-height: 1.4; }
        .inv-center-col { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: 1; }
        .inv-center-badges { display: flex; align-items: center; justify-content: center; gap: 14px; }
        .inv-barcode-block { display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .inv-barcode-lbl { font-size: 8px; color: #607d8b; font-family: monospace; }
        .inv-footer-note { font-size: 9px; color: #607d8b; line-height: 1.6; margin-bottom: 8px; border: 1px solid #b0bec5; padding: 5px 10px; background: #fafafa; }
        .inv-footer-note strong { color: #b91c1c; }
        .inv-fn-label { display: block; font-weight: 700; text-decoration: underline; color: #37474f; margin-bottom: 3px; font-size: 9.5px; }
        .inv-gen { text-align: center; font-size: 8.5px; color: #90a4ae; border-top: 1px solid #e0e0e0; padding-top: 5px; margin-top: 6px; }
        @media (max-width: 600px) {
          .inv-root { padding: 10px 6px 24px; }
          .inv-page { padding: 14px 12px 20px; font-size: 10px; }
          .inv-lab-name { font-size: 16px; }
          .inv-sigs-row { flex-wrap: wrap; justify-content: center; }
        }
        @page { size: A4 portrait; margin: 8mm 10mm; }
        @media print {
          .no-print { display: none !important; }
          html, body { background: white !important; margin: 0 !important; padding: 0 !important; }
          .inv-root { background: white !important; padding: 0 !important; }
          .inv-page { width: 100% !important; max-width: none !important; margin: 0 !important; padding: 4px 6px !important; box-shadow: none !important; font-size: 9.5px !important; }
          .inv-lab-name { font-size: 18px !important; }
          .inv-hdr-section, .inv-interp, .inv-patient-table, .inv-footer { page-break-inside: avoid; }
          .inv-hdr-band, .inv-cat-subhead { page-break-after: avoid; }
        }
      `}</style>

      {/* ✅ Topbar — hidden when opened via WhatsApp public link */}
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

      {/* ✅ When opened via public link — show a subtle print button only */}
      {isPublicLink && (
        <div className="inv-topbar no-print">
          <button className="inv-btn inv-btn-primary" onClick={handlePrint}>
            <FaPrint size={11} /> Print / Save as PDF
          </button>
        </div>
      )}

      <div className="inv-page">
        {/* Header */}
        <div className="inv-header">
          <div style={{ minWidth: 80 }} />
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

        {/* Patient Info */}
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

        {/* Tests */}
        {Object.entries(grouped).map(([header, categories]) => (
          <div key={header} className="inv-hdr-section">
            <div className="inv-hdr-band">{header}</div>
            {Object.entries(categories).map(([catName, tests]) => {
              const firstTest = tests[0];
              const hasInterp =
                firstTest?.interpretation &&
                firstTest.interpretation !== "—" &&
                firstTest.interpretation.trim() !== "";
              return (
                <div key={catName}>
                  <div className="inv-cat-subhead">{catName}</div>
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
                      {tests.map((test) => {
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
                  {hasInterp && (
                    <div className="inv-interp">
                      <div className="inv-interp-title">Interpretation:</div>
                      <div className="inv-interp-text">
                        {firstTest.interpretation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Footer */}
        <div className="inv-footer">
          <div className="inv-sigs-row">
            {/* Lab Technician + Barcode */}
            <div className="inv-sig-block" style={{ minWidth: 120 }}>
              <div className="inv-barcode-block">
                <BarcodeStatic value={barcodeValue} />
                <div className="inv-barcode-lbl">{barcodeValue}</div>
              </div>
              <div className="inv-sig-name">SENIOR LAB TECHNICIAN</div>
              <div className="inv-sig-role">Analyzed &amp; Reported by</div>
            </div>

            {/* Center: QC stamp + QR */}
            <div className="inv-center-col">
              <div className="inv-center-badges">
                <QualityStamp />
                <QRCodeStatic />
              </div>
            </div>

            {/* Dr. D.S.S. Raju */}
            <div className="inv-sig-block" style={{ minWidth: 130 }}>
              <div className="inv-sig-art">
                <SignatureDSSRaju />
              </div>
              <div className="inv-sig-name">
                {company?.proprietor_name || "Dr. D.S.S. Raju"}
              </div>
              <div className="inv-sig-qual">Ph.D (Medical Bio Chemistry)</div>
              <div className="inv-sig-role">Consultant</div>
            </div>

            {/* Dr. P. Urmila Devi */}
            <div className="inv-sig-block" style={{ minWidth: 130 }}>
              <div className="inv-sig-art">
                <SignatureUrmilaDeviProfessional />
              </div>
              <div className="inv-sig-name">Dr. P. Urmila Devi</div>
              <div className="inv-sig-qual">M.D. Pathology</div>
              <div className="inv-sig-role">Authorized Signatory</div>
            </div>
          </div>

          {/* Disclaimer */}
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
