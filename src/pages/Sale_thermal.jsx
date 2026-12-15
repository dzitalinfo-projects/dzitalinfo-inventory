import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useNavigate } from "react-router-dom";

export default function Sale_thermal() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paperSize, setPaperSize] = useState("80mm");
  const [saleSettings, setSaleSettings] = useState({
    show_uom: true,
    show_hsn: true,
    show_batch: true,
    show_expiry: true,
    show_mrp: true,
    show_discount: true,
    show_sale_price: true,
    show_tax: true,
    show_place_of_supply: true,
    show_refer_by: true,
    show_route: true,
    show_age: true,
    show_gender: true,
    show_imei: true,
    show_strips: true,
    show_strip_amt: true,
    show_tax_amount: true,
    show_taxable_amount: true,
    show_manufacturer: true,
    show_free_qty: true,
  });

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const [invoiceRes, companyRes] = await Promise.all([
        axios.get(`${API_BASE}/sale.php?transaction_number=${id}`),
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
        const companyData = companyRes.data.data;
        const c = Array.isArray(companyData)
          ? companyData[0] || {}
          : companyData || {};
        setCompany(c);
        setSaleSettings({
          show_uom: c.sale_show_uom !== "0",
          show_hsn: c.sale_show_hsn !== "0",
          show_batch: c.sale_show_batch !== "0",
          show_expiry: c.sale_show_expiry !== "0",
          show_mrp: c.sale_show_mrp !== "0",
          show_discount: c.sale_show_discount !== "0",
          show_sale_price: c.sale_show_sale_price !== "0",
          show_tax: c.sale_show_tax !== "0",
          show_place_of_supply: c.show_place_of_supply !== "0",
          show_refer_by: c.show_refer_by !== "0",
          show_route: c.show_route !== "0",
          show_age: c.show_age !== "0",
          show_gender: c.show_gender !== "0",
          show_imei: c.sale_show_imei !== "0",
          show_strips: c.show_strips !== "0" && c.show_strips !== 0,
          show_strip_amt: c.show_strip_amt !== "0" && c.show_strip_amt !== 0,
          show_tax_amount: c.show_tax_amount !== "0" && c.show_tax_amount !== 0,
          show_taxable_amount:
            c.show_taxable_amount !== "0" && c.show_taxable_amount !== 0,
          show_manufacturer:
            c.sale_show_manufacturer === "1" || c.sale_show_manufacturer === 1,
          show_free_qty: c.sale_show_free_qty !== "0",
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

  // ── Helper: Get Aadhar/Lic value for the LAST item's group ──
  const getLastItemAadharNumber = () => {
    if (!company.aadhar_number || !items.length) return "";

    // Break company.aadhar_number into array by comma
    const aadharArray = String(company.aadhar_number)
      .split(",")
      .map((str) => str.trim());

    // Get the last item in the list
    const lastItem = items[items.length - 1];
    const groupName = String(
      lastItem.group || lastItem.group_name || lastItem.category || lastItem.category_name || ""
    ).trim().toLowerCase();

    if (!groupName) return "";

    if (groupName.includes("seed")) {
      return aadharArray[0] || ""; // Index 0 for Seeds
    } else if (groupName.includes("fertiliz") || groupName.includes("fetl")) {
      return aadharArray[1] || ""; // Index 1 for Fertilizer
    } else if (groupName.includes("pesticid")) {
      return aadharArray[2] || ""; // Index 2 for Pesticides
    }

    return "";
  };

  const cgst = Number(invoice.invoice_cgst_amt || 0);
  const sgst = Number(invoice.invoice_sgst_amt || 0);
  const igst = Number(invoice.invoice_igst_amt || 0);
  const isIGST = igst > 0;
  const taxable = Number(invoice.invoice_taxable || 0);
  const discount = Number(invoice.invoice_disc_amt || 0);
  const additional = Number(invoice.invoice_additional_charges || 0);
  const roundOff = parseFloat(invoice.adjust_amount || 0);
  const netRounded = parseFloat(invoice.paid_amount || 0);

  const hideGST = parseInt(company.gstin_type) === 1;

  const totalPaidQty = items.reduce((sum, i) => {
    return sum + parseFloat(i.cases || 0) * parseFloat(i.pieces || 0);
  }, 0);

  const totalFreeQty = items.reduce((sum, i) => {
    const fc = parseFloat(i.free_cases || 0);
    const fp = parseFloat(i.free_pieces || 0);
    if (fp > 0 && fc === 0) return sum + fp;
    return sum + fc * fp;
  }, 0);

  const taxSummaryMap = {};
  items.forEach((item) => {
    const taxRate = parseFloat(item.tax || 0);
    const taxableVal = parseFloat(item.taxable_value || 0);
    const taxAmt = parseFloat(item.tax_value || 0);
    if (!taxSummaryMap[taxRate]) {
      taxSummaryMap[taxRate] = {
        taxableAmt: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
      };
    }
    taxSummaryMap[taxRate].taxableAmt += taxableVal;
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

  const isDebitNote =
    invoice.payment_type === "Debit Note" ||
    invoice.master_data === "debit_note";

  const handlePrint = () => {
    const mmWidth = paperSize === "58mm" ? "58mm" : "80mm";
    const fontSize = paperSize === "58mm" ? "7px" : "8px";
    const printContent = document.querySelector(".thermal-root").innerHTML;
    const win = window.open("", "_blank", "width=400,height=900");
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Thermal - ${invoice.invoice_no || ""}</title>
          <style>
            @page { size: ${mmWidth} auto; margin: 2mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'Courier New', Courier, monospace; font-size: ${fontSize};
                   color: #000; background: #fff; width: ${mmWidth};
                   -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .thermal-root { width: 100%; }
            .no-print { display: none !important; }
            table { width: 100%; border-collapse: collapse; }
            td, th { font-size: ${fontSize}; padding: 1px 2px; vertical-align: top; }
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

  const fs = paperSize === "58mm" ? "7px" : "8px";
  const bold = { fontWeight: "bold" };
  const xbold = { fontWeight: "900" };
  const dashedLine = { borderTop: "1px dashed #000", margin: "3px 0" };
  const solidLine = { borderTop: "2.5px solid #000", margin: "3px 0" };

  const lastItemAadhar = getLastItemAadharNumber();

  const ThermalContent = () => (
    <div
      style={{
        fontFamily: "'Courier New', monospace",
        fontSize: fs,
        fontWeight: "bold",
        color: "#000",
      }}
    >
      {/* ── COMPANY HEADER ── */}
      <div style={{ marginBottom: 3 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            marginBottom: 3,
          }}
        >
          {company.show_logo === "1" && company.company_logo && (
            <div style={{ flexShrink: 0 }}>
              <img
                src={company.company_logo}
                alt="Logo"
                style={{
                  maxHeight: paperSize === "58mm" ? "36px" : "48px",
                  maxWidth: paperSize === "58mm" ? "50px" : "64px",
                  objectFit: "contain",
                }}
              />
            </div>
          )}
          <div style={{ flex: 1, textAlign: "center" }}>
            <div
              style={{
                fontSize: paperSize === "58mm" ? "10px" : "12px",
                fontWeight: "900",
                textTransform: "uppercase",
              }}
            >
              {company.company_name || "COMPANY NAME"}
            </div>
            {company.adress && (
              <div style={{ marginTop: 1, ...bold }}>{company.adress}</div>
            )}
            {company.city && (
              <div style={bold}>
                {company.city}
                {company.state ? ", " + company.state : ""}
              </div>
            )}
            {!hideGST && (
              <div style={{ marginTop: 1, ...bold }}>
                <span style={xbold}>GSTIN: </span>
                {company.gstin_number || "-"}
              </div>
            )}
            {/* Show Aadhar array value according to last item group right after GSTIN */}
            {lastItemAadhar && (
              <div style={{ marginTop: 1, wordBreak: "break-word", ...bold }}>
                {lastItemAadhar}
              </div>
            )}
            {company.proprietor_mobile && (
              <div style={bold}>
                <span style={xbold}>MOB: </span>
                {company.proprietor_mobile}
              </div>
            )}
            {company.drug_license && (
              <div style={bold}>
                <span style={xbold}>DL: </span>
                {company.drug_license}
              </div>
            )}
            <div style={dashedLine} />
            <div
              style={{
                ...xbold,
                fontSize: paperSize === "58mm" ? "9px" : "11px",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              {isDebitNote ? "DEBIT NOTE" : "SALE INVOICE"}
            </div>
          </div>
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
          {saleSettings.show_place_of_supply && (
            <tr>
              <td style={xbold}>Supply</td>
              <td style={{ textAlign: "right", ...bold }}>
                {invoice.place_of_supply || "-"}
              </td>
            </tr>
          )}
          {saleSettings.show_route && invoice.route && (
            <tr>
              <td style={xbold}>Route</td>
              <td style={{ textAlign: "right", ...bold }}>{invoice.route}</td>
            </tr>
          )}
          {saleSettings.show_refer_by && invoice.refer_by && (
            <tr>
              <td style={xbold}>Refer By</td>
              <td style={{ textAlign: "right", ...bold }}>
                {invoice.refer_by}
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
            fontSize: paperSize === "58mm" ? "8px" : "9px",
          }}
        >
          BILLED TO:
        </div>
        <div style={xbold}>{invoice.customer_name || "-"}</div>
        {invoice.billing_adress && (
          <div style={bold}>{invoice.billing_adress}</div>
        )}
        {invoice.gstin_number && (
          <div style={bold}>
            <span style={xbold}>GSTIN: </span>
            {invoice.gstin_number}
          </div>
        )}
        {invoice.customer_mobile && (
          <div style={bold}>
            <span style={xbold}>MOB: </span>
            {invoice.customer_mobile}
          </div>
        )}
        {(saleSettings.show_gender && invoice.gender) ||
        (saleSettings.show_age && invoice.age) ? (
          <div style={bold}>
            {saleSettings.show_gender && invoice.gender && (
              <span>
                <span style={xbold}>Gender: </span>
                {invoice.gender}{" "}
              </span>
            )}
            {saleSettings.show_age && invoice.age && (
              <span>
                <span style={xbold}>Age: </span>
                {invoice.age}
              </span>
            )}
          </div>
        ) : null}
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

            // Build sub-info line parts
            const subInfoParts = [];
            if (saleSettings.show_uom && item.uom)
              subInfoParts.push(`UOM:${item.uom}`);
            if (saleSettings.show_hsn && item.hsn_code)
              subInfoParts.push(`HSN:${item.hsn_code}`);
            if (!hideGST && saleSettings.show_tax && taxPer > 0)
              subInfoParts.push(`T:${smartNum(taxPer)}%`);
            if (saleSettings.show_discount && discPer > 0)
              subInfoParts.push(`D:${smartNum(discPer)}%`);
            if (saleSettings.show_strips && strips > 0)
              subInfoParts.push(`STR:${smartNum(strips)}`);
            if (saleSettings.show_strip_amt && stripAmt > 0)
              subInfoParts.push(`SAMT:₹${stripAmt.toFixed(2)}`);
            if (saleSettings.show_tax_amount && taxAmt > 0)
              subInfoParts.push(`TAX:₹${taxAmt.toFixed(2)}`);
            if (saleSettings.show_taxable_amount && taxableVal > 0)
              subInfoParts.push(`TXBL:₹${taxableVal.toFixed(2)}`);
            if (
              saleSettings.show_manufacturer &&
              (item.manufacturer || item.brand_name)
            )
              subInfoParts.push(`MFR:${item.manufacturer || item.brand_name}`);

            return (
              <tr key={idx} style={{ borderBottom: "1px dashed #000" }}>
                <td style={{ paddingTop: 2, paddingBottom: 2 }}>
                  <div style={{ ...xbold, lineHeight: 1.3 }}>
                    {item.product_name || "-"}
                  </div>

                  {/* MRP + Batch + Expiry line */}
                  <div style={bold}>
                    {saleSettings.show_mrp && parseFloat(item.mrp || 0) > 0 && (
                      <span style={xbold}>
                        MRP:₹{parseFloat(item.mrp).toFixed(2)}{" "}
                      </span>
                    )}
                    {saleSettings.show_batch && item.batch_number
                      ? `B:${item.batch_number}`
                      : ""}
                    {saleSettings.show_expiry && item.exp_date
                      ? ` E:${formatDate(item.exp_date)}`
                      : ""}
                  </div>

                  {/* IMEI line */}
                  {saleSettings.show_imei && item.imei && (
                    <div
                      style={{
                        ...bold,
                        fontSize: paperSize === "58mm" ? "6px" : "7px",
                        wordBreak: "break-all",
                        marginTop: 1,
                      }}
                    >
                      <span style={xbold}>IMEI:</span>
                      {item.imei}
                    </div>
                  )}

                  {/* Sub-info: UOM, HSN, Tax%, Disc%, Strips, StripAmt, TaxAmt, Taxable, Manufacturer */}
                  {subInfoParts.length > 0 && (
                    <div style={bold}>{subInfoParts.join(" ")}</div>
                  )}

                  {/* Free Qty — controlled by show_free_qty */}
                  {saleSettings.show_free_qty && freeQty > 0 && (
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
                    <div style={{ fontSize: "6px", ...bold }}>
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
                  {salePrice.toFixed(2)}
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
              {/* Show free qty total only if setting enabled */}
              {saleSettings.show_free_qty && totalFreeQty > 0 && (
                <div style={{ ...bold, fontSize: "6px" }}>
                  +{Math.round(totalFreeQty)}F
                </div>
              )}
            </td>
            <td></td>
            <td style={{ textAlign: "right", paddingTop: 2, ...xbold }}>
              {items
                .reduce((s, i) => s + parseFloat(i.subtotal || 0), 0)
                .toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      <div style={dashedLine} />

      {/* ── TAX SUMMARY ── */}
      {taxSummaryRows.length > 0 && !hideGST && saleSettings.show_tax && (
        <>
          <div
            style={{
              ...xbold,
              marginBottom: 2,
              fontSize: paperSize === "58mm" ? "8px" : "9px",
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
          {!hideGST && (
            <>
              <tr>
                <td style={xbold}>Taxable Value</td>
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
              <td style={xbold}>Discount</td>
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
        <div style={{ marginTop: 4, fontSize: "6px", ...bold }}>
          Thank you for your business!
        </div>
      </div>
    </div>
  );

  const previewWidth = paperSize === "58mm" ? "220px" : "302px";

  return (
    <div className="min-h-screen bg-[#0a0f14] text-white flex flex-col items-center py-8 px-4">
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

      <div
        className="thermal-root bg-white text-black shadow-2xl"
        style={{
          width: previewWidth,
          padding: "8px",
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: paperSize === "58mm" ? "7px" : "8px",
          fontWeight: "bold",
          minHeight: 100,
        }}
      >
        <ThermalContent />
      </div>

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