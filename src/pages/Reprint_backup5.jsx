import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";

/*
  Route (App.jsx):
    <Route path="/reprint/:id" element={<Reprint />} />

  URL examples (real links, no about:blank):
    /reprint/INV123                       -> A4 (default)
    /reprint/INV123?size=a5
    /reprint/INV123?size=thermal&paper=58mm
    /reprint/INV123?size=a4&print=true    -> auto prints, then goes back
    /reprint/INV123?size=a4&public=true   -> public view (no back button)
    &from=my-sales | my-prebills          -> where BACK / after-print returns to
*/

const SIZES = [
  { key: "a4", label: "A4" },
  { key: "a5", label: "A5" },
  { key: "thermal", label: "Thermal" },
];

export default function Reprint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const size = ["a4", "a5", "thermal"].includes(searchParams.get("size"))
    ? searchParams.get("size")
    : "a4";
  const paper = searchParams.get("paper") === "58mm" ? "58mm" : "80mm";
  const fromPage = searchParams.get("from");
  const isPublicView = searchParams.get("public") === "true";
  const shouldPrint = searchParams.get("print") === "true";

  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [discFolded, setDiscFolded] = useState(false);
  const [error, setError] = useState("");
  const [S, setS] = useState({
    show_uom: true, show_hsn: true, show_batch: true, show_expiry: true,
    show_mrp: true, show_discount: true, show_discount_amount: true,
    show_sale_price: true, show_tax: true, show_age: true, show_gender: true,
    show_place_of_supply: true, show_refer_by: true, show_route: true,
    show_mrp_on_disc: true, show_imei: true, show_logo: true, show_qr: true,
    show_strips: true, show_strip_amt: true, show_tax_amount: true,
    show_taxable_amount: true, show_cases: true, show_pieces: true,
    show_free_qty: true, show_manufacturer: true, show_product: true,
    mrp_on_invoice: true,
    hsn_mode: false,
  });

  /* ── navigation helpers ── */
  const goBack = (replace = false) => {
    let target = "/sales";
    if (fromPage === "my-sales") target = "/my-sales";
    else if (fromPage === "my-prebills") target = "/my-prebills";
    navigate(target, { replace });
  };

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    next.set(key, value);
    next.delete("print"); // switching format never auto-prints
    setSearchParams(next, { replace: true });
  };

  /* ── load data ── */
  useEffect(() => {
    fetchInvoice();
    // eslint-disable-next-line
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      setError("");
      const isPrebill = id.startsWith("PRE-");
      const invoiceEndpoint = isPrebill
        ? `${API_BASE}/prebill.php?transaction_number=${encodeURIComponent(id)}`
        : `${API_BASE}/sale.php?transaction_number=${encodeURIComponent(id)}`;

      const [invoiceRes, companyRes] = await Promise.all([
        axios.get(invoiceEndpoint, { timeout: 10000 }),
        axios.get(`${API_BASE}/company.php`, { timeout: 10000 }),
      ]);

      if (invoiceRes.data.status !== "success") {
        setError(invoiceRes.data.message || "Invoice not found");
        return;
      }

      setInvoice(invoiceRes.data.data.header || {});
      setItems(
        (invoiceRes.data.data.items || []).map((i) => {
          const sub = parseFloat(i.subtotal || 0);
          const rate = parseFloat(i.tax || 0);
          const exactTax = sub - sub / (1 + rate / 100);
          const half = Math.round((exactTax / 2) * 100 + 1e-9) / 100;
          const taxV = parseFloat((half * 2).toFixed(2));
          const taxableV = parseFloat((sub - taxV).toFixed(2));
          return { ...i, taxable_value: taxableV, tax_value: taxV };
        }),
      );

      if (companyRes.data.status === "success") {
        const cd = companyRes.data.data;
        const c = (Array.isArray(cd) ? cd[0] : cd) || {};
        setCompany(c);
        const hsnMode = String(c.purchase_item_mode) === "0";
        const gstOn = parseInt(c.gstin_type) !== 1;
        const mrpInv =
          c.sale_show_mrp_on_invoice !== "0" && c.sale_show_mrp_on_invoice !== 0;
                  const discAmt = Number(invoiceRes.data.data.header?.invoice_disc_amt || 0);
        const foldOn = hsnMode && !mrpInv && discAmt > 0;
        setDiscFolded(foldOn);
        if (foldOn) {
          setItems((prev) => {
            const rawTotal = prev.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
            if (rawTotal <= 0) return prev;
            const factor = (rawTotal - discAmt) / rawTotal;
            let running = 0;
            return prev.map((i, idx) => {
              const sub =
                idx === prev.length - 1
                  ? +(rawTotal - discAmt - running).toFixed(2)
                  : +(parseFloat(i.subtotal || 0) * factor).toFixed(2);
              running += sub;
              const qty = (parseFloat(i.cases || 0) * parseFloat(i.pieces || 0)) || 1;
              const tr = parseFloat(i.tax || 0);
              const exactTax = sub - sub / (1 + tr / 100);
              const half = Math.round((exactTax / 2) * 100 + 1e-9) / 100;
              const taxV = parseFloat((half * 2).toFixed(2));
              const taxableV = parseFloat((sub - taxV).toFixed(2));
              return {
                ...i,
                subtotal: sub,
                sale_price: +(sub / qty).toFixed(2),
                unit_price: +(taxableV / qty).toFixed(2),
                taxable_value: taxableV,
                tax_value: taxV,
              };
            });
          });
        }
                  setS({
          hsn_mode: hsnMode,
          mrp_on_invoice: mrpInv,
          show_uom: !hsnMode && c.sale_show_uom !== "0",
          show_product: true,
          show_hsn: hsnMode ? true : c.sale_show_hsn !== "0",
          show_batch: !hsnMode && c.sale_show_batch !== "0",
          show_expiry: !hsnMode && c.sale_show_expiry !== "0",
          show_mrp: hsnMode ? mrpInv : c.sale_show_mrp !== "0",
          show_tax: hsnMode ? mrpInv : c.sale_show_tax !== "0",
          show_discount: !hsnMode && c.sale_show_discount !== "0",
          show_discount_amount: !hsnMode && c.sale_show_discount_amount !== "0",
          show_sale_price: hsnMode ? true : c.sale_show_sale_price !== "0",
          show_age: c.show_age !== "0",
          show_gender: c.show_gender !== "0",
          show_place_of_supply: c.show_place_of_supply !== "0",
          show_refer_by: c.show_refer_by !== "0",
          show_route: c.show_route !== "0",
          show_mrp_on_disc: !hsnMode && c.sale_show_mrp_on_disc !== "0",
          show_imei: !hsnMode && c.sale_show_imei !== "0",
          show_logo: c.show_logo === "1",
          show_qr: c.show_qr === "1",
          show_strips:
            !hsnMode && (c.sale_show_strips === "1" || c.sale_show_strips === 1),
          show_strip_amt:
            !hsnMode &&
            (c.sale_show_strip_amt === "1" || c.sale_show_strip_amt === 1),
          show_tax_amount: false,
          show_taxable_amount: false,
          show_cases: !hsnMode && c.sale_show_cases !== "0",
          show_pieces: !hsnMode && c.sale_show_pieces !== "0",
          show_free_qty: !hsnMode && c.sale_show_free_qty !== "0",
          show_manufacturer:
            !hsnMode &&
            (c.sale_show_manufacturer === "1" || c.sale_show_manufacturer === 1),
        });
      }
    } catch (err) {
      setError("Failed to load invoice");
    } finally {
      setLoading(false);
    }
  };

  /* ── printing: same page, same URL. No about:blank window. ── */
  const handlePrint = () => window.print();

  useEffect(() => {
    if (!shouldPrint || loading || !invoice.invoice_no) return;
    const after = () => {
      if (!isPublicView) goBack(true);
    };
    window.addEventListener("afterprint", after);
    const t = setTimeout(() => window.print(), 600);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", after);
    };
    // eslint-disable-next-line
  }, [shouldPrint, loading, invoice.invoice_no]);

  if (loading)
    return <div className="p-4 text-center text-gray-600">Loading invoice...</div>;
  if (error) return <div className="p-4 text-center text-red-600">{error}</div>;

  /* ══════════ HELPERS ══════════ */
  const smartNum = (val) => {
    const n = parseFloat(val || 0);
    return n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2);
  };
  const fmt2 = (val) => parseFloat(val || 0).toFixed(2);
  const formatDate = (d) => {
    if (!d) return "-";
    const date = new Date(d);
    return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
  };

  const numberToWords = (num) => {
    const ones = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
    const tens = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
    if (num === 0) return "ZERO RUPEES ONLY";
    const inWords = (n) => {
      if (n === 0) return "";
      if (n < 20) return ones[n] + " ";
      if (n < 100) return tens[Math.floor(n / 10)] + " " + (n % 10 ? ones[n % 10] + " " : "");
      return ones[Math.floor(n / 100)] + " HUNDRED " + inWords(n % 100);
    };
    let r = "";
    if (num >= 10000000) { r += inWords(Math.floor(num / 10000000)) + "CRORE "; num %= 10000000; }
    if (num >= 100000) { r += inWords(Math.floor(num / 100000)) + "LAKH "; num %= 100000; }
    if (num >= 1000) { r += inWords(Math.floor(num / 1000)) + "THOUSAND "; num %= 1000; }
    r += inWords(num);
    return r.trim() + " RUPEES ONLY";
  };

  // Aadhar/Lic value for the LAST item's group
  const getLastItemAadharNumber = () => {
    if (!company.aadhar_number || !items.length) return "";
    const arr = String(company.aadhar_number).split(",").map((s) => s.trim());
    const last = items[items.length - 1];
    const g = String(
      last.group || last.group_name || last.category || last.category_name || "",
    ).trim().toLowerCase();
    if (!g) return "";
    if (g.includes("seed")) return arr[0] || "";
    if (g.includes("fertiliz") || g.includes("fetl")) return arr[1] || "";
    if (g.includes("pesticid")) return arr[2] || "";
    return "";
  };

  /* ══════════ CALCULATIONS ══════════ */
  const hideGST = parseInt(company.gstin_type) === 1;
  const discountPercent = Number(invoice.invoice_disc_per || 0);
  const discount = Number(invoice.invoice_disc_amt || 0);

  const additional = Number(invoice.invoice_additional_charges || 0);
  const roundOff = parseFloat(invoice.adjust_amount || 0);
  const netRounded = parseFloat(invoice.paid_amount || 0);
  const isDebitNote =
    invoice.payment_type === "Debit Note" || invoice.master_data === "debit_note";

  const totalAmount = items.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
  const totalPaidQty = items.reduce(
    (s, i) => s + parseFloat(i.cases || 0) * parseFloat(i.pieces || 0), 0);
  const totalFreeQty = items.reduce((s, i) => {
    const fc = parseFloat(i.free_cases || 0);
    const fp = parseFloat(i.free_pieces || 0);
    return s + (fp > 0 && fc === 0 ? fp : fc * fp);
  }, 0);
  const totalTaxableCol = items.reduce((s, i) => s + parseFloat(i.taxable_value || 0), 0);
  const totalTaxAmtCol = items.reduce((s, i) => s + parseFloat(i.tax_value || 0), 0);
  const origIgst = Number(invoice.invoice_igst_amt || 0);
  const taxable = discFolded ? totalTaxableCol : Number(invoice.invoice_taxable || 0);
  const igst = discFolded ? (origIgst > 0 ? totalTaxAmtCol : 0) : origIgst;
  const cgst = discFolded ? (origIgst > 0 ? 0 : totalTaxAmtCol / 2) : Number(invoice.invoice_cgst_amt || 0);
  const sgst = discFolded ? (origIgst > 0 ? 0 : totalTaxAmtCol / 2) : Number(invoice.invoice_sgst_amt || 0);
  const gst = cgst + sgst + igst;
  const isIGST = igst > 0;

  const taxSummaryMap = {};
  items.forEach((item) => {
    const rate = parseFloat(item.tax || 0);
    const tv = parseFloat(item.taxable_value || 0);
    const ta = parseFloat(item.tax_value || 0);
    if (!taxSummaryMap[rate])
      taxSummaryMap[rate] = { taxableAmt: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
    taxSummaryMap[rate].taxableAmt += tv;
    if (isIGST) taxSummaryMap[rate].igst += ta;
    else { taxSummaryMap[rate].cgst += ta / 2; taxSummaryMap[rate].sgst += ta / 2; }
    taxSummaryMap[rate].totalTax += ta;
  });
  const taxSummaryRows = Object.entries(taxSummaryMap)
    .sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
    .map(([rate, vals]) => ({ rate: parseFloat(rate), ...vals }));

  const lastItemAadhar = getLastItemAadharNumber();
  const showQrOnInvoice = S.show_qr && !!company.company_qr;

  /* ══════════ PRINT CSS (page size per format) ══════════ */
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

  /* ══════════ TOOLBAR (screen only) ══════════ */
  const toolbar = (
    <div className="no-print flex flex-wrap items-center justify-center gap-3 mb-4">
      <div className="flex gap-2">
        {SIZES.map((s) => (
          <button
            key={s.key}
            onClick={() => setParam("size", s.key)}
            className={`px-5 py-2 rounded-full font-semibold text-sm border-2 transition ${
              size === s.key
                ? "bg-blue-600 border-blue-600 text-white"
                : "bg-white border-gray-400 text-gray-700 hover:border-gray-600"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {size === "thermal" && (
        <div className="flex gap-2">
          {["58mm", "80mm"].map((p) => (
            <button
              key={p}
              onClick={() => setParam("paper", p)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                paper === p
                  ? "bg-gray-800 border-gray-800 text-white"
                  : "bg-white border-gray-400 text-gray-700"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
      <button
        onClick={handlePrint}
        className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 font-bold rounded"
      >
        PRINT {size === "thermal" ? paper : size.toUpperCase()}
      </button>
      {!isPublicView && (
        <button
          onClick={() => goBack(false)}
          className="bg-gray-600 hover:bg-gray-700 text-white px-8 py-2 font-bold rounded"
        >
          BACK
        </button>
      )}
    </div>
  );

  /* ══════════ A4 / A5 LAYOUT ══════════ */
  const renderPaperInvoice = () => {
    const a4 = size === "a4";
    const f = a4
      ? { base: 11, label: 10, title: 17, sub: 13, tiny: 9, net: 13, netv: 15, imei: 9, pad: 3 }
      : { base: 8, label: 7, title: 13, sub: 9, tiny: 6, net: 9, netv: 10, imei: 7, pad: 1 };
    const w = (x, y) => (a4 ? x : y);
    const cell = { border: "1px solid #000", padding: a4 ? "2px 3px" : "1px 2px" };
    const hh = { ...cell, textAlign: "center", fontWeight: "bold", background: "#f3f4f6" };
    const hs = (align = "center") => ({ ...cell, textAlign: align });

    const CpCell = ({ a, b, hideZero = false }) => {
      const av = parseFloat(a || 0), bv = parseFloat(b || 0);
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ flex: 1, textAlign: "center" }}>{hideZero && av === 0 ? "-" : smartNum(av)}</span>
          <span style={{ color: "#aaa", padding: "0 2px" }}>|</span>
          <span style={{ flex: 1, textAlign: "center" }}>{hideZero && bv === 0 ? "-" : smartNum(bv)}</span>
        </div>
      );
    };
    const offFmt = S.hsn_mode && !S.mrp_on_invoice;
    const showCp = S.show_cases || S.show_pieces;
    const sub2 = { fontSize: f.tiny, fontWeight: "normal", color: "#555" };

    /* column model */
    const cols = [
      { k: "sno", show: true, w: w(16, 12), al: "center", h: "#", c: (it, i) => i + 1 },
      { k: "prod", show: S.show_product, w: S.hsn_mode ? w(220, 130) : w(90, 62), al: "left", h: `Product${S.show_uom ? " (UOM)" : ""}`,
        c: (it) => (
          <>
            <div style={{ fontWeight: 500 }}>{it.product_name || "-"}</div>
            {S.show_uom && it.uom && <div style={{ fontSize: f.label, color: "#666" }}>{it.uom}</div>}
          </>
        ) },
      { k: "hsn", show: S.show_hsn, w: w(32, 24), al: "center", h: "HSN", c: (it) => it.hsn_code || "-" },
      { k: "qty", show: S.hsn_mode, w: w(40, 30), al: "center", h: offFmt ? "Qty" : "Pcs",
        c: (it) => smartNum(parseFloat(it.cases || 0) * parseFloat(it.pieces || 0)),
        t: () => Math.round(totalPaidQty) },
      { k: "batch", show: S.show_batch, w: w(34, 26), al: "center", h: "Batch", c: (it) => it.batch_number || "-" },
      { k: "imei", show: S.show_imei, w: w(70, 50), al: "center", h: a4 ? "IMEI / Serial" : "IMEI",
        c: (it) => <span style={{ fontSize: f.imei, wordBreak: "break-all" }}>{it.imei || "-"}</span> },
      { k: "exp", show: S.show_expiry, w: w(36, 26), al: "center", h: "Expiry", c: (it) => formatDate(it.exp_date) },
      { k: "mfr", show: S.show_manufacturer, w: w(60, 44), al: "left", h: "Mfr", c: (it) => it.manufacturer || it.brand_name || "-" },
      { k: "mrp", show: S.show_mrp, w: w(34, 26), al: "right", h: "MRP",
        c: (it) => (parseFloat(it.mrp || 0) > 0 ? fmt2(it.mrp) : "-") },
      { k: "strips", show: S.show_strips, w: w(30, 22), al: "right", h: a4 ? "Strips" : "Stps",
        c: (it) => (parseFloat(it.strips || 0) > 0 ? Math.round(parseFloat(it.strips)) : "-") },
      { k: "stripAmt", show: S.show_strip_amt, w: w(36, 26), al: "right", h: a4 ? "Strip Amt" : "S.Amt",
        c: (it) => (parseFloat(it.strip_amt || 0) > 0 ? fmt2(it.strip_amt) : "-") },
      { k: "rate", show: true, w: w(36, 26), al: "right", h: "Rate", c: (it) => fmt2(it.unit_price) },
      { k: "disc", show: S.show_discount, w: w(24, 18), al: "right", h: a4 ? "Disc%" : "D%",
        c: (it) => (parseFloat(it.scheme_per || 0) > 0 ? smartNum(it.scheme_per) + "%" : "-") },
      { k: "discAmt", show: S.show_discount_amount, w: w(34, 24), al: "right", h: a4 ? "Disc₹" : "D₹",
        c: (it) => (parseFloat(it.scheme_amt || 0) > 0 ? fmt2(it.scheme_amt) : "-") },
      { k: "unit", show: !S.hsn_mode, w: w(38, 28), al: "right", h: a4 ? "Unit Price" : "Unit",
        c: (it) => fmt2(parseFloat(it.unit_price || 0) * (1 - parseFloat(it.scheme_per || 0) / 100)) },
      { k: "tax", show: !hideGST && S.show_tax, w: w(22, 17), al: "right", h: a4 ? "Tax%" : "T%",
        c: (it) => (parseFloat(it.tax || 0) > 0 ? smartNum(it.tax) + "%" : "-") },
      { k: "addDisc", show: S.show_mrp_on_disc, w: w(24, 18), al: "right", h: a4 ? "AddDisc%" : "AD%",
        c: (it) => (parseFloat(it.mrp_on_disc || 0) > 0 ? smartNum(it.mrp_on_disc) + "%" : "-") },
      { k: "sale", show: S.show_sale_price, w: w(42, 30), al: "right",
        h: offFmt
          ? (<><div>Sale Price</div><div style={sub2}>(inclusive of tax)</div></>)
          : (a4 ? "Sale Price" : "Sale"),
        c: (it) => <b style={{ fontWeight: 600 }}>{fmt2(it.sale_price)}</b> },
      { k: "cp", show: showCp, w: w(48, 34), al: "center",
        h: (
          <>
            <div>{S.show_cases && S.show_pieces ? "C / P" : S.show_cases ? "Cases" : "Pcs"}</div>
            {S.show_cases && S.show_pieces && <div style={sub2}>Cs | Pc</div>}
          </>
        ),
        c: (it) =>
          S.show_cases && S.show_pieces ? (
            <CpCell a={it.cases} b={it.pieces} />
          ) : (
            <div style={{ textAlign: "center" }}>{smartNum(S.show_cases ? it.cases : it.pieces)}</div>
          ),
        t: () => Math.round(totalPaidQty) },
      { k: "fcp", show: S.show_free_qty, w: w(48, 34), al: "center",
        h: (<><div>FC / FP</div><div style={sub2}>Cs | Pc</div></>),
        c: (it) => <CpCell a={it.free_cases} b={it.free_pieces} hideZero />,
        t: () => (totalFreeQty > 0 ? Math.round(totalFreeQty) : "-") },
      { k: "txbl", show: S.show_taxable_amount, w: w(36, 28), al: "right", h: a4 ? "Taxable" : "Txble",
        c: (it) => (parseFloat(it.taxable_value || 0) > 0 ? fmt2(it.taxable_value) : "-"),
        t: () => fmt2(totalTaxableCol), tal: "right" },
      { k: "taxAmt", show: S.show_tax_amount, w: w(36, 26), al: "right", h: "Tax₹",
        c: (it) => (parseFloat(it.tax_value || 0) > 0 ? fmt2(it.tax_value) : "-"),
        t: () => fmt2(totalTaxAmtCol), tal: "right" },
      { k: "sub", show: true, w: w(50, 36), al: "right", h: "Subtotal",
        c: (it) => <b style={{ fontWeight: 600 }}>{fmt2(it.subtotal)}</b>,
        t: () => fmt2(totalAmount), tal: "right" },
    ].filter((c) => c.show);

// In HSN (item-wise OFF) mode, place Pcs after Sale Price and before Subtotal
    if (offFmt) {
      const order = ["sno", "prod", "hsn", "qty", "sale", "rate", "sub"];
      cols.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
    } else if (S.hsn_mode) {
      const qi = cols.findIndex((c) => c.k === "qty");
      if (qi > -1) {
        const [qcol] = cols.splice(qi, 1);
        const si = cols.findIndex((c) => c.k === "sale");
        cols.splice(si + 1, 0, qcol);
      }
    }

    const firstTotalIdx = cols.findIndex((c) => c.t);
    const totalCols = cols.slice(firstTotalIdx);

    const sectionLabel = { fontSize: f.label, letterSpacing: "0.06em", color: "#555", fontWeight: "bold", textTransform: "uppercase", marginBottom: 2 };
    const sumTd = "border border-gray-300 p-1 text-gray-600";

    return (
      <div
        className="print-area invoice-root bg-white text-black"
        style={{ maxWidth: a4 ? 900 : 590, margin: "0 auto", fontSize: f.base, fontFamily: "Arial, sans-serif" }}
      >
        {/* HEADER */}
        <div className="border-2 border-black">
          <div className="border-b border-black" style={{ display: "flex", alignItems: "center", minHeight: a4 ? 70 : 52, padding: a4 ? "5px 0" : "4px 0" }}>
            <div style={{ width: a4 ? 110 : 68, display: "flex", alignItems: "center", paddingLeft: a4 ? 10 : 8, flexShrink: 0 }}>
              {S.show_logo && company.company_logo && (
                <img src={company.company_logo} alt="Logo"
                  style={{ maxHeight: a4 ? 64 : 46, maxWidth: a4 ? 96 : 60, objectFit: "contain" }} />
              )}
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div className="font-bold uppercase" style={{ fontSize: f.title, letterSpacing: "0.025em" }}>
                {company?.company_name || "COMPANY NAME"}
              </div>
              <div style={{ marginTop: 2 }}>
                {[company?.adress, company?.city, company?.state].filter(Boolean).join(", ")}
              </div>
              <div style={{ marginTop: 2 }}>
                {company?.gstin_number && (<><strong>GSTIN:</strong> {company.gstin_number}</>)}
                {company?.proprietor_mobile && (<> | <strong>Mobile:</strong> {company.proprietor_mobile}</>)}
              </div>
              {company?.drug_license && (
                <div style={{ marginTop: 2 }}><strong>Drug License:</strong> {company.drug_license}</div>
              )}
              {lastItemAadhar && (
                <div style={{ marginTop: 2, fontWeight: 600 }}>{lastItemAadhar}</div>
              )}
              <div className="font-bold uppercase" style={{ marginTop: 2, fontSize: f.sub, letterSpacing: "0.1em" }}>
                {isDebitNote ? "DEBIT NOTE" : "TAX INVOICE"}
              </div>
            </div>
            <div style={{ width: a4 ? 110 : 68, flexShrink: 0 }} />
          </div>

          {/* meta */}
          <div className="grid grid-cols-2 border-b border-black">
            <div className="border-r border-black" style={{ padding: 4 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  <tr><td style={{ paddingBottom: 2, width: "46%", whiteSpace: "nowrap" }}><strong>Invoice No</strong></td><td style={{ paddingBottom: 2 }}>: {invoice.invoice_no || "-"}</td></tr>
                  <tr><td style={{ paddingBottom: 2 }}><strong>Invoice Date</strong></td><td style={{ paddingBottom: 2 }}>: {formatDate(invoice.invoice_date)}</td></tr>
                  <tr><td style={{ paddingBottom: 2 }}><strong>Txn No</strong></td><td style={{ paddingBottom: 2, fontSize: a4 ? f.base : 7 }}>: {invoice.transaction_number || "-"}</td></tr>
                  <tr><td><strong>Payment Mode</strong></td><td>: {invoice.payment_mode || "-"}</td></tr>
                </tbody>
              </table>
            </div>
            <div style={{ padding: 4 }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  {S.show_place_of_supply && (
                    <tr><td style={{ paddingBottom: 2, width: "46%", whiteSpace: "nowrap" }}><strong>Place of Supply</strong></td><td style={{ paddingBottom: 2 }}>: {invoice.place_of_supply || "-"}</td></tr>
                  )}
                  <tr><td style={{ paddingBottom: 2 }}><strong>Bill Type</strong></td><td style={{ paddingBottom: 2 }}>: {isDebitNote ? "Debit Note" : "Sale"}</td></tr>
                  {S.show_route && invoice.route && (
                    <tr><td style={{ paddingBottom: 2 }}><strong>Route</strong></td><td style={{ paddingBottom: 2 }}>: {invoice.route}</td></tr>
                  )}
                  {S.show_refer_by && invoice.refer_by && (
                    <tr><td style={{ paddingBottom: 2 }}><strong>Refer By</strong></td><td style={{ paddingBottom: 2 }}>: {invoice.refer_by}</td></tr>
                  )}
                  {invoice.remark && (
                    <tr><td><strong>Remark</strong></td><td>: {invoice.remark}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* billed / shipped */}
          <div className="grid grid-cols-2">
            {[
              { title: "Billed To", addr: invoice.billing_adress, border: true },
              { title: "Shipped To", addr: invoice.delivery_adress || invoice.billing_adress, border: false },
            ].map((b) => (
              <div key={b.title} className={b.border ? "border-r border-black" : ""} style={{ padding: 4 }}>
                <div style={{ ...sectionLabel, color: "#6b7280" }}>{b.title}</div>
                <div style={{ fontWeight: 600, fontSize: f.sub - (a4 ? 2 : 0) }}>{invoice.customer_name || "-"}</div>
                {b.addr && <div style={{ color: "#4b5563" }}>{b.addr}</div>}
                {invoice.gstin_number && <div><strong>GSTIN:</strong> {invoice.gstin_number}</div>}
                {b.border && invoice.customer_mobile && <div><strong>Mobile:</strong> {invoice.customer_mobile}</div>}
                {!b.border && S.show_place_of_supply && invoice.place_of_supply && (
                  <div><strong>Place:</strong> {invoice.place_of_supply}</div>
                )}
                {S.show_gender && invoice.gender && <div><strong>Gender:</strong> {invoice.gender}</div>}
                {S.show_age && invoice.age && parseFloat(invoice.age) > 0 && (
                  <div><strong>Age:</strong> {invoice.age}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ITEMS */}
        {false ? (
          <table style={{ width: "100%", borderCollapse: "collapse", border: "2px solid #000", borderTop: 0 }}>
            <thead>
              <tr>
                <th style={hh} rowSpan={2}>SL.</th>
                <th style={hh} rowSpan={2}>HSN CODE</th>
                <th style={hh} rowSpan={2}>ITEMS</th>
                <th style={hh} rowSpan={2}>RATE</th>
                <th style={hh} rowSpan={2}>QTY</th>
                <th style={hh} rowSpan={2}>TOTAL</th>
                <th style={hh}>TAXABLE</th>
                <th style={hh} colSpan={2}>CGST</th>
                <th style={hh} colSpan={2}>SGST</th>
                <th style={hh} colSpan={2}>IGST</th>
                <th style={hh} rowSpan={2}>TOTAL</th>
              </tr>
              <tr>
                <th style={hh}>Value</th>
                <th style={hh}>%</th><th style={hh}>Amount</th>
                <th style={hh}>%</th><th style={hh}>Amount</th>
                <th style={hh}>%</th><th style={hh}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const rate = parseFloat(item.unit_price || 0);
                const qty = parseFloat(item.cases || 0) * parseFloat(item.pieces || 0);
                const taxRate = parseFloat(item.tax || 0);
                const taxV = parseFloat(item.tax_value || 0);
                return (
                  <tr key={index}>
                    <td style={hs()}>{index + 1}</td>
                    <td style={hs()}>{item.hsn_code || "-"}</td>
                    <td style={hs()}>{item.product_name || "-"}</td>
                    <td style={hs("right")}>{fmt2(rate)}</td>
                    <td style={hs()}>{smartNum(qty)}</td>
                    <td style={hs("right")}>{fmt2(rate * qty)}</td>
                    <td style={hs("right")}>{fmt2(item.taxable_value)}</td>
                    <td style={hs()}>{!isIGST && taxRate > 0 ? smartNum(taxRate / 2) + "%" : ""}</td>
                    <td style={hs("right")}>{!isIGST ? fmt2(taxV / 2) : ""}</td>
                    <td style={hs()}>{!isIGST && taxRate > 0 ? smartNum(taxRate / 2) + "%" : ""}</td>
                    <td style={hs("right")}>{!isIGST ? fmt2(taxV / 2) : ""}</td>
                    <td style={hs()}>{isIGST && taxRate > 0 ? smartNum(taxRate) + "%" : ""}</td>
                    <td style={hs("right")}>{isIGST ? fmt2(taxV) : ""}</td>
                    <td style={hs("right")}>{fmt2(item.subtotal)}</td>
                  </tr>
                );
              })}
              <tr>
                <td style={{ ...hh, textAlign: "right" }} colSpan={4}>TOTAL :</td>
                <td style={hh}>{Math.round(totalPaidQty)}</td>
                <td style={{ ...hh, textAlign: "right" }}>
                  {fmt2(items.reduce((s, i) => s + parseFloat(i.unit_price || 0) * parseFloat(i.cases || 0) * parseFloat(i.pieces || 0), 0))}
                </td>
                <td style={{ ...hh, textAlign: "right" }}>{fmt2(totalTaxableCol)}</td>
                <td style={hh}></td>
                <td style={{ ...hh, textAlign: "right" }}>{!isIGST ? fmt2(totalTaxAmtCol / 2) : ""}</td>
                <td style={hh}></td>
                <td style={{ ...hh, textAlign: "right" }}>{!isIGST ? fmt2(totalTaxAmtCol / 2) : ""}</td>
                <td style={hh}></td>
                <td style={{ ...hh, textAlign: "right" }}>{isIGST ? fmt2(totalTaxAmtCol) : ""}</td>
                <td style={{ ...hh, textAlign: "right" }}>{fmt2(totalAmount)}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="invoice-table" style={{ width: "100%", borderCollapse: "collapse", border: "2px solid #000", borderTop: 0 }}>
            <colgroup>
              {cols.map((c) => <col key={c.k} style={{ width: c.w }} />)}
            </colgroup>
            <thead>
              <tr style={{ background: "#f3f4f6" }}>
                {cols.map((c) => (
                  <th key={c.k} style={{ ...cell, textAlign: c.al === "left" ? "left" : c.al, lineHeight: 1.2 }}>{c.h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={cols.length} style={{ ...cell, textAlign: "center", color: "#6b7280", padding: 6 }}>No items found</td></tr>
              ) : (
                items.map((item, index) => (
                  <tr key={index} style={{ background: index % 2 === 0 ? "#fff" : "#f9fafb" }}>
                    {cols.map((c) => (
                      <td key={c.k} style={{ ...cell, textAlign: c.al }}>{c.c(item, index)}</td>
                    ))}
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
        )}

        {/* SUMMARY */}
        <div className="border-2 border-black border-t-0">
          <div className="flex">
            <div className="flex-1 border-r border-black" style={{ minWidth: 0, padding: 4 }}>
              <div style={sectionLabel}>Amount Chargeable (In Words)</div>
              <div className="font-bold uppercase" style={{ marginBottom: 4, fontSize: a4 ? 11.5 : 8 }}>
                {numberToWords(Math.round(netRounded))}
              </div>
              <div style={{ color: "#374151" }}>
                {company?.bank && <div><strong>Bank:</strong> {company.bank}</div>}
                {company?.ifsc_code && <div><strong>IFSC:</strong> {company.ifsc_code}</div>}
                {company?.account_number && <div><strong>A/C:</strong> {company.account_number}</div>}
                {company?.upi_number && <div><strong>UPI:</strong> {company.upi_number}</div>}
                <div style={{ color: "#6b7280" }}>
                  Subject to {company?.city?.toUpperCase() || ""} Jurisdiction Only
                </div>
              </div>
              {showQrOnInvoice && (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 6, gap: 2 }}>
                  <img src={company.company_qr} alt="Payment QR"
                    style={{ width: a4 ? 80 : 52, height: a4 ? 80 : 52, objectFit: "contain", border: "1px solid #ccc", borderRadius: 3, padding: 1 }} />
                  <span style={{ fontSize: f.tiny, color: "#555", fontWeight: 600 }}>Scan to Pay</span>
                </div>
              )}
            </div>

            {!hideGST && (
              <div className="border-r border-black" style={{ width: a4 ? 260 : 175, minWidth: a4 ? 200 : 145, padding: 4 }}>
                <div style={{ ...sectionLabel, textAlign: "center" }}>Tax Summary</div>
                {taxSummaryRows.length > 0 ? (
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#f3f4f6" }}>
                        <th style={hs("center")}>Tax</th>
                        <th style={hs("right")}>Taxable</th>
                        {!isIGST ? (<><th style={hs("right")}>CGST</th><th style={hs("right")}>SGST</th></>) : (<th style={hs("right")}>IGST</th>)}
                        <th style={hs("right")}>Tax</th>
                      </tr>
                    </thead>
                    <tbody>
                      {taxSummaryRows.map((row, i) => (
                        <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#f9fafb" }}>
                          <td style={{ ...hs("center"), fontWeight: 600 }}>{smartNum(row.rate)}%</td>
                          <td style={hs("right")}>{fmt2(row.taxableAmt)}</td>
                          {!isIGST ? (<><td style={hs("right")}>{fmt2(row.cgst)}</td><td style={hs("right")}>{fmt2(row.sgst)}</td></>) : (<td style={hs("right")}>{fmt2(row.igst)}</td>)}
                          <td style={{ ...hs("right"), fontWeight: 600 }}>{fmt2(row.totalTax)}</td>
                        </tr>
                      ))}
                      <tr style={{ background: "#f3f4f6", fontWeight: "bold" }}>
                        <td style={hs("center")}>TOT</td>
                        <td style={hs("right")}>{fmt2(taxSummaryRows.reduce((s, r) => s + r.taxableAmt, 0))}</td>
                        {!isIGST ? (
                          <>
                            <td style={hs("right")}>{fmt2(taxSummaryRows.reduce((s, r) => s + r.cgst, 0))}</td>
                            <td style={hs("right")}>{fmt2(taxSummaryRows.reduce((s, r) => s + r.sgst, 0))}</td>
                          </>
                        ) : (
                          <td style={hs("right")}>{fmt2(taxSummaryRows.reduce((s, r) => s + r.igst, 0))}</td>
                        )}
                        <td style={hs("right")}>{fmt2(taxSummaryRows.reduce((s, r) => s + r.totalTax, 0))}</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{ color: "#9ca3af", textAlign: "center", marginTop: 4 }}>No tax data</div>
                )}
              </div>
            )}

            <div style={{ width: a4 ? 190 : 132, minWidth: a4 ? 170 : 118, padding: 4 }}>
              <div style={sectionLabel}>Payment Summary</div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  <tr><td className={sumTd}>Sub Total</td><td className="border border-gray-300 p-1 text-right">{fmt2(totalAmount)}</td></tr>
                  {!hideGST && (
                    <>
                      <tr><td className={sumTd}>Taxable</td><td className="border border-gray-300 p-1 text-right font-bold">{fmt2(taxable)}</td></tr>
                      {cgst > 0 && <tr><td className={sumTd}>CGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(cgst)}</td></tr>}
                      {sgst > 0 && <tr><td className={sumTd}>SGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(sgst)}</td></tr>}
                      {igst > 0 && <tr><td className={sumTd}>IGST</td><td className="border border-gray-300 p-1 text-right">{fmt2(igst)}</td></tr>}
                      <tr><td className={sumTd}>Tax Amt</td><td className="border border-gray-300 p-1 text-right">{fmt2(gst)}</td></tr>
                      <tr><td className={sumTd}>Cess</td><td className="border border-gray-300 p-1 text-right">0.00</td></tr>
                    </>
                  )}
                    {discount > 0 && !discFolded && (
                    <tr>
                      <td className={sumTd}>Disc{discountPercent > 0 ? ` (${discountPercent.toFixed(2)}%)` : ""}</td>
                      <td className="border border-gray-300 p-1 text-right" style={{ color: "#dc2626" }}>-{fmt2(discount)}</td>
                    </tr>
                  )}
                  {additional > 0 && (
                    <tr><td className={sumTd}>Add. Charges</td><td className="border border-gray-300 p-1 text-right">{fmt2(additional)}</td></tr>
                  )}
                  <tr>
                    <td className={sumTd}>Round Off</td>
                    <td className="border border-gray-300 p-1 text-right">{roundOff >= 0 ? "+" : ""}{fmt2(roundOff)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 font-bold uppercase" style={{ background: "#1f2937", color: "#fff", fontSize: f.net }}>Net Payable</td>
                    <td className="border border-black p-1 text-right font-bold" style={{ background: "#1f2937", color: "#fff", fontSize: f.netv }}>₹{fmt2(netRounded)}</td>
                  </tr>
                </tbody>
              </table>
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
            {company?.terms_and_conditions && (
              <div style={{ marginTop: 2 }}><strong>Terms:</strong> {company.terms_and_conditions}</div>
            )}
          </div>
          <div style={{ width: a4 ? 190 : 132, padding: a4 ? 6 : 4, textAlign: "right" }}>
            <strong>FOR {company?.company_name ? company.company_name.toUpperCase() : "COMPANY NAME"}</strong>
            <div style={{ marginTop: a4 ? 32 : 22 }}>_____________________</div>
            <div>Authorized Signature</div>
          </div>
        </div>
      </div>
    );
  };

  /* ══════════ THERMAL LAYOUT ══════════ */
  const renderThermal = () => {
    const is58 = paper === "58mm";
    const fs = is58 ? "7px" : "8px";
    const bold = { fontWeight: "bold" };
    const xbold = { fontWeight: "900" };
    const dashedLine = { borderTop: "1px dashed #000", margin: "3px 0" };
    const solidLine = { borderTop: "2.5px solid #000", margin: "3px 0" };
    const right = { textAlign: "right", ...bold };
    const offFmt = S.hsn_mode && !S.mrp_on_invoice;

    return (
      <div
        className="print-area bg-white text-black shadow-2xl"
        style={{
          width: is58 ? 220 : 302,
          margin: "0 auto",
          padding: 8,
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: fs,
          fontWeight: "bold",
        }}
      >
        {/* company header */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
          {S.show_logo && company.company_logo && (
            <img src={company.company_logo} alt="Logo"
              style={{ maxHeight: is58 ? 36 : 48, maxWidth: is58 ? 50 : 64, objectFit: "contain", flexShrink: 0 }} />
          )}
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: is58 ? 10 : 12, ...xbold, textTransform: "uppercase" }}>
              {company.company_name || "COMPANY NAME"}
            </div>
            {company.adress && <div style={{ marginTop: 1 }}>{company.adress}</div>}
            {company.city && <div>{company.city}{company.state ? ", " + company.state : ""}</div>}
            {!hideGST && (
              <div style={{ marginTop: 1 }}><span style={xbold}>GSTIN: </span>{company.gstin_number || "-"}</div>
            )}
            {lastItemAadhar && <div style={{ marginTop: 1, wordBreak: "break-word" }}>{lastItemAadhar}</div>}
            {company.proprietor_mobile && <div><span style={xbold}>MOB: </span>{company.proprietor_mobile}</div>}
            {company.drug_license && <div><span style={xbold}>DL: </span>{company.drug_license}</div>}
            <div style={dashedLine} />
            <div style={{ ...xbold, fontSize: is58 ? 9 : 11, letterSpacing: 1, textTransform: "uppercase" }}>
              {isDebitNote ? "DEBIT NOTE" : "SALE INVOICE"}
            </div>
          </div>
        </div>

        <div style={dashedLine} />

        {/* details */}
        <table style={{ width: "100%", fontSize: fs }}>
          <tbody>
            <tr><td style={xbold}>Inv No</td><td style={right}>{invoice.invoice_no || "-"}</td></tr>
            <tr><td style={xbold}>Date</td><td style={right}>{formatDate(invoice.invoice_date)}</td></tr>
            <tr><td style={xbold}>Txn No</td><td style={{ ...right, fontSize: 7 }}>{invoice.transaction_number || "-"}</td></tr>
            <tr><td style={xbold}>Mode</td><td style={right}>{invoice.payment_mode || "-"}</td></tr>
            {S.show_place_of_supply && (<tr><td style={xbold}>Supply</td><td style={right}>{invoice.place_of_supply || "-"}</td></tr>)}
            {S.show_route && invoice.route && (<tr><td style={xbold}>Route</td><td style={right}>{invoice.route}</td></tr>)}
            {S.show_refer_by && invoice.refer_by && (<tr><td style={xbold}>Refer By</td><td style={right}>{invoice.refer_by}</td></tr>)}
          </tbody>
        </table>

        <div style={dashedLine} />

        {/* billed to */}
        <div>
          <div style={{ ...xbold, marginBottom: 1, fontSize: is58 ? 8 : 9 }}>BILLED TO:</div>
          <div style={xbold}>{invoice.customer_name || "-"}</div>
          {invoice.billing_adress && <div>{invoice.billing_adress}</div>}
          {invoice.gstin_number && <div><span style={xbold}>GSTIN: </span>{invoice.gstin_number}</div>}
          {invoice.customer_mobile && <div><span style={xbold}>MOB: </span>{invoice.customer_mobile}</div>}
          {((S.show_gender && invoice.gender) || (S.show_age && invoice.age)) && (
            <div>
              {S.show_gender && invoice.gender && (<span><span style={xbold}>Gender: </span>{invoice.gender} </span>)}
              {S.show_age && invoice.age && (<span><span style={xbold}>Age: </span>{invoice.age}</span>)}
            </div>
          )}
        </div>

        <div style={dashedLine} />

        {/* items */}
        <table style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1.5px solid #000" }}>
              <th style={{ textAlign: "left", ...xbold, width: "40%" }}>Item</th>
              <th style={{ textAlign: "center", ...xbold, width: "15%" }}>Qty</th>
              <th style={{ textAlign: "right", ...xbold, width: "20%" }}>
                {offFmt ? "Price" : "Rate"}
                {offFmt && <div style={{ fontSize: 6 }}>(incl.tax)</div>}
              </th>
              <th style={{ textAlign: "right", ...xbold, width: "25%" }}>Amt</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const cases = parseFloat(item.cases || 0);
              const pieces = parseFloat(item.pieces || 0);
              const fc = parseFloat(item.free_cases || 0);
              const fp = parseFloat(item.free_pieces || 0);
              const freeQty = fp > 0 && fc === 0 ? fp : fc * fp;
              const paidQty = cases * pieces;
              const taxPer = parseFloat(item.tax || 0);
              const discPer = parseFloat(item.scheme_per || 0);
              const salePrice = parseFloat(item.sale_price || 0);
              const strips = parseFloat(item.strips || 0);
              const stripAmt = parseFloat(item.strip_amt || 0);
              const taxAmt = parseFloat(item.tax_value || 0);
              const taxableVal = parseFloat(item.taxable_value || 0);

              const info = [];
              if (offFmt) info.push(`RATE:₹${parseFloat(item.unit_price || 0).toFixed(2)}`);
              if (S.show_uom && item.uom) info.push(`UOM:${item.uom}`);
              if (S.show_hsn && item.hsn_code) info.push(`HSN:${item.hsn_code}`);
              if (!hideGST && S.show_tax && taxPer > 0) info.push(`T:${smartNum(taxPer)}%`);
              if (S.show_discount && discPer > 0) info.push(`D:${smartNum(discPer)}%`);
              if (S.show_strips && strips > 0) info.push(`STR:${smartNum(strips)}`);
              if (S.show_strip_amt && stripAmt > 0) info.push(`SAMT:₹${stripAmt.toFixed(2)}`);
              if (S.show_tax_amount && taxAmt > 0) info.push(`TAX:₹${taxAmt.toFixed(2)}`);
              if (S.show_taxable_amount && taxableVal > 0) info.push(`TXBL:₹${taxableVal.toFixed(2)}`);
              if (S.show_manufacturer && (item.manufacturer || item.brand_name))
                info.push(`MFR:${item.manufacturer || item.brand_name}`);

              return (
                <tr key={idx} style={{ borderBottom: "1px dashed #000" }}>
                  <td style={{ padding: "2px 0" }}>
                    <div style={{ ...xbold, lineHeight: 1.3 }}>{item.product_name || "-"}</div>
                    <div>
                      {S.show_mrp && parseFloat(item.mrp || 0) > 0 && (
                        <span style={xbold}>MRP:₹{parseFloat(item.mrp).toFixed(2)} </span>
                      )}
                      {S.show_batch && item.batch_number ? `B:${item.batch_number}` : ""}
                      {S.show_expiry && item.exp_date ? ` E:${formatDate(item.exp_date)}` : ""}
                    </div>
                    {S.show_imei && item.imei && (
                      <div style={{ fontSize: is58 ? 6 : 7, wordBreak: "break-all", marginTop: 1 }}>
                        <span style={xbold}>IMEI:</span>{item.imei}
                      </div>
                    )}
                    {info.length > 0 && <div>{info.join(" ")}</div>}
                    {S.show_free_qty && freeQty > 0 && <div style={xbold}>Free: {smartNum(freeQty)}</div>}
                  </td>
                  <td style={{ textAlign: "center", verticalAlign: "top", paddingTop: 2 }}>
                    {smartNum(paidQty)}
                    {!is58 && cases > 0 && pieces > 0 && (
                      <div style={{ fontSize: 6 }}>{smartNum(cases)}×{smartNum(pieces)}</div>
                    )}
                  </td>
                  <td style={{ textAlign: "right", verticalAlign: "top", paddingTop: 2 }}>{salePrice.toFixed(2)}</td>
                  <td style={{ textAlign: "right", verticalAlign: "top", paddingTop: 2, ...xbold }}>
                    {parseFloat(item.subtotal || 0).toFixed(2)}
                  </td>
                </tr>
              );
            })}
            <tr style={{ borderTop: "1.5px solid #000" }}>
              <td style={{ paddingTop: 2, ...xbold }}>TOTAL</td>
              <td style={{ textAlign: "center", paddingTop: 2, ...xbold }}>
                {Math.round(totalPaidQty)}
                {S.show_free_qty && totalFreeQty > 0 && (
                  <div style={{ fontSize: 6 }}>+{Math.round(totalFreeQty)}F</div>
                )}
              </td>
              <td></td>
              <td style={{ textAlign: "right", paddingTop: 2, ...xbold }}>{totalAmount.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div style={dashedLine} />

        {/* tax summary */}
        {taxSummaryRows.length > 0 && !hideGST && S.show_tax && (
          <>
            <div style={{ ...xbold, marginBottom: 2, fontSize: is58 ? 8 : 9 }}>TAX SUMMARY</div>
            <table style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1.5px solid #000" }}>
                <th style={{ textAlign: "left", ...xbold }}>Tax</th>
                  <th style={{ textAlign: "right", ...xbold }}>Taxable</th>
                  {!isIGST ? (<><th style={{ textAlign: "right", ...xbold }}>CGST</th><th style={{ textAlign: "right", ...xbold }}>SGST</th></>) : (<th style={{ textAlign: "right", ...xbold }}>IGST</th>)}
                  <th style={{ textAlign: "right", ...xbold }}>Tax</th>
                </tr>
              </thead>
              <tbody>
                {taxSummaryRows.map((row, i) => (
                  <tr key={i}>
                    <td>{smartNum(row.rate)}%</td>
                    <td style={{ textAlign: "right" }}>{row.taxableAmt.toFixed(2)}</td>
                    {!isIGST ? (<><td style={{ textAlign: "right" }}>{row.cgst.toFixed(2)}</td><td style={{ textAlign: "right" }}>{row.sgst.toFixed(2)}</td></>) : (<td style={{ textAlign: "right" }}>{row.igst.toFixed(2)}</td>)}
                    <td style={{ textAlign: "right", ...xbold }}>{row.totalTax.toFixed(2)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: "1.5px solid #000", ...xbold }}>
                  <td>TOT</td>
                  <td style={{ textAlign: "right" }}>{taxSummaryRows.reduce((s, r) => s + r.taxableAmt, 0).toFixed(2)}</td>
                  {!isIGST ? (
                    <>
                      <td style={{ textAlign: "right" }}>{taxSummaryRows.reduce((s, r) => s + r.cgst, 0).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{taxSummaryRows.reduce((s, r) => s + r.sgst, 0).toFixed(2)}</td>
                    </>
                  ) : (
                    <td style={{ textAlign: "right" }}>{taxSummaryRows.reduce((s, r) => s + r.igst, 0).toFixed(2)}</td>
                  )}
                  <td style={{ textAlign: "right" }}>{taxSummaryRows.reduce((s, r) => s + r.totalTax, 0).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
            <div style={dashedLine} />
          </>
        )}

        {/* payment summary */}
        <table style={{ width: "100%", fontSize: fs }}>
          <tbody>
            {!hideGST && (
              <>
                <tr><td style={xbold}>Taxable Value</td><td style={right}>{taxable.toFixed(2)}</td></tr>
                {cgst > 0 && <tr><td style={xbold}>CGST</td><td style={right}>{cgst.toFixed(2)}</td></tr>}
                {sgst > 0 && <tr><td style={xbold}>SGST</td><td style={right}>{sgst.toFixed(2)}</td></tr>}
                {igst > 0 && <tr><td style={xbold}>IGST</td><td style={right}>{igst.toFixed(2)}</td></tr>}
              </>
            )}
            {discount > 0 && !discFolded && <tr><td style={xbold}>Discount</td><td style={right}>-{discount.toFixed(2)}</td></tr>}
            {additional > 0 && <tr><td style={xbold}>Add. Charges</td><td style={right}>{additional.toFixed(2)}</td></tr>}
            <tr><td style={xbold}>Round Off</td><td style={right}>{roundOff >= 0 ? "+" : ""}{roundOff.toFixed(2)}</td></tr>
          </tbody>
        </table>

        <div style={solidLine} />

        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "900", fontSize: is58 ? 10 : 12, background: "#000", color: "#fff", padding: "3px 4px", marginTop: 2 }}>
          <span>NET AMOUNT</span>
          <span>₹{netRounded.toFixed(2)}</span>
        </div>

        <div style={solidLine} />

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

  /* ══════════ RENDER ══════════ */
  return (
    <div className={`reprint-wrap ${isPublicView ? "p-2" : "bg-gray-100 min-h-screen p-4"}`}>
      <style>{printCss}</style>
      {toolbar}
      {size === "thermal" ? renderThermal() : renderPaperInvoice()}
    </div>
  );
}