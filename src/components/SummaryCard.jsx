import React from "react";

export default function SummaryCard({ summary, setSummary }) {
  return (
    <div className="bg-[#0b1114] border border-slate-800 rounded-md p-4">
      <h3 className="font-semibold text-lg mb-4">Summary</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#081018] border border-slate-700 rounded p-4">
          <div className="text-sm text-slate-400">Subtotal</div>
          <div className="font-semibold text-xl">{Number(summary.subtotal || 0).toFixed(2)}</div>
        </div>

        <div className="bg-[#081018] border border-slate-700 rounded p-4">
          <div className="text-sm text-slate-400">Tax Amount</div>
          <div className="font-semibold text-xl">{Number(summary.tax || 0).toFixed(2)}</div>
        </div>

        <div className="bg-[#081018] border border-slate-700 rounded p-4">
          <div className="text-sm text-slate-400">Discount (%)</div>
          <input
            type="number"
            value={summary.discount || 0}
            onChange={(e) => setSummary({ ...summary, discount: Number(e.target.value) })}
            className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
          />
        </div>

        <div className="bg-[#081018] border border-slate-700 rounded p-4">
          <div className="text-sm text-slate-400">Additional Charges</div>
          <input
            type="number"
            value={summary.extra || 0}
            onChange={(e) => setSummary({ ...summary, extra: Number(e.target.value) })}
            className="w-full bg-[#0a0f14] border border-slate-700 rounded px-2 py-2"
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="text-sm text-slate-400">Total to Pay</div>
        <div className="font-bold text-2xl">{Number(summary.total || 0).toFixed(2)}</div>
      </div>
    </div>
  );
}
