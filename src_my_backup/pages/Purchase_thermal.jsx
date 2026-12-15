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
  const [paperSize, setPaperSize] = useState("80mm"); // "58mm" or "80mm"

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
        setCompany(companies[0] || {});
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
  const additional = Number(invoice.invoice_additional_charges || 0);
  const roundOff = parseFloat(invoice.adjust_amount || 0);
  const netRounded = parseFloat(invoice.paid_amount || 0);

  const totalPaidQty = items.reduce((sum, i) => {
    return sum + parseFloat(i.cases || 0) * parseFloat(i.pieces || 0);
  }, 0);

  const totalFreeQty = items.reduce((sum, i) => {
    const fc = parseFloat(i.free_cases || 0);
    const fp = parseFloat(i.free_pieces || 0);
    if (fp > 0 && fc === 0) return sum + fp;
    return sum + fc * fp;
  }, 0);

  /* ── TAX RATE-WISE SUMMARY ── */
  const taxSummaryMap = {};
  items.forEach((item) => {
    const taxRate = parseFloat(item.tax || 0);
    const sub = parseFloat(item.subtotal || 0);
    const itemTaxable = sub / (1 + taxRate / 100);
    const taxAmt = sub - itemTaxable;
    if (!taxSummaryMap[taxRate]) {
      taxSummaryMap[taxRate] = {
        taxableAmt: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
      };
    }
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

  /* ── PRINT HANDLER ── */
  const handlePrint = () => {
    const mmWidth = paperSize === "58mm" ? "58mm" : "80mm";
    const pxWidth = paperSize === "58mm" ? "58mm" : "80mm";
    const fontSize = paperSize === "58mm" ? "7px" : "8px";
    const titleSize = paperSize === "58mm" ? "10px" : "12px";

    const printContent = document.querySelector(".thermal-root").innerHTML;
    const win = window.open("", "_blank", "width=400,height=900");
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Thermal - ${invoice.invoice_no || ""}</title>
          <style>
            @page {
              size: ${mmWidth} auto;
              margin: 2mm;
            }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: ${fontSize};
              color: #000;
              background: #fff;
              width: ${pxWidth};
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .thermal-root { width: 100%; }
            .no-print { display: none !important; }
            .center { text-align: center; }
            .right { text-align: right; }
            .left { text-align: left; }
            .bold { font-weight: bold; }
            .title { font-size: ${titleSize}; font-weight: bold; }
            .divider { border-top: 1px dashed #000; margin: 2px 0; }
            .divider-solid { border-top: 1px solid #000; margin: 2px 0; }
            .double-divider { border-top: 2px solid #000; margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; }
            td, th { font-size: ${fontSize}; padding: 1px 2px; vertical-align: top; }
            .w-full { width: 100%; }
            .flex-row { display: flex; justify-content: space-between; }
            .mt1 { margin-top: 2px; }
            .mt2 { margin-top: 4px; }
            .mb1 { margin-bottom: 2px; }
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

  /* ── THERMAL CONTENT (shared for both sizes) ── */
  const ThermalContent = () => (
    <div
      style={{
        fontFamily: "'Courier New', monospace",
        fontSize: paperSize === "58mm" ? "7px" : "8px",
        color: "#000",
      }}
    >
      {/* ── COMPANY HEADER ── */}
      <div style={{ textAlign: "center", marginBottom: 3 }}>
        <div
          style={{
            fontSize: paperSize === "58mm" ? "10px" : "12px",
            fontWeight: "bold",
            textTransform: "uppercase",
          }}
        >
          {invoice.customer_name || "SUPPLIER NAME"}
        </div>
        {invoice.billing_adress && (
          <div style={{ marginTop: 1 }}>{invoice.billing_adress}</div>
        )}
        {invoice.place_of_supply && <div>{invoice.place_of_supply}</div>}
        <div style={{ marginTop: 1 }}>
          <span style={{ fontWeight: "bold" }}>GSTIN: </span>
          {invoice.gstin_number || "-"}
        </div>
        {invoice.customer_mobile && (
          <div>
            <span style={{ fontWeight: "bold" }}>MOB: </span>
            {invoice.customer_mobile}
          </div>
        )}
        <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />
        <div
          style={{
            fontWeight: "bold",
            fontSize: paperSize === "58mm" ? "9px" : "11px",
            letterSpacing: 1,
          }}
        >
          {isCreditNote ? "CREDIT NOTE" : "TAX INVOICE"}
        </div>
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />

      {/* ── INVOICE DETAILS ── */}
      <table style={{ width: "100%", fontSize: "inherit" }}>
        <tbody>
          <tr>
            <td style={{ fontWeight: "bold" }}>Inv No</td>
            <td style={{ textAlign: "right" }}>{invoice.invoice_no || "-"}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: "bold" }}>Date</td>
            <td style={{ textAlign: "right" }}>
              {formatDate(invoice.invoice_date)}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: "bold" }}>Txn No</td>
            <td style={{ textAlign: "right", fontSize: "6px" }}>
              {invoice.transaction_number || "-"}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: "bold" }}>Mode</td>
            <td style={{ textAlign: "right" }}>
              {invoice.payment_mode || "-"}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: "bold" }}>Supply</td>
            <td style={{ textAlign: "right" }}>
              {invoice.place_of_supply || "-"}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />

      {/* ── BILLED TO ── */}
      <div>
        <div style={{ fontWeight: "bold", marginBottom: 1 }}>BILLED TO:</div>
        <div style={{ fontWeight: "bold" }}>{company.company_name || "-"}</div>
        <div>{company.adress || "-"}</div>
        <div>
          {company.city || ""}
          {company.state ? ", " + company.state : ""}
        </div>
        <div>
          <span style={{ fontWeight: "bold" }}>GSTIN: </span>
          {company.gstin_number || "-"}
        </div>
        <div>
          <span style={{ fontWeight: "bold" }}>MOB: </span>
          {company.proprietor_mobile || "-"}
        </div>
        {company.drug_license && (
          <div>
            <span style={{ fontWeight: "bold" }}>DL: </span>
            {company.drug_license}
          </div>
        )}
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />

      {/* ── ITEMS TABLE ── */}
      <table
        style={{
          width: "100%",
          fontSize: "inherit",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr style={{ borderBottom: "1px solid #000" }}>
            <th style={{ textAlign: "left", fontWeight: "bold", width: "40%" }}>
              Item
            </th>
            <th
              style={{ textAlign: "center", fontWeight: "bold", width: "15%" }}
            >
              Qty
            </th>
            <th
              style={{ textAlign: "right", fontWeight: "bold", width: "20%" }}
            >
              Rate
            </th>
            <th
              style={{ textAlign: "right", fontWeight: "bold", width: "25%" }}
            >
              Amt
            </th>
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
            const discPer = parseFloat(
              item.scheme_per || item.invoice_disc_per || 0,
            );
            return (
              <tr key={idx} style={{ borderBottom: "1px dotted #ccc" }}>
                <td style={{ paddingTop: 2, paddingBottom: 2 }}>
                  <div style={{ fontWeight: "bold", lineHeight: 1.3 }}>
                    {item.product_name || "-"}
                  </div>
                  <div style={{ color: "#555" }}>
                    {parseFloat(item.mrp || 0) > 0 && (
                      <span style={{ fontWeight: "bold" }}>
                        MRP:₹ {parseFloat(item.mrp).toFixed(2)}{" "}
                      </span>
                    )}
                    {item.batch_number ? `B:${item.batch_number}` : ""}
                    {item.exp_date ? ` E:${formatDate(item.exp_date)}` : ""}
                  </div>
                  {/* ── UOM + HSN + TAX + DISC line ── */}
                  <div style={{ color: "#555" }}>
                    {item.uom ? `UOM:${item.uom}` : ""}
                    {item.hsn_code ? ` HSN:${item.hsn_code}` : ""}
                    {taxPer > 0 ? ` T:${smartNum(taxPer)}%` : ""}
                    {discPer > 0 ? ` D:${smartNum(discPer)}%` : ""}
                  </div>
                  {/* ── PRODUCT DISCOUNT - Bold and highlighted ── */}
                  {discPer > 0 && (
                    <div
                      style={{
                        color: "#d97706",
                        fontWeight: "bold",
                        marginTop: 1,
                      }}
                    >
                      Disc: {smartNum(discPer)}%
                    </div>
                  )}
                  {freeQty > 0 && (
                    <div style={{ color: "#000", fontWeight: "bold" }}>
                      Free: {smartNum(freeQty)}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    textAlign: "center",
                    verticalAlign: "top",
                    paddingTop: 2,
                  }}
                >
                  {smartNum(paidQty)}
                  {paperSize === "80mm" && (
                    <div style={{ fontSize: "6px", color: "#666" }}>
                      {cases > 0 && pieces > 0
                        ? `${smartNum(cases)}×${smartNum(pieces)}`
                        : ""}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    verticalAlign: "top",
                    paddingTop: 2,
                  }}
                >
                  {parseFloat(item.purchase_price || 0).toFixed(2)}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    verticalAlign: "top",
                    paddingTop: 2,
                    fontWeight: "bold",
                  }}
                >
                  {parseFloat(item.subtotal || 0).toFixed(2)}
                </td>
              </tr>
            );
          })}

          {/* TOTALS ROW */}
          <tr style={{ borderTop: "1px solid #000", fontWeight: "bold" }}>
            <td style={{ paddingTop: 2 }}>TOTAL</td>
            <td style={{ textAlign: "center", paddingTop: 2 }}>
              {Math.round(totalPaidQty)}
              {totalFreeQty > 0 && (
                <div style={{ fontWeight: "normal", fontSize: "6px" }}>
                  +{Math.round(totalFreeQty)}F
                </div>
              )}
            </td>
            <td></td>
            <td style={{ textAlign: "right", paddingTop: 2 }}>
              {items
                .reduce((s, i) => s + parseFloat(i.subtotal || 0), 0)
                .toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />

      {/* ── TAX SUMMARY ── */}
      {taxSummaryRows.length > 0 && (
        <>
          <div style={{ fontWeight: "bold", marginBottom: 2 }}>TAX SUMMARY</div>
          <table
            style={{
              width: "100%",
              fontSize: "inherit",
              borderCollapse: "collapse",
            }}
          >
            <thead>
              <tr style={{ borderBottom: "1px solid #000" }}>
                <th style={{ textAlign: "left" }}>Rate</th>
                <th style={{ textAlign: "right" }}>Taxable</th>
                {!isIGST ? (
                  <>
                    <th style={{ textAlign: "right" }}>CGST</th>
                    <th style={{ textAlign: "right" }}>SGST</th>
                  </>
                ) : (
                  <th style={{ textAlign: "right" }}>IGST</th>
                )}
                <th style={{ textAlign: "right" }}>Tax</th>
              </tr>
            </thead>
            <tbody>
              {taxSummaryRows.map((row, i) => (
                <tr key={i}>
                  <td>{smartNum(row.rate)}%</td>
                  <td style={{ textAlign: "right" }}>
                    {row.taxableAmt.toFixed(2)}
                  </td>
                  {!isIGST ? (
                    <>
                      <td style={{ textAlign: "right" }}>
                        {row.cgst.toFixed(2)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {row.sgst.toFixed(2)}
                      </td>
                    </>
                  ) : (
                    <td style={{ textAlign: "right" }}>
                      {row.igst.toFixed(2)}
                    </td>
                  )}
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>
                    {row.totalTax.toFixed(2)}
                  </td>
                </tr>
              ))}
              <tr style={{ borderTop: "1px solid #000", fontWeight: "bold" }}>
                <td>TOT</td>
                <td style={{ textAlign: "right" }}>
                  {taxSummaryRows
                    .reduce((s, r) => s + r.taxableAmt, 0)
                    .toFixed(2)}
                </td>
                {!isIGST ? (
                  <>
                    <td style={{ textAlign: "right" }}>
                      {taxSummaryRows
                        .reduce((s, r) => s + r.cgst, 0)
                        .toFixed(2)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {taxSummaryRows
                        .reduce((s, r) => s + r.sgst, 0)
                        .toFixed(2)}
                    </td>
                  </>
                ) : (
                  <td style={{ textAlign: "right" }}>
                    {taxSummaryRows.reduce((s, r) => s + r.igst, 0).toFixed(2)}
                  </td>
                )}
                <td style={{ textAlign: "right" }}>
                  {taxSummaryRows
                    .reduce((s, r) => s + r.totalTax, 0)
                    .toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
          <div style={{ borderTop: "1px dashed #000", margin: "3px 0" }} />
        </>
      )}

      {/* ── AMOUNT SUMMARY ── */}
      <table style={{ width: "100%", fontSize: "inherit" }}>
        <tbody>
          <tr>
            <td>Taxable Value</td>
            <td style={{ textAlign: "right" }}>{taxable.toFixed(2)}</td>
          </tr>
          {cgst > 0 && (
            <tr>
              <td>CGST</td>
              <td style={{ textAlign: "right" }}>{cgst.toFixed(2)}</td>
            </tr>
          )}
          {sgst > 0 && (
            <tr>
              <td>SGST</td>
              <td style={{ textAlign: "right" }}>{sgst.toFixed(2)}</td>
            </tr>
          )}
          {igst > 0 && (
            <tr>
              <td>IGST</td>
              <td style={{ textAlign: "right" }}>{igst.toFixed(2)}</td>
            </tr>
          )}
          {discount > 0 && (
            <tr>
              <td>Discount</td>
              <td style={{ textAlign: "right" }}>-{discount.toFixed(2)}</td>
            </tr>
          )}
          {additional > 0 && (
            <tr>
              <td>Add. Charges</td>
              <td style={{ textAlign: "right" }}>{additional.toFixed(2)}</td>
            </tr>
          )}
          <tr>
            <td>Round Off</td>
            <td style={{ textAlign: "right" }}>
              {roundOff >= 0 ? "+" : ""}
              {roundOff.toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ borderTop: "2px solid #000", margin: "3px 0" }} />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: "bold",
          fontSize: paperSize === "58mm" ? "9px" : "11px",
        }}
      >
        <span>NET AMOUNT</span>
        <span>₹{netRounded.toFixed(2)}</span>
      </div>

      <div style={{ borderTop: "2px solid #000", margin: "3px 0" }} />

      {/* ── FOOTER ── */}
      <div style={{ textAlign: "center", marginTop: 4 }}>
        <div style={{ fontWeight: "bold" }}>
          {company.company_name?.toUpperCase() || ""}
        </div>
        <div style={{ marginTop: 10 }}>_______________</div>
        <div>Authorized Signature</div>
        <div style={{ marginTop: 4, fontSize: "6px", color: "#555" }}>
          Thank you for your business!
        </div>
      </div>
    </div>
  );

  /* ── PREVIEW WRAPPER ── */
  const previewWidth = paperSize === "58mm" ? "220px" : "302px";

  return (
    <div className="min-h-screen bg-[#0a0f14] text-white flex flex-col items-center py-8 px-4">
      {/* ── TOP BAR ── */}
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

      {/* ── PAPER SIZE SELECTOR ── */}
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

      {/* ── THERMAL PREVIEW ── */}
      <div
        className="thermal-root bg-white text-black shadow-2xl"
        style={{
          width: previewWidth,
          padding: "8px",
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: paperSize === "58mm" ? "7px" : "8px",
          minHeight: 100,
        }}
      >
        <ThermalContent />
      </div>

      {/* ── PRINT BUTTON ONLY ── */}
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
