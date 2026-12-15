import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../config";

export default function PaymentsThermal() {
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
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paperWidth, setPaperWidth] = useState("80mm");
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
  const mmWidth = paperWidth === "58mm" ? "58mm" : "80mm";
  const pxWidth = paperWidth === "58mm" ? "219px" : "302px";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0f14] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading thermal receipt...</p>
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

      <div className="print:hidden bg-[#0a0f14] border-b border-slate-700 px-6 py-3 flex items-center gap-4 sticky top-0 z-10">
        {hasHistory && (
          <button onClick={() => navigate(-1)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white text-sm font-medium transition">
            ← Back
          </button>
        )}
        <h1 className="text-white font-semibold text-lg">🖨️ Thermal Print Preview</h1>
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex rounded-lg overflow-hidden border border-slate-600">
            <button onClick={() => setPaperWidth("58mm")} className={`px-4 py-2 text-sm font-medium transition ${paperWidth === "58mm" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>58mm</button>
            <button onClick={() => setPaperWidth("80mm")} className={`px-4 py-2 text-sm font-medium transition ${paperWidth === "80mm" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>80mm</button>
          </div>
        </div>
      </div>

      <div className="print:hidden min-h-screen bg-[#0f1419] flex flex-col items-center py-10 px-4">
        <div className="bg-white shadow-2xl" style={{ width: pxWidth }}>
          <ThermalContent record={record} company={company} paperWidth={paperWidth} cashAmt={cashAmt} onlineAmt={onlineAmt} totalAmount={totalAmount} />
        </div>
        <button onClick={handlePrint} className="mt-6 px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg text-white font-semibold text-base hover:shadow-lg transition flex items-center gap-2">
          🖨️ Print {paperWidth}
        </button>
      </div>

      <div className="hidden print:block">
        <ThermalContent record={record} company={company} paperWidth={paperWidth} cashAmt={cashAmt} onlineAmt={onlineAmt} totalAmount={totalAmount} />
      </div>
    </>
  );
}

function ThermalContent({ record, company, paperWidth, cashAmt, onlineAmt, totalAmount }) {
  const fontSize = paperWidth === "58mm" ? "10px" : "11px";
  const companyFontSize = paperWidth === "58mm" ? "12px" : "13px";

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
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: companyFontSize, marginBottom: "2px", textTransform: "uppercase" }}>
        {company?.company_name || "KUSHAL COMPUTERS"}
      </div>

      {company?.adress && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>{company.adress}</div>
      )}
      {(company?.city || company?.state) && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>
          {[company.city, company.state].filter(Boolean).join(", ")}
        </div>
      )}
      {company?.proprietor_mobile && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>Mob: {company.proprietor_mobile}</div>
      )}
      {company?.gstin_number && (
        <div style={{ textAlign: "center", fontSize, marginBottom: "1px" }}>GSTIN: {company.gstin_number}</div>
      )}

      <Divider />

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
      {record.bill_reference && (
        <div style={{ marginBottom: "2px" }}>
          <span style={{ fontWeight: "bold" }}>Ref/Inv: </span>{record.bill_reference}
        </div>
      )}
      {record.remark && (
        <div style={{ marginBottom: "2px" }}>
          <span style={{ fontWeight: "bold" }}>Remark: </span>{record.remark}
        </div>
      )}

      <Divider />

      {cashAmt > 0 && (
        <Row label="Cash:" value={`Rs.${cashAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
      )}
      {onlineAmt > 0 && (
        <Row label="Online:" value={`Rs.${onlineAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
      )}
      <Row
        label="TOTAL:"
        value={`Rs.${totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        bold
      />

      <Divider />

      <div style={{ textAlign: "center", marginTop: "6px", fontSize }}>
        {company?.company_name || "KUSHAL COMPUTERS"}
      </div>
      <div style={{ textAlign: "center", fontSize, marginTop: "4px" }}>
        Authorised Signature
      </div>

      {company?.terms_and_conditions && (
        <div style={{ textAlign: "center", fontSize: "9px", marginTop: "3px", color: "#555" }}>
          {company.terms_and_conditions}
        </div>
      )}
    </div>
  );
}