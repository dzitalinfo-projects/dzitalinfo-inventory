import React, { useState } from "react";

export default function Brands() {
  const [brandName, setBrandName] = useState("");
  const [status, setStatus] = useState("");
  const [tableData, setTableData] = useState([]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!brandName || !status) {
      alert("Please fill all fields");
      return;
    }

    const newRow = { name: brandName, status: status };
    setTableData([...tableData, newRow]);

    setBrandName("");
    setStatus("");
  };

  return (
    <div className="space-y-6">

      {/* FORM CARD (Dark like purchase.jsx) */}
      <div className="p-5 border border-slate-800 rounded-xl bg-[#0b1116]">

        <div className="text-slate-300 font-semibold mb-4 text-lg">
          Add Brand
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {/* BRAND NAME */}
          <div className="flex flex-col">
            <label className="text-gray-300 mb-1">Brand Name</label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Enter brand name"
              className="bg-[#0a0f14] text-white px-3 py-2 rounded border border-slate-700 focus:border-blue-500 outline-none"
            />
          </div>

          {/* STATUS */}
          <div className="flex flex-col">
            <label className="text-gray-300 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-[#0a0f14] text-white px-3 py-2 rounded border border-slate-700 focus:border-blue-500 outline-none"
            >
              <option value="">Select Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="flex items-end">
            <button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg"
            >
              Submit
            </button>
          </div>
        </form>
      </div>

      {/* TABLE SECTION */}
      <div className="p-5 border border-slate-800 rounded-xl bg-[#0b1116]">
        <div className="text-slate-300 font-semibold mb-4 text-lg">
          Brand List
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800 text-slate-200 border-b border-slate-700">
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>

            <tbody>
              {tableData.length === 0 ? (
                <tr>
                  <td
                    colSpan="2"
                    className="text-center text-gray-400 py-4"
                  >
                    No data available
                  </td>
                </tr>
              ) : (
                tableData.map((row, index) => (
                  <tr
                    key={index}
                    className="border-b border-slate-700 text-slate-200"
                  >
                    <td className="px-4 py-2">{row.name}</td>
                    <td className="px-4 py-2">{row.status}</td>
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