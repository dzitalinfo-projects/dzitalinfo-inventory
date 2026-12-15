import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";

/*
  /purchase-reprint/:id?size=a4|a5|thermal&paper=58mm&print=true&public=true&from=my-purchases
*/
const SIZES = [
  { key: "a4", label: "A4" },
  { key: "a5", label: "A5" },
  { key: "thermal", label: "Thermal" },
];
const on = (v) => v !== "0" && v !== 0;

export default function PurchaseReprint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const size = ["a4", "a5", "thermal"].includes(searchParams.get("size"))
    ? searchParams.get("size") : "a4";
  const paper = searchParams.get("paper") === "58mm" ? "58mm" : "80mm";
  const fromPage = searchParams.get("from");
  const isPublicView = searchParams.get("public") === "true";
  const shouldPrint = searchParams.get("print") === "true";

  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [S, setS] = useState({
    hsn_mode: false, mrp_on_invoice: true, show_place_of_supply: true,
    show_uom: true, show_hsn: true, show_batch: true, show_imei: true,
    show_expiry: true, show_manufacturer: true, show_mrp: true,
    show_strips: false, show_strip_amt: false, show_discount: true,
    show_discount_amount: true, show_tax: true, show_tax_amount: false,
    show_taxable_amount: false,
    show_logo: true, show_qr: false,
  });

  const goBack = (replace = false) =>
    navigate(fromPage === "my-purchases" ? "/my-purchases" : "/purchase", { replace });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    next.set(key, value);
    next.delete("print");
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    fetchInvoice();
    // eslint-disable-next-line
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      setError("");
      const [invRes, coRes] = await Promise.all([
        axios.get(`${API_BASE}/purchase.php?transaction_number=${encodeURIComponent(id)}`, { timeout: 10000 }),
        axios.get(`${API_BASE}/company.php`, { timeout: 10000 }),
      ]);
      if (invRes.data.status !== "success") {
        setError(invRes.data.message || "Invoice not found");
        return;
      }
      setInvoice(invRes.data.data.header || {});
      setItems(invRes.data.data.items || []);
      if (coRes.data.status === "success") {
        const cd = coRes.data.data;
        const c = (Array.isArray(cd) ? cd[0] : cd) || {};
        setCompany(c);
        const h = String(c.purchase_item_mode) === "0";
        const mrpInv = on(c.purchase_show_mrp_on_invoice);
        setS({
          hsn_mode: h,
          mrp_on_invoice: mrpInv,
          show_place_of_supply: on(c.show_place_of_supply),
          show_uom: !h && on(c.show_uom),
          show_hsn: h ? true : on(c.show_hsn),
          show_batch: !h && on(c.show_batch),
          show_imei: !h && on(c.show_imei),
          show_expiry: !h && on(c.show_expiry),
          show_manufacturer: !h && on(c.show_manufacturer),
          show_mrp: h ? mrpInv : on(c.show_mrp),
          show_strips: !h && on(c.show_strips),
          show_strip_amt: !h && on(c.show_strip_amt),
          show_discount: !h && on(c.show_discount),
          show_discount_amount: !h && on(c.show_discount_amount),
          show_tax: h ? mrpInv : on(c.show_tax),
          show_tax_amount: !h && on(c.show_tax_amount),
          show_taxable_amount: !h && on(c.show_taxable_amount),
          show_logo: String(c.show_logo) === "1",
          show_qr: String(c.show_qr) === "1",
        });
      }
    } catch (e) {
      setError("Failed to load invoice");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  useEffect(() => {
    if (!shouldPrint || loading || !invoice.invoice_no) return;
    const after = () => { if (!isPublicView) goBack(true); };
    window.addEventListener("afterprint", after);
    const t = setTimeout(() => window.print(), 600);
    return () => { clearTimeout(t); window.removeEventListener("afterprint", after); };
    // eslint-disable-next-line
  }, [shouldPrint, loading, invoice.invoice_no]);

  if (loading) return <div className="p-4 text-center text-gray-600">Loading invoice...</div>;
  if (error) return <div className="p-4 text-center text-red-600">{error}</div>;

  /* ── helpers ── */
  const smartNum = (v) => { const n = parseFloat(v || 0); return n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2); };
  const fmt2 = (v) => parseFloat(v || 0).toFixed(2);
  const formatDate = (d) => {
    if (!d) return "-";
    const x = new Date(d);
    return `${String(x.getDate()).padStart(2, "0")}-${String(x.getMonth() + 1).padStart(2, "0")}-${x.getFullYear()}`;
  };
  const numberToWords = (num) => {
    const ones = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
    const tens = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
    if (num === 0) return "ZERO RUPEES ONLY";
    const w = (n) => {
      if (n === 0) return "";
      if (n < 20) return ones[n] + " ";
      if (n < 100) return tens[Math.floor(n / 10)] + " " + (n % 10 ? ones[n % 10] + " " : "");
      return ones[Math.floor(n / 100)] + " HUNDRED " + w(n % 100);
    };
    let r = "";
    if (num >= 10000000) { r += w(Math.floor(num / 10000000)) + "CRORE "; num %= 10000000; }
    if (num >= 100000) { r += w(Math.floor(num / 100000)) + "LAKH "; num %= 100000; }
    if (num >= 1000) { r += w(Math.floor(num / 1000)) + "THOUSAND "; num %= 1000; }
    r += w(num);
    return r.trim() + " RUPEES ONLY";
  };

  /* ── calculations ── */
  const hideGST = parseInt(company.gstin_type) === 1;
  const discountPercent = Number(invoice.invoice_disc_per || 0);
  const discount = Number(invoice.invoice_disc_amt || 0);
  const taxable = Number(invoice.invoice_taxable || 0);
  const cgst = Number(invoice.invoice_cgst_amt || 0);
  const sgst = Number(invoice.invoice_sgst_amt || 0);
  const igst = Number(invoice.invoice_igst_amt || 0);
  const gst = cgst + sgst + igst;
  const additional = Number(invoice.invoice_additional_charges || 0);
  const roundOff = parseFloat(invoice.adjust_amount || 0);
  const netRounded = parseFloat(invoice.paid_amount || 0);
  const isIGST = igst > 0;
  const isCreditNote = invoice.payment_type === "Credit Note" || invoice.master_data === "credit_note";

  const itemsTotal = items.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
  const totalAmount = items.length === 0 ? Number(invoice.invoice_value || 0) : itemsTotal;
  const totalPaidQty = items.reduce((s, i) => s + parseFloat(i.cases || 0) * parseFloat(i.pieces || 0), 0);
  const totalFreeQty = items.reduce((s, i) => {
    const fc = parseFloat(i.free_cases || 0), fp = parseFloat(i.free_pieces || 0);
    return s + (fp > 0 && fc === 0 ? fp : fc * fp);
  }, 0);
  const totalTaxableCol = items.reduce((s, i) => s + parseFloat(i.taxable_value || 0), 0);

  const taxMap = {};
  items.forEach((it) => {
    const r = parseFloat(it.tax || 0);
    const tv = parseFloat(it.taxable_value || 0);
    const ta = parseFloat(it.tax_value || 0) * (parseFloat(it.cases || 0) * parseFloat(it.pieces || 0) || 1);
    const taxAmt = parseFloat(it.taxable_value || 0) * r / 100 || ta;
    if (!taxMap[r]) taxMap[r] = { taxableAmt: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
    taxMap[r].taxableAmt += tv;
    if (isIGST) taxMap[r].igst += taxAmt;
    else { taxMap[r].cgst += taxAmt / 2; taxMap[r].sgst += taxAmt / 2; }
    taxMap[r].totalTax += taxAmt;
  });
  const taxRows = Object.entries(taxMap)
    .sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
    .map(([rate, v]) => ({ rate: parseFloat(rate), ...v }));
  const sumOf = (k) => taxRows.reduce((s, r) => s + r[k], 0);

  /* ── print css ── */
  const pageCss = {
    a4: "@page { size: A4 portrait; margin: 5mm; } .print-area { max-width: 200mm !important; font-size: 11px; }",
    a5: "@page { size: A5 portrait; margin: 4mm; } .print-area { max-width: 148mm !important; font-size: 8px; }",
    thermal: `@page { size: ${paper} auto; margin: 2mm; } .print-area { width: ${paper} !important; max-width: ${paper} !important; padding: 0 !important; }`,
  }[size];
  const printCss = `
    @media print {
      html, body { background: #fff !important; margin: 0 !important; padding: 0 !important;
        -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .reprint-wrap { background: #fff !important; padding: 0 !important; min-height: 0 !important; }
      .no-print { display: none !important; }
      .print-area { box-shadow: none !important; margin: 0 auto !important; }
      ${pageCss}
    }
    .invoice-table { table-layout: fixed; }
    .invoice-table th, .invoice-table td { word-break: break-word; overflow: hidden; }
  `;

  /* ── toolbar ── */
  const toolbar = (
    <div className="no-print flex flex-wrap items-center justify-center gap-3 mb-4">
      <div className="flex gap-2">
        {SIZES.map((s) => (
          <button key={s.key} onClick={() => setParam("size", s.key)}
            className={`px-5 py-2 rounded-full font-semibold text-sm border-2 transition ${
              size === s.key ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-gray-400 text-gray-700 hover:border-gray-600"}`}>
            {s.label}
          </button>
        ))}
      </div>
      {size === "thermal" && (
        <div className="flex gap-2">
          {["58mm", "80mm"].map((p) => (
            <button key={p} onClick={() => setParam("paper", p)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                paper === p ? "bg-gray-800 border-gray-800 text-white" : "bg-white border-gray-400 text-gray-700"}`}>
              {p}
            </button>
          ))}
        </div>
      )}
      <button onClick={handlePrint} className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 font-bold rounded">
        PRINT {size === "thermal" ? paper : size.toUpperCase()}
      </button>
      {!isPublicView && (
        <button onClick={() => goBack(false)} className="bg-gray-600 hover:bg-gray-700 text-white px-8 py-2 font-bold rounded">
          BACK
        </button>
      )}
    </div>
  );

  /* ══════════ A4 / A5 ══════════ */
  const renderPaper = () => {
    const a4 = size === "a4";
    const f = a4 ? { base: 11, label: 10, title: 17, sub: 13, tiny: 9, net: 13, netv: 15 }
                 : { base: 8, label: 7, title: 13, sub: 9, tiny: 6, net: 9, netv: 10 };
    const w = (x, y) => (a4 ? x : y);
    const cell = { border: "1px solid #000", padding: a4 ? "2px 3px" : "1px 2px" };
    const hs = (al = "center") => ({ ...cell, textAlign: al });
    const sub2 = { fontSize: f.tiny, fontWeight: "normal", color: "#555" };
    const offFmt = S.hsn_mode && !S.mrp_on_invoice;

    const CpCell = ({ a, b, hideZero }) => {
      const av = parseFloat(a || 0), bv = parseFloat(b || 0);
      return (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span style={{ flex: 1, textAlign: "center" }}>{hideZero && av === 0 ? "-" : smartNum(av)}</span>
          <span style={{ color: "#aaa", padding: "0 2px" }}>|</span>
          <span style={{ flex: 1, textAlign: "center" }}>{hideZero && bv === 0 ? "-" : smartNum(bv)}</span>
        </div>
      );
    };

    const cols = [
      { k: "sno", show: true, w: w(16, 12), al: "center", h: "#", c: (it, i) => i + 1 },
      { k: "prod", show: true, w: S.hsn_mode ? w(220, 130) : w(100, 62), al: "left",
        h: `Product${S.show_uom ? " (UOM)" : ""}`,
        c: (it) => (<><div style={{ fontWeight: 500 }}>{it.product_name || "-"}</div>
          {S.show_uom && it.uom && <div style={{ fontSize: f.label, color: "#666" }}>{it.uom}</div>}</>) },
      { k: "hsn", show: S.show_hsn, w: w(34, 24), al: "center", h: "HSN", c: (it) => it.hsn_code || "-" },
      { k: "batch", show: S.show_batch, w: w(36, 26), al: "center", h: "Batch", c: (it) => it.batch_number || "-" },
      { k: "imei", show: S.show_imei, w: w(80, 55), al: "center", h: "IMEI",
        c: (it) => <span style={{ fontSize: f.tiny, wordBreak: "break-all" }}>{it.imei || "-"}</span> },
      { k: "exp", show: S.show_expiry, w: w(38, 26), al: "center", h: a4 ? "Expiry" : "Exp", c: (it) => formatDate(it.exp_date) },
      { k: "mfr", show: S.show_manufacturer, w: w(62, 40), al: "left", h: a4 ? "Manufacturer" : "Mfr", c: (it) => it.manufacturer || "-" },
      { k: "mrp", show: S.show_mrp, w: w(36, 26), al: "right", h: "MRP",
        c: (it) => (parseFloat(it.mrp || 0) > 0 ? fmt2(it.mrp) : "-") },
      { k: "strips", show: S.show_strips, w: w(36, 22), al: "right", h: "Strips",
        c: (it) => (parseFloat(it.strips || 0) > 0 ? Math.round(parseFloat(it.strips)) : "-") },
      { k: "stripAmt", show: S.show_strip_amt, w: w(36, 24), al: "right", h: a4 ? "Strip Amt" : "S.Amt",
        c: (it) => (parseFloat(it.strip_amt || 0) > 0 ? fmt2(it.strip_amt) : "-") },
      { k: "rate", show: true, w: w(38, 26), al: "right", h: "Rate", c: (it) => fmt2(it.unit_price) },
      { k: "disc", show: S.show_discount, w: w(26, 18), al: "right", h: a4 ? "Disc%" : "D%",
        c: (it) => { const d = parseFloat(it.invoice_disc_per || it.scheme_per || 0); return d > 0 ? smartNum(d) + "%" : "-"; } },
      { k: "discAmt", show: S.show_discount_amount, w: w(36, 24), al: "right", h: a4 ? "Disc₹" : "D₹",
        c: (it) => { const d = parseFloat(it.invoice_disc_amt || it.scheme_amt || 0); return d > 0 ? fmt2(d) : "-"; } },
      { k: "unit", show: !S.hsn_mode, w: w(40, 28), al: "right", h: a4 ? "Unit Price" : "Unit",
        c: (it) => fmt2(parseFloat(it.unit_price || 0) * (1 - parseFloat(it.invoice_disc_per || it.scheme_per || 0) / 100)) },
      { k: "tax", show: !hideGST && S.show_tax, w: w(24, 17), al: "right", h: a4 ? "Tax%" : "T%",
        c: (it) => (parseFloat(it.tax || 0) > 0 ? smartNum(it.tax) + "%" : "-") },
      { k: "taxAmt", show: S.show_tax_amount, w: w(36, 22), al: "right", h: "Tax₹",
        c: (it) => (parseFloat(it.tax_value || 0) > 0 ? fmt2(it.tax_value) : "-") },
      { k: "buy", show: true, w: w(42, 28), al: "right",
        h: offFmt ? (<><div>Buy Price</div><div style={sub2}>(inclusive of tax)</div></>) : (a4 ? "Buy Price" : "Buy"),
        c: (it) => <b style={{ fontWeight: 600 }}>{fmt2(it.purchase_price)}</b> },
      { k: "qty", show: S.hsn_mode, w: w(40, 30), al: "center", h: "Qty",
        c: (it) => smartNum(parseFloat(it.cases || 0) * parseFloat(it.pieces || 0)),
        t: () => Math.round(totalPaidQty) },
      { k: "cp", show: !S.hsn_mode, w: w(50, 34), al: "center",
        h: (<><div>C / P</div><div style={sub2}>Cs | Pc</div></>),
        c: (it) => <CpCell a={it.cases} b={it.pieces} />,
        t: () => Math.round(totalPaidQty) },
      { k: "fcp", show: !S.hsn_mode, w: w(50, 34), al: "center",
        h: (<><div>FC / FP</div><div style={sub2}>Cs | Pc</div></>),
        c: (it) => <CpCell a={it.free_cases} b={it.free_pieces} hideZero />,
        t: () => (totalFreeQty > 0 ? Math.round(totalFreeQty) : "-") },
      { k: "txbl", show: S.show_taxable_amount, w: w(36, 28), al: "right", h: a4 ? "Taxable" : "Txble",
        c: (it) => (parseFloat(it.taxable_value || 0) > 0 ? fmt2(it.taxable_value) : "-"),
        t: () => fmt2(totalTaxableCol), tal: "right" },
      { k: "sub", show: true, w: w(52, 36), al: "right", h: a4 ? "Subtotal" : "Sub",
        c: (it) => <b style={{ fontWeight: 600 }}>{fmt2(it.subtotal)}</b>,
        t: () => fmt2(totalAmount), tal: "right" },
    ].filter((c) => c.show);

    // Item-wise OFF: column order
    if (S.hsn_mode) {
      const order = offFmt
        ? ["sno", "prod", "hsn", "qty", "buy", "rate", "sub"]
        : ["sno", "prod", "hsn", "mrp", "rate", "tax", "buy", "qty", "sub"];
      cols.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
    }

    const firstTotalIdx = cols.findIndex((c) => c.t);
    const totalCols = cols.slice(firstTotalIdx);
    const label = { fontSize: f.label, letterSpacing: "0.06em", color: "#555", fontWeight: "bold", textTransform: "uppercase", marginBottom: 2 };
    const sumTd = "border border-gray-300 p-1 text-gray-600";
    const co = [company.adress, company.city, company.state].filter(Boolean).join(", ");

    return (
      <div className="print-area invoice-root bg-white text-black"
        style={{ maxWidth: a4 ? 900 : 590, margin: "0 auto", fontSize: f.base, fontFamily: "Arial, sans-serif" }}>
        {/* HEADER: supplier */}
        <div className="border-2 border-black">
          <div className="border-b border-black" style={{ textAlign: "center", padding: a4 ? "6px 0" : "4px 0" }}>
            <div className="font-bold uppercase" style={{ fontSize: f.title }}>{invoice.customer_name || "SUPPLIER NAME"}</div>
            <div style={{ marginTop: 2 }}>{[invoice.billing_adress, invoice.place_of_supply].filter(Boolean).join(", ")}</div>
            {!hideGST && invoice.gstin_number && (
              <div style={{ marginTop: 2 }}><strong>GSTIN:</strong> {invoice.gstin_number}
                {invoice.customer_mobile && <> | <strong>Mobile:</strong> {invoice.customer_mobile}</>}</div>
            )}
            <div className="font-bold uppercase" style={{ marginTop: 2, fontSize: f.sub, letterSpacing: "0.1em" }}>
              {isCreditNote ? "CREDIT NOTE" : "PURCHASE INVOICE"}
            </div>
          </div>

          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black" style={{ padding: 4 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                <tr><td style={{ width: "45%" }}><strong>Invoice No</strong></td><td>: {invoice.invoice_no || "-"}</td></tr>
                <tr><td><strong>Invoice Date</strong></td><td>: {formatDate(invoice.invoice_date)}</td></tr>
                <tr><td><strong>Txn No</strong></td><td style={{ fontSize: a4 ? f.base : 7 }}>: {invoice.transaction_number || "-"}</td></tr>
                <tr><td><strong>Payment Mode</strong></td><td>: {invoice.payment_mode || "-"}</td></tr>
              </tbody></table>
            </div>
            <div style={{ padding: 4 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                {S.show_place_of_supply && (<tr><td style={{ width: "45%" }}><strong>Place of Supply</strong></td><td>: {invoice.place_of_supply || "-"}</td></tr>)}
                <tr><td><strong>Bill Type</strong></td><td>: {isCreditNote ? "Credit Note" : "Purchase"}</td></tr>
                {invoice.remark && (<tr><td><strong>Remark</strong></td><td>: {invoice.remark}</td></tr>)}
              </tbody></table>
            </div>
          </div>

          <div className="grid grid-cols-2">
            {[{ t: "Billed To", b: true }, { t: "Shipped To", b: false }].map((x) => (
              <div key={x.t} className={x.b ? "border-r border-black" : ""} style={{ padding: 4 }}>
                <div style={{ ...label, color: "#6b7280" }}>{x.t}</div>
                <div style={{ fontWeight: 600 }}>{company.company_name || "-"}</div>
                {co && <div style={{ color: "#4b5563" }}>{co}</div>}
                {!hideGST && company.gstin_number && <div><strong>GSTIN:</strong> {company.gstin_number}</div>}
                {company.proprietor_mobile && <div><strong>Mobile:</strong> {company.proprietor_mobile}</div>}
                {company.drug_license && <div><strong>Drug License:</strong> {company.drug_license}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* ITEMS */}
        <table className="invoice-table" style={{ width: "100%", borderCollapse: "collapse", border: "2px solid #000", borderTop: 0 }}>
          <colgroup>{cols.map((c) => <col key={c.k} style={{ width: c.w }} />)}</colgroup>
          <thead>
            <tr style={{ background: "#f3f4f6" }}>
              {cols.map((c) => <th key={c.k} style={{ ...cell, textAlign: c.al, lineHeight: 1.2 }}>{c.h}</th>)}
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={cols.length} style={{ ...cell, textAlign: "center", color: "#6b7280", padding: 6 }}>
                Lump-sum purchase (no item details)</td></tr>
            ) : (
              items.map((it, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                  {cols.map((c) => <td key={c.k} style={{ ...cell, textAlign: c.al }}>{c.c(it, i)}</td>)}
                </tr>
              ))
            )}
            <tr style={{ background: "#f3f4f6", fontWeight: "bold" }}>
              <td colSpan={firstTotalIdx} style={{ ...cell, textAlign: "right", padding: 4 }}>TOTAL :</td>
              {totalCols.map((c) => (
                <td key={c.k} style={{ ...cell, textAlign: c.tal || "center" }}>{c.t ? c.t() : ""}</td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* SUMMARY */}
        <div className="border-2 border-black border-t-0">
          <div className="flex">
            <div className="flex-1 border-r border-black" style={{ minWidth: 0, padding: 4 }}>
              <div style={label}>Amount Chargeable (In Words)</div>
              <div className="font-bold uppercase" style={{ marginBottom: 4, fontSize: a4 ? 11.5 : 8 }}>
                {numberToWords(Math.round(netRounded))}
              </div>
              <div style={{ color: "#374151" }}>
                {company.bank && <div><strong>Bank:</strong> {company.bank}</div>}
                {company.ifsc_code && <div><strong>IFSC:</strong> {company.ifsc_code}</div>}
                {company.account_number && <div><strong>A/C:</strong> {company.account_number}</div>}
                {company.upi_number && <div><strong>UPI:</strong> {company.upi_number}</div>}
                <div style={{ color: "#6b7280" }}>Subject to {company.city?.toUpperCase() || ""} Jurisdiction Only</div>
              </div>
            </div>

            {!hideGST && (
              <div className="border-r border-black" style={{ width: a4 ? 260 : 175, minWidth: a4 ? 200 : 145, padding: 4 }}>
                <div style={{ ...label, textAlign: "center" }}>Tax Summary</div>
                {taxRows.length > 0 ? (
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead><tr style={{ background: "#f3f4f6" }}>
                      <th style={hs()}>Rate</th><th style={hs("right")}>Taxable</th>
                      {!isIGST ? (<><th style={hs("right")}>CGST</th><th style={hs("right")}>SGST</th></>) : (<th style={hs("right")}>IGST</th>)}
                      <th style={hs("right")}>Tax</th>
                    </tr></thead>
                    <tbody>
                      {taxRows.map((r, i) => (
                        <tr key={i}>
                          <td style={{ ...hs(), fontWeight: 600 }}>{smartNum(r.rate)}%</td>
                          <td style={hs("right")}>{fmt2(r.taxableAmt)}</td>
                          {!isIGST ? (<><td style={hs("right")}>{fmt2(r.cgst)}</td><td style={hs("right")}>{fmt2(r.sgst)}</td></>) : (<td style={hs("right")}>{fmt2(r.igst)}</td>)}
                          <td style={{ ...hs("right"), fontWeight: 600 }}>{fmt2(r.totalTax)}</td>
                        </tr>
                      ))}
                      <tr style={{ background: "#f3f4f6", fontWeight: "bold" }}>
                        <td style={hs()}>TOT</td><td style={hs("right")}>{fmt2(sumOf("taxableAmt"))}</td>
                        {!isIGST ? (<><td style={hs("right")}>{fmt2(sumOf("cgst"))}</td><td style={hs("right")}>{fmt2(sumOf("sgst"))}</td></>) : (<td style={hs("right")}>{fmt2(sumOf("igst"))}</td>)}
                        <td style={hs("right")}>{fmt2(sumOf("totalTax"))}</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (<div style={{ color: "#9ca3af", textAlign: "center", marginTop: 4 }}>No tax data</div>)}
              </div>
            )}

            <div style={{ width: a4 ? 190 : 132, minWidth: a4 ? 170 : 118, padding: 4 }}>
              <div style={label}>Payment Summary</div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                <tr><td className={sumTd}>Sub Total</td><td className="border border-gray-300 p-1 text-right">{fmt2(totalAmount)}</td></tr>
                {!hideGST && (<>
                  <tr><td className={sumTd}>Taxable</td><td className="border border-gray-300 p-1 text-right font-bold">{fmt2(taxable)}</td></tr>
                  {cgst > 0 && <tr><td className={sumTd}>CGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(cgst)}</td></tr>}
                  {sgst > 0 && <tr><td className={sumTd}>SGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(sgst)}</td></tr>}
                  {igst > 0 && <tr><td className={sumTd}>IGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(igst)}</td></tr>}
                  <tr><td className={sumTd}>Tax Amt</td><td className="border border-gray-300 p-1 text-right">{fmt2(gst)}</td></tr>
                </>)}
                {discount > 0 && (<tr><td className={sumTd}>Disc{discountPercent > 0 ? ` (${discountPercent.toFixed(2)}%)` : ""}</td>
                  <td className="border border-gray-300 p-1 text-right" style={{ color: "#dc2626" }}>-{fmt2(discount)}</td></tr>)}
                {additional > 0 && (<tr><td className={sumTd}>Add. Charges</td><td className="border border-gray-300 p-1 text-right">{fmt2(additional)}</td></tr>)}
                <tr><td className={sumTd}>Round Off</td><td className="border border-gray-300 p-1 text-right">{roundOff >= 0 ? "+" : ""}{fmt2(roundOff)}</td></tr>
                <tr>
                  <td className="border border-black p-1 font-bold uppercase" style={{ background: "#1f2937", color: "#fff", fontSize: f.net }}>Net Receivable</td>
                  <td className="border border-black p-1 text-right font-bold" style={{ background: "#1f2937", color: "#fff", fontSize: f.netv }}>₹{fmt2(netRounded)}</td>
                </tr>
              </tbody></table>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex border-2 border-black border-t-0">
          <div className="flex-1 border-r border-black" style={{ padding: a4 ? 6 : 4 }}>
            <strong>Declaration:</strong>
            <div style={{ marginTop: 2, color: "#374151" }}>
              We declare this invoice shows the actual price of the goods described and all particulars are true and correct.
            </div>
            {company.terms_and_conditions && <div style={{ marginTop: 2 }}><strong>Terms:</strong> {company.terms_and_conditions}</div>}
          </div>
          <div style={{ width: a4 ? 190 : 132, padding: a4 ? 6 : 4, textAlign: "right" }}>
            <strong>FOR {company.company_name ? company.company_name.toUpperCase() : "COMPANY NAME"}</strong>
            <div style={{ marginTop: a4 ? 32 : 22 }}>_____________________</div>
            <div>Authorized Signature</div>
          </div>
        </div>
      </div>
    );
  };

  /* ══════════ THERMAL ══════════ */
  const renderThermal = () => {
    const is58 = paper === "58mm";
    const fs = is58 ? "7px" : "8px";
    const bold = { fontWeight: "bold" };
    const xbold = { fontWeight: "900" };
    const dashed = { borderTop: "1px dashed #000", margin: "3px 0" };
    const solid = { borderTop: "2.5px solid #000", margin: "3px 0" };
    const right = { textAlign: "right", ...bold };
    const offFmt = S.hsn_mode && !S.mrp_on_invoice;

    return (
      <div className="print-area bg-white text-black shadow-2xl"
        style={{ width: is58 ? 220 : 302, margin: "0 auto", padding: 8, fontFamily: "'Courier New', Courier, monospace", fontSize: fs, fontWeight: "bold" }}>
        <div style={{ textAlign: "center", marginBottom: 3 }}>
          <div style={{ fontSize: is58 ? 10 : 12, ...xbold, textTransform: "uppercase" }}>{invoice.customer_name || "SUPPLIER NAME"}</div>
          {invoice.billing_adress && <div>{invoice.billing_adress}</div>}
          {!hideGST && <div><span style={xbold}>GSTIN: </span>{invoice.gstin_number || "-"}</div>}
          {invoice.customer_mobile && <div><span style={xbold}>MOB: </span>{invoice.customer_mobile}</div>}
          <div style={dashed} />
          <div style={{ ...xbold, fontSize: is58 ? 9 : 11, letterSpacing: 1 }}>{isCreditNote ? "CREDIT NOTE" : "PURCHASE INVOICE"}</div>
        </div>
        <div style={dashed} />
        <table style={{ width: "100%", fontSize: fs }}><tbody>
          <tr><td style={xbold}>Inv No</td><td style={right}>{invoice.invoice_no || "-"}</td></tr>
          <tr><td style={xbold}>Date</td><td style={right}>{formatDate(invoice.invoice_date)}</td></tr>
          <tr><td style={xbold}>Txn No</td><td style={{ ...right, fontSize: 7 }}>{invoice.transaction_number || "-"}</td></tr>
          <tr><td style={xbold}>Mode</td><td style={right}>{invoice.payment_mode || "-"}</td></tr>
          {S.show_place_of_supply && <tr><td style={xbold}>Supply</td><td style={right}>{invoice.place_of_supply || "-"}</td></tr>}
        </tbody></table>
        <div style={dashed} />
        <div>
          <div style={{ ...xbold, fontSize: is58 ? 8 : 9 }}>BILLED TO:</div>
          <div style={xbold}>{company.company_name || "-"}</div>
          {company.adress && <div>{company.adress}</div>}
          <div>{company.city || ""}{company.state ? ", " + company.state : ""}</div>
          {!hideGST && <div><span style={xbold}>GSTIN: </span>{company.gstin_number || "-"}</div>}
          {company.proprietor_mobile && <div><span style={xbold}>MOB: </span>{company.proprietor_mobile}</div>}
          {company.drug_license && <div><span style={xbold}>DL: </span>{company.drug_license}</div>}
        </div>
        <div style={dashed} />

        <table style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: "1.5px solid #000" }}>
            <th style={{ textAlign: "left", ...xbold, width: "40%" }}>Item</th>
            <th style={{ textAlign: "center", ...xbold, width: "15%" }}>Qty</th>
            <th style={{ textAlign: "right", ...xbold, width: "20%" }}>
              {offFmt ? "Price" : "Rate"}{offFmt && <div style={{ fontSize: 6 }}>(incl.tax)</div>}
            </th>
            <th style={{ textAlign: "right", ...xbold, width: "25%" }}>Amt</th>
          </tr></thead>
          <tbody>
            {items.length === 0 && (<tr><td colSpan={4} style={{ textAlign: "center" }}>Lump-sum purchase</td></tr>)}
            {items.map((it, idx) => {
              const cases = parseFloat(it.cases || 0), pieces = parseFloat(it.pieces || 0);
              const fc = parseFloat(it.free_cases || 0), fp = parseFloat(it.free_pieces || 0);
              const freeQty = fp > 0 && fc === 0 ? fp : fc * fp;
              const paidQty = cases * pieces;
              const taxPer = parseFloat(it.tax || 0);
              const discPer = parseFloat(it.scheme_per || it.invoice_disc_per || 0);
              const info = [];
              if (offFmt) info.push(`RATE:₹${fmt2(it.unit_price)}`);
              if (S.show_uom && it.uom) info.push(`UOM:${it.uom}`);
              if (S.show_hsn && it.hsn_code) info.push(`HSN:${it.hsn_code}`);
              if (!hideGST && S.show_tax && taxPer > 0) info.push(`T:${smartNum(taxPer)}%`);
              if (S.show_discount && discPer > 0) info.push(`D:${smartNum(discPer)}%`);
              if (S.show_manufacturer && it.manufacturer) info.push(`MFR:${it.manufacturer}`);
              if (S.show_strips && parseFloat(it.strips) > 0) info.push(`STR:${smartNum(it.strips)}`);
              if (S.show_strip_amt && parseFloat(it.strip_amt) > 0) info.push(`SAMT:₹${fmt2(it.strip_amt)}`);
              if (S.show_taxable_amount && parseFloat(it.taxable_value) > 0) info.push(`TXBL:₹${fmt2(it.taxable_value)}`);
              return (
                <tr key={idx} style={{ borderBottom: "1px dashed #000" }}>
                  <td style={{ padding: "2px 0" }}>
                    <div style={{ ...xbold, lineHeight: 1.3 }}>{it.product_name || "-"}</div>
                    <div>
                      {S.show_mrp && parseFloat(it.mrp || 0) > 0 && <span style={xbold}>MRP:₹{fmt2(it.mrp)} </span>}
                      {S.show_batch && it.batch_number ? `B:${it.batch_number}` : ""}
                      {S.show_expiry && it.exp_date ? ` E:${formatDate(it.exp_date)}` : ""}
                    </div>
                    {S.show_imei && it.imei && (<div style={{ fontSize: is58 ? 6 : 7, wordBreak: "break-all" }}><span style={xbold}>IMEI:</span>{it.imei}</div>)}
                    {info.length > 0 && <div>{info.join(" ")}</div>}
                    {freeQty > 0 && <div style={xbold}>Free: {smartNum(freeQty)}</div>}
                  </td>
                  <td style={{ textAlign: "center", verticalAlign: "top", paddingTop: 2 }}>
                    {smartNum(paidQty)}
                    {!is58 && cases > 0 && pieces > 0 && <div style={{ fontSize: 6 }}>{smartNum(cases)}×{smartNum(pieces)}</div>}
                  </td>
                  <td style={{ textAlign: "right", verticalAlign: "top", paddingTop: 2 }}>{fmt2(it.purchase_price)}</td>
                  <td style={{ textAlign: "right", verticalAlign: "top", paddingTop: 2, ...xbold }}>{fmt2(it.subtotal)}</td>
                </tr>
              );
            })}
            <tr style={{ borderTop: "1.5px solid #000" }}>
              <td style={{ paddingTop: 2, ...xbold }}>TOTAL</td>
              <td style={{ textAlign: "center", paddingTop: 2, ...xbold }}>
                {Math.round(totalPaidQty)}
                {totalFreeQty > 0 && <div style={{ fontSize: 6 }}>+{Math.round(totalFreeQty)}F</div>}
              </td>
              <td></td>
              <td style={{ textAlign: "right", paddingTop: 2, ...xbold }}>{fmt2(totalAmount)}</td>
            </tr>
          </tbody>
        </table>
        <div style={dashed} />

        {taxRows.length > 0 && !hideGST && S.show_tax && (<>
          <div style={{ ...xbold, marginBottom: 2, fontSize: is58 ? 8 : 9 }}>TAX SUMMARY</div>
          <table style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}>
            <thead><tr style={{ borderBottom: "1.5px solid #000" }}>
              <th style={{ textAlign: "left" }}>Rate</th><th style={{ textAlign: "right" }}>Taxable</th>
              {!isIGST ? (<><th style={{ textAlign: "right" }}>CGST</th><th style={{ textAlign: "right" }}>SGST</th></>) : (<th style={{ textAlign: "right" }}>IGST</th>)}
              <th style={{ textAlign: "right" }}>Tax</th>
            </tr></thead>
            <tbody>
              {taxRows.map((r, i) => (
                <tr key={i}>
                  <td>{smartNum(r.rate)}%</td><td style={{ textAlign: "right" }}>{fmt2(r.taxableAmt)}</td>
                  {!isIGST ? (<><td style={{ textAlign: "right" }}>{fmt2(r.cgst)}</td><td style={{ textAlign: "right" }}>{fmt2(r.sgst)}</td></>) : (<td style={{ textAlign: "right" }}>{fmt2(r.igst)}</td>)}
                  <td style={{ textAlign: "right", ...xbold }}>{fmt2(r.totalTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={dashed} />
        </>)}

        <table style={{ width: "100%", fontSize: fs }}><tbody>
          <tr><td style={xbold}>Sub Total</td><td style={right}>{fmt2(totalAmount)}</td></tr>
          {!hideGST && (<>
            <tr><td style={xbold}>Taxable</td><td style={right}>{fmt2(taxable)}</td></tr>
            {cgst > 0 && <tr><td style={xbold}>CGST</td><td style={right}>{fmt2(cgst)}</td></tr>}
            {sgst > 0 && <tr><td style={xbold}>SGST</td><td style={right}>{fmt2(sgst)}</td></tr>}
            {igst > 0 && <tr><td style={xbold}>IGST</td><td style={right}>{fmt2(igst)}</td></tr>}
          </>)}
          {discount > 0 && <tr><td style={xbold}>Discount</td><td style={right}>-{fmt2(discount)}</td></tr>}
          {additional > 0 && <tr><td style={xbold}>Add. Charges</td><td style={right}>{fmt2(additional)}</td></tr>}
          <tr><td style={xbold}>Round Off</td><td style={right}>{roundOff >= 0 ? "+" : ""}{fmt2(roundOff)}</td></tr>
        </tbody></table>
        <div style={solid} />
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "900", fontSize: is58 ? 10 : 12, background: "#000", color: "#fff", padding: "3px 4px", marginTop: 2 }}>
          <span>NET AMOUNT</span><span>₹{fmt2(netRounded)}</span>
        </div>
        <div style={solid} />
        <div style={{ textAlign: "center", marginTop: 4 }}>
          <div style={xbold}>{company.company_name?.toUpperCase() || ""}</div>
          {company.bank && <div style={{ marginTop: 2 }}>Bank: {company.bank}</div>}
          {company.account_number && <div>A/C: {company.account_number}</div>}
          {company.ifsc_code && <div>IFSC: {company.ifsc_code}</div>}
          {company.upi_number && <div>UPI: {company.upi_number}</div>}
          <div style={{ marginTop: 10 }}>_______________</div>
          <div>Authorized Signature</div>
          <div style={{ marginTop: 4, fontSize: 6 }}>Thank you for your business!</div>
        </div>
      </div>
    );
  };


    /* ══════════ CREDIT NOTE (Tally style, item-wise OFF) ══════════ */
  const renderCreditNoteTally = () => {
    const a4 = size !== "a5";
    const bd = "1px solid #000";
    const cell = { border: bd, padding: a4 ? "3px 4px" : "2px 3px" };
    const showLogo = S.show_logo && !!company.company_logo;
    const showQr = S.show_qr && !!company.company_qr;
    const co = [company.adress, company.city, company.state].filter(Boolean).join(", ");

    const lines = items.map((it) => {
      const qty = parseFloat(it.cases || 0) * parseFloat(it.pieces || 0);
      const txbl = parseFloat(it.taxable_value || 0);
      return {
        name: it.product_name || "-",
        hsn: it.hsn_code || "",
        uom: it.uom || "",
        qty,
        rate: qty > 0 ? txbl / qty : parseFloat(it.unit_price || 0),
        txbl,
        taxRate: parseFloat(it.tax || 0),
      };
    });
    const totQty = lines.reduce((s, l) => s + l.qty, 0);
    const totTxbl = lines.reduce((s, l) => s + l.txbl, 0);

    const hsnMap = {};
    lines.forEach((l) => {
      const k = `${l.hsn}|${l.taxRate}`;
      if (!hsnMap[k]) hsnMap[k] = { hsn: l.hsn, rate: l.taxRate, txbl: 0 };
      hsnMap[k].txbl += l.txbl;
    });
    const hsnRows = Object.values(hsnMap).map((r) => ({ ...r, tax: (r.txbl * r.rate) / 100 }));
    const sumTxbl = hsnRows.reduce((s, r) => s + r.txbl, 0);
    const sumTax = hsnRows.reduce((s, r) => s + r.tax, 0);

    const sideRow = (label, val) => (
      <tr>
        <td style={{ borderLeft: bd, padding: "1px 4px" }}></td>
        <td style={{ padding: "1px 4px", textAlign: "right", fontWeight: "bold", fontStyle: "italic" }} colSpan={4}>{label}</td>
        <td style={{ padding: "1px 4px" }}></td>
        <td style={{ borderLeft: bd, borderRight: bd, padding: "1px 4px", textAlign: "right", fontWeight: "bold" }}>{val}</td>
      </tr>
    );

    return (
      <div className="print-area invoice-root bg-white text-black"
        style={{ maxWidth: a4 ? 900 : 590, margin: "0 auto", fontSize: a4 ? 11 : 8, fontFamily: "Arial, sans-serif" }}>
        <div className="border-2 border-black">
          {/* top: logo | company | QR */}
          <div className="border-b border-black" style={{ display: "flex", alignItems: "center", padding: "6px 8px" }}>
            <div style={{ width: a4 ? 100 : 64, flexShrink: 0 }}>
              {showLogo && <img src={company.company_logo} alt="Logo" style={{ maxHeight: a4 ? 64 : 44, maxWidth: a4 ? 92 : 60, objectFit: "contain" }} />}
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div className="font-bold uppercase" style={{ fontSize: a4 ? 17 : 13 }}>{company.company_name || "COMPANY NAME"}</div>
              {co && <div>{co}</div>}
              <div>
                {!hideGST && company.gstin_number && <><strong>GSTIN:</strong> {company.gstin_number}</>}
                {company.proprietor_mobile && <> | <strong>Mobile:</strong> {company.proprietor_mobile}</>}
              </div>
              {company.drug_license && <div><strong>Drug License:</strong> {company.drug_license}</div>}
              <div className="font-bold uppercase" style={{ marginTop: 2, fontSize: a4 ? 13 : 9, letterSpacing: "0.1em" }}>CREDIT NOTE</div>
            </div>
            <div style={{ width: a4 ? 100 : 64, flexShrink: 0, textAlign: "right" }}>
              {showQr && <img src={company.company_qr} alt="QR" style={{ width: a4 ? 80 : 52, height: a4 ? 80 : 52, objectFit: "contain" }} />}
            </div>
          </div>

          {/* buyer (supplier) | note details */}
          <div className="grid grid-cols-2">
            <div className="border-r border-black" style={{ padding: 4 }}>
              <div style={{ color: "#555" }}>Buyer (Bill to)</div>
              <div className="font-bold uppercase">{invoice.customer_name || "-"}</div>
              {invoice.billing_adress && <div>{invoice.billing_adress}</div>}
              {!hideGST && invoice.gstin_number && <div><strong>GSTIN/UIN:</strong> {invoice.gstin_number}</div>}
              {invoice.customer_mobile && <div><strong>Mobile:</strong> {invoice.customer_mobile}</div>}
              {S.show_place_of_supply && <div><strong>Place of Supply:</strong> {invoice.place_of_supply || "-"}</div>}
            </div>
            <div style={{ padding: 4 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
                <tr><td style={{ width: "45%" }}>Credit Note No.</td><td><strong>{invoice.invoice_no || "-"}</strong></td></tr>
                <tr><td>Dated</td><td><strong>{formatDate(invoice.invoice_date)}</strong></td></tr>
                <tr><td>Txn No</td><td style={{ fontSize: a4 ? 10 : 7 }}>{invoice.transaction_number || "-"}</td></tr>
                <tr><td>Mode/Terms of Payment</td><td><strong>{invoice.payment_mode || "-"}</strong></td></tr>
                {invoice.remark && <tr><td>Remark</td><td>{invoice.remark}</td></tr>}
              </tbody></table>
            </div>
          </div>
        </div>

        {/* items */}
        <table className="invoice-table" style={{ width: "100%", borderCollapse: "collapse", border: "2px solid #000", borderTop: 0 }}>
          <colgroup>
            <col style={{ width: "5%" }} /><col /><col style={{ width: "12%" }} />
            <col style={{ width: "10%" }} /><col style={{ width: "10%" }} />
            <col style={{ width: "6%" }} /><col style={{ width: "14%" }} />
          </colgroup>
          <thead>
            <tr style={{ background: "#f3f4f6" }}>
              <th style={cell}>Sl No.</th>
              <th style={cell}>Description of Goods</th>
              <th style={cell}>HSN/SAC</th>
              <th style={cell}>Quantity</th>
              <th style={{ ...cell, textAlign: "right" }}>Rate</th>
              <th style={cell}>per</th>
              <th style={{ ...cell, textAlign: "right" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td style={{ borderLeft: bd, padding: "2px 4px", textAlign: "center" }}>{i + 1}</td>
                <td style={{ padding: "2px 4px", fontWeight: "bold" }}>{l.name}</td>
                <td style={{ padding: "2px 4px", textAlign: "center" }}>{l.hsn}</td>
                <td style={{ padding: "2px 4px", textAlign: "center", fontWeight: "bold" }}>{smartNum(l.qty)} {l.uom}</td>
                <td style={{ padding: "2px 4px", textAlign: "right" }}>{fmt2(l.rate)}</td>
                <td style={{ padding: "2px 4px", textAlign: "center" }}>{l.uom}</td>
                <td style={{ borderLeft: bd, borderRight: bd, padding: "2px 4px", textAlign: "right", fontWeight: "bold" }}>{fmt2(l.txbl)}</td>
              </tr>
            ))}
            <tr style={{ height: a4 ? 90 : 50 }}>
              <td style={{ borderLeft: bd }} colSpan={6}></td>
              <td style={{ borderLeft: bd, borderRight: bd }}></td>
            </tr>
            {!hideGST && cgst > 0 && sideRow("CGST", fmt2(cgst))}
            {!hideGST && sgst > 0 && sideRow("SGST", fmt2(sgst))}
            {!hideGST && igst > 0 && sideRow("IGST", fmt2(igst))}
            {discount > 0 && sideRow("Less : Discount", "-" + fmt2(discount))}
            {additional > 0 && sideRow("Add : Extra Charges", fmt2(additional))}
            {sideRow("Less : Round Off", (roundOff >= 0 ? "+" : "") + fmt2(roundOff))}
            <tr style={{ background: "#f3f4f6", fontWeight: "bold" }}>
              <td style={cell}></td>
              <td style={{ ...cell, textAlign: "right" }}>Total</td>
              <td style={cell}></td>
              <td style={{ ...cell, textAlign: "center" }}>{smartNum(totQty)}</td>
              <td style={cell}></td><td style={cell}></td>
              <td style={{ ...cell, textAlign: "right", fontSize: a4 ? 13 : 10 }}>₹ {fmt2(netRounded)}</td>
            </tr>
          </tbody>
        </table>

        {/* words + HSN tax summary + bank/sign */}
        <div className="border-2 border-black border-t-0" style={{ padding: 4 }}>
          <div style={{ color: "#555" }}>Amount Chargeable (in words)</div>
          <div className="font-bold uppercase" style={{ marginBottom: 6 }}>{numberToWords(Math.round(netRounded))}</div>

          {!hideGST && (
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 6 }}>
              <thead>
                <tr style={{ background: "#f3f4f6" }}>
                  <th style={cell} rowSpan={2}>HSN/SAC</th>
                  <th style={cell} rowSpan={2}>Taxable Value</th>
                  {!isIGST ? (<><th style={cell} colSpan={2}>CGST</th><th style={cell} colSpan={2}>SGST/UTGST</th></>) : (<th style={cell} colSpan={2}>IGST</th>)}
                  <th style={cell} rowSpan={2}>Total Tax Amount</th>
                </tr>
                <tr style={{ background: "#f3f4f6" }}>
                  <th style={cell}>Rate</th><th style={cell}>Amount</th>
                  {!isIGST && (<><th style={cell}>Rate</th><th style={cell}>Amount</th></>)}
                </tr>
              </thead>
              <tbody>
                {hsnRows.map((r, i) => (
                  <tr key={i}>
                    <td style={{ ...cell, textAlign: "center" }}>{r.hsn || "-"}</td>
                    <td style={{ ...cell, textAlign: "right" }}>{fmt2(r.txbl)}</td>
                    {!isIGST ? (<>
                      <td style={{ ...cell, textAlign: "center" }}>{smartNum(r.rate / 2)}%</td>
                      <td style={{ ...cell, textAlign: "right" }}>{fmt2(r.tax / 2)}</td>
                      <td style={{ ...cell, textAlign: "center" }}>{smartNum(r.rate / 2)}%</td>
                      <td style={{ ...cell, textAlign: "right" }}>{fmt2(r.tax / 2)}</td>
                    </>) : (<>
                      <td style={{ ...cell, textAlign: "center" }}>{smartNum(r.rate)}%</td>
                      <td style={{ ...cell, textAlign: "right" }}>{fmt2(r.tax)}</td>
                    </>)}
                    <td style={{ ...cell, textAlign: "right" }}>{fmt2(r.tax)}</td>
                  </tr>
                ))}
                <tr style={{ fontWeight: "bold", background: "#f3f4f6" }}>
                  <td style={{ ...cell, textAlign: "right" }}>Total</td>
                  <td style={{ ...cell, textAlign: "right" }}>{fmt2(sumTxbl)}</td>
                  {!isIGST ? (<>
                    <td style={cell}></td><td style={{ ...cell, textAlign: "right" }}>{fmt2(sumTax / 2)}</td>
                    <td style={cell}></td><td style={{ ...cell, textAlign: "right" }}>{fmt2(sumTax / 2)}</td>
                  </>) : (<><td style={cell}></td><td style={{ ...cell, textAlign: "right" }}>{fmt2(sumTax)}</td></>)}
                  <td style={{ ...cell, textAlign: "right" }}>{fmt2(sumTax)}</td>
                </tr>
              </tbody>
            </table>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <div style={{ color: "#374151" }}>
              {invoice.remark && <div><strong>Remarks:</strong> {invoice.remark}</div>}
              {company.bank && <div><strong>Bank:</strong> {company.bank}</div>}
              {company.account_number && <div><strong>A/C No:</strong> {company.account_number}</div>}
              {company.ifsc_code && <div><strong>IFSC:</strong> {company.ifsc_code}</div>}
              {company.upi_number && <div><strong>UPI:</strong> {company.upi_number}</div>}
            </div>
            <div style={{ textAlign: "right" }}>
              <strong>FOR {company.company_name ? company.company_name.toUpperCase() : "COMPANY NAME"}</strong>
              <div style={{ marginTop: a4 ? 30 : 20 }}>_____________________</div>
              <div>Authorised Signatory</div>
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", marginTop: 4, color: "#555" }}>This is a Computer Generated Document</div>
      </div>
    );
  };

  return (
    <div className={`reprint-wrap ${isPublicView ? "p-2" : "bg-gray-100 min-h-screen p-4"}`}>
      <style>{printCss}</style>
      {toolbar}
      {isCreditNote && S.hsn_mode && size !== "thermal"
        ? renderCreditNoteTally()
        : size === "thermal" ? renderThermal() : renderPaper()}
    </div>
  );
}