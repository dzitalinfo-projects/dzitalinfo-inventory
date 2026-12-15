import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useParams } from "react-router-dom";

export default function Purchase_invoice() {
  const { id } = useParams();

  const [store, setStore] = useState({});
  const [invoice, setInvoice] = useState({});
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/get_purchase_invoice.php?id=${id}`
      );

      if (res.data.status !== "success") {
        setError("Invoice not found");
        setLoading(false);
        return;
      }

      setStore(res.data.store || {});
      setInvoice(res.data.invoice || {});
      setItems(res.data.items || []);
      setCompany(res.data.company || {});
    } catch (err) {
      setError("Failed to load invoice");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-4">Loading invoice...</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;

  /* ================= CALCULATIONS ================= */
  const taxable = items.reduce(
    (sum, i) => sum + Number(i.total_amount || 0),
    0
  );

  const gst = Number(invoice.invoice_tax_amt || 0);
  const net = taxable + gst;

  return (
    <div className="p-4 bg-white text-black text-sm">
      {/* ================= HEADER ================= */}
      {/* ================= HEADER ================= */}
<table className="w-full border border-black">
  <tbody>
    <tr>
      <td colSpan="3" className="border-b text-center font-bold text-lg">
        {company.company_name || "Company Name"}
        <div className="text-xs font-normal">{company.address || "Company Address"}</div>
        <div className="font-bold mt-1">TAX INVOICE</div>
      </td>
      <td className="border-b text-right pr-2">
        GSTIN : {company.gstin || "GSTIN"}
      </td>
    </tr>

    <tr>
      <td colSpan="2" className="border p-1">
        <b>GSTIN :</b> {company.gstin || "GSTIN"}<br />
        <b>Invoice No :</b> {invoice.transaction_number || invoice.invoice_no}<br />
        <b>Invoice Date :</b> {invoice.invoice_date}
      </td>
      <td colSpan="2" className="border p-1">
        <b>Place of supply :</b> {invoice.place_of_supply}<br />
        <b>BillType :</b> {invoice.bill_type || 1}
      </td>
    </tr>

    <tr>
      <td colSpan="2" className="border p-1">
        <b>Billed To</b><br />
        {invoice.billing_adress}
      </td>
      <td colSpan="2" className="border p-1">
        <b>Shipped To</b><br />
        {company.address || "Company Address"}
      </td>
    </tr>
  </tbody>
</table>

      {/* ================= ITEMS ================= */}
<table className="w-full border border-black mt-2 text-center">
  <thead>
    <tr>
      <th className="border">SL</th>
      <th className="border">DESC; GOODS</th>
      <th className="border">HSN CODE</th>
      <th className="border">MRP</th>
      <th className="border">TAX %</th>
      <th className="border">CESS %</th>
      <th className="border">PURCHASE PRICE</th>
      <th className="border">QTY</th>
      <th className="border">FREE QTY</th>
      <th className="border">TOTAL</th>
    </tr>
  </thead>
  <tbody>
    {items.length === 0 && (
      <tr>
        <td colSpan="10" className="border text-center">
          No items found
        </td>
      </tr>
    )}

    {items.map((i, index) => (
      <tr key={index}>
        <td className="border">{index + 1}</td>
        <td className="border">{i.product_name}</td>
        <td className="border">{i.hsn_code}</td>
        <td className="border">{i.rate}</td>
        <td className="border">{i.tax_percent}</td>
        <td className="border">0</td>
        <td className="border">{i.purchase_rate}</td>
        <td className="border">{i.quantity}</td>
        <td className="border">{i.free_quantity}</td>
        <td className="border">{i.total_amount}</td>
      </tr>
    ))}

    <tr>
      <td colSpan="9" className="border text-right font-bold">
        TOTAL :
      </td>
      <td className="border font-bold">
        {taxable.toFixed(2)}
      </td>
    </tr>
  </tbody>
</table>

      {/* ================= SUMMARY ================= */}
      <table className="w-full border border-black mt-2">
        <tbody>
          <tr>
            <td className="border p-2">
              <b>AMOUNT CHARGEABLE (In words)</b><br />
              ONE THOUSAND EIGHTY RUPEES PAISE<br /><br />
              <b>BANK :</b><br />
              <b>IFSC :</b><br />
              <b>A/C :</b><br />
              Subject to jurisdiction only
            </td>

            <td className="border p-2 w-1/3">
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td>Taxable value</td>
                    <td className="text-right">{taxable.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>GST amount</td>
                    <td className="text-right">{gst.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>CESS</td>
                    <td className="text-right">0</td>
                  </tr>
                  <tr>
                    <td>Adjustment</td>
                    <td className="text-right">0</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-lg">Net Receivable</td>
                    <td className="font-bold text-lg text-right">
                      {net.toFixed(0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= FOOTER ================= */}
      <table className="w-full border border-black mt-2">
        <tbody>
          <tr>
            <td className="border p-2">
              <b>Declaration :</b><br />
              We declare this invoice shows the actual price of the goods,
              described and all the particulars are true and correct.
            </td>
            <td className="border p-2 text-right">
              <b>FOR {store.store_name?.toUpperCase()}</b><br /><br />
              Authorized Signature
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= ACTIONS ================= */}
      <div className="flex justify-center gap-4 mt-4 print:hidden">
        <button
          onClick={() => window.print()}
          className="bg-green-600 text-white px-6 py-2"
        >
          PRINT
        </button>
        <button
          onClick={() => window.history.back()}
          className="bg-green-600 text-white px-6 py-2"
        >
          BACK
        </button>
      </div>
    </div>
  );
}
