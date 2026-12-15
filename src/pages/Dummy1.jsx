import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";
// ...existing code...

export default function Dashboard() {
  const [stockPosition, setStockPosition] = useState([]);

const loadDashboard = async () => {
  try {
    const res = await axios.get(`${API_BASE}/dashboard.php`);
    setStockPosition(res.data.stockPosition || []);
  } catch (error) {
    console.error("Dashboard load error:", error);
    setStockPosition([]);
  }
};

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-6 text-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-slate-400 mt-2">
          Stock Position Value
        </p>
      </div>

      {/* STOCK POSITION TABLE */}
      <div className="mt-8">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-700">
            <h2 className="text-2xl font-bold text-center">
              Stock Position Value of Vetmaa Animal Health
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <th className="px-6 py-3 text-left font-bold text-slate-300">
                    SUPPLIER
                  </th>
                  <th className="px-6 py-3 text-left font-bold text-slate-300">
                    STOCK VALUE (EXCLUDING TAX)
                  </th>
                  <th className="px-6 py-3 text-left font-bold text-slate-300">
                    STOCK VALUE (INCLUDING TAX)
                  </th>
                </tr>
              </thead>

              <tbody>
                {stockPosition.length === 0 ? (
                  <tr>
                    <td
                      colSpan="3"
                      className="px-6 py-6 text-center text-slate-400"
                    >
                      No data available
                    </td>
                  </tr>
                ) : (
                  stockPosition.map((row, idx) => (
                    <tr
                      key={idx}
                      className={
                        row.isTotal
                          ? "bg-[#0a0f14] font-bold"
                          : idx % 2 === 0
                          ? "bg-[#1a2332]"
                          : "bg-[#0f1419]"
                      }
                    >
                      <td
                        className={`px-6 py-3 font-bold ${
                          row.isTotal ? "text-white" : "text-blue-300"
                        }`}
                      >
                        {row.supplier}
                      </td>
                      <td
                        className={`px-6 py-3 ${
                          row.isTotal ? "text-red-500" : "text-green-300"
                        }`}
                      >
                        {Number(row.valueEx).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td
                        className={`px-6 py-3 ${
                          row.isTotal ? "text-red-500" : "text-green-300"
                        }`}
                      >
                        {Number(row.valueInc).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
