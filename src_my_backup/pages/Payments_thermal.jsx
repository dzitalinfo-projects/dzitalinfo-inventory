import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../config";

export default function PaymentsThermal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paperWidth, setPaperWidth] = useState("80mm");

  useEffect(() => { fetchData(); }, [id]);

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
  const mmWidth = paperWidth === "58mm" ? "58mm" : "80mm";
  const pxWidth = paperWidth === "58mm" ? "219px" : "302px";

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] to-[#1a1f2e] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading thermal receipt...</p>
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
      <style>{`
        @media print {
          @page { size: ${mmWidth} auto; margin: 0; }
          body { background: white !important; margin: 0; }
          .print\\:hidden { display: none !important; }
          .thermal-receipt {
            width: ${mmWidth} !important;
            padding: 4mm 3mm !important;
            font-size: ${paperWidth === "58mm" ? "10px" : "11px"} !important;
          }
        }
        .dashed-line { border: none; border-top: 1px dashed #000; margin: 5px 0; }
        .thermal-row { display: flex; justify-content: space-between; margin: 2px 0; font-size: inherit; }
        .thermal-row.bold { font-weight: bold; }
      `}</style>

      {/* ── Screen Controls ── */}
      <div className="print:hidden bg-[#0a0f14] border-b border-slate-700 px-6 py-3 flex items-center gap-4 sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-sm font-medium transition">
          ← Back
        </button>
        <h1 className="text-white font-semibold text-lg">🖨️ Thermal Print Preview</h1>
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex rounded-lg overflow-hidden border border-slate-600">
            <button onClick={() => setPaperWidth("58mm")} className={`px-4 py-2 text-sm font-medium transition ${paperWidth === "58mm" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>58mm</button>
            <button onClick={() => setPaperWidth("80mm")} className={`px-4 py-2 text-sm font-medium transition ${paperWidth === "80mm" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>80mm</button>
          </div>
        </div>
      </div>

      {/* ── Preview Wrapper ── */}
      <div className="print:hidden min-h-screen bg-[#0f1419] flex flex-col items-center py-10 px-4">
        <div className="bg-white shadow-2xl" style={{ width: pxWidth }}>
          <ThermalContent record={record} company={company} paperWidth={paperWidth} amount={amount} />
        </div>
        <button onClick={handlePrint} className="mt-6 px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg text-white font-semibold text-base hover:shadow-lg hover:shadow-green-500/50 transition flex items-center gap-2">
          🖨️ Print {paperWidth}
        </button>
        <p className="mt-2 text-slate-500 text-xs">Make sure your thermal printer is set to {paperWidth} paper width</p>
      </div>

      {/* ── Print-only receipt ── */}
      <div className="hidden print:block">
        <ThermalContent record={record} company={company} paperWidth={paperWidth} amount={amount} />
      </div>
    </>
  );
}

function ThermalContent({ record, company, paperWidth, amount }) {
  const fontSize = paperWidth === "58mm" ? "10px" : "11px";
  const companyFontSize = paperWidth === "58mm" ? "12px" : "14px";

  const Divider = () => <hr className="dashed-line" />;
  const Row = ({ label, value, bold }) => (
    <div className={`thermal-row${bold ? " bold" : ""}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );

  return (
    <div
      className="thermal-receipt"
      style={{ fontFamily: "'Courier New', Courier, monospace", fontSize, color: "#000", backgroundColor: "#fff", padding: "5mm 4mm", width: "100%", boxSizing: "border-box" }}
    >
      {/* Company Name */}
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: companyFontSize, marginBottom: "2px", textTransform: "uppercase" }}>
        {company?.company_name || "PHARMACY"}
      </div>

{/*       
      {company?.proprietor_name && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>
          Prop: {company.proprietor_name}
        </div>
      )} */}

      {/* Address */}
      {company?.adress && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>{company.adress}</div>
      )}
      {(company?.city || company?.state) && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>
          {[company.city, company.state].filter(Boolean).join(", ")}
        </div>
      )}
      {company?.country && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>{company.country}</div>
      )}
      {/* {company?.proprietor_mobile && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>Mob: {company.proprietor_mobile}</div>
      )} */}
      {company?.gstin_number && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>GSTIN: {company.gstin_number}</div>
      )}
      {/* {company?.drug_license && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>Drug Lic: {company.drug_license}</div>
      )}
      {company?.food_license && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>Food Lic: {company.food_license}</div>
      )}
      {(company?.bank || company?.account_number) && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>
          {company?.bank ? `${company.bank}` : ""}
          {company?.account_number ? ` | A/C: ${company.account_number}` : ""}
        </div>
      )}
      {company?.ifsc_code && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>IFSC: {company.ifsc_code}</div>
      )}
      {company?.upi_number && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "2px" }}>UPI: {company.upi_number}</div>
      )} */}

      <Divider />

      {/* Title */}
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize, marginBottom: "3px", letterSpacing: "1px" }}>
        {record.payment_type === "Credit" ? "RECEIPT VOUCHER" : "PAYMENT VOUCHER"}
      </div>

      <Divider />

      <Row label="Rec No:" value={record.rec_no || "-"} />
      <Row label="Date:" value={record.invoice_date || "-"} />
      <Row label="Mode:" value={record.payment_mode || "Cash"} />
      <Row label="Type:" value={record.payment_type || "-"} />

      <Divider />

      <div style={{ marginBottom: "2px" }}>
        <span style={{ fontWeight: "bold" }}>Account: </span>{record.account_name || "-"}
      </div>
      {record.remark && (
        <div style={{ marginBottom: "2px" }}>
          <span style={{ fontWeight: "bold" }}>Remark: </span>{record.remark}
        </div>
      )}

      <Divider />

      <Row
        label="AMOUNT:"
        value={`Rs.${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        bold
      />

      <Divider />

      {/* Footer - company name + authorised sign */}
      <div style={{ textAlign: "center", marginTop: "6px", fontSize }}>
        {company?.company_name || "PHARMACY"}
      </div>
      <div style={{ textAlign: "center", fontSize, marginTop: "4px" }}>
        Authorised Signature
      </div>

      {/* terms_and_conditions from DB - replaces hardcoded caption */}
      {company?.terms_and_conditions && (
        <div style={{ textAlign: "center", fontSize: "9px", marginTop: "3px", color: "#555" }}>
          {company.terms_and_conditions}
        </div>
      )}
    </div>
  );
}