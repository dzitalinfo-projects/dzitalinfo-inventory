import React, { useEffect, useState, useMemo } from "react";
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
  const [saleSettings, setSaleSettings] = useState({
    show_uom: true,
    show_hsn: true,
    show_batch: true,
    show_expiry: true,
    show_mrp: true,
    show_discount: true,
    show_discount_amount: true,
    show_sale_price: true,
    show_tax: true,
    show_age: true,
    show_gender: true,
    show_place_of_supply: true,
    show_refer_by: true,
    show_route: true,
    show_mrp_on_disc: true,
    show_imei: true,
    show_logo: true,
    show_qr: true,
    show_strips: true,
    show_strip_amt: true,
    show_tax_amount: true,
    show_taxable_amount: true,
    show_cases: true,
    show_pieces: true,
    show_free_qty: true,
    show_manufacturer: true,
    show_product: true,
    hsn_mode: false,
  });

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
        const companies = companyRes.data.data || [];
        const c = companies[0] || {};
        setCompany(c);
        const hsnMode = c.invoice_print_mode === "hsn";
        const gstOn = parseInt(c.gstin_type) !== 1;
        setSaleSettings({
          show_uom: c.sale_show_uom !== "0",
          show_product: true,
          hsn_mode: hsnMode,
          show_hsn: hsnMode ? true : c.sale_show_hsn !== "0",
          show_batch: c.sale_show_batch !== "0",
          show_expiry: c.sale_show_expiry !== "0",
          show_mrp: c.sale_show_mrp !== "0",
          show_discount: c.sale_show_discount !== "0",
          show_discount_amount: c.sale_show_discount_amount !== "0",
          show_sale_price: c.sale_show_sale_price !== "0",
          show_tax: c.sale_show_tax !== "0",
          show_age: c.show_age !== "0",
          show_gender: c.show_gender !== "0",
          show_place_of_supply: c.show_place_of_supply !== "0",
          show_refer_by: c.show_refer_by !== "0",
          show_route: c.show_route !== "0",
          show_mrp_on_disc: c.sale_show_mrp_on_disc !== "0",
          show_imei: c.sale_show_imei !== "0",
          show_logo: c.show_logo === "1",
          show_qr: c.show_qr === "1",
          show_strips: c.sale_show_strips === "1" || c.sale_show_strips === 1,
          show_strip_amt:
            c.sale_show_strip_amt === "1" || c.sale_show_strip_amt === 1,
          show_tax_amount: hsnMode && gstOn,
          show_taxable_amount: hsnMode && gstOn,
          show_cases: c.sale_show_cases !== "0",
          show_pieces: c.sale_show_pieces !== "0",
          show_free_qty: c.sale_show_free_qty !== "0",
          show_manufacturer:
            c.sale_show_manufacturer === "1" || c.sale_show_manufacturer === 1,
        });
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

  /* ── HELPERS ── */
  const smartNum = (val) => {
    const n = parseFloat(val || 0);
    return n % 1 === 0 ? String(Math.round(n)) : n.toFixed(2);
  };
  const fmt2 = (val) => parseFloat(val || 0).toFixed(2);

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

  /* ── CALCULATIONS ── */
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

  const totalAmount = items.reduce(
    (sum, i) => sum + parseFloat(i.subtotal || 0),
    0,
  );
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

  const totalTaxableCol = items.reduce(
  (s, i) => s + parseFloat(i.taxable_value || 0),
  0,
);
const totalTaxAmtCol = items.reduce(
  (s, i) => s + parseFloat(i.tax_value || 0),
  0,
);

  /* ── TAX SUMMARY ── */
  const taxSummaryMap = {};
  items.forEach((item) => {
    const taxRate = parseFloat(item.tax || 0);
    const taxableVal = parseFloat(item.taxable_value || 0);
    const taxAmt = parseFloat(item.tax_value || 0);
    if (!taxSummaryMap[taxRate])
      taxSummaryMap[taxRate] = {
        taxableAmt: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
      };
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

  /* ── Column visibility helpers ── */
  const showCpCol = saleSettings.show_cases || saleSettings.show_pieces;
  const showFcpCol = saleSettings.show_free_qty;
  const showMfrCol = saleSettings.show_manufacturer;

  /* ── DYNAMIC COLSPAN ── */
  const totalColspan =
    1 + // #
    (saleSettings.show_product ? 1 : 0) + // Product
    (saleSettings.show_hsn ? 1 : 0) +
    (saleSettings.show_batch ? 1 : 0) +
    (saleSettings.show_imei ? 1 : 0) +
    (saleSettings.show_expiry ? 1 : 0) +
    (showMfrCol ? 1 : 0) +
    (saleSettings.show_mrp ? 1 : 0) +
    (saleSettings.show_strips ? 1 : 0) +
    (saleSettings.show_strip_amt ? 1 : 0) +
    1 + // Rate
    (saleSettings.show_discount ? 1 : 0) +
    (saleSettings.show_discount_amount ? 1 : 0) +
    1 + // Unit Price
    (!hideGST && saleSettings.show_tax ? 1 : 0) +
    (saleSettings.show_tax_amount ? 1 : 0) +
    (saleSettings.show_taxable_amount ? 1 : 0) +
    (saleSettings.show_mrp_on_disc ? 1 : 0) +
    (saleSettings.show_sale_price ? 1 : 0) +
    (showCpCol ? 1 : 0) +
    (showFcpCol ? 1 : 0) +
    1; // Subtotal

  /* ── CpCell ── */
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

  const showQrOnInvoice = saleSettings.show_qr && !!company.company_qr;
  const lastItemAadhar = getLastItemAadharNumber();

  /* ── PRINT ── */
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
            body { font-family: Arial, sans-serif; font-size: 11px; color: #000; background: #fff;
                   -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .invoice-root { width: 100%; max-width: 200mm; margin: 0 auto; }
            .no-print { display: none !important; }
            .flex { display: flex; } .flex-1 { flex: 1; }
            .grid { display: grid; } .grid-cols-2 { grid-template-columns: 1fr 1fr; }
            .text-center { text-align: center; } .text-right { text-align: right; } .text-left { text-align: left; }
            .uppercase { text-transform: uppercase; }
            .font-bold { font-weight: bold; } .font-medium { font-weight: 500; } .font-semibold { font-weight: 600; }
            .text-xs { font-size: 11px; } .text-sm { font-size: 13px; } .text-lg { font-size: 17px; } .text-base { font-size: 14px; }
            .border-2 { border: 2px solid #000; } .border { border: 1px solid #000; }
            .border-black { border-color: #000; } .border-b { border-bottom: 1px solid #000; }
            .border-r { border-right: 1px solid #000; } .border-t-0 { border-top: 0 !important; }
            .p-1 { padding: 2px 3px; } .p-2 { padding: 3px 5px; } .p-3 { padding: 5px 7px; }
            .py-3 { padding-top: 5px; padding-bottom: 5px; }
            .mt-1 { margin-top: 2px; } .mt-2 { margin-top: 4px; } .mt-3 { margin-top: 6px; }
            .mt-10 { margin-top: 28px; } .mb-1 { margin-bottom: 2px; } .mb-2 { margin-bottom: 4px; }
            .bg-gray-50 { background-color: #f9fafb; } .bg-gray-100 { background-color: #f3f4f6; }
            .bg-white { background-color: #fff; } .bg-gray-800 { background-color: #1f2937; }
            .text-white { color: #fff; }
            .text-gray-500 { color: #6b7280; } .text-gray-600 { color: #4b5563; } .text-gray-700 { color: #374151; }
            .w-full { width: 100%; } .tracking-wide { letter-spacing: 0.025em; } .tracking-widest { letter-spacing: 0.1em; }
            table { border-collapse: collapse; width: 100%; }
            .invoice-table { table-layout: fixed; }
            .invoice-table th, .invoice-table td { word-break: break-word; overflow: hidden; }
            .col-sno{width:16px} .col-prod{width:90px} .col-hsn{width:32px} .col-batch{width:34px}
            .col-imei{width:70px} .col-expiry{width:36px} .col-mrp{width:34px} .col-rate{width:36px}
            .col-disc{width:24px} .col-discamt{width:34px} .col-unit{width:38px} .col-tax{width:22px}
            .col-sale{width:42px} .col-cp{width:48px} .col-fcp{width:48px} .col-sub{width:50px}
            .col-strips{width:30px} .col-strip-amt{width:36px} .col-tax-amt{width:36px} .col-taxable{width:36px}
            .col-mfr{width:60px}
            .qr-block { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
            .qr-block img { width: 72px; height: 72px; object-fit: contain; }
            .qr-block span { font-size: 9px; color: #555; }
            strong { font-weight: bold; }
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
    if (!isPublicView) setTimeout(() => goBack(true), 1500);
  };


      const hs = (align = "center") => ({
        border: "1px solid #000",
        padding: "2px 3px",
        textAlign: align,
      });
      const hh = {
        border: "1px solid #000",
        padding: "2px 3px",
        textAlign: "center",
        fontWeight: "bold",
        background: "#f3f4f6",
      };

  return (
    <div className={isPublicView ? "" : "bg-gray-100 min-h-screen p-4"}>
      <div
        className="invoice-root bg-white text-black"
        style={{ maxWidth: 900, margin: "0 auto", fontSize: "11px" }}
      >
        {/* ══ HEADER ══ */}
        <div className="border-2 border-black">
          {/* Company Banner */}
          <div
            className="py-3 border-b border-black"
            style={{
              display: "flex",
              alignItems: "center",
              position: "relative",
              minHeight: "70px",
            }}
          >
            <div
              style={{
                width: "110px",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                paddingLeft: "10px",
                flexShrink: 0,
              }}
            >
              {saleSettings.show_logo && company.company_logo && (
                <img
                  src={company.company_logo}
                  alt="Company Logo"
                  style={{
                    maxHeight: "64px",
                    maxWidth: "96px",
                    objectFit: "contain",
                  }}
                />
              )}
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div
                className="font-bold uppercase tracking-wide"
                style={{ fontSize: "17px" }}
              >
                {company?.company_name || "COMPANY NAME"}
              </div>
              <div className="mt-1" style={{ fontSize: "11px" }}>
                {[company?.adress, company?.city, company?.state]
                  .filter(Boolean)
                  .join(", ")}
              </div>
              <div className="mt-1" style={{ fontSize: "11px" }}>
                {company?.gstin_number && (
                  <>
                    <strong>GSTIN:</strong> {company.gstin_number}
                  </>
                )}
                {company?.proprietor_mobile && (
                  <>
                    {" "}
                    | <strong>Mobile:</strong> {company.proprietor_mobile}
                  </>
                )}
              </div>
              {company?.drug_license && (
                <div className="mt-1" style={{ fontSize: "11px" }}>
                  <strong>Drug License:</strong> {company.drug_license}
                </div>
              )}
              {/* Show Aadhar/License corresponding to the last item's group before TAX INVOICE */}
              {lastItemAadhar && (
                <div className="mt-1 font-semibold" style={{ fontSize: "11px" }}>
                  {lastItemAadhar}
                </div>
              )}
              <div
                className="font-bold mt-1 tracking-widest uppercase"
                style={{ fontSize: "13px" }}
              >
                {isDebitNote ? "DEBIT NOTE" : "TAX INVOICE"}
              </div>
            </div>
            <div style={{ width: "110px", flexShrink: 0 }} />
          </div>

          {/* Invoice Meta Row */}
          <div
            className="grid grid-cols-2 border-b border-black"
            style={{ fontSize: "11px" }}
          >
            <div className="p-2 border-r border-black">
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  <tr>
                    <td style={{ paddingBottom: 2, width: "45%" }}>
                      <strong>Invoice No</strong>
                    </td>
                    <td style={{ paddingBottom: 2 }}>
                      : {invoice.invoice_no || "-"}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ paddingBottom: 2 }}>
                      <strong>Invoice Date</strong>
                    </td>
                    <td style={{ paddingBottom: 2 }}>
                      : {formatDate(invoice.invoice_date)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ paddingBottom: 2 }}>
                      <strong>Txn No</strong>
                    </td>
                    <td style={{ paddingBottom: 2 }}>
                      : {invoice.transaction_number || "-"}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Payment Mode</strong>
                    </td>
                    <td>: {invoice.payment_mode || "-"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-2">
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  {saleSettings.show_place_of_supply && (
                    <tr>
                      <td style={{ paddingBottom: 2, width: "45%" }}>
                        <strong>Place of Supply</strong>
                      </td>
                      <td style={{ paddingBottom: 2 }}>
                        : {invoice.place_of_supply || "-"}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ paddingBottom: 2 }}>
                      <strong>Bill Type</strong>
                    </td>
                    <td style={{ paddingBottom: 2 }}>
                      : {isDebitNote ? "Debit Note" : "Sale"}
                    </td>
                  </tr>
                  {saleSettings.show_route && invoice.route && (
                    <tr>
                      <td style={{ paddingBottom: 2 }}>
                        <strong>Route</strong>
                      </td>
                      <td style={{ paddingBottom: 2 }}>: {invoice.route}</td>
                    </tr>
                  )}
                  {saleSettings.show_refer_by && invoice.refer_by && (
                    <tr>
                      <td style={{ paddingBottom: 2 }}>
                        <strong>Refer By</strong>
                      </td>
                      <td style={{ paddingBottom: 2 }}>: {invoice.refer_by}</td>
                    </tr>
                  )}
                  {invoice.remark && (
                    <tr>
                      <td>
                        <strong>Remark</strong>
                      </td>
                      <td>: {invoice.remark}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Billed To / Shipped To */}
          <div className="grid grid-cols-2" style={{ fontSize: "11px" }}>
            <div className="p-2 border-r border-black">
              <div
                className="font-bold mb-1 uppercase text-gray-500"
                style={{ fontSize: "10px", letterSpacing: "0.08em" }}
              >
                Billed To
              </div>
              <div className="font-semibold" style={{ fontSize: "11px" }}>
                {invoice.customer_name || "-"}
              </div>
              {invoice.billing_adress && (
                <div className="text-gray-600">{invoice.billing_adress}</div>
              )}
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
              {saleSettings.show_gender && invoice.gender && (
                <div>
                  <strong>Gender:</strong> {invoice.gender}
                </div>
              )}
              {saleSettings.show_age && invoice.age && (
                <div>
                  <strong>Age:</strong> {invoice.age}
                </div>
              )}
            </div>
            <div className="p-2">
              <div
                className="font-bold mb-1 uppercase text-gray-500"
                style={{ fontSize: "10px", letterSpacing: "0.08em" }}
              >
                Shipped To
              </div>
              <div className="font-semibold" style={{ fontSize: "11px" }}>
                {invoice.customer_name || "-"}
              </div>
              {(invoice.delivery_adress || invoice.billing_adress) && (
                <div className="text-gray-600">
                  {invoice.delivery_adress || invoice.billing_adress}
                </div>
              )}
              {invoice.gstin_number && (
                <div>
                  <strong>GSTIN:</strong> {invoice.gstin_number}
                </div>
              )}
              {saleSettings.show_place_of_supply && invoice.place_of_supply && (
                <div>
                  <strong>Place:</strong> {invoice.place_of_supply}
                </div>
              )}
              {saleSettings.show_gender && invoice.gender && (
                <div>
                  <strong>Gender:</strong> {invoice.gender}
                </div>
              )}
              {saleSettings.show_age && invoice.age && (
                <div>
                  <strong>Age:</strong> {invoice.age}
                </div>
              )}
            </div>
          </div>
        </div>


                {saleSettings.hsn_mode ? (
          <div>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                border: "2px solid #000",
                borderTop: 0,
                fontSize: "inherit",
              }}
            >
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
                  <th style={hh}>%</th>
                  <th style={hh}>Amount</th>
                  <th style={hh}>%</th>
                  <th style={hh}>Amount</th>
                  <th style={hh}>%</th>
                  <th style={hh}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const rate = parseFloat(item.unit_price || 0);
                  const qty =
                    parseFloat(item.cases || 0) * parseFloat(item.pieces || 0);
                  const taxRate = parseFloat(item.tax || 0);
                  const taxV = parseFloat(item.tax_value || 0);
                  const half = taxV / 2;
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
                      <td style={hs("right")}>{!isIGST ? fmt2(half) : ""}</td>
                      <td style={hs()}>{!isIGST && taxRate > 0 ? smartNum(taxRate / 2) + "%" : ""}</td>
                      <td style={hs("right")}>{!isIGST ? fmt2(half) : ""}</td>
                      <td style={hs()}>{isIGST && taxRate > 0 ? smartNum(taxRate) + "%" : ""}</td>
                      <td style={hs("right")}>{isIGST ? fmt2(taxV) : ""}</td>
                      <td style={hs("right")}>{fmt2(item.subtotal)}</td>
                    </tr>
                  );
                })}
                

                <tr style={{ fontWeight: "bold" }}>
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
          </div>
        ) : (
          <>
        {/* ══ ITEMS TABLE ══ */}
        <div className="overflow-x-auto">
          <table
            className="invoice-table w-full border-2 border-black border-t-0"
            style={{ minWidth: "100%", fontSize: "11px" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="col-sno border border-black p-1 text-center">
                  #
                </th>
                {saleSettings.show_product && (
                  <th className="col-prod border border-black p-1 text-left">
                    Product{saleSettings.show_uom ? " (UOM)" : ""}
                  </th>
                )}  
                {saleSettings.show_hsn && (
                  <th className="col-hsn border border-black p-1 text-center">
                    HSN
                  </th>
                )}
                {saleSettings.show_batch && (
                  <th className="col-batch border border-black p-1 text-center">
                    Batch
                  </th>
                )}
                {saleSettings.show_imei && (
                  <th className="col-imei border border-black p-1 text-center">
                    IMEI / Serial
                  </th>
                )}
                {saleSettings.show_expiry && (
                  <th className="col-expiry border border-black p-1 text-center">
                    Expiry
                  </th>
                )}
                {showMfrCol && (
                  <th className="col-mfr border border-black p-1 text-left">
                    Mfr
                  </th>
                )}
                {saleSettings.show_mrp && (
                  <th className="col-mrp border border-black p-1 text-right">
                    MRP
                  </th>
                )}
                {saleSettings.show_strips && (
                  <th className="col-strips border border-black p-1 text-right">
                    Strips
                  </th>
                )}
                {saleSettings.show_strip_amt && (
                  <th className="col-strip-amt border border-black p-1 text-right">
                    Strip Amt
                  </th>
                )}
                <th className="col-rate border border-black p-1 text-right">
                  Rate
                </th>
                {saleSettings.show_discount && (
                  <th className="col-disc border border-black p-1 text-right">
                    Disc%
                  </th>
                )}
                {saleSettings.show_discount_amount && (
                  <th className="col-discamt border border-black p-1 text-right">
                    Disc₹
                  </th>
                )}
                <th className="col-unit border border-black p-1 text-right">
                  Unit Price
                </th>
                {!hideGST && saleSettings.show_tax && (
                  <th className="col-tax border border-black p-1 text-right">
                    Tax%
                  </th>
                )}
                
                {saleSettings.show_mrp_on_disc && (
                  <th className="col-disc border border-black p-1 text-right">
                    AddDisc%
                  </th>
                )}
                {saleSettings.show_sale_price && (
                  <th className="col-sale border border-black p-1 text-right">
                    Sale Price
                  </th>
                )}

                {showCpCol && (
                  <th className="col-cp border border-black p-1 text-center">
                    <div>
                      {saleSettings.show_cases && saleSettings.show_pieces
                        ? "C / P"
                        : saleSettings.show_cases
                          ? "Cases"
                          : "Pcs"}
                    </div>
                    {saleSettings.show_cases && saleSettings.show_pieces && (
                      <div
                        style={{
                          fontSize: "10px",
                          fontWeight: "normal",
                          color: "#555",
                        }}
                      >
                        Cases | Pcs
                      </div>
                    )}
                  </th>
                )}

                {showFcpCol && (
                  <th className="col-fcp border border-black p-1 text-center">
                    <div>F.C / F.P</div>
                    <div
                      style={{
                        fontSize: "10px",
                        fontWeight: "normal",
                        color: "#555",
                      }}
                    >
                      Cases | Pcs
                    </div>
                  </th>
                )}

                {saleSettings.show_taxable_amount && (
                  <th className="col-taxable border border-black p-1 text-right">
                    Taxable
                  </th>
                )}
                {saleSettings.show_tax_amount && (
                  <th className="col-tax-amt border border-black p-1 text-right">
                    Tax₹
                  </th>
                )}


                <th className="col-sub border border-black p-1 text-right">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColspan}
                    className="border border-black p-2 text-center text-gray-500"
                  >
                    No items found
                  </td>
                </tr>
              ) : (
                items.map((item, index) => {
                  const rate = parseFloat(item.unit_price || 0);
                  const discPer = parseFloat(item.scheme_per || 0);
                  const discAmt = parseFloat(item.scheme_amt || 0);
                  const unitPrice = rate * (1 - discPer / 100);
                  const taxPer = parseFloat(item.tax || 0);
                  const cases = parseFloat(item.cases || 0);
                  const pieces = parseFloat(item.pieces || 0);
                  const freeCases = parseFloat(item.free_cases || 0);
                  const freePieces = parseFloat(item.free_pieces || 0);
                  const mrp = parseFloat(item.mrp || 0);
                  const salePrice = parseFloat(item.sale_price || 0);
                  const strips = parseFloat(item.strips || 0);
                  const stripAmt = parseFloat(item.strip_amt || 0);
                  const taxAmt = parseFloat(item.tax_value || 0);
                  const taxableVal = parseFloat(item.taxable_value || 0);

                  return (
                    <tr
                      key={index}
                      className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}
                    >
                      <td className="col-sno border border-black p-1 text-center">
                        {index + 1}
                      </td>
                      {saleSettings.show_product && (
                        <td className="col-prod border border-black p-1 text-left font-medium">
                          <div>{item.product_name || "-"}</div>
                          {saleSettings.show_uom && item.uom && (
                            <div style={{ fontSize: "10px", color: "#666" }}>
                              UOM: {item.uom}
                            </div>
                          )}
                        </td>
                      )}
                      {saleSettings.show_hsn && (
                        <td className="col-hsn border border-black p-1 text-center">
                          {item.hsn_code || "-"}
                        </td>
                      )}
                      {saleSettings.show_batch && (
                        <td className="col-batch border border-black p-1 text-center">
                          {item.batch_number || "-"}
                        </td>
                      )}
                      {saleSettings.show_imei && (
                        <td
                          className="col-imei border border-black p-1 text-center"
                          style={{ fontSize: "9px", wordBreak: "break-all" }}
                        >
                          {item.imei || "-"}
                        </td>
                      )}
                      {saleSettings.show_expiry && (
                        <td className="col-expiry border border-black p-1 text-center">
                          {formatDate(item.exp_date)}
                        </td>
                      )}
                      {showMfrCol && (
                        <td className="col-mfr border border-black p-1 text-left">
                          {item.manufacturer || item.brand_name || "-"}
                        </td>
                      )}
                      {saleSettings.show_mrp && (
                        <td className="col-mrp border border-black p-1 text-right">
                          {mrp > 0 ? mrp.toFixed(2) : "-"}
                        </td>
                      )}
                      {saleSettings.show_strips && (
                        <td className="col-strips border border-black p-1 text-right">
                          {strips > 0 ? strips.toFixed(0) : "-"}
                        </td>
                      )}
                      {saleSettings.show_strip_amt && (
                        <td className="col-strip-amt border border-black p-1 text-right">
                          {stripAmt > 0 ? stripAmt.toFixed(2) : "-"}
                        </td>
                      )}
                      <td className="col-rate border border-black p-1 text-right">
                        {rate.toFixed(2)}
                      </td>
                      {saleSettings.show_discount && (
                        <td className="col-disc border border-black p-1 text-right">
                          {discPer > 0 ? smartNum(discPer) + "%" : "-"}
                        </td>
                      )}
                      {saleSettings.show_discount_amount && (
                        <td className="col-discamt border border-black p-1 text-right">
                          {discAmt > 0 ? discAmt.toFixed(2) : "-"}
                        </td>
                      )}
                      <td className="col-unit border border-black p-1 text-right">
                        {unitPrice.toFixed(2)}
                      </td>
                      {!hideGST && saleSettings.show_tax && (
                        <td className="col-tax border border-black p-1 text-right">
                          {taxPer > 0 ? smartNum(taxPer) + "%" : "-"}
                        </td>
                      )}
                      
                      {saleSettings.show_mrp_on_disc && (
                        <td className="col-disc border border-black p-1 text-right">
                          {parseFloat(item.mrp_on_disc || 0) > 0
                            ? smartNum(parseFloat(item.mrp_on_disc)) + "%"
                            : "-"}
                        </td>
                      )}
                      {saleSettings.show_sale_price && (
                        <td className="col-sale border border-black p-1 text-right font-semibold">
                          {salePrice.toFixed(2)}
                        </td>
                      )}

                      {showCpCol && (
                        <td className="col-cp border border-black p-1">
                          {saleSettings.show_cases &&
                          saleSettings.show_pieces ? (
                            <CpCell a={cases} b={pieces} hideZero={false} />
                          ) : saleSettings.show_cases ? (
                            <div className="text-center">{smartNum(cases)}</div>
                          ) : (
                            <div className="text-center">
                              {smartNum(pieces)}
                            </div>
                          )}
                        </td>
                      )}

                      {showFcpCol && (
                        <td className="col-fcp border border-black p-1">
                          <CpCell
                            a={freeCases}
                            b={freePieces}
                            hideZero={true}
                          />
                        </td>
                      )}

                      {saleSettings.show_taxable_amount && (
                        <td className="col-taxable border border-black p-1 text-right">
                          {taxableVal > 0 ? taxableVal.toFixed(2) : "-"}
                        </td>
                      )}
                      {saleSettings.show_tax_amount && (
                        <td className="col-tax-amt border border-black p-1 text-right">
                          {taxAmt > 0 ? taxAmt.toFixed(2) : "-"}
                        </td>
                      )}

                      <td className="col-sub border border-black p-1 text-right font-semibold">
                        {parseFloat(item.subtotal || 0).toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* TOTAL ROW */}
              <tr className="bg-gray-100 font-bold">
                <td
                  colSpan={
                    totalColspan -
                    (showCpCol ? 1 : 0) -
                    (showFcpCol ? 1 : 0) -
                    (saleSettings.show_taxable_amount ? 1 : 0) -
                    (saleSettings.show_tax_amount ? 1 : 0) -
                    1
                  }
                  className="border border-black p-2 text-right"
                >
                  TOTAL :
                </td>
                {showCpCol && (
                  <td className="border border-black p-1 text-center">
                    {Math.round(totalPaidQty)}
                  </td>
                )}
                {showFcpCol && (
                  <td className="border border-black p-1 text-center">
                    {totalFreeQty > 0 ? Math.round(totalFreeQty) : "-"}
                  </td>
                )}
                {saleSettings.show_taxable_amount && (
                  <td className="border border-black p-1 text-right">
                    {totalTaxableCol.toFixed(2)}
                  </td>
                )}
                {saleSettings.show_tax_amount && (
                  <td className="border border-black p-1 text-right">
                    {totalTaxAmtCol.toFixed(2)}
                  </td>
                )}
                <td className="border border-black p-2 text-right">
                  {totalAmount.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
          </div>          {/* end of old items table */}
          </>
        )}

        {/* ══ AMOUNT & SUMMARY ══ */}
        <div
          className="border-2 border-black border-t-0"
          style={{ fontSize: "11px" }}
        >
          <div className="flex">
            {/* LEFT */}
            <div
              className="flex-1 border-r border-black p-2"
              style={{ minWidth: 0 }}
            >
              <div
                className="font-bold mb-1 uppercase"
                style={{
                  fontSize: "10px",
                  letterSpacing: "0.06em",
                  color: "#555",
                }}
              >
                Amount Chargeable (In Words)
              </div>
              <div
                className="font-bold uppercase mb-2"
                style={{ fontSize: "11.5px" }}
              >
                {numberToWords(Math.round(netRounded))}
              </div>
              <div className="text-gray-700">
                {company?.bank && (
                  <div>
                    <strong>Bank:</strong> {company.bank}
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
                <div className="text-gray-500">
                  Subject to {company?.city?.toUpperCase() || ""} Jurisdiction
                  Only
                </div>
              </div>
              {showQrOnInvoice && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    marginTop: "8px",
                    gap: "3px",
                  }}
                >
                  <img
                    src={company.company_qr}
                    alt="Payment QR"
                    style={{
                      width: "80px",
                      height: "80px",
                      objectFit: "contain",
                      border: "1px solid #ccc",
                      borderRadius: "4px",
                      padding: "2px",
                    }}
                  />
                  <span
                    style={{
                      fontSize: "9px",
                      color: "#555",
                      fontWeight: "600",
                    }}
                  >
                    Scan to Pay
                  </span>
                </div>
              )}
            </div>

            {/* MIDDLE — Tax Summary */}
            {!hideGST && (
              <div
                className="border-r border-black p-2"
                style={{ width: 260, minWidth: 200 }}
              >
                <div
                  className="font-bold mb-1 text-center uppercase"
                  style={{
                    fontSize: "10px",
                    letterSpacing: "0.06em",
                    color: "#555",
                  }}
                >
                  Tax Summary
                </div>
                {taxSummaryRows.length > 0 ? (
                  <table
                    className="w-full border-collapse"
                    style={{ fontSize: "11px" }}
                  >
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
                          className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}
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
                  <div className="text-gray-400 text-center mt-2">
                    No tax data
                  </div>
                )}
              </div>
            )}

            {/* RIGHT — Payment breakdown */}
            <div className="p-2" style={{ width: 190, minWidth: 170 }}>
              <div
                className="font-bold mb-1 uppercase"
                style={{
                  fontSize: "10px",
                  letterSpacing: "0.06em",
                  color: "#555",
                }}
              >
                Payment Summary
              </div>
              <table
                className="w-full border-collapse"
                style={{ fontSize: "11px" }}
              >
                <tbody>
                  <tr>
                    <td className="border border-gray-300 p-1 text-gray-600">
                      Sub Total
                    </td>
                    <td className="border border-gray-300 p-1 text-right font-medium">
                      {totalAmount.toFixed(2)}
                    </td>
                  </tr>
                  {!hideGST && (
                    <>
                      <tr>
                        <td className="border border-gray-300 p-1 text-gray-600">
                          Taxable Value
                        </td>
                        <td className="border border-gray-300 p-1 text-right font-bold">
                          {taxable.toFixed(2)}
                        </td>
                      </tr>
                      {cgst > 0 && (
                        <tr>
                          <td className="border border-gray-300 p-1 text-gray-600">
                            CGST
                          </td>
                          <td className="border border-gray-300 p-1 text-right">
                            {cgst.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      {sgst > 0 && (
                        <tr>
                          <td className="border border-gray-300 p-1 text-gray-600">
                            SGST
                          </td>
                          <td className="border border-gray-300 p-1 text-right">
                            {sgst.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      {igst > 0 && (
                        <tr>
                          <td className="border border-gray-300 p-1 text-gray-600">
                            IGST
                          </td>
                          <td className="border border-gray-300 p-1 text-right">
                            {igst.toFixed(2)}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="border border-gray-300 p-1 text-gray-600">
                          Tax Amt
                        </td>
                        <td className="border border-gray-300 p-1 text-right">
                          {gst.toFixed(2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-gray-300 p-1 text-gray-600">
                          Cess Amt
                        </td>
                        <td className="border border-gray-300 p-1 text-right">
                          0.00
                        </td>
                      </tr>
                    </>
                  )}
                  {discount > 0 && (
                    <tr>
                      <td className="border border-gray-300 p-1 text-gray-600">
                        Discount
                        {discountPercent > 0
                          ? ` (${discountPercent.toFixed(2)}%)`
                          : ""}
                      </td>
                      <td className="border border-gray-300 p-1 text-right text-red-600">
                        -{discount.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  {additional > 0 && (
                    <tr>
                      <td className="border border-gray-300 p-1 text-gray-600">
                        Add. Charges
                      </td>
                      <td className="border border-gray-300 p-1 text-right">
                        {additional.toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="border border-gray-300 p-1 text-gray-600">
                      Round Off
                    </td>
                    <td className="border border-gray-300 p-1 text-right">
                      {roundOff >= 0 ? "+" : ""}
                      {roundOff.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="border border-black p-1 font-bold uppercase"
                      style={{
                        background: "#1f2937",
                        color: "#fff",
                        fontSize: "13px",
                      }}
                    >
                      Net Payable
                    </td>
                    <td
                      className="border border-black p-1 text-right font-bold"
                      style={{
                        background: "#1f2937",
                        color: "#fff",
                        fontSize: "15px",
                      }}
                    >
                      ₹{netRounded.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ══ FOOTER ══ */}
        <div
          className="flex border-2 border-black border-t-0"
          style={{ fontSize: "11px" }}
        >
          <div className="flex-1 border-r border-black p-3">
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
          <div className="p-3 text-right" style={{ width: 190 }}>
            <strong>
              FOR{" "}
              {company?.company_name
                ? company.company_name.toUpperCase()
                : "COMPANY NAME"}
            </strong>
            <div style={{ marginTop: 32 }}>_____________________</div>
            <div>Authorized Signature</div>
          </div>
        </div>

        {/* ══ ACTION BUTTONS ══ */}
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