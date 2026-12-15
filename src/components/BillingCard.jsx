import React from "react";

export default function BillingCard({ billing, setBilling }) {
  return (
    <div className="bg-[#0b1114] border border-slate-800 rounded-md p-4">
      <h3 className="font-semibold text-lg mb-2">Billing</h3>

      <div className="space-y-3">
        <div>
          <label className="text-sm text-slate-400">State</label>
          <input
            value={billing.state}
            onChange={(e) => setBilling({ ...billing, state: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="text-sm text-slate-400">Billing Type</label>
          <input
            value={billing.billing_type}
            onChange={(e) => setBilling({ ...billing, billing_type: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="text-sm text-slate-400">Billing Address</label>
          <input
            value={billing.billing_address}
            onChange={(e) => setBilling({ ...billing, billing_address: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="text-sm text-slate-400">Delivery Address</label>
          <input
            value={billing.delivery_address}
            onChange={(e) => setBilling({ ...billing, delivery_address: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
      </div>
    </div>
  );
}
