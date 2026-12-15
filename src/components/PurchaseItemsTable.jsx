import React, { useEffect, useState } from "react";
import axios from "axios";

export default function PurchaseItemsTable({ items, addItem, removeItem, updateItem, apiBase }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    async function load() {
      const res = await axios.get(`${apiBase}/get_products.php`);
      setProducts(res.data || []);
    }
    load();
  }, [apiBase]);

  return (
    <div className="bg-[#0b1114] border border-slate-800 rounded-md p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-lg">Purchase Items</h3>
        <button onClick={addItem} className="bg-blue-600 px-3 py-2 rounded text-white">+ Add Item</button>
      </div>

      <div className="space-y-3">
        {items.map((it) => (
          <div key={it.id} className="grid grid-cols-12 gap-3 items-center border-b border-slate-800 pb-3">
            <div className="col-span-3">
              <select
                value={it.product_id}
                onChange={(e) => updateItem(it.id, { product_id: e.target.value })}
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              >
                <option value="">-- choose product --</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div className="col-span-1">
              <input
                value={it.batch}
                onChange={(e) => updateItem(it.id, { batch: e.target.value })}
                placeholder="Batch"
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              />
            </div>

            <div className="col-span-2">
              <input
                type="date"
                value={it.expiry}
                onChange={(e) => updateItem(it.id, { expiry: e.target.value })}
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              />
            </div>

            <div className="col-span-1">
              <input
                type="number"
                value={it.qty}
                onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) })}
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              />
            </div>

            <div className="col-span-1">
              <input
                type="number"
                value={it.base_price}
                onChange={(e) => updateItem(it.id, { base_price: Number(e.target.value) })}
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              />
            </div>

            <div className="col-span-1">
              <input
                type="number"
                value={it.tax_percent}
                onChange={(e) => updateItem(it.id, { tax_percent: Number(e.target.value) })}
                className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
              />
            </div>

            <div className="col-span-1">
              <div className="bg-[#081018] border border-slate-700 rounded px-2 py-2 text-sm">
                {(Number(it.qty || 0) * Number(it.base_price || 0)).toFixed(2)}
              </div>
            </div>

            <div className="col-span-1 text-right">
              <button onClick={() => removeItem(it.id)} className="text-red-500">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
