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
  const [company, setCompany] = useState({
    company_name: "Dzitalinfo",
    adress: "15-3, Kammaveedhi, Vizianagaram",
    city: "SALURU",
    state: "Andhra Pradesh",
    country: "India",
    proprietor_mobile: "8019726260",
    gstin_number: "37BGZPK3137N1ZJ",
    food_license: "123",
    account_number: "75680500001451",
    terms_and_conditions: "For Technical Support https://www.dzitalinfo.com"
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasHistory, setHasHistory] = useState(false);

  const queryParams = new URLSearchParams(window.location.search);
  const clientCode = queryParams.get("client_code") || localStorage.getItem("client_code") || "mpdggnaz_dzitalinfo_inventory";

  useEffect(() => {
    if (window.history.length > 1) {
      setHasHistory(true);
    }
    fetchData();
  }, [id]);

  const fetchData = async () => {
  try {
    setLoading(true);

    const [recRes, compRes] = await Promise.all([
      axios.get(`${API_BASE}/payments_receipts.php`, {
        params: { action: "get_by_id", id, client_code: clientCode }
      }),
      axios.get(`${API_BASE}/company.php`, {
        params: { client_code: clientCode }
      }).catch(() => null)
    ]);

    if (recRes.data && recRes.data.status === "success") {
      setRecord(recRes.data.data);
    } else {
      setError("Record not found");
    }

    if (compRes && compRes.data && compRes.data.status === "success") {
      const rawComp = compRes.data.data;
      const compObj = Array.isArray(rawComp) ? rawComp[0] || {} : rawComp || {};
      if (compObj && compObj.company_name) {
        setCompany(prev => ({ ...prev, ...compObj }));
      }
    }
  } catch (err) {
    console.error("Using fallback company details due to fetch error:", err);
  } finally {
    setLoading(false);
  }
};

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0f14] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading voucher...</p>
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen bg-[#0a0f14] flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error || "Record not found"}</p>
          {hasHistory && (
            <button onClick={() => navigate(-1)} className="px-6 py-2 bg-slate-700 rounded-lg text-white">← Back</button>
          )}
        </div>
      </div>
    );
  }

  const cashAmt = parseFloat(record.paid_amount || record.amount || 0);
  const onlineAmt = parseFloat(record.online_amount || 0);
  const totalAmount = cashAmt + onlineAmt;

  return (
    <div className="bg-gray-100 min-h-screen p-4 print:bg-white print:p-0">
      <div className="print:hidden max-w-[210mm] mx-auto mb-4 flex items-center gap-4">
        {hasHistory && (
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-sm font-medium transition"
          >
            ← Back
          </button>
        )}
        <h1 className="text-gray-800 font-semibold text-lg">Payment Voucher - A4 Print</h1>
        <button
          onClick={handlePrint}
          className="ml-auto px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white text-sm font-medium hover:shadow-lg transition flex items-center gap-2"
        >
          🖨️ Print A4
        </button>
      </div>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body { background: white !important; }
          .print\\:hidden { display: none !important; }
          .voucher-wrapper { box-shadow: none !important; margin: 0 !important; width: 100% !important; }
        }
      `}</style>

      <div
        className="voucher-wrapper bg-white mx-auto border border-black p-6"
        style={{ width: "210mm", minHeight: "280mm", fontFamily: "Arial, sans-serif", color: "#000", fontSize: "12px", boxSizing: "border-box" }}
      >
        <div style={{ textAlign: "center", marginBottom: "10px", borderBottom: "2px solid #000", paddingBottom: "10px" }}>
          <div style={{ fontSize: "20px", fontWeight: "bold", letterSpacing: "1px", textTransform: "uppercase" }}>
            {company?.company_name || "KUSHAL COMPUTERS"}
          </div>
          <div style={{ fontSize: "11px", color: "#333", marginTop: "3px" }}>
            {[company?.adress, company?.city, company?.state, company?.country].filter(Boolean).join(", ")}
          </div>
          <div style={{ fontSize: "11px", color: "#333", marginTop: "2px" }}>
            {[
              company?.proprietor_mobile ? `Mobile: ${company.proprietor_mobile}` : null,
              company?.email ? `Email: ${company.email}` : null
            ].filter(Boolean).join(" | ")}
          </div>
          <div style={{ fontSize: "11px", color: "#333", marginTop: "2px", fontWeight: "600" }}>
            {[
              company?.gstin_number ? `GSTIN: ${company.gstin_number}` : null,
              company?.drug_license ? `Drug Lic: ${company.drug_license}` : null,
              company?.food_license ? `Food Lic: ${company.food_license}` : null
            ].filter(Boolean).join(" | ")}
          </div>
        </div>

        <div style={{ textAlign: "center", marginBottom: "14px" }}>
          <span style={{ fontSize: "14px", fontWeight: "bold", textDecoration: "underline", textTransform: "uppercase", letterSpacing: "2px" }}>
            {record.payment_type === "Credit" ? "RECEIPT VOUCHER" : "PAYMENT VOUCHER"}
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "12px" }}>
          <div><strong>Voucher No:</strong> {record.rec_no || "-"}</div>
          <div><strong>Date:</strong> {record.invoice_date || "-"}</div>
        </div>

        <div style={{ marginBottom: "8px", fontSize: "12px" }}>
          <strong>Account Name:</strong> {record.account_name || "-"}
        </div>

        <div style={{ marginBottom: "12px", fontSize: "12px" }}>
          <strong>Payment Mode:</strong> {record.payment_mode || "Cash"}
        </div>

        {record.bill_reference && (
          <div style={{ marginBottom: "12px", fontSize: "12px" }}>
            <strong>Bill Reference / Invoice No:</strong> {record.bill_reference}
          </div>
        )}

        {record.remark && (
          <div style={{ marginBottom: "14px", fontSize: "12px" }}>
            <strong>Remark:</strong> {record.remark}
          </div>
        )}

        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "16px", fontSize: "12px" }}>
          <thead>
            <tr style={{ backgroundColor: "#f3f4f6" }}>
              <th style={{ border: "1px solid #000", padding: "8px", textAlign: "left" }}>Description</th>
              <th style={{ border: "1px solid #000", padding: "8px", textAlign: "right", width: "160px" }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {cashAmt > 0 && (
              <tr>
                <td style={{ border: "1px solid #000", padding: "8px" }}>Cash Payment / Receipt</td>
                <td style={{ border: "1px solid #000", padding: "8px", textAlign: "right" }}>
                  {cashAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            )}
            {onlineAmt > 0 && (
              <tr>
                <td style={{ border: "1px solid #000", padding: "8px" }}>Online Payment ({record.payment_mode})</td>
                <td style={{ border: "1px solid #000", padding: "8px", textAlign: "right" }}>
                  {onlineAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            )}
            <tr style={{ backgroundColor: "#f9fafb", fontWeight: "bold" }}>
              <td style={{ border: "1px solid #000", padding: "8px", textAlign: "right" }}>Total Amount:</td>
              <td style={{ border: "1px solid #000", padding: "8px", textAlign: "right" }}>
                ₹{totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginBottom: "16px", fontSize: "12px" }}>
          <strong>Amount in Words:</strong> {numberToWords(totalAmount)}
        </div>

        <div style={{ marginBottom: "30px", fontSize: "12px" }}>
          <strong>Payment Type:</strong>{" "}
          <span style={{
            padding: "2px 10px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold",
            backgroundColor: record.payment_type === "Debit" ? "#d1fae5" : "#fee2e2",
            color: record.payment_type === "Debit" ? "#065f46" : "#991b1b",
            border: `1px solid ${record.payment_type === "Debit" ? "#6ee7b7" : "#fca5a5"}`
          }}>
            {record.payment_type || "Debit"}
          </span>
        </div>

        {(company?.bank || company?.account_number || company?.ifsc_code) && (
          <div style={{ fontSize: "11px", color: "#444", marginBottom: "20px", borderTop: "1px dashed #ccc", paddingTop: "8px" }}>
            <strong>Bank Details:</strong> {company.bank || ""} {company.account_number ? `| A/C: ${company.account_number}` : ""} {company.ifsc_code ? `| IFSC: ${company.ifsc_code}` : ""}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "50px", paddingTop: "12px", borderTop: "1px solid #000" }}>
          <div style={{ fontWeight: "bold" }}>Receiver's Signature</div>
          <div style={{ fontWeight: "bold" }}>Authorised Signatory</div>
        </div>

        {company?.terms_and_conditions && (
          <div style={{ marginTop: "25px", fontSize: "10px", color: "#555", borderTop: "1px dashed #ccc", paddingTop: "6px" }}>
            <strong>Terms & Conditions:</strong> {company.terms_and_conditions}
          </div>
        )}
      </div>
    </div>
  );
}