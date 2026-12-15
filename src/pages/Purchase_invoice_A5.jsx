import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams, useLocation, useNavigate } from "react-router-dom";

export default function Purchase_invoice_A5() {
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
    show_discount_amount: true,
    show_tax: true,
    show_strips: true,
    show_strip_amt: true,
    show_tax_amount: true,
    show_taxable_amount: true,
  });

  const params = new URLSearchParams(location.search);
  const fromPage = params.get("from");

  const goBack = (replace = false) => {
    const target = fromPage === "my-purchases" ? "/my-purchases" : "/purchase";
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
      const [invoiceRes, companyRes] = await Promise.all([
        axios.get(
          `${API_BASE}/purchase.php?transaction_number=${encodeURIComponent(id)}`,
          { timeout: 10000 },
        ),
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
        const c = companies[0] || {};
        setCompany(c);
        setPurchaseSettings({
          show_place_of_supply: c.show_place_of_supply !== "0",
          show_uom: c.show_uom !== "0",
          show_hsn: c.show_hsn !== "0",
          show_batch: c.show_batch !== "0",
          show_imei: c.show_imei !== "0" && c.show_imei !== 0,
          show_expiry: c.show_expiry !== "0",
          show_mrp: c.show_mrp !== "0",
          show_manufacturer: c.show_manufacturer !== "0",
          show_discount: c.show_discount !== "0",
          show_discount_amount: c.show_discount_amount !== "0",
          show_tax: c.show_tax !== "0",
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

  const itemsTotal = items.reduce(
    (sum, i) => sum + parseFloat(i.subtotal || 0),
    0,
  );
  // Manual purchase (no items): use the Sub Total saved in the header
  const totalAmount =
    items.length === 0 ? Number(invoice.invoice_value || 0) : itemsTotal;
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

  /* ── TAX SUMMARY ── */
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
  const isCreditNote =
    invoice.payment_type === "Credit Note" ||
    invoice.master_data === "credit_note";

  /* ── DYNAMIC COLSPAN ── */
  const totalColspan =
    1 +
    1 +
    (purchaseSettings.show_hsn ? 1 : 0) +
    (purchaseSettings.show_batch ? 1 : 0) +
    (purchaseSettings.show_imei ? 1 : 0) +
    (purchaseSettings.show_expiry ? 1 : 0) +
    (purchaseSettings.show_manufacturer ? 1 : 0) +
    (purchaseSettings.show_mrp ? 1 : 0) +
    (purchaseSettings.show_strips ? 1 : 0) +
    (purchaseSettings.show_strip_amt ? 1 : 0) +
    1 +
    (purchaseSettings.show_discount ? 1 : 0) +
    (purchaseSettings.show_discount_amount ? 1 : 0) +
    1 +
    (!hideGST && purchaseSettings.show_tax ? 1 : 0) +
    (purchaseSettings.show_tax_amount ? 1 : 0) +
    1 +
    (purchaseSettings.show_taxable_amount ? 1 : 0);

  /* ── SUB-COMPONENT ── */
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
        <span style={{ color: "#aaa", padding: "0 1px" }}>|</span>
        <span style={{ flex: 1, textAlign: "center" }}>{showB}</span>
      </div>
    );
  };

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
          <title>${isCreditNote ? "Credit Note" : "Purchase Invoice"} - ${invoice.invoice_no || ""}</title>
          <style>
            @page { size: A5 portrait; margin: 4mm; }
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: Arial, sans-serif; font-size: 8.5px; color: #000; background: #fff;
                   -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .invoice-root { width: 100%; max-width: 137mm; margin: 0 auto; }
            .no-print { display: none !important; }
            .flex { display: flex; } .flex-1 { flex: 1; }
            .grid { display: grid; } .grid-cols-2 { grid-template-columns: 1fr 1fr; }
            .text-center { text-align: center; } .text-right { text-align: right; } .text-left { text-align: left; }
            .uppercase { text-transform: uppercase; }
            .font-bold { font-weight: bold; } .font-medium { font-weight: 500; } .font-semibold { font-weight: 600; }
            .text-xs  { font-size: 8px;  } .text-sm  { font-size: 9px;  }
            .text-base{ font-size: 10px; } .text-lg  { font-size: 12px; }
            .border-2 { border: 2px solid #000; } .border { border: 1px solid #000; }
            .border-black { border-color: #000; } .border-b { border-bottom: 1px solid #000; }
            .border-r { border-right: 1px solid #000; } .border-t-0 { border-top: 0 !important; }
            .p-1 { padding: 1px 2px; } .p-2 { padding: 2px 4px; } .p-3 { padding: 3px 5px; }
            .py-3 { padding-top: 3px; padding-bottom: 3px; }
            .mt-1 { margin-top: 1px; } .mt-2 { margin-top: 2px; }
            .mb-1 { margin-bottom: 1px; } .mb-2 { margin-bottom: 2px; }
            .bg-gray-50  { background-color: #f9fafb; } .bg-gray-100 { background-color: #f3f4f6; }
            .bg-white    { background-color: #fff;    }
            .text-gray-500 { color: #6b7280; } .text-gray-600 { color: #4b5563; } .text-gray-700 { color: #374151; }
            .w-full { width: 100%; } .tracking-wide { letter-spacing: 0.02em; } .tracking-widest { letter-spacing: 0.08em; }
            table { border-collapse: collapse; width: 100%; }
            .invoice-table { table-layout: fixed; }
            .invoice-table th, .invoice-table td { word-break: break-word; overflow: hidden; }
            .col-sno    { width: 11px  } .col-prod   { width: 62px  }
            .col-hsn    { width: 22px  } .col-batch  { width: 24px  }
            .col-imei   { width: 55px  } .col-expiry { width: 26px  }
            .col-mfr    { width: 40px  } .col-mrp    { width: 24px  }
            .col-strips { width: 20px  } .col-strip-amt { width: 22px }
            .col-rate   { width: 26px  } .col-disc   { width: 18px  }
            .col-discamt{ width: 24px  } .col-unit   { width: 28px  }
            .col-tax    { width: 16px  } .col-tax-amt { width: 22px }
            .col-buy    { width: 28px  } .col-taxable { width: 28px }
            .col-cp     { width: 34px  } .col-fcp    { width: 34px  }
            .col-sub    { width: 36px  }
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

  /* ══════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════ */
  return (
    <div className={isPublicView ? "" : "bg-gray-100 min-h-screen p-4"}>
      <div
        className="invoice-root bg-white text-black"
        style={{ maxWidth: 560, margin: "0 auto", fontSize: "9px" }}
      >
        {/* ══ HEADER — Supplier Details (from invoice object) ══ */}
        <div className="border-2 border-black">
          <div className="py-3 border-b border-black text-center">
            {/* Supplier name from invoice.customer_name */}
            <div
              className="font-bold uppercase tracking-wide"
              style={{ fontSize: "13px" }}
            >
              {invoice.customer_name || "SUPPLIER NAME"}
            </div>
            <div className="mt-1" style={{ fontSize: "9px" }}>
              {invoice.billing_adress || ""}
              {invoice.place_of_supply
                ? (invoice.billing_adress ? ", " : "") + invoice.place_of_supply
                : ""}
            </div>
            {!hideGST && invoice.gstin_number && (
              <div className="mt-1" style={{ fontSize: "9px" }}>
                <strong>GSTIN:</strong> {invoice.gstin_number}
                {invoice.customer_mobile && (
                  <>
                    {" "}
                    | <strong>Mobile:</strong> {invoice.customer_mobile}
                  </>
                )}
              </div>
            )}
            {!hideGST && !invoice.gstin_number && invoice.customer_mobile && (
              <div className="mt-1" style={{ fontSize: "9px" }}>
                <strong>Mobile:</strong> {invoice.customer_mobile}
              </div>
            )}
            <div
              className="font-bold mt-1 tracking-widest uppercase"
              style={{ fontSize: "10px" }}
            >
              {isCreditNote ? "CREDIT NOTE" : "PURCHASE INVOICE"}
            </div>
          </div>

          {/* Invoice Meta Row */}
          <div
            className="grid grid-cols-2 border-b border-black"
            style={{ fontSize: "9px" }}
          >
            <div className="p-2 border-r border-black">
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  <tr>
                    <td style={{ paddingBottom: 1, width: "45%" }}>
                      <strong>Invoice No</strong>
                    </td>
                    <td style={{ paddingBottom: 1 }}>
                      : {invoice.invoice_no || "-"}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ paddingBottom: 1 }}>
                      <strong>Invoice Date</strong>
                    </td>
                    <td style={{ paddingBottom: 1 }}>
                      : {formatDate(invoice.invoice_date)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ paddingBottom: 1 }}>
                      <strong>Txn No</strong>
                    </td>
                    <td style={{ paddingBottom: 1 }}>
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
                  {purchaseSettings.show_place_of_supply && (
                    <tr>
                      <td style={{ paddingBottom: 1, width: "45%" }}>
                        <strong>Place of Supply</strong>
                      </td>
                      <td style={{ paddingBottom: 1 }}>
                        : {invoice.place_of_supply || "-"}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ paddingBottom: 1 }}>
                      <strong>Bill Type</strong>
                    </td>
                    <td style={{ paddingBottom: 1 }}>
                      : {isCreditNote ? "Credit Note" : "Purchase"}
                    </td>
                  </tr>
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

          {/* ── Billed To & Shipped To — Our Company (from company object) ── */}
          <div className="grid grid-cols-2" style={{ fontSize: "9px" }}>
            {/* LEFT — Billed To (Our Company) */}
            <div className="p-2 border-r border-black">
              <div
                className="font-bold mb-1 uppercase text-gray-500"
                style={{ fontSize: "8px", letterSpacing: "0.06em" }}
              >
                Billed To
              </div>
              <div className="font-semibold">{company.company_name || "-"}</div>
              {company.adress && (
                <div className="text-gray-600">
                  {[company.adress, company.city, company.state]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              )}
              {!hideGST && company.gstin_number && (
                <div>
                  <strong>GSTIN:</strong> {company.gstin_number}
                </div>
              )}
              {company.proprietor_mobile && (
                <div>
                  <strong>Mobile:</strong> {company.proprietor_mobile}
                </div>
              )}
              {company.drug_license && (
                <div>
                  <strong>Drug Lic:</strong> {company.drug_license}
                </div>
              )}
            </div>

            {/* RIGHT — Shipped To (Our Company) */}
            <div className="p-2">
              <div
                className="font-bold mb-1 uppercase text-gray-500"
                style={{ fontSize: "8px", letterSpacing: "0.06em" }}
              >
                Shipped To
              </div>
              <div className="font-semibold">{company.company_name || "-"}</div>
              {company.adress && (
                <div className="text-gray-600">
                  {[company.adress, company.city, company.state]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              )}
              {!hideGST && company.gstin_number && (
                <div>
                  <strong>GSTIN:</strong> {company.gstin_number}
                </div>
              )}
              {company.proprietor_mobile && (
                <div>
                  <strong>Mobile:</strong> {company.proprietor_mobile}
                </div>
              )}
              {company.drug_license && (
                <div>
                  <strong>Drug Lic:</strong> {company.drug_license}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ══ ITEMS TABLE ══ */}
        <div className="overflow-x-auto">
          <table
            className="invoice-table w-full border-2 border-black border-t-0"
            style={{ minWidth: "100%", fontSize: "8.5px" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="col-sno border border-black p-1 text-center">
                  #
                </th>
                <th className="col-prod border border-black p-1 text-left">
                  Product{purchaseSettings.show_uom ? " (UOM)" : ""}
                </th>
                {purchaseSettings.show_hsn && (
                  <th className="col-hsn border border-black p-1 text-center">
                    HSN
                  </th>
                )}
                {purchaseSettings.show_batch && (
                  <th className="col-batch border border-black p-1 text-center">
                    Batch
                  </th>
                )}
                {purchaseSettings.show_imei && (
                  <th className="col-imei border border-black p-1 text-center">
                    IMEI
                  </th>
                )}
                {purchaseSettings.show_expiry && (
                  <th className="col-expiry border border-black p-1 text-center">
                    Exp
                  </th>
                )}
                {purchaseSettings.show_manufacturer && (
                  <th className="col-mfr border border-black p-1 text-left">
                    Mfr
                  </th>
                )}
                {purchaseSettings.show_mrp && (
                  <th className="col-mrp border border-black p-1 text-right">
                    MRP
                  </th>
                )}
                {/* ── Strips ── */}
                {purchaseSettings.show_strips && (
                  <th className="col-strips border border-black p-1 text-right">
                    Strips
                  </th>
                )}
                {/* ── Strip Amount ── */}
                {purchaseSettings.show_strip_amt && (
                  <th className="col-strip-amt border border-black p-1 text-right">
                    Str Amt
                  </th>
                )}
                <th className="col-rate border border-black p-1 text-right">
                  Rate
                </th>
                {purchaseSettings.show_discount && (
                  <th className="col-disc border border-black p-1 text-right">
                    D%
                  </th>
                )}
                {purchaseSettings.show_discount_amount && (
                  <th className="col-discamt border border-black p-1 text-right">
                    D₹
                  </th>
                )}
                <th className="col-unit border border-black p-1 text-right">
                  Unit
                </th>
                {!hideGST && purchaseSettings.show_tax && (
                  <th className="col-tax border border-black p-1 text-right">
                    T%
                  </th>
                )}
                {/* ── Tax Amount ── */}
                {purchaseSettings.show_tax_amount && (
                  <th className="col-tax-amt border border-black p-1 text-right">
                    T₹
                  </th>
                )}
                <th className="col-buy border border-black p-1 text-right">
                  Buy
                </th>
                <th className="col-cp border border-black p-1 text-center">
                  <div>C/P</div>
                  <div
                    style={{
                      fontSize: "7px",
                      fontWeight: "normal",
                      color: "#555",
                    }}
                  >
                    Cs|Pcs
                  </div>
                </th>
                <th className="col-fcp border border-black p-1 text-center">
                  <div>FC/FP</div>
                  <div
                    style={{
                      fontSize: "7px",
                      fontWeight: "normal",
                      color: "#555",
                    }}
                  >
                    Cs|Pcs
                  </div>
                </th>
                {/* ── Taxable Amount ── */}
                {purchaseSettings.show_taxable_amount && (
                  <th className="col-taxable border border-black p-1 text-right">
                    Taxable
                  </th>
                )}
                <th className="col-sub border border-black p-1 text-right">
                  Sub
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColspan + 3}
                    className="border border-black p-2 text-center text-gray-500"
                  >
                    Lump-sum purchase (no item details)
                  </td>
                </tr>
              ) : (
                items.map((item, index) => {
                  const rate = parseFloat(item.unit_price || 0);
                  const itemDiscPer = parseFloat(
                    item.invoice_disc_per || item.scheme_per || 0,
                  );
                  const itemDiscAmt = parseFloat(
                    item.invoice_disc_amt ||
                      item.scheme_amt ||
                      (rate * itemDiscPer) / 100 ||
                      0,
                  );
                  const unitPrice = rate * (1 - itemDiscPer / 100);
                  const taxPer = parseFloat(item.tax || 0);
                  const cases = parseFloat(item.cases || 0);
                  const pieces = parseFloat(item.pieces || 0);
                  const freeCases = parseFloat(item.free_cases || 0);
                  const freePieces = parseFloat(item.free_pieces || 0);
                  const mrp = parseFloat(item.mrp || 0);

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
                        {purchaseSettings.show_uom && item.uom && (
                          <div style={{ fontSize: "7px", color: "#666" }}>
                            {item.uom}
                          </div>
                        )}
                      </td>
                      {purchaseSettings.show_hsn && (
                        <td className="col-hsn border border-black p-1 text-center">
                          {item.hsn_code || "-"}
                        </td>
                      )}
                      {purchaseSettings.show_batch && (
                        <td className="col-batch border border-black p-1 text-center">
                          {item.batch_number || "-"}
                        </td>
                      )}
                      {purchaseSettings.show_imei && (
                        <td
                          className="col-imei border border-black p-1 text-center"
                          style={{ fontSize: "7px" }}
                        >
                          {item.imei || "-"}
                        </td>
                      )}
                      {purchaseSettings.show_expiry && (
                        <td className="col-expiry border border-black p-1 text-center">
                          {formatDate(item.exp_date)}
                        </td>
                      )}
                      {purchaseSettings.show_manufacturer && (
                        <td className="col-mfr border border-black p-1 text-left text-gray-600">
                          {item.manufacturer || "-"}
                        </td>
                      )}
                      {purchaseSettings.show_mrp && (
                        <td className="col-mrp border border-black p-1 text-right">
                          {mrp > 0 ? mrp.toFixed(2) : "-"}
                        </td>
                      )}
                      {/* ── Strips ── */}
                      {purchaseSettings.show_strips && (
                        <td className="col-strips border border-black p-1 text-right">
                          {parseFloat(item.strips || 0) > 0
                            ? parseFloat(item.strips).toFixed(0)
                            : "-"}
                        </td>
                      )}
                      {/* ── Strip Amount ── */}
                      {purchaseSettings.show_strip_amt && (
                        <td className="col-strip-amt border border-black p-1 text-right">
                          {parseFloat(item.strip_amt || 0) > 0
                            ? parseFloat(item.strip_amt).toFixed(2)
                            : "-"}
                        </td>
                      )}
                      <td className="col-rate border border-black p-1 text-right">
                        {rate.toFixed(2)}
                      </td>
                      {purchaseSettings.show_discount && (
                        <td className="col-disc border border-black p-1 text-right">
                          {itemDiscPer > 0 ? smartNum(itemDiscPer) + "%" : "-"}
                        </td>
                      )}
                      {purchaseSettings.show_discount_amount && (
                        <td className="col-discamt border border-black p-1 text-right">
                          {itemDiscAmt > 0 ? itemDiscAmt.toFixed(2) : "-"}
                        </td>
                      )}
                      <td className="col-unit border border-black p-1 text-right">
                        {unitPrice.toFixed(2)}
                      </td>
                      {!hideGST && purchaseSettings.show_tax && (
                        <td className="col-tax border border-black p-1 text-right">
                          {taxPer > 0 ? smartNum(taxPer) + "%" : "-"}
                        </td>
                      )}
                      {/* ── Tax Amount ── */}
                      {purchaseSettings.show_tax_amount && (
                        <td className="col-tax-amt border border-black p-1 text-right">
                          {parseFloat(item.tax_value || 0) > 0
                            ? parseFloat(item.tax_value).toFixed(2)
                            : "-"}
                        </td>
                      )}
                      <td className="col-buy border border-black p-1 text-right font-semibold">
                        {parseFloat(item.purchase_price || 0).toFixed(2)}
                      </td>
                      <td className="col-cp border border-black p-1">
                        <CpCell a={cases} b={pieces} hideZero={false} />
                      </td>
                      <td className="col-fcp border border-black p-1">
                        <CpCell a={freeCases} b={freePieces} hideZero={true} />
                      </td>
                      {/* ── Taxable Amount ── */}
                      {purchaseSettings.show_taxable_amount && (
                        <td className="col-taxable border border-black p-1 text-right">
                          {parseFloat(item.taxable_value || 0) > 0
                            ? parseFloat(item.taxable_value).toFixed(2)
                            : "-"}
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
                  colSpan={totalColspan}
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

        {/* ══ AMOUNT & SUMMARY ══ */}
        <div
          className="border-2 border-black border-t-0"
          style={{ fontSize: "9px" }}
        >
          <div className="flex">
            {/* LEFT — Amount in words + bank */}
            <div
              className="flex-1 border-r border-black p-2"
              style={{ minWidth: 0 }}
            >
              <div
                className="font-bold mb-1 uppercase"
                style={{
                  fontSize: "8px",
                  letterSpacing: "0.05em",
                  color: "#555",
                }}
              >
                Amount In Words
              </div>
              <div
                className="font-bold uppercase mb-2"
                style={{ fontSize: "9px" }}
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
            </div>

            {/* MIDDLE — Tax Summary */}
            {!hideGST && (
              <div
                className="border-r border-black p-2"
                style={{ width: 170, minWidth: 140 }}
              >
                <div
                  className="font-bold mb-1 text-center uppercase"
                  style={{
                    fontSize: "8px",
                    letterSpacing: "0.05em",
                    color: "#555",
                  }}
                >
                  Tax Summary
                </div>
                {taxSummaryRows.length > 0 ? (
                  <table
                    className="w-full border-collapse"
                    style={{ fontSize: "8.5px" }}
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
                  <div className="text-gray-500 text-center mt-2">
                    No tax data
                  </div>
                )}
              </div>
            )}

            {/* RIGHT — Payment Summary */}
            <div className="p-2" style={{ width: 140, minWidth: 120 }}>
              <div
                className="font-bold mb-1 uppercase"
                style={{
                  fontSize: "8px",
                  letterSpacing: "0.05em",
                  color: "#555",
                }}
              >
                Payment Summary
              </div>
              <table
                className="w-full border-collapse"
                style={{ fontSize: "8.5px" }}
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
                          Taxable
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
                          Cess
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
                        Disc
                        {discountPercent > 0
                          ? ` (${discountPercent.toFixed(1)}%)`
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
                        fontSize: "9px",
                      }}
                    >
                      Net Receivable
                    </td>
                    <td
                      className="border border-black p-1 text-right font-bold"
                      style={{
                        background: "#1f2937",
                        color: "#fff",
                        fontSize: "11px",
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
          style={{ fontSize: "9px" }}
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
          <div className="p-3 text-right" style={{ width: 140 }}>
            <strong>
              FOR{" "}
              {company?.company_name
                ? company.company_name.toUpperCase()
                : "COMPANY NAME"}
            </strong>
            <div style={{ marginTop: 24 }}>___________________</div>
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
