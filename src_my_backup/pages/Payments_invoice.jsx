import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../config";

function numberToWords(num) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convert(n) {
    if (n === 0) return "";
    if (n < 20) return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "") + " ";
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred " + convert(n % 100);
    if (n < 100000) return convert(Math.floor(n / 1000)) + "Thousand " + convert(n % 1000);
    if (n < 10000000) return convert(Math.floor(n / 100000)) + "Lakh " + convert(n % 100000);
    return convert(Math.floor(n / 10000000)) + "Crore " + convert(n % 10000000);
  }

  const intPart = Math.floor(Math.abs(num));
  const decPart = Math.round((Math.abs(num) - intPart) * 100);
  let result = convert(intPart).trim() || "Zero";
  result += " Only";
  if (decPart > 0) result += ` and ${convert(decPart).trim()} Paise`;
  return result;
}

export default function PaymentsInvoice() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [recRes, compRes] = await Promise.all([
        axios.get(`${API_BASE}/payments_receipts.php?action=get_by_id&id=${id}`),
        axios.get(`${API_BASE}/company.php?action=get`),
      ]);
      if (recRes.data.status === "success") setRecord(recRes.data.data);
      else setError("Record not found");
      if (compRes.data.status === "success") setCompany(compRes.data.data);
    } catch (err) {
      setError("Error loading data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] to-[#1a1f2e] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading voucher...</p>
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] to-[#1a1f2e] flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error || "Record not found"}</p>
          <button onClick={() => navigate(-1)} className="px-6 py-2 bg-slate-700 rounded-lg text-white">← Back</button>
        </div>
      </div>
    );
  }

  const amount = parseFloat(record.amount || 0);

  return (
    <>
      {/* ── Screen Controls (hidden on print) ── */}
      <div className="print:hidden bg-[#0a0f14] border-b border-slate-700 px-6 py-3 flex items-center gap-4 sticky top-0 z-10">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-sm font-medium transition flex items-center gap-2"
        >
          ← Back
        </button>
        <h1 className="text-white font-semibold text-lg">Payment Voucher - A4 Print</h1>
        <button
          onClick={handlePrint}
          className="ml-auto px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white text-sm font-medium hover:shadow-lg hover:shadow-blue-500/50 transition flex items-center gap-2"
        >
          🖨️ Print A4
        </button>
      </div>

      {/* ── Print Styles ── */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body { background: white !important; }
          .print\\:hidden { display: none !important; }
          .voucher-wrapper { box-shadow: none !important; }
        }
        @media screen {
          .voucher-wrapper { box-shadow: 0 4px 32px rgba(0,0,0,0.4); }
        }
      `}</style>

      {/* ── Voucher Page ── */}
      <div className="min-h-screen bg-gray-100 py-8 px-4 print:bg-white print:p-0 print:min-h-0">
        <div
          className="voucher-wrapper bg-white mx-auto"
          style={{ width: "210mm", minHeight: "297mm", fontFamily: "Arial, sans-serif", color: "#000", fontSize: "13px", padding: "16mm" }}
        >

          {/* Company Header */}
          <div style={{ textAlign: "center", marginBottom: "6px" }}>
            <div style={{ fontSize: "22px", fontWeight: "bold", letterSpacing: "1px", textTransform: "uppercase" }}>
              {company?.company_name || "PHARMACY"}
            </div>
            {/* {company?.proprietor_name && (
              <div style={{ fontSize: "12px", color: "#444", marginTop: "1px" }}>
                Proprietor: {company.proprietor_name}
              </div>
            )} */}
            <div style={{ fontSize: "12px", color: "#444", marginTop: "2px" }}>
              {[company?.adress, company?.city, company?.state, company?.country].filter(Boolean).join(", ")}
            </div>
            {(company?.gstin_number || company?.drug_license || company?.food_license) && (
              <div style={{ fontSize: "11px", color: "#555", marginTop: "1px" }}>
                {company?.gstin_number ? `GSTIN: ${company.gstin_number}` : ""}
                {/* {company?.drug_license ? `  |  Drug Lic: ${company.drug_license}` : ""}
                {company?.food_license ? `  |  Food Lic: ${company.food_license}` : ""} */}
              </div>
            )}
            {company?.proprietor_mobile && (
              <div style={{ fontSize: "11px", color: "#555" }}>
                {/* Mobile: {company.proprietor_mobile} */}
              </div>
            )}
            {(company?.bank || company?.account_number || company?.ifsc_code) && (
              <div style={{ fontSize: "11px", color: "#555", marginTop: "1px" }}>
                {/* {company?.bank ? `Bank: ${company.bank}` : ""}
                {company?.account_number ? `  |  A/C: ${company.account_number}` : ""}
                {company?.ifsc_code ? `  |  IFSC: ${company.ifsc_code}` : ""} */}
              </div>
            )}
            {company?.upi_number && (
              <div style={{ fontSize: "11px", color: "#555", marginTop: "1px" }}>
                {/* UPI: {company.upi_number} */}
              </div>
            )}
          </div>

          {/* Title */}
          <div style={{ textAlign: "center", marginBottom: "16px" }}>
            <span style={{ fontSize: "15px", fontWeight: "bold", textDecoration: "underline", textTransform: "uppercase", letterSpacing: "2px" }}>
              {record.payment_type === "Credit" ? "RECEIPT VOUCHER" : "PAYMENT VOUCHER"}
            </span>
          </div>

          {/* Divider */}
          <div style={{ borderTop: "2px solid #000", marginBottom: "14px" }}></div>

          {/* Voucher No & Date Row */}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
            <div><strong>Voucher No:</strong> {record.rec_no || "-"}</div>
            <div><strong>Date:</strong> {record.invoice_date || "-"}</div>
          </div>

          {/* Account */}
          <div style={{ marginBottom: "14px" }}>
            <strong>Account:</strong> {record.account_name || "-"}
          </div>

          {/* Remark */}
          {record.remark && (
            <div style={{ marginBottom: "14px" }}>
              <strong>Remark:</strong> {record.remark}
            </div>
          )}

          {/* Divider */}
          <div style={{ borderTop: "1px solid #ccc", marginBottom: "14px" }}></div>

          {/* Amount Table */}
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "16px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f0f0f0" }}>
                <th style={{ border: "1px solid #999", padding: "8px 12px", textAlign: "left", fontWeight: "bold" }}>Description</th>
                <th style={{ border: "1px solid #999", padding: "8px 12px", textAlign: "right", fontWeight: "bold", width: "180px" }}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: "1px solid #999", padding: "8px 12px" }}>
                  {record.payment_type === "Credit" ? "Receipt Received" : "Payment Made"}
                  {record.remark ? ` - ${record.remark}` : ""}
                </td>
                <td style={{ border: "1px solid #999", padding: "8px 12px", textAlign: "right" }}>
                  {amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
              <tr style={{ backgroundColor: "#f8f8f8" }}>
                <td style={{ border: "1px solid #999", padding: "8px 12px", fontWeight: "bold", textAlign: "right" }}>Total</td>
                <td style={{ border: "1px solid #999", padding: "8px 12px", fontWeight: "bold", textAlign: "right" }}>
                  {amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>

          {/* In Words & Mode */}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px", fontSize: "13px" }}>
            <div><strong>In Words:</strong> {numberToWords(amount)}</div>
            <div><strong>Mode:</strong> {record.payment_mode || "Cash"}</div>
          </div>

          {/* Payment Type Badge */}
          <div style={{ marginBottom: "30px" }}>
            <strong>Type:</strong>{" "}
            <span style={{
              padding: "2px 12px", borderRadius: "4px", fontSize: "12px", fontWeight: "bold",
              backgroundColor: record.payment_type === "Debit" ? "#d1fae5" : "#fee2e2",
              color: record.payment_type === "Debit" ? "#065f46" : "#991b1b",
              border: `1px solid ${record.payment_type === "Debit" ? "#6ee7b7" : "#fca5a5"}`
            }}>
              {record.payment_type || "Debit"}
            </span>
          </div>

          <div style={{ minHeight: "60px" }}></div>

          {/* Signatures */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "40px", paddingTop: "12px", borderTop: "1px solid #ddd" }}>
            <div style={{ fontWeight: "bold" }}>Receiver's Sign</div>
            <div style={{ fontWeight: "bold" }}>Authorised Signatory</div>
          </div>

          {/* Footer - terms_and_conditions from DB */}
          {company?.terms_and_conditions && (
            <div style={{ marginTop: "20px", fontSize: "10px", color: "#666", borderTop: "1px dashed #ccc", paddingTop: "8px" }}>
              <strong>Terms:</strong> {company.terms_and_conditions}
            </div>
          )}
        </div>
      </div>
    </>
  );
}