import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useLocation, useNavigate } from "react-router-dom";

export default function Sale_invoice() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shouldPrint, setShouldPrint] = useState(false);
  const [isPublicView, setIsPublicView] = useState(false);

  const params = new URLSearchParams(location.search);
  const fromPage = params.get("from");

  const goBack = (replace = false) => {
    let target;
    if (fromPage === "my-sales") target = "/my-sales";
    else if (fromPage === "my-prebills") target = "/my-prebills";
    else target = "/sales";
    navigate(target, { replace });
  };

  useEffect(() => {
    const isPublic = params.get("public") === "true";
    setIsPublicView(isPublic);
    if (params.get("print") === "true") setShouldPrint(true);
  }, [location.search]);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  useEffect(() => {
    if (shouldPrint && !loading && invoice.invoice_no) {
      setTimeout(() => handlePrint(), 500);
    }
  }, [shouldPrint, loading, invoice]);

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

  if (loading)
    return (
      <div className="p-4 text-center text-gray-600">Loading invoice...</div>
    );
  if (error) return <div className="p-4 text-center text-red-600">{error}</div>;

  const smartNum = (val) => {
    const n = parseFloat(val || 0);
    return n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2);
  };

  // ✅ GSTIN TYPE CHECK — hide all GST fields if gstin_type === 1
  const hideGST = parseInt(company.gstin_type) === 1;
  const showLogo = company.show_logo === "1" && company.company_logo;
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

  const totalAmount = items.reduce(
    (sum, i) => sum + parseFloat(i.subtotal || 0),
    0,
  );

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
    if (igst > 0) {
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

  const isIGST = igst > 0;

  const isDebitNote =
    invoice.payment_type === "Debit Note" ||
    invoice.master_data === "debit_note";

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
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

  const handlePrint = () => {
    const printContent = document.querySelector(".invoice-root").innerHTML;
    const printWindow = window.open("", "_blank");

    if (
      !printWindow ||
      printWindow.closed ||
      typeof printWindow.closed === "undefined"
    ) {
      console.error("Print window blocked or failed to open");
      if (!isPublicView) setTimeout(() => goBack(true), 500);
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${isDebitNote ? "Debit Note" : "Sale Invoice"} - ${invoice.invoice_no || ""}</title>
          <style>
            @page { size: A4 portrait; margin: 5mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: Arial, sans-serif; font-size: 8px; color: #000; background: #fff;
                   -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            /* Adjusted width for Portrait (approx 190mm-200mm) */
            .invoice-root { width: 100%; max-width: 200mm; margin: 0 auto; }
            .no-print { display: none !important; }
            .flex { display: flex; } .flex-1 { flex: 1; }
            .grid { display: grid; } .grid-cols-2 { grid-template-columns: 1fr 1fr; }
            .text-center { text-align: center; } .text-right { text-align: right; } .text-left { text-align: left; }
            .uppercase { text-transform: uppercase; }
            .font-bold { font-weight: bold; } .font-medium { font-weight: 500; } .font-semibold { font-weight: 600; }
            .text-xs { font-size: 8px; } .text-sm { font-size: 9px; } .text-lg { font-size: 13px; }
            .border-2 { border: 2px solid #000; } .border { border: 1px solid #000; }
            .border-black { border-color: #000; } .border-b { border-bottom: 1px solid #000; }
            .border-r { border-right: 1px solid #000; } .border-t-0 { border-top: 0 !important; }
            .border-r-2 { border-right: 2px solid #000; }
            .p-1 { padding: 2px 3px; } .p-2 { padding: 3px 5px; } .p-3 { padding: 5px 7px; }
            .py-3 { padding-top: 5px; padding-bottom: 5px; }
            .mt-1 { margin-top: 2px; } .mt-2 { margin-top: 4px; } .mt-3 { margin-top: 6px; }
            .mt-10 { margin-top: 28px; } .mb-1 { margin-bottom: 2px; } .mb-2 { margin-bottom: 4px; }
            .bg-gray-50 { background-color: #f9fafb; } .bg-gray-100 { background-color: #f3f4f6; }
            .bg-yellow-100 { background-color: #fef9c3; } .bg-white { background-color: #fff; }
            .text-gray-500 { color: #6b7280; } .text-gray-600 { color: #4b5563; } .text-gray-700 { color: #374151; }
            .w-full { width: 100%; } .tracking-wide { letter-spacing: 0.025em; } .tracking-widest { letter-spacing: 0.1em; }
            table { border-collapse: collapse; width: 100%; }
            .invoice-table { table-layout: fixed; }
            .invoice-table th, .invoice-table td { word-break: break-word; overflow: hidden; }
            .col-sno{width:16px} .col-prod{width:130px} .col-hsn{width:36px} .col-batch{width:38px}
            .col-expiry{width:40px} .col-mrp{width:38px} .col-rate{width:40px}
            .col-disc{width:28px} .col-unit{width:42px} .col-tax{width:26px} .col-sale{width:48px}
            .col-cp{width:52px} .col-fcp{width:52px} .col-sub{width:55px}
            .footer-right { width: 175px; }
            .align-top { vertical-align: top; }
            strong { font-weight: bold; }
            .company-logo-left { max-height: 64px; max-width: 90px; object-fit: contain; }
.header-flex { display: flex; align-items: center; position: relative; min-height: 70px; }
.header-center { flex: 1; text-align: center; }
.header-logo { width: 100px; display: flex; align-items: center; justify-content: flex-start; padding-left: 8px; flex-shrink: 0; }
.header-spacer { width: 100px; flex-shrink: 0; }
          </style>
        </head>
        <body>
          <div class="invoice-root">${printContent}</div>
          <script>
            window.onload = function () {
              window.print();
              window.onafterprint = function () { window.close(); };
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();

    if (!isPublicView) {
      setTimeout(() => goBack(true), 1500);
    }
  };

  const CpCell = ({ a, b, hideZero = false }) => {
    const aVal = parseFloat(a || 0);
    const bVal = parseFloat(b || 0);
    const showA = hideZero && aVal === 0 ? "-" : smartNum(aVal);
    const showB = hideZero && bVal === 0 ? "-" : smartNum(bVal);
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ flex: 1, textAlign: "center" }}>{showA}</span>
        <span style={{ color: "#aaa", padding: "0 2px" }}>|</span>
        <span style={{ flex: 1, textAlign: "center" }}>{showB}</span>
      </div>
    );
  };

  return (
    <div
      className={
        isPublicView ? "" : "invoice-root bg-white text-black text-xs p-4"
      }
    >
      <div className="invoice-root bg-white text-black text-xs p-4">
        {/* ── HEADER ── */}
        <div className="border-2 border-black">
          <div
            className="py-3 border-b border-black"
            style={{
              display: "flex",
              alignItems: "center",
              position: "relative",
              minHeight: "70px",
            }}
          >
            {/* LEFT — Logo */}
            <div
              style={{
                width: "100px",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                paddingLeft: "8px",
                flexShrink: 0,
              }}
            >
              {company.show_logo === "1" && company.company_logo && (
                <img
                  src={company.company_logo}
                  alt="Company Logo"
                  style={{
                    maxHeight: "64px",
                    maxWidth: "90px",
                    objectFit: "contain",
                  }}
                />
              )}
            </div>

            {/* CENTER — Company details */}
            <div style={{ flex: 1, textAlign: "center" }}>
              <div className="text-lg font-bold uppercase tracking-wide">
                {company?.company_name || "COMPANY NAME"}
              </div>
              <div className="text-xs mt-1">
                {company?.adress || ""}
                {company?.city ? ", " + company.city : ""}
                {company?.state ? ", " + company.state : ""}
              </div>
              <div className="text-xs mt-0.5">
                <strong>GSTIN:</strong> {company?.gstin_number || "-"}
                {company?.proprietor_mobile
                  ? " | Mobile: " + company.proprietor_mobile
                  : ""}
              </div>
              {company?.drug_license && (
                <div className="text-xs mt-0.5">
                  <strong>Drug License:</strong> {company.drug_license}
                </div>
              )}
              <div className="text-sm font-bold mt-1 tracking-widest">
                {isDebitNote ? "DEBIT NOTE" : "TAX INVOICE"}
              </div>
            </div>

            {/* RIGHT — Spacer to balance the logo side */}
            <div style={{ width: "100px", flexShrink: 0 }} />
          </div>

          <div className="grid grid-cols-2 border-b border-black text-xs">
            <div className="p-2 border-r border-black space-y-0.5">
              <div>
                <strong>Invoice No:</strong> {invoice.invoice_no || "-"}
              </div>
              <div>
                <strong>Invoice Date:</strong>{" "}
                {formatDate(invoice.invoice_date)}
              </div>
              <div>
                <strong>Txn No:</strong> {invoice.transaction_number || "-"}
              </div>
              <div>
                <strong>Payment Mode:</strong> {invoice.payment_mode || "-"}
              </div>
            </div>
            <div className="p-2 space-y-0.5">
              <div>
                <strong>Place of Supply:</strong>{" "}
                {invoice.place_of_supply || "-"}
              </div>
              <div>
                <strong>Bill Type:</strong>{" "}
                {invoice.payment_mode_type || "Debit"}
              </div>
              {invoice.route && (
                <div>
                  <strong>Route:</strong> {invoice.route}
                </div>
              )}
              {invoice.refer_by && (
                <div>
                  <strong>Refer By:</strong> {invoice.refer_by}
                </div>
              )}
              <div>
                <strong>Document Type:</strong>{" "}
                {isDebitNote ? "Debit Note" : "Sale"}
              </div>
              {invoice.remark && (
                <div>
                  <strong>Remark:</strong> {invoice.remark}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 text-xs">
            <div className="p-2 border-r border-black">
              <div className="font-bold mb-1">Billed To</div>
              <div className="font-semibold">
                {invoice.customer_name || "-"}
              </div>
              <div>{invoice.billing_adress || "-"}</div>
              {invoice.gstin_number && (
                <div>
                  <strong>GSTIN:</strong> {invoice.gstin_number}
                </div>
              )}
              {invoice.customer_mobile && (
                <div>
                  <strong>Mobile:</strong> {invoice.customer_mobile}
                </div>
              )}
              {invoice.gender && (
                <div>
                  <strong>Gender:</strong> {invoice.gender}
                </div>
              )}
              {invoice.age && (
                <div>
                  <strong>Age:</strong> {invoice.age}
                </div>
              )}
            </div>
            <div className="p-2">
              <div className="font-bold mb-1">Shipped To</div>
              <div className="font-semibold">
                {invoice.customer_name || "-"}
              </div>
              <div>
                {invoice.delivery_adress || invoice.billing_adress || "-"}
              </div>
              {invoice.gstin_number && (
                <div>
                  <strong>GSTIN:</strong> {invoice.gstin_number}
                </div>
              )}
              {invoice.place_of_supply && (
                <div>
                  <strong>Place:</strong> {invoice.place_of_supply}
                </div>
              )}
              {invoice.gender && (
                <div>
                  <strong>Gender:</strong> {invoice.gender}
                </div>
              )}
              {invoice.age && (
                <div>
                  <strong>Age:</strong> {invoice.age}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── ITEMS TABLE ── */}
        <div className="overflow-x-auto">
          <table
            className="invoice-table w-full border-2 border-black border-t-0 text-xs"
            style={{ minWidth: "100%" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="col-sno border border-black p-1 text-center">
                  #
                </th>
                <th className="col-prod border border-black p-1 text-left">
                  Product (UOM)
                </th>
                <th className="col-hsn border border-black p-1 text-center">
                  HSN
                </th>
                <th className="col-batch border border-black p-1 text-center">
                  Batch
                </th>
                <th className="col-expiry border border-black p-1 text-center">
                  Expiry
                </th>
                <th className="col-hsn border border-black p-1 text-left">
                  Manufacturer
                </th>
                <th className="col-mrp border border-black p-1 text-right">
                  MRP
                </th>
                <th className="col-rate border border-black p-1 text-right">
                  Rate
                </th>
                <th className="col-disc border border-black p-1 text-right">
                  Disc%
                </th>
                <th className="col-unit border border-black p-1 text-right">
                  Unit Price
                </th>
                {/* ✅ Hide Tax% column if gstin_type === 1 */}
                {!hideGST && (
                  <th className="col-tax border border-black p-1 text-right">
                    Tax%
                  </th>
                )}
                <th className="col-sale border border-black p-1 text-right">
                  Sale Price
                </th>
                <th className="col-cp border border-black p-1 text-center">
                  <div>C / P</div>
                  <div
                    style={{
                      fontSize: "6.5px",
                      fontWeight: "normal",
                      color: "#555",
                    }}
                  >
                    Cases | Pcs
                  </div>
                </th>
                <th className="col-fcp border border-black p-1 text-center">
                  <div>F.C / F.P</div>
                  <div
                    style={{
                      fontSize: "6.5px",
                      fontWeight: "normal",
                      color: "#555",
                    }}
                  >
                    Cases | Pcs
                  </div>
                </th>
                <th className="col-sub border border-black p-1 text-right">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={hideGST ? "13" : "14"}
                    className="border border-black p-2 text-center"
                  >
                    No items found
                  </td>
                </tr>
              ) : (
                items.map((item, index) => {
                  const rate = parseFloat(item.unit_price || 0);
                  const discPer = parseFloat(item.scheme_per || 0);
                  const unitPrice = rate * (1 - discPer / 100);
                  const taxPer = parseFloat(item.tax || 0);
                  const cases = parseFloat(item.cases || 0);
                  const pieces = parseFloat(item.pieces || 0);
                  const freeCases = parseFloat(item.free_cases || 0);
                  const freePieces = parseFloat(item.free_pieces || 0);
                  const mrp = parseFloat(item.mrp || 0);
                  const salePrice = parseFloat(item.sale_price || 0);

                  return (
                    <tr
                      key={index}
                      className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}
                    >
                      <td className="col-sno border border-black p-1 text-center">
                        {index + 1}
                      </td>
                      <td className="col-prod border border-black p-1 text-left font-medium">
                        <div>{item.product_name || "-"}</div>
                        {item.uom && (
                          <div style={{ fontSize: "7px", color: "#666" }}>
                            UOM: {item.uom}
                          </div>
                        )}
                      </td>
                      <td className="col-hsn border border-black p-1 text-center">
                        {item.hsn_code || "-"}
                      </td>
                      <td className="col-batch border border-black p-1 text-center">
                        {item.batch_number || "-"}
                      </td>
                      <td className="col-expiry border border-black p-1 text-center">
                        {formatDate(item.exp_date)}
                      </td>
                      <td className="col-hsn border border-black p-1 text-left">
                        {item.manufacturer || "-"}
                      </td>
                      <td className="col-mrp border border-black p-1 text-right">
                        {mrp > 0 ? mrp.toFixed(2) : "-"}
                      </td>
                      <td className="col-rate border border-black p-1 text-right">
                        {rate.toFixed(2)}
                      </td>
                      <td className="col-disc border border-black p-1 text-right">
                        {discPer > 0 ? smartNum(discPer) + "%" : "-"}
                      </td>
                      <td className="col-unit border border-black p-1 text-right">
                        {unitPrice.toFixed(2)}
                      </td>
                      {/* ✅ Hide Tax% cell if gstin_type === 1 */}
                      {!hideGST && (
                        <td className="col-tax border border-black p-1 text-right">
                          {taxPer > 0 ? smartNum(taxPer) + "%" : "-"}
                        </td>
                      )}
                      <td className="col-sale border border-black p-1 text-right font-semibold">
                        {salePrice.toFixed(2)}
                      </td>
                      <td className="col-cp border border-black p-1">
                        <CpCell a={cases} b={pieces} hideZero={false} />
                      </td>
                      <td className="col-fcp border border-black p-1">
                        <CpCell a={freeCases} b={freePieces} hideZero={true} />
                      </td>
                      <td className="col-sub border border-black p-1 text-right font-semibold">
                        {parseFloat(item.subtotal || 0).toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              )}
              <tr className="bg-gray-100 font-bold">
                <td
                  colSpan={hideGST ? "10" : "11"}
                  className="border border-black p-2 text-right"
                >
                  TOTAL :
                </td>
                <td className="border border-black p-1 text-center">
                  {Math.round(totalPaidQty)}
                </td>
                <td className="border border-black p-1 text-center">
                  {totalFreeQty > 0 ? Math.round(totalFreeQty) : "-"}
                </td>
                <td className="border border-black p-2 text-right">
                  {totalAmount.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ── AMOUNT & SUMMARY ── */}
        <div className="border-2 border-black border-t-0 text-xs">
          <table
            className="w-full border-collapse"
            style={{ tableLayout: "fixed" }}
          >
            <colgroup>
              <col style={{ width: "33.33%" }} />
              <col style={{ width: hideGST ? "0%" : "33.33%" }} />
              <col style={{ width: hideGST ? "66.67%" : "33.34%" }} />
            </colgroup>
            <tbody>
              <tr>
                {/* LEFT — Amount in words + bank */}
                <td className="border-r border-black p-2 align-top">
                  <div className="font-bold mb-1">
                    AMOUNT CHARGEABLE (In words)
                  </div>
                  <div className="font-medium uppercase mb-2">
                    {numberToWords(Math.round(netRounded))}
                  </div>
                  <div className="space-y-0.5">
                    {company?.bank && (
                      <div>
                        <strong>BANK:</strong> {company.bank}
                      </div>
                    )}
                    {company?.ifsc_code && (
                      <div>
                        <strong>IFSC:</strong> {company.ifsc_code}
                      </div>
                    )}
                    {company?.account_number && (
                      <div>
                        <strong>A/C:</strong> {company.account_number}
                      </div>
                    )}
                    {company?.upi_number && (
                      <div>
                        <strong>UPI:</strong> {company.upi_number}
                      </div>
                    )}
                    <div className="text-gray-600">
                      Subject to {company?.city?.toUpperCase() || ""}{" "}
                      Jurisdiction Only
                    </div>
                  </div>
                </td>

                {/* MIDDLE — Tax Summary (hidden if hideGST) */}
                {!hideGST && (
                  <td className="border-r border-black p-2 align-top">
                    <div className="font-bold mb-1 text-center">
                      TAX SUMMARY
                    </div>
                    {taxSummaryRows.length > 0 ? (
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="border border-black p-1 text-center">
                              Rate
                            </th>
                            <th className="border border-black p-1 text-right">
                              Taxable
                            </th>
                            {!isIGST ? (
                              <>
                                <th className="border border-black p-1 text-right">
                                  CGST
                                </th>
                                <th className="border border-black p-1 text-right">
                                  SGST
                                </th>
                              </>
                            ) : (
                              <th className="border border-black p-1 text-right">
                                IGST
                              </th>
                            )}
                            <th className="border border-black p-1 text-right">
                              Tax
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {taxSummaryRows.map((row, i) => (
                            <tr
                              key={i}
                              className={
                                i % 2 === 0 ? "bg-white" : "bg-gray-50"
                              }
                            >
                              <td className="border border-black p-1 text-center font-semibold">
                                {smartNum(row.rate)}%
                              </td>
                              <td className="border border-black p-1 text-right">
                                {row.taxableAmt.toFixed(2)}
                              </td>
                              {!isIGST ? (
                                <>
                                  <td className="border border-black p-1 text-right">
                                    {row.cgst.toFixed(2)}
                                  </td>
                                  <td className="border border-black p-1 text-right">
                                    {row.sgst.toFixed(2)}
                                  </td>
                                </>
                              ) : (
                                <td className="border border-black p-1 text-right">
                                  {row.igst.toFixed(2)}
                                </td>
                              )}
                              <td className="border border-black p-1 text-right font-semibold">
                                {row.totalTax.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-gray-100 font-bold">
                            <td className="border border-black p-1 text-center">
                              TOT
                            </td>
                            <td className="border border-black p-1 text-right">
                              {taxSummaryRows
                                .reduce((s, r) => s + r.taxableAmt, 0)
                                .toFixed(2)}
                            </td>
                            {!isIGST ? (
                              <>
                                <td className="border border-black p-1 text-right">
                                  {taxSummaryRows
                                    .reduce((s, r) => s + r.cgst, 0)
                                    .toFixed(2)}
                                </td>
                                <td className="border border-black p-1 text-right">
                                  {taxSummaryRows
                                    .reduce((s, r) => s + r.sgst, 0)
                                    .toFixed(2)}
                                </td>
                              </>
                            ) : (
                              <td className="border border-black p-1 text-right">
                                {taxSummaryRows
                                  .reduce((s, r) => s + r.igst, 0)
                                  .toFixed(2)}
                              </td>
                            )}
                            <td className="border border-black p-1 text-right">
                              {taxSummaryRows
                                .reduce((s, r) => s + r.totalTax, 0)
                                .toFixed(2)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    ) : (
                      <div className="text-gray-500 text-center mt-2">
                        No tax data
                      </div>
                    )}
                  </td>
                )}

                {/* RIGHT — Amount breakdown */}
                <td className="p-2 align-top">
                  <table className="w-full text-xs border-collapse">
                    <tbody>
                      {/* ✅ Hide GST rows if gstin_type === 1 */}
                      {!hideGST && (
                        <>
                          <tr>
                            <td className="border border-black p-1">
                              Taxable Value
                            </td>
                            <td className="border border-black p-1 text-right font-bold">
                              {taxable.toFixed(2)}
                            </td>
                          </tr>
                          {cgst > 0 && (
                            <tr>
                              <td className="border border-black p-1">CGST</td>
                              <td className="border border-black p-1 text-right">
                                {cgst.toFixed(2)}
                              </td>
                            </tr>
                          )}
                          {sgst > 0 && (
                            <tr>
                              <td className="border border-black p-1">SGST</td>
                              <td className="border border-black p-1 text-right">
                                {sgst.toFixed(2)}
                              </td>
                            </tr>
                          )}
                          {igst > 0 && (
                            <tr>
                              <td className="border border-black p-1">IGST</td>
                              <td className="border border-black p-1 text-right">
                                {igst.toFixed(2)}
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td className="border border-black p-1">Tax Amt</td>
                            <td className="border border-black p-1 text-right">
                              {gst.toFixed(2)}
                            </td>
                          </tr>
                          <tr>
                            <td className="border border-black p-1">
                              Cess Amt
                            </td>
                            <td className="border border-black p-1 text-right">
                              0.00
                            </td>
                          </tr>
                        </>
                      )}
                      {discount > 0 && (
                        <tr>
                          <td className="border border-black p-1">
                            Discount
                            {discountPercent > 0
                              ? ` (${discountPercent.toFixed(2)}%)`
                              : ""}
                          </td>
                          <td className="border border-black p-1 text-right">
                            -{discount.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      {additional > 0 && (
                        <tr>
                          <td className="border border-black p-1">
                            Additional Charges
                          </td>
                          <td className="border border-black p-1 text-right">
                            {additional.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="border border-black p-1">Round Off</td>
                        <td className="border border-black p-1 text-right">
                          {roundOff >= 0 ? "+" : ""}
                          {roundOff.toFixed(2)}
                        </td>
                      </tr>
                      <tr className="bg-yellow-100 font-bold">
                        <td className="border border-black p-2">Net Payable</td>
                        <td className="border border-black p-2 text-right text-sm font-bold">
                          {netRounded.toFixed(2)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ── FOOTER ── */}
        <div className="flex border-2 border-black border-t-0 text-xs">
          <div className="flex-1 border-r-2 border-black p-3">
            <strong>Declaration:</strong>
            <div className="mt-1 text-gray-700">
              We declare this invoice shows the actual price of the goods
              described and all particulars are true and correct.
            </div>
            {company?.terms_and_conditions && (
              <div className="mt-1">
                <strong>Terms:</strong> {company.terms_and_conditions}
              </div>
            )}
          </div>
          <div className="footer-right w-64 p-3 text-right">
            <strong>
              FOR{" "}
              {company?.company_name
                ? company.company_name.toUpperCase()
                : "COMPANY NAME"}
            </strong>
            <div className="mt-10">_____________________</div>
            <div>Authorized Signature</div>
          </div>
        </div>

        {/* ── ACTIONS ── */}
        {!shouldPrint && !isPublicView && (
          <div className="no-print flex justify-center gap-4 mt-6">
            <button
              onClick={handlePrint}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 font-bold rounded"
            >
              PRINT
            </button>
            <button
              onClick={() => goBack(false)}
              className="bg-gray-600 hover:bg-gray-700 text-white px-8 py-2 font-bold rounded"
            >
              BACK
            </button>
          </div>
        )}

        {isPublicView && !shouldPrint && (
          <div className="no-print flex justify-center gap-4 mt-6">
            <button
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2 font-bold rounded"
            >
              PRINT INVOICE
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
