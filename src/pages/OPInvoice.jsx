import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import { FiArrowLeft, FiPrinter } from "react-icons/fi";

export default function OPInvoice() {
  const { op_num } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [company, setCompany] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const opRes = await axios.get(
          `${API_BASE}/opbill.php?bill_no=${op_num}`,
        );
        if (opRes.data) {
          setInvoice(opRes.data);
          if (opRes.data.doctor_id || opRes.data.doctor_name) {
            try {
              const drRes = await axios.get(
                `${API_BASE}/CaseDetails.php?table=doctors&all=1`,
              );
              const list = Array.isArray(drRes.data)
                ? drRes.data
                : drRes.data?.data || [];
              setDoctor(
                list.find(
                  (d) =>
                    d.id == opRes.data.doctor_id ||
                    d.name === opRes.data.doctor_name,
                ) || null,
              );
            } catch {
              setDoctor(null);
            }
          }
        } else {
          setError("Invoice not found");
        }
        const coRes = await axios.get(`${API_BASE}/company.php`);
        if (coRes.data.status === "success")
          setCompany(coRes.data.data?.[0] || null);
      } catch (err) {
        setError("Failed to load: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    if (op_num) load();
  }, [op_num]);

  const fmtDate = (s) => {
    if (!s) return "—";
    const d = new Date(s);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  };

  if (loading)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f5f5f5",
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

  if (error || !invoice)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f5f5f5",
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

  let medicines = [];
  try {
    const raw = invoice.tests || invoice.medicines;
    if (raw) medicines = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    medicines = [];
  }

  const doctorName = doctor?.name || invoice.doctor_name || "Doctor";
  const doctorQual = doctor?.qualification || "";
  const doctorSpec = doctor?.specialization || "";
  const doctorMobile = doctor?.mobile_number || "";
  const doctorRegNo = doctor?.reg_no || doctor?.registration_number || "";
  const clinicName = company?.company_name || "Clinic";
  const clinicAddr = company?.adress || company?.address || "";
  const clinicCity = company?.city || "";
  const clinicState = company?.state || "";
  const clinicMobile = company?.proprietor_mobile || "";
  const clinicEmail = company?.email || "";
  const clinicGSTIN = company?.gstin_number || "";
  const clinicDrugLicense = company?.drug_license || "";
  const clinicLogo = company?.company_logo || null;
  const logoEnabled = company?.show_logo !== "0";
  const showUploadedLogo = logoEnabled && !!clinicLogo;
  const showCaduceus = logoEnabled && !clinicLogo;

  /* shared font */
  const ff = "'Segoe UI', Arial, sans-serif";

  const Caduceus = () => (
    <svg
      width="90"
      height="108"
      viewBox="0 0 60 72"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="28.5" y="4.5" width="3" height="61" rx="1.5" fill="#111" />
      <path
        d="M30 10.5 Q2 3 2 21 Q2 33 30 29"
        fill="none"
        stroke="#111"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M5.5 12.5 Q12 8 19 15"
        fill="none"
        stroke="#111"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M2.5 20   Q9.5 16 16 22"
        fill="none"
        stroke="#111"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M4 27.5  Q11 24 17.5 29"
        fill="none"
        stroke="#111"
        strokeWidth=".8"
        strokeLinecap="round"
      />
      <path
        d="M30 10.5 Q58 3 58 21 Q58 33 30 29"
        fill="none"
        stroke="#111"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M54.5 12.5 Q48 8 41 15"
        fill="none"
        stroke="#111"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M57.5 20   Q50.5 16 44 22"
        fill="none"
        stroke="#111"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M56 27.5  Q49 24 42.5 29"
        fill="none"
        stroke="#111"
        strokeWidth=".8"
        strokeLinecap="round"
      />
      <path
        d="M30 29 Q10 35 12 44 Q14 53 30 52 Q46 52 48 61 Q50 69 30 68"
        fill="none"
        stroke="#555"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M30 29 Q50 35 48 44 Q46 53 30 52 Q14 52 12 61 Q10 69 30 68"
        fill="none"
        stroke="#555"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="26" cy="68" r="2.8" fill="#555" />
      <circle cx="34" cy="68" r="2.8" fill="#555" />
      <circle cx="25" cy="67.2" r=".9" fill="#fff" />
      <circle cx="33" cy="67.2" r=".9" fill="#fff" />
      <circle cx="30" cy="6" r="5.8" fill="#111" />
      <circle cx="30" cy="6" r="3.2" fill="#fff" />
      <circle cx="30" cy="6" r="1.3" fill="#111" />
    </svg>
  );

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
          onClick={() => navigate(-1)}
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
          onClick={() => window.print()}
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
        }}
      >
        {/* top rule */}
        <div style={{ height: 4, background: "#111", flexShrink: 0 }} />

        <div
          style={{
            padding: "0.3in 0.38in 0.32in 0.38in",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 0,
          }}
        >
          {/* ══════════════════════════════════════
              HEADER  — exactly like the prescription pad
              Doctor (left) | Logo (centre) | Clinic (right)
              — centre column removed when logo disabled
              ══════════════════════════════════════ */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: logoEnabled ? "1fr 100px 1fr" : "1fr 1fr",
              gap: 12,
              alignItems: "center",
              paddingBottom: 8,
              marginBottom: 6,
              borderBottom: "2px solid #111",
            }}
          >
            {/* Doctor */}
            <div>
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 800,
                  color: "#111",
                  margin: "0 0 2px",
                  lineHeight: 1.15,
                  fontFamily: "Georgia, serif",
                }}
              >
                {doctorName}
              </p>
              {doctorQual && (
                <p
                  style={{
                    fontSize: "8.5px",
                    fontWeight: 700,
                    color: "#333",
                    margin: "2px 0",
                  }}
                >
                  {doctorQual}
                </p>
              )}
              {doctorSpec && (
                <p
                  style={{
                    fontSize: "8px",
                    color: "#555",
                    margin: "1px 0",
                    fontStyle: "italic",
                  }}
                >
                  {doctorSpec}
                </p>
              )}
              {doctorMobile && (
                <p
                  style={{
                    fontSize: "8px",
                    color: "#555",
                    margin: "4px 0 1px",
                  }}
                >
                  Mobile: {doctorMobile}
                </p>
              )}
              {doctorRegNo && (
                <p style={{ fontSize: "8px", color: "#555", margin: "1px 0" }}>
                  Reg. No. {doctorRegNo}
                </p>
              )}
            </div>

            {/* Centre logo / caduceus */}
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
                    src={clinicLogo}
                    alt="logo"
                    style={{ width: 90, height: 90, objectFit: "contain" }}
                  />
                ) : (
                  <Caduceus />
                )}
              </div>
            )}

            {/* Clinic */}
            <div style={{ textAlign: "right" }}>
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 800,
                  color: "#111",
                  margin: "0 0 2px",
                  lineHeight: 1.15,
                  fontFamily: "Georgia, serif",
                }}
              >
                {clinicName}
              </p>
              {clinicAddr && (
                <p
                  style={{
                    fontSize: "8.5px",
                    color: "#444",
                    margin: "2px 0",
                    lineHeight: 1.5,
                  }}
                >
                  {clinicAddr}
                  {clinicCity ? ", " + clinicCity : ""}
                  {clinicState ? ", " + clinicState : ""}
                </p>
              )}
              {clinicMobile && (
                <p
                  style={{ fontSize: "8.5px", color: "#444", margin: "2px 0" }}
                >
                  Mobile: {clinicMobile}
                </p>
              )}
              {clinicEmail && (
                <p style={{ fontSize: "8px", color: "#666", margin: "1px 0" }}>
                  {clinicEmail}
                </p>
              )}
              {clinicGSTIN && (
                <p
                  style={{ fontSize: "7.5px", color: "#888", margin: "1px 0" }}
                >
                  GSTIN: {clinicGSTIN}
                </p>
              )}
              {clinicDrugLicense && (
                <p
                  style={{ fontSize: "7.5px", color: "#888", margin: "1px 0" }}
                >
                  Drug Lic: {clinicDrugLicense}
                </p>
              )}
            </div>
          </div>

          {/* ── INVOICE LABEL + BILL META ── */}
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
              OP Consultation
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
                <b style={{ color: "#111" }}>{invoice.bill_no || "—"}</b>
              </span>
              <span>
                <b style={{ color: "#888", fontWeight: 600 }}>Date: </b>
                {fmtDate(invoice.date)}
              </span>
              <span>
                <b style={{ color: "#888", fontWeight: 600 }}>Doctor: </b>
                {doctorName}
              </span>
              {(invoice.op_token || invoice.token_number) && (
                <span
                  style={{
                    border: "1px solid #111",
                    padding: "1px 9px",
                    borderRadius: 20,
                    fontWeight: 800,
                    fontSize: "9px",
                  }}
                >
                  Token #{invoice.op_token || invoice.token_number}
                </span>
              )}
            </div>
          </div>

          {/* ── PATIENT INFO ROW — single ruled line like the pad ── */}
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
              {invoice.patient_name || "—"}
            </span>
            <span>
              <b>Age: </b>
              {invoice.age ? invoice.age + " yrs" : "—"}
            </span>
            <span>
              <b>Sex: </b>
              {invoice.gender === "M"
                ? "M"
                : invoice.gender === "F"
                  ? "F"
                  : invoice.gender || "—"}
            </span>
            <span>
              <b>DOB: </b>
              {fmtDate(invoice.date_of_birth)}
            </span>
            <span>
              <b>Date: </b>
              {fmtDate(invoice.date)}
            </span>
            {invoice.contact && (
              <span>
                <b>Contact: </b>
                {invoice.contact}
              </span>
            )}
            {(invoice.customer_address || invoice.address) && (
              <span>
                <b>Address: </b>
                {invoice.customer_address || invoice.address}
              </span>
            )}
          </div>

          {/* ── MAIN BODY — 2 columns like the pad
               Left col:  Vitals stacked vertically
               Right col: Observation · Diagnosis · Treatment + Medicines
          ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "120px 1fr",
              gap: 16,
              flex: 1,
            }}
          >
            {/* ── LEFT: VITALS ── */}
            <div style={{ borderRight: "1px solid #ddd", paddingRight: 12 }}>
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
                Vitals
              </p>

              {[
                {
                  label: "Wt.",
                  value: invoice.weight ? invoice.weight + " kg" : null,
                },
                {
                  label: "Temp.",
                  value: invoice.temperature
                    ? invoice.temperature + "°F"
                    : null,
                },
                {
                  label: "SpO₂",
                  value: invoice.spo2 ? invoice.spo2 + "%" : null,
                },
                { label: "BR", value: invoice.br ? invoice.br + "/min" : null },
                { label: "B.P.", value: invoice.blood_pressure || null },
                {
                  label: "Pulse",
                  value: invoice.pulse ? invoice.pulse + " bpm" : null,
                },
                {
                  label: "Ht.",
                  value: invoice.height ? invoice.height + " cm" : null,
                },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: 4,
                    marginBottom: 7,
                  }}
                >
                  <span
                    style={{
                      fontSize: "8.5px",
                      fontWeight: 700,
                      color: "#555",
                      width: 38,
                      flexShrink: 0,
                    }}
                  >
                    {label}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      borderBottom: "1px dotted #bbb",
                      paddingBottom: 1,
                    }}
                  />
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontWeight: 600,
                      color: "#111",
                      marginLeft: 4,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {value || "—"}
                  </span>
                </div>
              ))}
            </div>

            {/* ── RIGHT: CLINICAL ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Observation */}
              {invoice.observation && (
                <div>
                  <p
                    style={{
                      fontSize: "7.5px",
                      fontWeight: 800,
                      color: "#888",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      margin: "0 0 3px",
                    }}
                  >
                    C/o (Complaints)
                  </p>
                  <p
                    style={{
                      fontSize: "10px",
                      margin: 0,
                      color: "#111",
                      lineHeight: 1.6,
                    }}
                  >
                    {invoice.observation}
                  </p>
                  <div
                    style={{ borderBottom: "1px solid #ddd", marginTop: 4 }}
                  />
                </div>
              )}

              {/* Diagnosis */}
              {invoice.diagnosis && (
                <div>
                  <p
                    style={{
                      fontSize: "7.5px",
                      fontWeight: 800,
                      color: "#888",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      margin: "0 0 3px",
                    }}
                  >
                    Diagnosis (Dx)
                  </p>
                  <p
                    style={{
                      fontSize: "10px",
                      margin: 0,
                      color: "#111",
                      lineHeight: 1.6,
                    }}
                  >
                    {invoice.diagnosis}
                  </p>
                  <div
                    style={{ borderBottom: "1px solid #ddd", marginTop: 4 }}
                  />
                </div>
              )}

              {/* Treatment */}
              {invoice.treatment && (
                <div>
                  <p
                    style={{
                      fontSize: "7.5px",
                      fontWeight: 800,
                      color: "#888",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      margin: "0 0 3px",
                    }}
                  >
                    Treatment (Rx)
                  </p>
                  <p
                    style={{
                      fontSize: "10px",
                      margin: 0,
                      color: "#111",
                      lineHeight: 1.6,
                    }}
                  >
                    {invoice.treatment}
                  </p>
                  <div
                    style={{ borderBottom: "1px solid #ddd", marginTop: 4 }}
                  />
                </div>
              )}

              {/* Medicines */}
              {medicines.length > 0 && (
                <div>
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
                    Prescribed Medicines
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
                            padding: "3px 6px 3px 0",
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
                            padding: "3px 6px",
                            fontWeight: 700,
                            fontSize: "8px",
                            color: "#555",
                            width: "46%",
                          }}
                        >
                          Medicine
                        </th>
                        <th
                          style={{
                            textAlign: "center",
                            padding: "3px 6px",
                            fontWeight: 700,
                            fontSize: "8px",
                            color: "#555",
                            width: "12%",
                          }}
                        >
                          Days
                        </th>
                        <th
                          style={{
                            textAlign: "left",
                            padding: "3px 0 3px 6px",
                            fontWeight: 700,
                            fontSize: "8px",
                            color: "#555",
                          }}
                        >
                          Timing / Dosage
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {medicines.map((med, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid #eee" }}>
                          <td
                            style={{
                              padding: "4px 6px 4px 0",
                              color: "#888",
                              fontWeight: 600,
                            }}
                          >
                            {i + 1}.
                          </td>
                          <td style={{ padding: "4px 6px", fontWeight: 700 }}>
                            {med.medicine_name || "—"}
                          </td>
                          <td
                            style={{
                              padding: "4px 6px",
                              textAlign: "center",
                              color: "#555",
                            }}
                          >
                            {med.days || "—"}
                          </td>
                          <td
                            style={{ padding: "4px 0 4px 6px", color: "#555" }}
                          >
                            {med.timing || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Follow-up */}
              {invoice.followup == 1 && (
                <div style={{ marginTop: 4 }}>
                  <p
                    style={{
                      fontSize: "7.5px",
                      fontWeight: 800,
                      color: "#888",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      margin: "0 0 2px",
                    }}
                  >
                    Follow-Up
                  </p>
                  <p style={{ fontSize: "9.5px", margin: 0 }}>
                    Date: <b>{fmtDate(invoice.followup_date)}</b>
                  </p>
                </div>
              )}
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
            {["Patient / Attendant", "Receptionist", "Doctor's Signature"].map(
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
              {clinicCity || ""}
              {clinicCity ? " · " : ""}Thank you for visiting us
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
