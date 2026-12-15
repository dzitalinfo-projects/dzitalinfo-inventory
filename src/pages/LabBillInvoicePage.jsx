import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { FiArrowLeft, FiPrinter } from "react-icons/fi";
import { API_BASE } from "../config";

const API = API_BASE;

function LabBillInvoicePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { billNo } = useParams();

  const stateData = location.state || {};
  const hasStateData = Object.keys(stateData).length > 0;
  const isFromUpdate = stateData.isFromUpdate || false;

  const [patient, setPatient] = useState(stateData.patient || null);
  const [billItems, setBillItems] = useState(stateData.billItems || []);
  const [company, setCompany] = useState(null);
  const [subtotal, setSubtotal] = useState(stateData.subtotal || 0);
  const [discountAmount, setDiscountAmount] = useState(
    stateData.discountAmount || 0,
  );
  const [total, setTotal] = useState(stateData.total || 0);
  const [loading, setLoading] = useState(!hasStateData);
  const [error, setError] = useState("");

  const fmt = (d) =>
    (d ? new Date(d) : new Date()).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const fmtTime = (d) => {
    const dateObj = d ? new Date(d) : new Date();
    return dateObj.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  useEffect(() => {
    if (hasStateData) {
      setLoading(false);
      return;
    }

    if (!billNo) {
      setError("Bill number not found");
      setLoading(false);
      return;
    }

    const fetchBillData = async () => {
      try {
        const companyRes = await fetch(`${API}/company.php`);
        const companyData = await companyRes.json();
        if (companyData.status === "success") {
          setCompany(companyData.data?.[0] || null);
        }

        const billRes = await fetch(`${API}/lab_bill.php?trans_id=${billNo}`);
        const billData = await billRes.json();

        if (billData && billData.id) {
          setPatient({
            name: billData.patient_name,
            age: billData.age,
            gender: billData.gender,
            mobile: billData.mobile,
            referred_by: billData.referred_by,
          });
          setBillItems(billData.items || []);
          setSubtotal(parseFloat(billData.subtotal || 0));
          setDiscountAmount(parseFloat(billData.discount || 0));
          setTotal(parseFloat(billData.total || 0));
        } else {
          setError("Bill not found");
        }
      } catch (err) {
        console.error("Error fetching bill:", err);
        setError("Failed to load bill data");
      } finally {
        setLoading(false);
      }
    };

    fetchBillData();
  }, [billNo, hasStateData]);

  useEffect(() => {
    if (!company && hasStateData) {
      const fetchCompany = async () => {
        try {
          const res = await fetch(`${API}/company.php`);
          const data = await res.json();
          if (data.status === "success") {
            setCompany(data.data?.[0] || null);
          }
        } catch (err) {
          console.error("Error fetching company:", err);
        }
      };
      fetchCompany();
    }
  }, [hasStateData, company]);

  const handleBack = () => {
    if (isFromUpdate) {
      navigate("/lab-bill-report", { replace: true });
    } else {
      navigate("/lab-bill", { replace: true });
    }
  };

  const handlePrint = () => {
    setTimeout(() => window.print(), 100);
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#e0e0e0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center", color: "#555" }}>
          <div
            style={{
              width: 36,
              height: 36,
              border: "3px solid #ddd",
              borderTop: "3px solid #111",
              borderRadius: "50%",
              animation: "spin .8s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          <p style={{ margin: 0, fontSize: 13 }}>Loading…</p>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      </div>
    );
  }

  if (error || !patient || billItems.length === 0) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#e0e0e0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            background: "#fff",
            border: "1px solid #ddd",
            borderRadius: 8,
            padding: "24px 32px",
            textAlign: "center",
          }}
        >
          <p style={{ color: "#c00", margin: "0 0 16px", fontSize: 14 }}>
            {error || "No invoice data found"}
          </p>
          <button
            onClick={() => navigate(-1)}
            style={{
              padding: "8px 20px",
              background: "#111",
              color: "#fff",
              border: "none",
              borderRadius: 5,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const displayBillNo = billNo || stateData.billNo || "";
  const ff = "'Segoe UI', Arial, sans-serif";
  const logoEnabled = company?.show_logo !== "0";
  const showUploadedLogo = logoEnabled && !!company?.company_logo;

  return (
    <div style={{ margin: 0, padding: 0, background: "#e0e0e0" }}>
      {/* TOP BAR — no-print */}
      <div
        className="no-print"
        style={{
          background: "#111",
          padding: "10px 24px",
          display: "flex",
          gap: 10,
          justifyContent: "center",
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <button
          onClick={handleBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 16px",
            background: "transparent",
            color: "#aaa",
            border: "1px solid #444",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <FiArrowLeft size={14} /> Back
        </button>
        <button
          onClick={handlePrint}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 20px",
            background: "#fff",
            color: "#111",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <FiPrinter size={14} /> Print
        </button>
      </div>

      {/* ── A4 PAGE ── */}
      <div
        style={{
          width: "8.27in",
          maxWidth: "100%",
          minHeight: "11.69in",
          margin: "14px auto",
          background: "#fff",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          fontFamily: ff,
          color: "#111",
          fontSize: "10px",
          boxShadow: "0 4px 24px rgba(0,0,0,0.15)",
          overflow: "hidden",
        }}
      >
        {/* top rule */}
        <div style={{ height: 4, background: "#111", flexShrink: 0 }} />

        <div
          style={{
            padding: "0.25in 0.30in 0.25in 0.30in",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 0,
          }}
        >
          {/* ══════════════════════════════════════
              HEADER - LOGO LEFT | COMPANY CENTER
              ══════════════════════════════════════ */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "100px 1fr 100px",
              gap: 16,
              alignItems: "center",
              paddingBottom: 12,
              marginBottom: 8,
              borderBottom: "2px solid #111",
            }}
          >
            {/* LEFT - Logo */}
            {logoEnabled && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {showUploadedLogo ? (
                  <img
                    src={company?.company_logo}
                    alt="lab logo"
                    style={{ width: 85, height: 85, objectFit: "contain" }}
                  />
                ) : (
                  <div
                    style={{
                      fontSize: 60,
                      color: "#ddd",
                      textAlign: "center",
                      lineHeight: 1,
                    }}
                  >
                    🧬
                  </div>
                )}
              </div>
            )}

            {/* CENTER - Company Info */}
            <div style={{ textAlign: "center" }}>
              <p
                style={{
                  fontSize: 20,
                  fontWeight: 900,
                  color: "#111",
                  margin: "0 0 3px",
                  lineHeight: 1.2,
                  fontFamily: "Georgia, serif",
                  letterSpacing: "0.8px",
                }}
              >
                {company?.company_name || "DIAGNOSTIC LABORATORY"}
              </p>

              {/* Tagline */}
              <p
                style={{
                  fontSize: "9px",
                  color: "#666",
                  margin: "0 0 4px",
                  lineHeight: 1.3,
                  fontStyle: "italic",
                }}
              >
                Complete Blood & Clinical Testing Services
              </p>

              {/* Address and Details */}
              <div style={{ fontSize: "8px", color: "#555", lineHeight: 1.5 }}>
                {company?.adress && (
                  <p style={{ margin: "1px 0" }}>
                    {company.adress}
                    {company.city ? ", " + company.city : ""}
                    {company.state ? ", " + company.state : ""}
                  </p>
                )}
                {company?.proprietor_mobile && (
                  <p style={{ margin: "1px 0" }}>
                    Ph: {company.proprietor_mobile}
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT - GSTIN and License */}
            <div
              style={{
                textAlign: "right",
                fontSize: "7.5px",
                color: "#999",
                lineHeight: 1.6,
              }}
            >
              {company?.drug_license && (
                <p style={{ margin: "0.5px 0" }}>
                  DL No: {company.drug_license}
                </p>
              )}
              {company?.gstin_number && (
                <p style={{ margin: "0.5px 0" }}>
                  GSTIN: {company.gstin_number}
                </p>
              )}
            </div>
          </div>

          {/* ── REPORT LABEL + META ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "8px",
                fontWeight: 800,
                color: "#888",
                textTransform: "uppercase",
                letterSpacing: "1.5px",
              }}
            >
              Lab Report
            </span>
            <div
              style={{
                display: "flex",
                gap: 16,
                fontSize: "9px",
                alignItems: "center",
              }}
            >
              <span>
                <b style={{ color: "#888", fontWeight: 600 }}>Bill No: </b>
                <b style={{ color: "#111" }}>{displayBillNo}</b>
              </span>
              <span>
                <b style={{ color: "#888", fontWeight: 600 }}>Date: </b>
                {fmt()}
              </span>
              <span>
                <b style={{ color: "#888", fontWeight: 600 }}>Time: </b>
                {fmtTime()}
              </span>
            </div>
          </div>

          {/* ── PATIENT INFO ROW — single ruled line ── */}
          <div
            style={{
              borderTop: "1px solid #ccc",
              borderBottom: "1px solid #ccc",
              padding: "5px 0",
              marginBottom: 8,
              display: "flex",
              gap: 24,
              flexWrap: "wrap",
              alignItems: "center",
              fontSize: "9.5px",
            }}
          >
            <span>
              <b>Patient Name: </b>
              {patient?.name || patient?.patient_name || "—"}
            </span>
            <span>
              <b>Age: </b>
              {patient?.age ? patient.age + " yrs" : "—"}
            </span>
            <span>
              <b>Sex: </b>
              {patient?.gender ? patient.gender.charAt(0).toUpperCase() : "—"}
            </span>
            <span>
              <b>Referred By: </b>
              {patient?.referred_by || "Self"}
            </span>
            {patient?.mobile && (
              <span>
                <b>Contact: </b>
                {patient.mobile}
              </span>
            )}
          </div>

          {/* ── TESTS TABLE ── */}
          <div style={{ marginBottom: 12 }}>
            <p
              style={{
                fontSize: "7.5px",
                fontWeight: 800,
                color: "#888",
                textTransform: "uppercase",
                letterSpacing: "1px",
                margin: "0 0 8px",
              }}
            >
              Tests Performed
            </p>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "9.5px",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1.5px solid #111" }}>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "4px 6px 4px 0",
                      fontWeight: 700,
                      fontSize: "8px",
                      color: "#555",
                      width: "6%",
                    }}
                  >
                    #
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "4px 6px",
                      fontWeight: 700,
                      fontSize: "8px",
                      color: "#555",
                      width: "55%",
                    }}
                  >
                    Test Name
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "4px 6px",
                      fontWeight: 700,
                      fontSize: "8px",
                      color: "#555",
                      width: "20%",
                    }}
                  >
                    Category
                  </th>
                  <th
                    style={{
                      textAlign: "right",
                      padding: "4px 0 4px 6px",
                      fontWeight: 700,
                      fontSize: "8px",
                      color: "#555",
                      width: "19%",
                    }}
                  >
                    Price
                  </th>
                </tr>
              </thead>
              <tbody>
                {billItems.map((item, idx) => (
                  <tr
                    key={item.test_id || idx}
                    style={{ borderBottom: "1px solid #eee" }}
                  >
                    <td style={{ padding: "4px 6px 4px 0", color: "#888" }}>
                      {idx + 1}.
                    </td>
                    <td style={{ padding: "4px 6px", fontWeight: 600 }}>
                      {item.name || item.test_name || "—"}
                    </td>
                    <td style={{ padding: "4px 6px", color: "#555" }}>
                      {item.category_name || "—"}
                    </td>
                    <td
                      style={{
                        padding: "4px 0 4px 6px",
                        textAlign: "right",
                        fontWeight: 700,
                      }}
                    >
                      ₹{parseFloat(item.price || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── SUMMARY SECTION ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: 16,
              marginBottom: 12,
            }}
          >
            {/* Notes */}
            <div style={{ fontSize: "9.5px", lineHeight: 1.6 }}>
              <p
                style={{
                  fontSize: "7.5px",
                  fontWeight: 800,
                  color: "#888",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  margin: "0 0 6px",
                }}
              >
                Notes
              </p>
              <p style={{ margin: "0 0 4px", color: "#333" }}>
                ✓ Report will be provided within 24 hours
              </p>
              <p style={{ margin: "0 0 4px", color: "#333" }}>
                ✓ For any queries, contact: {company?.proprietor_mobile}
              </p>
              <p style={{ margin: 0, color: "#333" }}>
                ✓ Please consult your doctor for result interpretation
              </p>
            </div>

            {/* Summary Box */}
            <div
              style={{
                border: "1.5px solid #111",
                borderCollapse: "collapse",
                fontSize: "10px",
                minWidth: 200,
              }}
            >
              {subtotal > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 12,
                    padding: "6px 10px",
                    borderBottom: "1px solid #ddd",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: "8.5px", color: "#666" }}>
                    Subtotal
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>
              )}

              {discountAmount > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 12,
                    padding: "6px 10px",
                    borderBottom: "1px solid #ddd",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: "8.5px", color: "#666" }}>
                    Discount
                  </span>
                  <span style={{ fontWeight: 700, color: "#c44" }}>
                    -₹{discountAmount.toFixed(2)}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 12,
                  padding: "8px 10px",
                  background: "#111",
                  color: "#fff",
                  fontWeight: 900,
                  borderTop: "1.5px solid #111",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "9px" }}>Total Amount</span>
                <span style={{ fontSize: "12px" }}>₹{total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* ── SIGNATURE ROW ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 24,
              marginTop: 24,
            }}
          >
            {["Patient / Guardian", "Receptionist", "Authorized Signature"].map(
              (lbl) => (
                <div key={lbl} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      height: 32,
                      borderBottom: "1px solid #aaa",
                      marginBottom: 3,
                    }}
                  />
                  <p style={{ fontSize: "7.5px", color: "#777", margin: 0 }}>
                    {lbl}
                  </p>
                </div>
              ),
            )}
          </div>

          {/* ── FOOTER ── */}
          <div
            style={{
              borderTop: "1px solid #bbb",
              paddingTop: 5,
              marginTop: 12,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <p
              style={{
                fontSize: "7.5px",
                color: "#999",
                margin: 0,
                fontStyle: "italic",
              }}
            >
              Computer generated document.
            </p>
            <p style={{ fontSize: "7px", color: "#bbb", margin: 0 }}>
              {company?.city || ""}
              {company?.city ? " · " : ""}Thank you for visiting us
            </p>
          </div>
        </div>

        {/* bottom rule */}
        <div style={{ height: 4, background: "#111", flexShrink: 0 }} />
      </div>

      <style>{`
        @media print {
          html, body { margin:0 !important; padding:0 !important; background:#fff !important; }
          .no-print  { display:none !important; }
          * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
          @page { size:A4; margin:0; }
        }
      `}</style>
    </div>
  );
}

export default LabBillInvoicePage;
