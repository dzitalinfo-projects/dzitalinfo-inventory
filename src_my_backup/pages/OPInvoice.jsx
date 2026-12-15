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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        // ✅ Fetch OP Bill details using bill_no
        const opResponse = await axios.get(
          `${API_BASE}/opbill.php?bill_no=${op_num}`,
        );

        if (opResponse.data) {
          setInvoice(opResponse.data);
        } else {
          setError("Invoice not found");
        }

        // Fetch Company details
        const companyResponse = await axios.get(`${API_BASE}/company.php`);
        if (companyResponse.data.status === "success") {
          const companies = companyResponse.data.data || [];
          setCompany(companies[0] || null);
        }
      } catch (err) {
        setError("Failed to load invoice: " + err.message);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (op_num) {
      fetchData();
    }
  }, [op_num]);

  const handlePrint = () => {
    window.print();
  };

  const handleBack = () => {
    navigate(-1);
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

  // Parse medicines if stored as JSON string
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

  return (
    <div
      className="min-h-screen text-black"
      style={{
        background: "#ffffff",
        fontFamily: "Arial, sans-serif",
      }}
    >
      {/* Non-print controls */}
      <div className="no-print bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-4 flex gap-3 justify-center sticky top-0 z-50">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white transition"
        >
          <FiArrowLeft size={18} /> Back
        </button>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-semibold transition"
        >
          <FiPrinter size={18} /> Print
        </button>
      </div>

      {/* Invoice Content */}
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px" }}>
        {/* ==================== HEADER ==================== */}
        <div style={{ marginBottom: "20px", textAlign: "center" }}>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              margin: "0 0 4px 0",
            }}
          >
            {company?.company_name || "HOSPITAL / CLINIC NAME"}
          </h1>
          <p style={{ fontSize: "11px", margin: "2px 0", color: "#333" }}>
            {company?.address || "Address Line 1"}, {company?.city || "City"}
            {company?.state ? ", " + company.state : ""}
          </p>
          <p style={{ fontSize: "11px", margin: "2px 0", color: "#555" }}>
            Phone: {company?.proprietor_mobile || "XXXXXXXXXX"} | Reg. No:{" "}
            {company?.registration_number || "-"}
          </p>
        </div>

        {/* Invoice Title */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "16px",
            borderBottom: "2px solid #000",
            paddingBottom: "8px",
          }}
        >
          <h2
            style={{
              fontSize: "16px",
              fontWeight: "bold",
              margin: 0,
              textDecoration: "underline",
            }}
          >
            OP CONSULTATION INVOICE
          </h2>
        </div>

        {/* ==================== TOP SECTION: Bill & Date Info ==================== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            marginBottom: "16px",
          }}
        >
          {/* Left: Bill Details */}
          <div>
            <div style={{ marginBottom: "8px" }}>
              <span style={{ fontSize: "11px", fontWeight: "bold" }}>
                Bill No.:
              </span>
              <span style={{ fontSize: "11px", marginLeft: "8px" }}>
                {invoice.bill_no || "-"}
              </span>
            </div>
            <div style={{ marginBottom: "8px" }}>
              <span style={{ fontSize: "11px", fontWeight: "bold" }}>
                Bill Date:
              </span>
              <span style={{ fontSize: "11px", marginLeft: "8px" }}>
                {formatDate(invoice.date)}
              </span>
            </div>
            <div style={{ marginBottom: "8px" }}>
              <span style={{ fontSize: "11px", fontWeight: "bold" }}>
                Doctor:
              </span>
              <span style={{ fontSize: "11px", marginLeft: "8px" }}>
                {invoice.doctor_name || "-"}
              </span>
            </div>
          </div>

          {/* Right: Patient Details Box */}
          <div
            style={{
              border: "1px solid #999",
              padding: "8px",
              background: "#f9f9f9",
            }}
          >
            <p
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                margin: "0 0 6px 0",
                textDecoration: "underline",
              }}
            >
              PATIENT DETAILS
            </p>
            <table
              style={{
                width: "100%",
                fontSize: "10px",
                lineHeight: "1.4",
              }}
            >
              <tbody>
                <tr>
                  <td style={{ fontWeight: "bold", width: "50px" }}>Name:</td>
                  <td>{invoice.patient_name || "-"}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold" }}>DOB:</td>
                  <td>{formatDate(invoice.date_of_birth)}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold" }}>Age/Gender:</td>
                  <td>
                    {invoice.age || "-"} yrs / {invoice.gender || "-"}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold" }}>Contact:</td>
                  <td>{invoice.contact || "-"}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", verticalAlign: "top" }}>
                    Address:
                  </td>
                  <td>{invoice.customer_address || "-"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ==================== VITAL SIGNS SECTION ==================== */}
        <div
          style={{
            border: "1px solid #999",
            padding: "8px",
            marginBottom: "12px",
            background: "#f9f9f9",
          }}
        >
          <p
            style={{
              fontSize: "10px",
              fontWeight: "bold",
              margin: "0 0 6px 0",
              textDecoration: "underline",
            }}
          >
            VITAL SIGNS
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "12px",
            }}
          >
            <div>
              <p style={{ fontSize: "9px", fontWeight: "bold", margin: "0" }}>
                B.P.
              </p>
              <p style={{ fontSize: "10px", margin: "2px 0 0 0" }}>
                {invoice.blood_pressure || "-"}
              </p>
            </div>
            <div>
              <p style={{ fontSize: "9px", fontWeight: "bold", margin: "0" }}>
                TEMPERATURE
              </p>
              <p style={{ fontSize: "10px", margin: "2px 0 0 0" }}>
                {invoice.temperature || "-"}°F
              </p>
            </div>
            <div>
              <p style={{ fontSize: "9px", fontWeight: "bold", margin: "0" }}>
                PULSE
              </p>
              <p style={{ fontSize: "10px", margin: "2px 0 0 0" }}>
                {invoice.pulse || "-"} bpm
              </p>
            </div>
            <div>
              <p style={{ fontSize: "9px", fontWeight: "bold", margin: "0" }}>
                WEIGHT
              </p>
              <p style={{ fontSize: "10px", margin: "2px 0 0 0" }}>
                {invoice.weight || "-"} kg
              </p>
            </div>
          </div>
        </div>

        {/* ==================== CLINICAL ASSESSMENT ==================== */}
        <div
          style={{
            border: "1px solid #999",
            padding: "8px",
            marginBottom: "12px",
            background: "#f9f9f9",
          }}
        >
          <p
            style={{
              fontSize: "10px",
              fontWeight: "bold",
              margin: "0 0 6px 0",
              textDecoration: "underline",
            }}
          >
            CLINICAL ASSESSMENT
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "12px",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "9px",
                  fontWeight: "bold",
                  margin: "0 0 4px 0",
                }}
              >
                OBSERVATION
              </p>
              <p style={{ fontSize: "10px", margin: "0", lineHeight: "1.3" }}>
                {invoice.observation || "-"}
              </p>
            </div>
            <div>
              <p
                style={{
                  fontSize: "9px",
                  fontWeight: "bold",
                  margin: "0 0 4px 0",
                }}
              >
                DIAGNOSIS
              </p>
              <p style={{ fontSize: "10px", margin: "0", lineHeight: "1.3" }}>
                {invoice.diagnosis || "-"}
              </p>
            </div>
            <div>
              <p
                style={{
                  fontSize: "9px",
                  fontWeight: "bold",
                  margin: "0 0 4px 0",
                }}
              >
                TREATMENT
              </p>
              <p style={{ fontSize: "10px", margin: "0", lineHeight: "1.3" }}>
                {invoice.treatment || "-"}
              </p>
            </div>
          </div>
        </div>

        {/* ==================== MEDICINES TABLE ==================== */}
        {medicines.length > 0 && (
          <div style={{ marginBottom: "12px" }}>
            <p
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                margin: "0 0 6px 0",
                textDecoration: "underline",
              }}
            >
              PRESCRIBED MEDICINES
            </p>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "10px",
                border: "1px solid #999",
              }}
            >
              <thead>
                <tr style={{ background: "#f0f0f0" }}>
                  <th
                    style={{
                      border: "1px solid #999",
                      padding: "4px",
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    #
                  </th>
                  <th
                    style={{
                      border: "1px solid #999",
                      padding: "4px",
                      textAlign: "left",
                      fontWeight: "bold",
                    }}
                  >
                    Medicine Name
                  </th>
                  <th
                    style={{
                      border: "1px solid #999",
                      padding: "4px",
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    Qty
                  </th>
                  <th
                    style={{
                      border: "1px solid #999",
                      padding: "4px",
                      textAlign: "left",
                      fontWeight: "bold",
                    }}
                  >
                    Dosage / Timing
                  </th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((med, idx) => (
                  <tr
                    key={idx}
                    style={{
                      background: idx % 2 === 0 ? "#fff" : "#fafafa",
                    }}
                  >
                    <td
                      style={{
                        border: "1px solid #999",
                        padding: "4px",
                        textAlign: "center",
                      }}
                    >
                      {idx + 1}
                    </td>
                    <td
                      style={{
                        border: "1px solid #999",
                        padding: "4px",
                        textAlign: "left",
                      }}
                    >
                      {med.medicine_name || "-"}
                    </td>
                    <td
                      style={{
                        border: "1px solid #999",
                        padding: "4px",
                        textAlign: "center",
                      }}
                    >
                      {med.qty} {med.units || ""}
                    </td>
                    <td
                      style={{
                        border: "1px solid #999",
                        padding: "4px",
                        textAlign: "left",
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

        {/* ==================== FOLLOW-UP & FEES SECTION ==================== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            marginBottom: "12px",
          }}
        >
          {/* Follow-up */}
          <div
            style={{
              border: "1px solid #999",
              padding: "8px",
              background: "#f9f9f9",
            }}
          >
            <p
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                margin: "0 0 6px 0",
                textDecoration: "underline",
              }}
            >
              FOLLOW-UP
            </p>
            <p style={{ fontSize: "10px", margin: "0 0 4px 0" }}>
              <span style={{ fontWeight: "bold" }}>Required:</span>{" "}
              {invoice.followup == 1 ? "Yes" : "No"}
            </p>
            {invoice.followup == 1 && (
              <p style={{ fontSize: "10px", margin: "0" }}>
                <span style={{ fontWeight: "bold" }}>Follow-up Date:</span>{" "}
                {formatDate(invoice.followup_date)}
              </p>
            )}
          </div>

          {/* Consultation Fee */}
          <div
            style={{
              border: "2px solid #f59e0b",
              padding: "8px",
              background: "#fffacd",
            }}
          >
            <p
              style={{
                fontSize: "10px",
                fontWeight: "bold",
                margin: "0 0 6px 0",
                textDecoration: "underline",
              }}
            >
              CONSULTATION FEE
            </p>
            <p
              style={{
                fontSize: "14px",
                fontWeight: "bold",
                margin: "4px 0",
                color: "#000",
              }}
            >
              ₹{Number(consultationAmount).toFixed(2)}
            </p>
            <p style={{ fontSize: "9px", color: "#555", margin: "4px 0 0 0" }}>
              {numberToWords(Math.round(consultationAmount))}
            </p>
          </div>
        </div>

        {/* ==================== FOOTER ==================== */}
        <div
          style={{
            borderTop: "2px solid #000",
            paddingTop: "12px",
            marginTop: "16px",
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: "10px", color: "#555", margin: "0 0 4px 0" }}>
            This is a computer-generated invoice. No signature required.
          </p>
          <p style={{ fontSize: "9px", color: "#999", margin: "0" }}>
            {company?.city || "Location"} Jurisdiction Only
          </p>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            padding: 0;
            background: white;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
