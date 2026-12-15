import React, { useState } from "react";
import {
  FaMoneyBillWave,
  FaPercent,
  FaChartPie,
  FaCalendarAlt,
  FaFileInvoice,
  FaCheckCircle,
  FaFilter,
} from "react-icons/fa";

export default function GST() {
  const [selectedPeriod, setSelectedPeriod] = useState("2024-12");
  const [gstType, setGstType] = useState("intrastate");

  // GST Summary Data
  const gstSummary = {
    totalTaxableValue: 437500,
    totalGst: 78750,
    cgst: 39375,
    sgst: 39375,
    igst: 0,
  };

  // Transaction-wise GST breakdown
  const transactionDetails = [
    { id: 1, invoice: "INV-001", date: "2024-12-01", product: "Aspirin 500mg", taxable: 22500, cgst: 2025, sgst: 2025, igst: 0, total: 26550 },
    { id: 2, invoice: "INV-002", date: "2024-12-02", product: "Amoxicillin 250mg", taxable: 28800, cgst: 2592, sgst: 2592, igst: 0, total: 33984 },
    { id: 3, invoice: "INV-003", date: "2024-12-03", product: "Ibuprofen 400mg", taxable: 16800, cgst: 1512, sgst: 1512, igst: 0, total: 19824 },
    { id: 4, invoice: "INV-004", date: "2024-12-05", product: "Vitamin C 1000mg", taxable: 31200, cgst: 2808, sgst: 2808, igst: 0, total: 36816 },
    { id: 5, invoice: "INV-005", date: "2024-12-07", product: "Metformin 500mg", taxable: 18000, cgst: 1620, sgst: 1620, igst: 0, total: 20160 },
  ];

  // GST Liability Summary
  const liability = [
    { type: "CGST Payable", amount: 39375, status: "Pending" },
    { type: "SGST Payable", amount: 39375, status: "Pending" },
    { type: "IGST Payable", amount: 0, status: "N/A" },
    { type: "Input Tax Credit (ITC)", amount: 18900, status: "Available" },
    { type: "Net GST Due", amount: 59850, status: "Due" },
  ];

  // Monthly GST Trend
  const monthlyTrend = [
    { month: "Oct", taxable: 375000, gst: 67500, filed: true },
    { month: "Nov", taxable: 412500, gst: 74250, filed: true },
    { month: "Dec", taxable: 437500, gst: 78750, filed: false },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-6 text-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-yellow-400 bg-clip-text text-transparent">
          GST Management
        </h1>
        <p className="text-slate-400 mt-2">Monitor and manage GST compliance seamlessly</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center gap-3">
          <FaCalendarAlt className="text-orange-400" />
          <input
            type="month"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white outline-none"
          />
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center gap-3">
          <FaFilter className="text-orange-400" />
          <select
            value={gstType}
            onChange={(e) => setGstType(e.target.value)}
            className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white outline-none"
          >
            <option value="intrastate">Intra-state (9+9%)</option>
            <option value="interstate">Inter-state (18%)</option>
            <option value="all">All Transactions</option>
          </select>
        </div>
      </div>

      {/* GST Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-orange-500/50 transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm">Taxable Value</span>
            <div className="bg-orange-500/20 p-3 rounded-lg">
              <FaMoneyBillWave className="text-orange-400 text-lg" />
            </div>
          </div>
          <p className="text-2xl font-bold">₹{gstSummary.totalTaxableValue.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-2">Total transaction value</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-blue-500/50 transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm">Total GST</span>
            <div className="bg-blue-500/20 p-3 rounded-lg">
              <FaPercent className="text-blue-400 text-lg" />
            </div>
          </div>
          <p className="text-2xl font-bold">₹{gstSummary.totalGst.toLocaleString()}</p>
          <p className="text-xs text-blue-400 mt-2">18% of taxable value</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-purple-500/50 transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm">CGST (9%)</span>
            <div className="bg-purple-500/20 p-3 rounded-lg">
              <FaMoneyBillWave className="text-purple-400 text-lg" />
            </div>
          </div>
          <p className="text-2xl font-bold">₹{gstSummary.cgst.toLocaleString()}</p>
          <p className="text-xs text-purple-400 mt-2">Central Tax</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-green-500/50 transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm">SGST (9%)</span>
            <div className="bg-green-500/20 p-3 rounded-lg">
              <FaMoneyBillWave className="text-green-400 text-lg" />
            </div>
          </div>
          <p className="text-2xl font-bold">₹{gstSummary.sgst.toLocaleString()}</p>
          <p className="text-xs text-green-400 mt-2">State Tax</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-red-500/50 transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-sm">IGST (0%)</span>
            <div className="bg-red-500/20 p-3 rounded-lg">
              <FaMoneyBillWave className="text-red-400 text-lg" />
            </div>
          </div>
          <p className="text-2xl font-bold">₹{gstSummary.igst.toLocaleString()}</p>
          <p className="text-xs text-red-400 mt-2">Interstate Tax</p>
        </div>
      </div>

      {/* GST Liability Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Liability Details */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <div className="bg-gradient-to-r from-red-900/30 to-transparent p-6 border-b border-slate-700">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <FaChartPie className="text-red-400" /> GST Liability Summary
            </h3>
          </div>
          <div className="divide-y divide-slate-700">
            {liability.map((item, idx) => (
              <div key={idx} className="p-5 hover:bg-slate-700/30 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-200">{item.type}</span>
                  <div className="text-right">
                    <p className="text-lg font-bold text-orange-400">₹{item.amount.toLocaleString()}</p>
                    <p className={`text-xs mt-1 ${
                      item.status === "Pending" ? "text-yellow-400" :
                      item.status === "Due" ? "text-red-400" :
                      item.status === "Available" ? "text-green-400" : "text-slate-400"
                    }`}>
                      {item.status}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly GST Trend */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-900/30 to-transparent p-6 border-b border-slate-700">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <FaChartPie className="text-green-400" /> Monthly GST Trend
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-700/50 border-b border-slate-700">
                  <th className="px-6 py-4 text-left font-medium text-slate-300">Month</th>
                  <th className="px-6 py-4 text-right font-medium text-slate-300">Taxable</th>
                  <th className="px-6 py-4 text-right font-medium text-slate-300">GST Amount</th>
                  <th className="px-6 py-4 text-center font-medium text-slate-300">Filed</th>
                </tr>
              </thead>
              <tbody>
                {monthlyTrend.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-700 hover:bg-slate-700/30">
                    <td className="px-6 py-4">{item.month}</td>
                    <td className="px-6 py-4 text-right">₹{item.taxable.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold text-orange-400">₹{item.gst.toLocaleString()}</td>
                    <td className="px-6 py-4 text-center">
                      {item.filed ? (
                        <span className="flex items-center justify-center gap-1 text-green-400">
                          <FaCheckCircle size={16} /> Yes
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-xs">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Transaction-wise GST Details */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-900/30 to-transparent p-6 border-b border-slate-700">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <FaFileInvoice className="text-blue-400" /> Transaction-wise GST Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-700/50 border-b border-slate-700">
                <th className="px-6 py-3 text-left font-medium text-slate-300">Invoice</th>
                <th className="px-6 py-3 text-left font-medium text-slate-300">Date</th>
                <th className="px-6 py-3 text-left font-medium text-slate-300">Product</th>
                <th className="px-6 py-3 text-right font-medium text-slate-300">Taxable Value</th>
                <th className="px-6 py-3 text-right font-medium text-slate-300">CGST</th>
                <th className="px-6 py-3 text-right font-medium text-slate-300">SGST</th>
                <th className="px-6 py-3 text-right font-medium text-slate-300">Total</th>
              </tr>
            </thead>
            <tbody>
              {transactionDetails.map((item) => (
                <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-700/30">
                  <td className="px-6 py-3">
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded">{item.invoice}</span>
                  </td>
                  <td className="px-6 py-3 text-slate-400">{item.date}</td>
                  <td className="px-6 py-3">{item.product}</td>
                  <td className="px-6 py-3 text-right font-medium">₹{item.taxable.toLocaleString()}</td>
                  <td className="px-6 py-3 text-right text-purple-400">₹{item.cgst.toLocaleString()}</td>
                  <td className="px-6 py-3 text-right text-green-400">₹{item.sgst.toLocaleString()}</td>
                  <td className="px-6 py-3 text-right font-bold">₹{item.total.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
