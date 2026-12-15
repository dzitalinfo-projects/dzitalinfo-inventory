import React, { useEffect, useState } from "react";
import axios from "axios";

export default function InvoiceCard({ invoice, setInvoice, apiBase }) {
  const [suppliers, setSuppliers] = useState([]);

  useEffect(() => {
    async function load() {
      const res = await axios.get(`${apiBase}/get_suppliers.php`);
      setSuppliers(res.data || []);
    }
    load();
    // eslint-disable-next-line
  }, []);

  return (
    <div className="bg-[#0b1114] border border-slate-800 rounded-md p-4">
      <h3 className="font-semibold text-lg mb-2">Invoice</h3>

      <div className="space-y-3">
        <div>
          <label className="text-sm text-slate-400">Supplier</label>
          <select
            value={invoice.supplier_id}
            onChange={(e) => setInvoice({ ...invoice, supplier_id: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          >
            <option value="">-- select supplier --</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm text-slate-400">Invoice No</label>
          <input
            value={invoice.invoice_no}
            onChange={(e) => setInvoice({ ...invoice, invoice_no: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
            placeholder="Invoice number"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400">Bill Date</label>
          <input
            type="date"
            value={invoice.bill_date}
            onChange={(e) => setInvoice({ ...invoice, bill_date: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
      </div>
    </div>
  );
}
