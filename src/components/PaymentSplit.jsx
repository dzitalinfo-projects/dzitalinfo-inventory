import React from "react";
import { FiPlus, FiX } from "react-icons/fi";

const MODES = ["Cash", "Upi", "BANK", "gpay"];

export const blankPayRows = () => [{ mode: "Cash", amount: "" }];

export const buildPayments = (rows = []) =>
  rows
    .map((r) => ({ mode: r.mode, amount: parseFloat(r.amount) || 0 }))
    .filter((r) => r.amount > 0 && r.mode !== "Credit");

export const paymentLabel = (rows = []) => {
  const unique = [...new Set(buildPayments(rows).map((r) => r.mode))];
  return unique.length ? unique.join(" + ") : "Credit";
};

export default function PaymentSplit({ total = 0, rows, setRows, isLight, modes }) {
  const MODE_LIST = (modes?.length ? modes : MODES).filter((m) => m !== "Credit");
  const paid = rows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const balance = +(total - paid).toFixed(2);

  const update = (i, patch) =>
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const addRow = () =>
    setRows([
      ...rows,
      {
        mode: MODE_LIST.find((m) => m !== rows[rows.length - 1]?.mode) || MODE_LIST[0],
        amount: balance > 0 ? String(balance) : "",
      },
    ]);
  const removeRow = (i) => setRows(rows.filter((_, idx) => idx !== i));

  const box = isLight
    ? "bg-[#f0f2f8] border-[#dde2ef] text-[#111827]"
    : "bg-[#0d1320] border-[#1e2638] text-[#e8edf5]";

  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <select
            value={r.mode}
            onChange={(e) => update(i, { mode: e.target.value })}
            className={`rounded-lg border px-2 py-2 text-[13px] outline-none ${box}`}
          >
            {MODE_LIST.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            placeholder="Amount"
            value={r.amount}
            onChange={(e) => update(i, { amount: e.target.value })}
            className={`flex-1 rounded-lg border px-3 py-2 text-[13px] outline-none ${box}`}
          />
          <button
            type="button"
            title="Fill remaining"
            onClick={() =>
              update(i, {
                amount: String(+(parseFloat(r.amount || 0) + Math.max(balance, 0)).toFixed(2)),
              })
            }
            className="text-[11px] px-2 py-2 rounded-lg border border-orange-400 text-orange-600"
          >
            Rest
          </button>
          {rows.length > 1 && (
            <button type="button" onClick={() => removeRow(i)} className="opacity-60 hover:opacity-100">
              <FiX size={14} />
            </button>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={addRow}
        className="flex items-center gap-1 text-[12px] font-semibold text-orange-600"
      >
        <FiPlus size={12} /> Add another mode
      </button>

      <div className="flex justify-between text-[12px] pt-1">
        <span>Total: ₹{Number(total).toFixed(2)}</span>
        <span style={{ color: "#3b82f6" }}>Paid: ₹{paid.toFixed(2)}</span>
        <span style={{ color: balance > 0 ? "#ef4444" : "#10b981" }}>
          {balance < 0 ? "Excess" : "Balance"}: ₹{Math.abs(balance).toFixed(2)}
        </span>
      </div>
    </div>
  );
}