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
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const opResponse = await axios.get(
          `${API_BASE}/opbill.php?bill_no=${op_num}`,
        );

        if (opResponse.data) {
          setInvoice(opResponse.data);

          if (opResponse.data.doctor_id || opResponse.data.doctor_name) {
            try {
              const doctorResponse = await axios.get(
                `${API_BASE}/CaseDetails.php?table=doctors&all=1`,
              );
              const doctorsData = doctorResponse.data;
              const doctors = Array.isArray(doctorsData)
                ? doctorsData
                : Array.isArray(doctorsData?.data)
                  ? doctorsData.data
                  : [];
              const matched = doctors.find(
                (d) =>
                  d.id == opResponse.data.doctor_id ||
                  d.name === opResponse.data.doctor_name,
              );
              setDoctor(matched || null);
            } catch {
              setDoctor(null);
            }
          }
        } else {
          setError("Invoice not found");
        }

        const companyResponse = await axios.get(`${API_BASE}/company.php`);
        if (companyResponse.data.status === "success") {
          const companies = companyResponse.data.data || [];
          setCompany(companies[0] || null);
        }
      } catch (err) {
        setError("Failed to load invoice: " + err.message);
      } finally {
        setLoading(false);
      }
    };

    if (op_num) fetchData();
  }, [op_num]);

  const handlePrint = () => window.print();
  const handleBack = () => navigate(-1);

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const numberToWords = (num) => {
    const ones = [
      "",
      "ONE",
      "TWO",
      "THREE",
      "FOUR",
      "FIVE",
      "SIX",
      "SEVEN",
      "EIGHT",
      "NINE",
      "TEN",
      "ELEVEN",
      "TWELVE",
      "THIRTEEN",
      "FOURTEEN",
      "FIFTEEN",
      "SIXTEEN",
      "SEVENTEEN",
      "EIGHTEEN",
      "NINETEEN",
    ];
    const tens = [
      "",
      "",
      "TWENTY",
      "THIRTY",
      "FORTY",
      "FIFTY",
      "SIXTY",
      "SEVENTY",
      "EIGHTY",
      "NINETY",
    ];
    if (num === 0) return "ZERO RUPEES ONLY";
    const inWords = (n) => {
      if (n === 0) return "";
      if (n < 20) return ones[n] + " ";
      if (n < 100)
        return (
          tens[Math.floor(n / 10)] + " " + (n % 10 ? ones[n % 10] + " " : "")
        );
      return ones[Math.floor(n / 100)] + " HUNDRED " + inWords(n % 100);
    };
    let result = "";
    if (num >= 10000000) {
      result += inWords(Math.floor(num / 10000000)) + "CRORE ";
      num %= 10000000;
    }
    if (num >= 100000) {
      result += inWords(Math.floor(num / 100000)) + "LAKH ";
      num %= 100000;
    }
    if (num >= 1000) {
      result += inWords(Math.floor(num / 1000)) + "THOUSAND ";
      num %= 1000;
    }
    result += inWords(num);
    return result.trim() + " RUPEES ONLY";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin mb-4">
            <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full mx-auto"></div>
          </div>
          <p className="text-slate-400">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6 flex items-center justify-center">
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-6 max-w-md text-center">
          <p className="text-red-300 font-semibold mb-4">{error}</p>
          <button
            onClick={handleBack}
            className="px-4 py-2 bg-red-700 hover:bg-red-600 rounded text-white transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">No invoice data found</p>
          <button
            onClick={handleBack}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  let medicines = [];
  try {
    if (invoice.tests) {
      medicines =
        typeof invoice.tests === "string"
          ? JSON.parse(invoice.tests)
          : invoice.tests;
    } else if (invoice.medicines) {
      medicines =
        typeof invoice.medicines === "string"
          ? JSON.parse(invoice.medicines)
          : invoice.medicines;
    }
  } catch (e) {
    medicines = [];
  }

  const consultationAmount = parseFloat(invoice.amount || 0);
  const discountAmount = parseFloat(invoice.disc_amt || 0);
  const finalAmount = parseFloat(invoice.to_pay || consultationAmount);

  const doctorName = doctor?.name || invoice.doctor_name || "Doctor Name";
  const doctorQualification = doctor?.qualification || "";
  const doctorSpecialization = doctor?.specialization || "";
  const doctorMobile = doctor?.mobile_number || "";
  const doctorRegNo = doctor?.reg_no || doctor?.registration_number || "";

  const clinicName = company?.company_name || "CLINIC / HOSPITAL";
  const clinicAddress = company?.adress || company?.address || "";
  const clinicCity = company?.city || "";
  const clinicState = company?.state || "";
  const clinicMobile = company?.proprietor_mobile || "";
  const clinicEmail = company?.email || "";
  const clinicGSTIN = company?.gstin_number || "";
  const clinicDrugLicense = company?.drug_license || "";
  const clinicLogo = company?.company_logo || null;
  const showLogo = company?.show_logo !== "0";

  /* ─── Vital helper ─── */
  const Vital = ({ label, value, unit }) => (
    <td style={{ padding: "5px 8px", verticalAlign: "top", width: "14.28%" }}>
      <div
        style={{
          border: "1px solid #c8d8e8",
          borderRadius: "6px",
          padding: "5px 6px",
          textAlign: "center",
          background: "#f7fafd",
        }}
      >
        <div
          style={{
            fontSize: "7px",
            fontWeight: "700",
            color: "#003087",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginBottom: "2px",
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: "13px",
            fontWeight: "bold",
            color: "#1a1a2e",
            lineHeight: 1,
          }}
        >
          {value || "—"}
        </div>
        {unit && (
          <div style={{ fontSize: "7px", color: "#666", marginTop: "1px" }}>
            {unit}
          </div>
        )}
      </div>
    </td>
  );

  return (
    <div style={{ margin: 0, padding: 0, background: "#e8edf2" }}>
      {/* ── CONTROL BAR (no-print) ── */}
      <div
        className="no-print"
        style={{
          background: "#1a1a2e",
          padding: "14px 24px",
          display: "flex",
          gap: "12px",
          justifyContent: "center",
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 50,
          borderBottom: "2px solid #c0392b",
        }}
      >
        <button
          onClick={handleBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "9px 18px",
            background: "transparent",
            color: "#aaa",
            border: "1px solid #444",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "500",
            transition: "all 0.2s",
          }}
        >
          <FiArrowLeft size={15} /> Back
        </button>
        <button
          onClick={handlePrint}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "9px 22px",
            background: "#c0392b",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "700",
            letterSpacing: "0.4px",
          }}
        >
          <FiPrinter size={15} /> Print Invoice
        </button>
      </div>

      {/* ── A4 PAGE ── */}
      <div
        style={{
          width: "8.27in",
          minHeight: "11.69in",
          margin: "16px auto",
          background: "#fff",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          color: "#000",
          fontFamily: "'Times New Roman', Times, serif",
          lineHeight: "1.35",
          boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* subtle watermark lines */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(0,48,135,0.025) 27px, rgba(0,48,135,0.025) 28px)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />

        {/* Blue left accent bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: "6px",
            background:
              "linear-gradient(180deg, #003087 0%, #1a6cc0 50%, #003087 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            width: "6px",
            background:
              "linear-gradient(180deg, #c0392b 0%, #e74c3c 50%, #c0392b 100%)",
          }}
        />

        <div
          style={{
            margin: "0 6px",
            padding: "0.3in 0.35in 0.35in 0.35in",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* ════════════════════════════════════════
              PRESCRIPTION-STYLE HEADER
              Doctor | BIG LOGO | Clinic
              ════════════════════════════════════════ */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 130px 1fr",
              gap: "10px",
              alignItems: "center",
              borderBottom: "3px double #003087",
              paddingBottom: "10px",
              marginBottom: "8px",
            }}
          >
            {/* LEFT — Doctor */}
            <div style={{ paddingRight: "10px" }}>
              <p
                style={{
                  fontSize: "16px",
                  fontWeight: "bold",
                  color: "#c0392b",
                  margin: "0 0 3px 0",
                  lineHeight: 1.2,
                  fontFamily: "'Georgia', serif",
                }}
              >
                {doctorName}
              </p>
              {doctorQualification && (
                <p
                  style={{
                    fontSize: "9px",
                    margin: "2px 0",
                    color: "#003087",
                    fontWeight: "700",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  {doctorQualification}
                </p>
              )}
              {doctorSpecialization && (
                <p
                  style={{
                    fontSize: "8.5px",
                    margin: "1px 0",
                    color: "#333",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  {doctorSpecialization}
                </p>
              )}
              {doctorMobile && (
                <p
                  style={{
                    fontSize: "8px",
                    margin: "3px 0 0 0",
                    color: "#555",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  📞 {doctorMobile}
                </p>
              )}
              {doctorRegNo && (
                <p
                  style={{
                    fontSize: "8px",
                    margin: "1px 0",
                    color: "#555",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  Reg. No. {doctorRegNo}
                </p>
              )}
            </div>

            {/* CENTER — BIG LOGO */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {showLogo && clinicLogo ? (
                <img
                  src={clinicLogo}
                  alt="Clinic Logo"
                  style={{
                    width: "110px",
                    height: "110px",
                    objectFit: "contain",
                  }}
                />
              ) : (
                /* Big Caduceus SVG */
                <svg
                  width="100"
                  height="120"
                  viewBox="0 0 60 72"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Staff */}
                  <rect
                    x="28"
                    y="6"
                    width="4"
                    height="58"
                    rx="2"
                    fill="#003087"
                  />
                  {/* Wings */}
                  <path
                    d="M30 10 Q6 4 4 20 Q4 30 30 27"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M30 10 Q54 4 56 20 Q56 30 30 27"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Wing feather left */}
                  <path
                    d="M8 14 Q14 10 20 16"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M5 20 Q11 17 17 22"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  {/* Wing feather right */}
                  <path
                    d="M52 14 Q46 10 40 16"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M55 20 Q49 17 43 22"
                    fill="none"
                    stroke="#003087"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  {/* Snake 1 */}
                  <path
                    d="M30 27 Q12 33 14 42 Q16 51 30 50 Q44 50 46 59 Q48 67 30 66"
                    fill="none"
                    stroke="#c0392b"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Snake 2 */}
                  <path
                    d="M30 27 Q48 33 46 42 Q44 51 30 50 Q16 50 14 59 Q12 67 30 66"
                    fill="none"
                    stroke="#c0392b"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Snake heads */}
                  <circle cx="26.5" cy="66" r="3" fill="#c0392b" />
                  <circle cx="33.5" cy="66" r="3" fill="#c0392b" />
                  <circle cx="25.5" cy="65" r="1" fill="#fff" />
                  <circle cx="32.5" cy="65" r="1" fill="#fff" />
                  {/* Top orb */}
                  <circle cx="30" cy="7" r="5" fill="#003087" />
                  <circle cx="30" cy="7" r="2.5" fill="#fff" />
                  <circle cx="30" cy="7" r="1" fill="#003087" />
                </svg>
              )}
              <p
                style={{
                  fontSize: "7.5px",
                  color: "#003087",
                  fontWeight: "700",
                  textAlign: "center",
                  marginTop: "3px",
                  letterSpacing: "0.5px",
                  fontFamily: "'Arial', sans-serif",
                  lineHeight: 1.2,
                  maxWidth: "110px",
                }}
              >
                {clinicName}
              </p>
            </div>

            {/* RIGHT — Clinic */}
            <div style={{ paddingLeft: "10px", textAlign: "right" }}>
              <p
                style={{
                  fontSize: "15px",
                  fontWeight: "bold",
                  color: "#c0392b",
                  margin: "0 0 3px 0",
                  lineHeight: 1.2,
                  fontFamily: "'Georgia', serif",
                }}
              >
                {clinicName}
              </p>
              {clinicAddress && (
                <p
                  style={{
                    fontSize: "8.5px",
                    margin: "2px 0",
                    color: "#333",
                    lineHeight: 1.4,
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  {clinicAddress}
                  {clinicCity ? ", " + clinicCity : ""}
                  {clinicState ? ", " + clinicState : ""}
                </p>
              )}
              {clinicMobile && (
                <p
                  style={{
                    fontSize: "8.5px",
                    margin: "2px 0 0 0",
                    color: "#333",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  📞 {clinicMobile}
                </p>
              )}
              {clinicEmail && (
                <p
                  style={{
                    fontSize: "8px",
                    margin: "1px 0",
                    color: "#555",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  ✉ {clinicEmail}
                </p>
              )}
              {clinicGSTIN && (
                <p
                  style={{
                    fontSize: "7.5px",
                    margin: "1px 0",
                    color: "#666",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  GSTIN: {clinicGSTIN}
                </p>
              )}
              {clinicDrugLicense && (
                <p
                  style={{
                    fontSize: "7.5px",
                    margin: "1px 0",
                    color: "#666",
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  Drug Lic: {clinicDrugLicense}
                </p>
              )}
            </div>
          </div>

          {/* ── INVOICE TITLE BANNER ── */}
          <div
            style={{
              textAlign: "center",
              background: "#003087",
              color: "#fff",
              padding: "4px 0",
              borderRadius: "3px",
              marginBottom: "8px",
            }}
          >
            <h2
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                margin: 0,
                letterSpacing: "2px",
                fontFamily: "'Arial', sans-serif",
                textTransform: "uppercase",
              }}
            >
              OP Consultation Invoice
            </h2>
          </div>

          {/* ── BILL & PATIENT INFO ── */}
          <table
            style={{
              width: "100%",
              marginBottom: "8px",
              borderCollapse: "collapse",
              border: "1px solid #b0c4de",
              fontSize: "9.5px",
            }}
          >
            <tbody>
              <tr>
                {/* Bill info */}
                <td
                  style={{
                    width: "38%",
                    padding: "7px 10px",
                    verticalAlign: "top",
                    borderRight: "1px solid #b0c4de",
                  }}
                >
                  <div style={{ marginBottom: "3px" }}>
                    <strong>Bill No:</strong>{" "}
                    <span style={{ color: "#003087", fontWeight: "bold" }}>
                      {invoice.bill_no || "-"}
                    </span>
                  </div>
                  <div style={{ marginBottom: "3px" }}>
                    <strong>Date:</strong> {formatDate(invoice.date)}
                  </div>
                  <div>
                    <strong>Consulting Doctor:</strong>{" "}
                    <span style={{ color: "#c0392b", fontWeight: "600" }}>
                      {doctorName}
                    </span>
                  </div>
                  {invoice.op_token && (
                    <div style={{ marginTop: "3px" }}>
                      <strong>Token:</strong>{" "}
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: "bold",
                          color: "#c0392b",
                        }}
                      >
                        #{invoice.op_token}
                      </span>
                    </div>
                  )}
                </td>
                {/* Patient info */}
                <td
                  style={{
                    width: "62%",
                    padding: "7px 10px",
                    verticalAlign: "top",
                    background: "#f9fbfe",
                  }}
                >
                  <div
                    style={{
                      fontSize: "8px",
                      fontWeight: "bold",
                      color: "#003087",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                      marginBottom: "4px",
                      borderBottom: "1px solid #dde8f5",
                      paddingBottom: "3px",
                    }}
                  >
                    Patient Details
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "2px 12px",
                    }}
                  >
                    <div>
                      <strong>Name:</strong> {invoice.patient_name || "-"}
                    </div>
                    <div>
                      <strong>DOB:</strong> {formatDate(invoice.date_of_birth)}
                    </div>
                    <div>
                      <strong>Age:</strong> {invoice.age || "-"} yrs
                    </div>
                    <div>
                      <strong>Gender:</strong>{" "}
                      {invoice.gender === "M"
                        ? "Male"
                        : invoice.gender === "F"
                          ? "Female"
                          : invoice.gender || "-"}
                    </div>
                    <div>
                      <strong>Contact:</strong> {invoice.contact || "-"}
                    </div>
                    <div>
                      <strong>Address:</strong>{" "}
                      {invoice.customer_address || invoice.address || "-"}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* ── VITAL SIGNS — 7 boxes including SpO2 & BR ── */}
          <div style={{ marginBottom: "8px" }}>
            <div
              style={{
                fontSize: "8px",
                fontWeight: "bold",
                color: "#003087",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "4px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span style={{ flex: 1, height: "1px", background: "#b0c4de" }} />
              Vital Signs
              <span style={{ flex: 1, height: "1px", background: "#b0c4de" }} />
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                <tr>
                  <Vital
                    label="B.P."
                    value={invoice.blood_pressure}
                    unit="mmHg"
                  />
                  <Vital label="Temp." value={invoice.temperature} unit="°F" />
                  <Vital label="Pulse" value={invoice.pulse} unit="bpm" />
                  <Vital label="Weight" value={invoice.weight} unit="kg" />
                  <Vital label="Height" value={invoice.height} unit="cm" />
                  <Vital
                    label="SpO₂"
                    value={invoice.spo2 ? invoice.spo2 + "%" : null}
                    unit="O₂ Sat"
                  />
                  <Vital label="B.R." value={invoice.br} unit="/min" />
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── CLINICAL ASSESSMENT ── */}
          <div style={{ marginBottom: "8px" }}>
            <div
              style={{
                fontSize: "8px",
                fontWeight: "bold",
                color: "#003087",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "4px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span style={{ flex: 1, height: "1px", background: "#b0c4de" }} />
              Clinical Assessment
              <span style={{ flex: 1, height: "1px", background: "#b0c4de" }} />
            </div>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                border: "1px solid #b0c4de",
                fontSize: "9.5px",
              }}
            >
              <thead>
                <tr style={{ background: "#eef4fb" }}>
                  <th
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "4px 8px",
                      textAlign: "left",
                      fontSize: "8px",
                      fontWeight: "bold",
                      color: "#003087",
                      width: "33%",
                    }}
                  >
                    Chief Complaints / Observation
                  </th>
                  <th
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "4px 8px",
                      textAlign: "left",
                      fontSize: "8px",
                      fontWeight: "bold",
                      color: "#003087",
                      width: "33%",
                    }}
                  >
                    Diagnosis
                  </th>
                  <th
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "4px 8px",
                      textAlign: "left",
                      fontSize: "8px",
                      fontWeight: "bold",
                      color: "#003087",
                      width: "34%",
                    }}
                  >
                    Treatment Plan
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "6px 8px",
                      verticalAlign: "top",
                      minHeight: "40px",
                      lineHeight: 1.4,
                    }}
                  >
                    {invoice.observation || "-"}
                  </td>
                  <td
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "6px 8px",
                      verticalAlign: "top",
                      lineHeight: 1.4,
                    }}
                  >
                    {invoice.diagnosis || "-"}
                  </td>
                  <td
                    style={{
                      border: "1px solid #b0c4de",
                      padding: "6px 8px",
                      verticalAlign: "top",
                      lineHeight: 1.4,
                    }}
                  >
                    {invoice.treatment || "-"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── PRESCRIBED MEDICINES ── */}
          {medicines && medicines.length > 0 && (
            <div style={{ marginBottom: "8px" }}>
              <div
                style={{
                  fontSize: "8px",
                  fontWeight: "bold",
                  color: "#003087",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "4px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span
                  style={{ flex: 1, height: "1px", background: "#b0c4de" }}
                />
                Prescribed Medicines
                <span
                  style={{ flex: 1, height: "1px", background: "#b0c4de" }}
                />
              </div>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  border: "1px solid #b0c4de",
                  fontSize: "9px",
                }}
              >
                <thead>
                  <tr style={{ background: "#003087", color: "#fff" }}>
                    <th
                      style={{
                        border: "1px solid #224d99",
                        padding: "3px 6px",
                        width: "7%",
                        textAlign: "center",
                      }}
                    >
                      #
                    </th>
                    <th
                      style={{
                        border: "1px solid #224d99",
                        padding: "3px 6px",
                        width: "42%",
                        textAlign: "left",
                      }}
                    >
                      Medicine Name
                    </th>
                    <th
                      style={{
                        border: "1px solid #224d99",
                        padding: "3px 6px",
                        width: "15%",
                        textAlign: "center",
                      }}
                    >
                      Days
                    </th>
                    <th
                      style={{
                        border: "1px solid #224d99",
                        padding: "3px 6px",
                        width: "36%",
                        textAlign: "left",
                      }}
                    >
                      Timing / Instructions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((med, idx) => (
                    <tr
                      key={idx}
                      style={{ background: idx % 2 === 0 ? "#fff" : "#f5f9fe" }}
                    >
                      <td
                        style={{
                          border: "1px solid #c8d8ec",
                          padding: "3px 6px",
                          textAlign: "center",
                        }}
                      >
                        {idx + 1}
                      </td>
                      <td
                        style={{
                          border: "1px solid #c8d8ec",
                          padding: "3px 6px",
                          fontWeight: "600",
                        }}
                      >
                        {med.medicine_name || "-"}
                      </td>
                      <td
                        style={{
                          border: "1px solid #c8d8ec",
                          padding: "3px 6px",
                          textAlign: "center",
                        }}
                      >
                        {med.days || "-"}
                      </td>
                      <td
                        style={{
                          border: "1px solid #c8d8ec",
                          padding: "3px 6px",
                        }}
                      >
                        {med.timing || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── FOLLOW-UP & FEE ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
              marginBottom: "8px",
              marginTop: "auto",
            }}
          >
            {/* Follow-up */}
            <div
              style={{
                border: "1px solid #b0c4de",
                borderRadius: "5px",
                padding: "8px 10px",
                background: "#f9fbfe",
              }}
            >
              <p
                style={{
                  fontSize: "8px",
                  fontWeight: "bold",
                  color: "#003087",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  margin: "0 0 5px 0",
                  borderBottom: "1px solid #dde8f5",
                  paddingBottom: "3px",
                }}
              >
                Follow-Up
              </p>
              <p style={{ margin: "0 0 2px 0", fontSize: "9.5px" }}>
                <strong>Required:</strong>{" "}
                {invoice.followup == 1 ? "✓ Yes" : "✗ No"}
              </p>
              {invoice.followup == 1 && (
                <p style={{ margin: "0", fontSize: "9.5px" }}>
                  <strong>Date:</strong> {formatDate(invoice.followup_date)}
                </p>
              )}
            </div>

            {/* Fee */}
            <div
              style={{
                border: "2px solid #c0392b",
                borderRadius: "5px",
                padding: "8px 10px",
                background: "#fff8f8",
                textAlign: "right",
              }}
            >
              <p
                style={{
                  fontSize: "8px",
                  fontWeight: "bold",
                  color: "#c0392b",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  margin: "0 0 5px 0",
                  borderBottom: "1px solid #f5c8c0",
                  paddingBottom: "3px",
                }}
              >
                Consultation Fee
              </p>
              <p
                style={{
                  fontSize: "22px",
                  fontWeight: "bold",
                  color: "#c0392b",
                  margin: "2px 0",
                  lineHeight: 1,
                }}
              >
                ₹ {Number(finalAmount).toFixed(2)}
              </p>
              {discountAmount > 0 && (
                <p style={{ fontSize: "8px", color: "#666", margin: "2px 0" }}>
                  After ₹{discountAmount.toFixed(2)} discount
                </p>
              )}
              <p
                style={{
                  fontSize: "7px",
                  color: "#555",
                  marginTop: "4px",
                  lineHeight: 1.2,
                  fontStyle: "italic",
                }}
              >
                {numberToWords(Math.round(finalAmount))}
              </p>
            </div>
          </div>

          {/* ── SIGNATURE AREA ── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            {[
              "Patient / Attendant Signature",
              "Receptionist",
              "Doctor's Signature",
            ].map((label) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div
                  style={{
                    height: "32px",
                    borderBottom: "1px solid #888",
                    marginBottom: "3px",
                  }}
                />
                <p
                  style={{
                    fontSize: "7.5px",
                    color: "#555",
                    margin: 0,
                    fontFamily: "'Arial', sans-serif",
                  }}
                >
                  {label}
                </p>
              </div>
            ))}
          </div>

          {/* ── FOOTER ── */}
          <div
            style={{
              borderTop: "2px solid #003087",
              paddingTop: "5px",
              textAlign: "center",
            }}
          >
            <p
              style={{
                fontSize: "8px",
                margin: "1px 0",
                color: "#333",
                fontFamily: "'Arial', sans-serif",
              }}
            >
              This is a computer-generated invoice. No signature required unless
              marked above.
            </p>
            <p
              style={{
                fontSize: "7px",
                margin: "0",
                color: "#888",
                fontFamily: "'Arial', sans-serif",
              }}
            >
              {clinicCity
                ? clinicCity + " Jurisdiction Only"
                : "Jurisdiction as applicable"}{" "}
              &nbsp;|&nbsp; Thank you for visiting {clinicName}
            </p>
          </div>
        </div>
      </div>

      {/* ── PRINT STYLES ── */}
      <style>{`
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: white !important; }
          .no-print { display: none !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          @page { size: A4; margin: 0 !important; }
        }
      `}</style>
    </div>
  );
}
