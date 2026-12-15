import React from "react";

export default function AccountCard({ account, setAccount }) {
  return (
    <div className="bg-[#0b1114] border border-slate-800 rounded-md p-4">
      <h3 className="font-semibold text-lg mb-2">Account</h3>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-slate-400">Account Name</label>
          <input
            value={account.account_name}
            onChange={(e) => setAccount({ ...account, account_name: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400">Mobile</label>
          <input
            value={account.mobile}
            onChange={(e) => setAccount({ ...account, mobile: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400">GSTIN</label>
          <input
            value={account.gstin}
            onChange={(e) => setAccount({ ...account, gstin: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400">Address</label>
          <input
            value={account.address}
            onChange={(e) => setAccount({ ...account, address: e.target.value })}
            className="w-full mt-1 bg-[#0a0f14] border border-slate-700 rounded px-3 py-2"
          />
        </div>
      </div>
    </div>
  );
}
