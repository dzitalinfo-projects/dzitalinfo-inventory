import React, { useState } from "react";

export default function Bank() {
  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState("");
  const [opBal, setOpBal] = useState("");

  const [search, setSearch] = useState("");
  const [tableData, setTableData] = useState([]);

  // -----------------------------
  // SUBMIT HANDLER
  // -----------------------------
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!bankName || !status || opBal === "") {
      alert("Please fill all fields");
      return;
    }

    const newRow = { bankName, status, opBal };
    setTableData([...tableData, newRow]);

    setBankName("");
    setStatus("");
    setOpBal("");
  };

  // -----------------------------
  // FILTER SEARCH
  // -----------------------------
  const filteredData = tableData.filter(
    (row) =>
      row.bankName.toLowerCase().includes(search.toLowerCase()) ||
      row.status.toLowerCase().includes(search.toLowerCase()) ||
      String(row.opBal).includes(search)
  );

  return (
    <div className="space-y-6 p-6">

      {/* ===================== FORM CARD ===================== */}
      <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-xl max-w-5xl mx-auto">

        <div className="text-slate-300 font-semibold text-xl mb-5">
          Bank
        </div>

        {/* FORM GRID */}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >

          {/* Bank Name */}
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Bank Name</label>
            <input
              type="text"
              placeholder="Bank name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white outline-none"
            />
          </div>

          {/* Status */}
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white outline-none"
            >
              <option value="">--Status--</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* OP Bal */}
          <div className="flex flex-col">
            <label className="text-slate-400 mb-1">OP Bal</label>
            <input
              type="number"
              placeholder="Opening Balance"
              value={opBal}
              onChange={(e) => setOpBal(e.target.value)}
              className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white outline-none"
            />
          </div>

          {/* Submit Button */}
          <div className="flex items-end">
            <button className="bg-blue-600 hover:bg-blue-700 text-white w-full py-2 rounded font-semibold">
              Submit
            </button>
          </div>

        </form>

        {/* ===================== SEARCH BAR ===================== */}
        <div className="mt-6 flex justify-end">
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white w-64"
          />
        </div>

        {/* ===================== TABLE ===================== */}
        <div className="mt-6 border border-slate-800 rounded-lg overflow-hidden">
          <table className="w-full text-left">

            <thead>
              <tr className="bg-slate-800 text-slate-300 text-sm">
                <th className="px-4 py-3">Bank Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Closing Bal</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan="3" className="text-center text-slate-500 py-4">
                    No data available
                  </td>
                </tr>
              ) : (
                filteredData.map((row, index) => (
                  <tr
                    key={index}
                    className="border-t border-slate-700 text-slate-200"
                  >
                    <td className="px-4 py-3">{row.bankName}</td>
                    <td className="px-4 py-3">{row.status}</td>
                    <td className="px-4 py-3">{row.opBal}</td>
                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

      </div>
    </div>
  );
}