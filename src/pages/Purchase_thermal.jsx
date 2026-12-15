import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useNavigate } from "react-router-dom";

export default function Purchase_thermal() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paperSize, setPaperSize] = useState("80mm");
  const [purchaseSettings, setPurchaseSettings] = useState({
    show_place_of_supply: true,
    show_uom: true,
    show_hsn: true,
    show_batch: true,
    show_imei: true,
    show_expiry: true,
    show_mrp: true,
    show_manufacturer: true,
    show_discount: true,
    show_tax: true,
    show_strips: true,
    show_strip_amt: true,
    show_tax_amount: true,
    show_taxable_amount: true,
  });

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const [invoiceRes, companyRes] = await Promise.all([
        axios.get(`${API_BASE}/purchase.php?transaction_number=${id}`),
        axios.get(`${API_BASE}/company.php`),
      ]);
      if (invoiceRes.data.status !== "success") {
        setError("Invoice not found");
        setLoading(false);
        return;
      }
      setInvoice(invoiceRes.data.data.header || {});
      setItems(invoiceRes.data.data.items || []);
      if (companyRes.data.status === "success") {
        const companies = companyRes.data.data || [];
        const c = companies[0] || {};
        setCompany(c);
        setPurchaseSettings({
          show_place_of_supply:
            c.show_place_of_supply !== "0" && c.show_place_of_supply !== 0,
          show_uom: c.show_uom !== "0" && c.show_uom !== 0,
          show_hsn: c.show_hsn !== "0" && c.show_hsn !== 0,
          show_batch: c.show_batch !== "0" && c.show_batch !== 0,
          show_imei: c.show_imei !== "0" && c.show_imei !== 0,
          show_expiry: c.show_expiry !== "0" && c.show_expiry !== 0,
          show_mrp: c.show_mrp !== "0" && c.show_mrp !== 0,
          show_manufacturer:
            c.show_manufacturer !== "0" && c.show_manufacturer !== 0,
          show_discount: c.show_discount !== "0" && c.show_discount !== 0,
          show_tax: c.show_tax !== "0" && c.show_tax !== 0,
          show_strips: c.show_strips !== "0" && c.show_strips !== 0,
          show_strip_amt: c.show_strip_amt !== "0" && c.show_strip_amt !== 0,
          show_tax_amount: c.show_tax_amount !== "0" && c.show_tax_amount !== 0,
          show_taxable_amount:
            c.show_taxable_amount !== "0" && c.show_taxable_amount !== 0,
        });
      }
    } catch (err) {
      setError("Failed to load invoice");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const smartNum = (val) => {
    const n = parseFloat(val || 0);
    return n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2);
  };

  /* ── CALCULATIONS ── */
  const cgst = Number(invoice.invoice_cgst_amt || 0);
  const sgst = Number(invoice.invoice_sgst_amt || 0);
  const igst = Number(invoice.invoice_igst_amt || 0);
  const isIGST = igst > 0;
  const taxable = Number(invoice.invoice_taxable || 0);
  const discount = Number(invoice.invoice_disc_amt || 0);
  const discountPercent = Number(invoice.invoice_disc_per || 0);
  const additional = Number(invoice.invoice_additional_charges || 0);
  const roundOff = parseFloat(invoice.adjust_amount || 0);
  const netRounded = parseFloat(invoice.paid_amount || 0);
  const hideGST = parseInt(company.gstin_type) === 1;

  const totalPaidQty = items.reduce(
    (sum, i) => sum + parseFloat(i.cases || 0) * parseFloat(i.pieces || 0),
    0,
  );
  const totalFreeQty = items.reduce((sum, i) => {
    const fc = parseFloat(i.free_cases || 0);
    const fp = parseFloat(i.free_pieces || 0);
    if (fp > 0 && fc === 0) return sum + fp;
    return sum + fc * fp;
  }, 0);
  const itemsTotal = items.reduce(
    (sum, i) => sum + parseFloat(i.subtotal || 0),
    0,
  );
  // Manual purchase (no items): use the Sub Total saved in the header
  const totalAmount =
    items.length === 0 ? Number(invoice.invoice_value || 0) : itemsTotal;
  /* ── TAX SUMMARY ── */
  const taxSummaryMap = {};
  items.forEach((item) => {
    const taxRate = parseFloat(item.tax || 0);
    const sub = parseFloat(item.subtotal || 0);
    const itemTaxable = sub / (1 + taxRate / 100);
    const taxAmt = sub - itemTaxable;
    if (!taxSummaryMap[taxRate])
      taxSummaryMap[taxRate] = {
        taxableAmt: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
      };
    taxSummaryMap[taxRate].taxableAmt += itemTaxable;
    if (isIGST) {
      taxSummaryMap[taxRate].igst += taxAmt;
    } else {
      taxSummaryMap[taxRate].cgst += taxAmt / 2;
      taxSummaryMap[taxRate].sgst += taxAmt / 2;
    }
    taxSummaryMap[taxRate].totalTax += taxAmt;
  });
  const taxSummaryRows = Object.entries(taxSummaryMap)
    .sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
    .map(([rate, vals]) => ({ rate: parseFloat(rate), ...vals }));

  const isCreditNote =
    invoice.payment_type === "Credit Note" ||
    invoice.master_data === "credit_note";

  /* ── PRINT ── */
  const handlePrint = () => {
    const mmWidth = paperSize === "58mm" ? "58mm" : "80mm";
    const fontSize = paperSize === "58mm" ? "8px" : "9px";
    const titleSize = paperSize === "58mm" ? "11px" : "13px";
    const printContent = document.querySelector(".thermal-root").innerHTML;
    const win = window.open("", "_blank", "width=400,height=900");
    win.document.write(`
      <!DOCTYPE html><html>
        <head>
          <title>Thermal - ${invoice.invoice_no || ""}</title>
          <style>
            @page { size: ${mmWidth} auto; margin: 2mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: ${fontSize}; font-weight: bold;
              color: #000; background: #fff; width: ${mmWidth};
              -webkit-print-color-adjust: exact; print-color-adjust: exact;
            }
            .thermal-root { width: 100%; }
            .no-print { display: none !important; }
            table { width: 100%; border-collapse: collapse; }
            td, th { font-size: ${fontSize}; font-weight: bold; padding: 1px 2px; vertical-align: top; }
            strong { font-weight: 900; }
            .title-text { font-size: ${titleSize}; font-weight: 900; text-transform: uppercase; }
            .dashed { border-top: 1px dashed #000; margin: 3px 0; }
            .solid { border-top: 1px solid #000; margin: 2px 0; }
            .double { border-top: 2.5px solid #000; margin: 3px 0; }
          </style>
        </head>
        <body>
          <div class="thermal-root">${printContent}</div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() { window.close(); };
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (loading)
    return (
      <div className="min-h-screen bg-[#0a0f14] flex items-center justify-center text-white">
        Loading...
      </div>
    );
  if (error)
    return (
      <div className="min-h-screen bg-[#0a0f14] flex items-center justify-center text-red-400">
        {error}
      </div>
    );

  const fs = paperSize === "58mm" ? "8px" : "9px";
  const bold = { fontWeight: "bold" };
  const xbold = { fontWeight: "900" };
  const dashedLine = { borderTop: "1px dashed #000", margin: "3px 0" };
  const solidLine = { borderTop: "2.5px solid #000", margin: "3px 0" };

  /* ── THERMAL CONTENT ── */
  const ThermalContent = () => (
    <div
      style={{
        fontFamily: "'Courier New', monospace",
        fontSize: fs,
        fontWeight: "bold",
        color: "#000",
      }}
    >
      {/* ── SUPPLIER HEADER ── */}
      <div style={{ textAlign: "center", marginBottom: 3 }}>
        <div
          style={{
            fontSize: paperSize === "58mm" ? "11px" : "13px",
            fontWeight: "900",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
        >
          {invoice.customer_name || "SUPPLIER NAME"}
        </div>
        {invoice.billing_adress && (
          <div style={{ marginTop: 1, ...bold }}>{invoice.billing_adress}</div>
        )}
        {purchaseSettings.show_place_of_supply && invoice.place_of_supply && (
          <div style={bold}>{invoice.place_of_supply}</div>
        )}
        {!hideGST && (
          <div style={{ marginTop: 1, ...bold }}>
            <span style={xbold}>GSTIN: </span>
            {invoice.gstin_number || "-"}
          </div>
        )}
        {invoice.customer_mobile && (
          <div style={bold}>
            <span style={xbold}>MOB: </span>
            {invoice.customer_mobile}
          </div>
        )}
        <div style={dashedLine} />
        <div
          style={{
            fontWeight: "900",
            fontSize: paperSize === "58mm" ? "10px" : "12px",
            letterSpacing: "1px",
            textTransform: "uppercase",
          }}
        >
          {isCreditNote ? "CREDIT NOTE" : "TAX INVOICE"}
        </div>
      </div>

      <div style={dashedLine} />

      {/* ── INVOICE DETAILS ── */}
      <table style={{ width: "100%", fontSize: fs }}>
        <tbody>
          <tr>
            <td style={xbold}>Inv No</td>
            <td style={{ textAlign: "right", ...bold }}>
              {invoice.invoice_no || "-"}
            </td>
          </tr>
          <tr>
            <td style={xbold}>Date</td>
            <td style={{ textAlign: "right", ...bold }}>
              {formatDate(invoice.invoice_date)}
            </td>
          </tr>
          <tr>
            <td style={xbold}>Txn No</td>
            <td style={{ textAlign: "right", fontSize: "7px", ...bold }}>
              {invoice.transaction_number || "-"}
            </td>
          </tr>
          <tr>
            <td style={xbold}>Mode</td>
            <td style={{ textAlign: "right", ...bold }}>
              {invoice.payment_mode || "-"}
            </td>
          </tr>
          {purchaseSettings.show_place_of_supply && (
            <tr>
              <td style={xbold}>Supply</td>
              <td style={{ textAlign: "right", ...bold }}>
                {invoice.place_of_supply || "-"}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div style={dashedLine} />

      {/* ── BILLED TO ── */}
      <div>
        <div
          style={{
            ...xbold,
            marginBottom: 1,
            fontSize: paperSize === "58mm" ? "9px" : "10px",
          }}
        >
          BILLED TO:
        </div>
        <div style={xbold}>{company.company_name || "-"}</div>
        <div style={bold}>{company.adress || "-"}</div>
        <div style={bold}>
          {company.city || ""}
          {company.state ? ", " + company.state : ""}
        </div>
        {!hideGST && (
          <div style={bold}>
            <span style={xbold}>GSTIN: </span>
            {company.gstin_number || "-"}
          </div>
        )}
        <div style={bold}>
          <span style={xbold}>MOB: </span>
          {company.proprietor_mobile || "-"}
        </div>
        {company.drug_license && (
          <div style={bold}>
            <span style={xbold}>DL: </span>
            {company.drug_license}
          </div>
        )}
      </div>

      <div style={dashedLine} />

      {/* ── ITEMS TABLE ── */}
      <table
        style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}
      >
        <thead>
          <tr style={{ borderBottom: "1.5px solid #000" }}>
            <th style={{ textAlign: "left", ...xbold, width: "40%" }}>Item</th>
            <th style={{ textAlign: "center", ...xbold, width: "15%" }}>Qty</th>
            <th style={{ textAlign: "right", ...xbold, width: "20%" }}>Rate</th>
            <th style={{ textAlign: "right", ...xbold, width: "25%" }}>Amt</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={4} style={{ textAlign: "center", ...bold }}>
                Lump-sum purchase
              </td>
            </tr>
          )}
          {items.map((item, idx) => {
            const cases = parseFloat(item.cases || 0);
            const pieces = parseFloat(item.pieces || 0);
            const fc = parseFloat(item.free_cases || 0);
            const fp = parseFloat(item.free_pieces || 0);
            const freeQty = fp > 0 && fc === 0 ? fp : fc * fp;
            const paidQty = cases * pieces;
            const taxPer = parseFloat(item.tax || 0);
            const discPer = parseFloat(
              item.scheme_per || item.invoice_disc_per || 0,
            );
            const mrp = parseFloat(item.mrp || 0);
            const strips = parseFloat(item.strips || 0);
            const stripAmt = parseFloat(item.strip_amt || 0);
            const taxAmt = parseFloat(item.tax_value || 0);
            const taxableVal = parseFloat(item.taxable_value || 0);
            // Build the sub-info line dynamically
            const subInfoParts = [];
            if (purchaseSettings.show_uom && item.uom)
              subInfoParts.push(`UOM:${item.uom}`);
            if (purchaseSettings.show_hsn && item.hsn_code)
              subInfoParts.push(`HSN:${item.hsn_code}`);
            if (!hideGST && purchaseSettings.show_tax && taxPer > 0)
              subInfoParts.push(`T:${smartNum(taxPer)}%`);
            if (purchaseSettings.show_discount && discPer > 0)
              subInfoParts.push(`D:${smartNum(discPer)}%`);
            if (purchaseSettings.show_manufacturer && item.manufacturer)
              subInfoParts.push(`MFR:${item.manufacturer}`);
            if (purchaseSettings.show_strips && strips > 0)
              subInfoParts.push(`STR:${smartNum(strips)}`);
            if (purchaseSettings.show_strip_amt && stripAmt > 0)
              subInfoParts.push(`SAMT:₹${stripAmt.toFixed(2)}`);
            // if (purchaseSettings.show_tax_amount && taxAmt > 0)
            //   subInfoParts.push(`TAX:₹${taxAmt.toFixed(2)}`);
            if (purchaseSettings.show_taxable_amount && taxableVal > 0)
              subInfoParts.push(`TXBL:₹${taxableVal.toFixed(2)}`);

            return (
              <tr key={idx} style={{ borderBottom: "1px dashed #000" }}>
                <td style={{ paddingTop: 2, paddingBottom: 2 }}>
                  <div style={{ ...xbold, lineHeight: 1.3 }}>
                    {item.product_name || "-"}
                  </div>

                  {/* MRP + Batch + Expiry line */}
                  <div style={bold}>
                    {purchaseSettings.show_mrp && mrp > 0 && (
                      <span style={xbold}>MRP:₹{mrp.toFixed(2)} </span>
                    )}
                    {purchaseSettings.show_batch && item.batch_number
                      ? `B:${item.batch_number}`
                      : ""}
                    {purchaseSettings.show_expiry && item.exp_date
                      ? ` E:${formatDate(item.exp_date)}`
                      : ""}
                  </div>

                  {/* IMEI — shown on its own line if enabled and present */}
                  {purchaseSettings.show_imei && item.imei && (
                    <div style={bold}>
                      <span style={xbold}>IMEI:</span>
                      {item.imei}
                    </div>
                  )}

                  {/* UOM, HSN, Tax%, Disc%, Manufacturer */}
                  {subInfoParts.length > 0 && (
                    <div style={bold}>{subInfoParts.join(" ")}</div>
                  )}

                  {freeQty > 0 && (
                    <div style={xbold}>Free: {smartNum(freeQty)}</div>
                  )}
                </td>
                <td
                  style={{
                    textAlign: "center",
                    verticalAlign: "top",
                    paddingTop: 2,
                    ...bold,
                  }}
                >
                  {smartNum(paidQty)}
                  {paperSize === "80mm" && cases > 0 && pieces > 0 && (
                    <div style={{ fontSize: "7px", ...bold }}>
                      {smartNum(cases)}×{smartNum(pieces)}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    verticalAlign: "top",
                    paddingTop: 2,
                    ...bold,
                  }}
                >
                  {parseFloat(item.purchase_price || 0).toFixed(2)}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    verticalAlign: "top",
                    paddingTop: 2,
                    ...xbold,
                  }}
                >
                  {parseFloat(item.subtotal || 0).toFixed(2)}
                </td>
              </tr>
            );
          })}

          {/* TOTALS ROW */}
          <tr style={{ borderTop: "1.5px solid #000" }}>
            <td style={{ paddingTop: 2, ...xbold }}>TOTAL</td>
            <td style={{ textAlign: "center", paddingTop: 2, ...xbold }}>
              {Math.round(totalPaidQty)}
              {totalFreeQty > 0 && (
                <div style={{ ...bold, fontSize: "7px" }}>
                  +{Math.round(totalFreeQty)}F
                </div>
              )}
            </td>
            <td></td>
            <td style={{ textAlign: "right", paddingTop: 2, ...xbold }}>
              {totalAmount.toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={dashedLine} />

      {/* ── TAX SUMMARY ── */}
      {taxSummaryRows.length > 0 && !hideGST && purchaseSettings.show_tax && (
        <>
          <div
            style={{
              ...xbold,
              marginBottom: 2,
              fontSize: paperSize === "58mm" ? "9px" : "10px",
            }}
          >
            TAX SUMMARY
          </div>
          <table
            style={{ width: "100%", fontSize: fs, borderCollapse: "collapse" }}
          >
            <thead>
              <tr style={{ borderBottom: "1.5px solid #000" }}>
                <th style={{ textAlign: "left", ...xbold }}>Rate</th>
                <th style={{ textAlign: "right", ...xbold }}>Taxable</th>
                {!isIGST ? (
                  <>
                    <th style={{ textAlign: "right", ...xbold }}>CGST</th>
                    <th style={{ textAlign: "right", ...xbold }}>SGST</th>
                  </>
                ) : (
                  <th style={{ textAlign: "right", ...xbold }}>IGST</th>
                )}
                <th style={{ textAlign: "right", ...xbold }}>Tax</th>
              </tr>
            </thead>
            <tbody>
              {taxSummaryRows.map((row, i) => (
                <tr key={i}>
                  <td style={bold}>{smartNum(row.rate)}%</td>
                  <td style={{ textAlign: "right", ...bold }}>
                    {row.taxableAmt.toFixed(2)}
                  </td>
                  {!isIGST ? (
                    <>
                      <td style={{ textAlign: "right", ...bold }}>
                        {row.cgst.toFixed(2)}
                      </td>
                      <td style={{ textAlign: "right", ...bold }}>
                        {row.sgst.toFixed(2)}
                      </td>
                    </>
                  ) : (
                    <td style={{ textAlign: "right", ...bold }}>
                      {row.igst.toFixed(2)}
                    </td>
                  )}
                  <td style={{ textAlign: "right", ...xbold }}>
                    {row.totalTax.toFixed(2)}
                  </td>
                </tr>
              ))}
              <tr style={{ borderTop: "1.5px solid #000" }}>
                <td style={xbold}>TOT</td>
                <td style={{ textAlign: "right", ...xbold }}>
                  {taxSummaryRows
                    .reduce((s, r) => s + r.taxableAmt, 0)
                    .toFixed(2)}
                </td>
                {!isIGST ? (
                  <>
                    <td style={{ textAlign: "right", ...xbold }}>
                      {taxSummaryRows
                        .reduce((s, r) => s + r.cgst, 0)
                        .toFixed(2)}
                    </td>
                    <td style={{ textAlign: "right", ...xbold }}>
                      {taxSummaryRows
                        .reduce((s, r) => s + r.sgst, 0)
                        .toFixed(2)}
                    </td>
                  </>
                ) : (
                  <td style={{ textAlign: "right", ...xbold }}>
                    {taxSummaryRows.reduce((s, r) => s + r.igst, 0).toFixed(2)}
                  </td>
                )}
                <td style={{ textAlign: "right", ...xbold }}>
                  {taxSummaryRows
                    .reduce((s, r) => s + r.totalTax, 0)
                    .toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
          <div style={dashedLine} />
        </>
      )}

      {/* ── PAYMENT SUMMARY ── */}
      <table style={{ width: "100%", fontSize: fs }}>
        <tbody>
          <tr>
            <td style={xbold}>Sub Total</td>
            <td style={{ textAlign: "right", ...bold }}>
              {totalAmount.toFixed(2)}
            </td>
          </tr>
          {!hideGST && (
            <>
              <tr>
                <td style={xbold}>Taxable</td>
                <td style={{ textAlign: "right", ...bold }}>
                  {taxable.toFixed(2)}
                </td>
              </tr>
              {cgst > 0 && (
                <tr>
                  <td style={xbold}>CGST</td>
                  <td style={{ textAlign: "right", ...bold }}>
                    {cgst.toFixed(2)}
                  </td>
                </tr>
              )}
              {sgst > 0 && (
                <tr>
                  <td style={xbold}>SGST</td>
                  <td style={{ textAlign: "right", ...bold }}>
                    {sgst.toFixed(2)}
                  </td>
                </tr>
              )}
              {igst > 0 && (
                <tr>
                  <td style={xbold}>IGST</td>
                  <td style={{ textAlign: "right", ...bold }}>
                    {igst.toFixed(2)}
                  </td>
                </tr>
              )}
            </>
          )}
          {discount > 0 && (
            <tr>
              <td style={xbold}>
                Discount
                {discountPercent > 0 ? ` (${discountPercent.toFixed(2)}%)` : ""}
              </td>
              <td style={{ textAlign: "right", ...bold }}>
                -{discount.toFixed(2)}
              </td>
            </tr>
          )}
          {additional > 0 && (
            <tr>
              <td style={xbold}>Add. Charges</td>
              <td style={{ textAlign: "right", ...bold }}>
                {additional.toFixed(2)}
              </td>
            </tr>
          )}
          <tr>
            <td style={xbold}>Round Off</td>
            <td style={{ textAlign: "right", ...bold }}>
              {roundOff >= 0 ? "+" : ""}
              {roundOff.toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={solidLine} />

      {/* ── NET AMOUNT ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: "900",
          fontSize: paperSize === "58mm" ? "10px" : "12px",
          background: "#000",
          color: "#fff",
          padding: "3px 4px",
          marginTop: 2,
        }}
      >
        <span>NET AMOUNT</span>
        <span>₹{netRounded.toFixed(2)}</span>
      </div>

      <div style={solidLine} />

      {/* ── FOOTER ── */}
      <div style={{ textAlign: "center", marginTop: 4 }}>
        <div style={xbold}>{company.company_name?.toUpperCase() || ""}</div>
        {company.bank && (
          <div style={{ ...bold, marginTop: 2 }}>Bank: {company.bank}</div>
        )}
        {company.account_number && (
          <div style={bold}>A/C: {company.account_number}</div>
        )}
        {company.ifsc_code && <div style={bold}>IFSC: {company.ifsc_code}</div>}
        {company.upi_number && (
          <div style={bold}>UPI: {company.upi_number}</div>
        )}
        <div style={{ marginTop: 10, ...bold }}>_______________</div>
        <div style={bold}>Authorized Signature</div>
        <div style={{ marginTop: 4, fontSize: "7px", ...bold }}>
          Thank you for your business!
        </div>
      </div>
    </div>
  );

  const previewWidth = paperSize === "58mm" ? "220px" : "302px";

  return (
    <div className="min-h-screen bg-[#0a0f14] text-white flex flex-col items-center py-8 px-4">
      {/* TOP BAR */}
      <div className="w-full max-w-2xl flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm transition"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-white">
          🧾 Thermal Print Preview
        </h1>
        <div className="w-20" />
      </div>

      {/* PAPER SIZE SELECTOR */}
      <div className="flex gap-3 mb-6">
        {["58mm", "80mm"].map((size) => (
          <button
            key={size}
            onClick={() => setPaperSize(size)}
            className={`px-6 py-2 rounded-full font-semibold text-sm transition border-2 ${
              paperSize === size
                ? "bg-blue-600 border-blue-500 text-white"
                : "bg-transparent border-slate-600 text-slate-400 hover:border-slate-400"
            }`}
          >
            {size}
          </button>
        ))}
      </div>

      {/* THERMAL PREVIEW */}
      <div
        className="thermal-root bg-white text-black shadow-2xl"
        style={{
          width: previewWidth,
          padding: "8px",
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: paperSize === "58mm" ? "8px" : "9px",
          fontWeight: "bold",
          minHeight: 100,
        }}
      >
        <ThermalContent />
      </div>

      {/* PRINT BUTTON */}
      <div className="mt-6">
        <button
          onClick={handlePrint}
          className="px-8 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-white text-sm transition shadow-lg"
        >
          🖨️ Print {paperSize}
        </button>
      </div>

      <p className="mt-4 text-slate-500 text-xs">
        Make sure your thermal printer is set to {paperSize} paper width
      </p>
    </div>
  );
}
