  import React, { useState } from "react";
  import {
    FaFileDownload,
    FaFilter,
    FaCalendarAlt,
    FaChartBar,
    FaChartLine,
    FaMoneyBillWave,
    FaBox,
    FaUsers,
  } from "react-icons/fa";

  export default function Reports() {
    const [reportType, setReportType] = useState("sales");
    const [dateRange, setDateRange] = useState("monthly");
    const [selectedMonth, setSelectedMonth] = useState("2024-12");

    // Mock data for different reports
    const salesData = [
      { month: "Oct", sales: 125000, profit: 42000, orders: 156 },
      { month: "Nov", sales: 145000, profit: 48500, orders: 178 },
      { month: "Dec", sales: 167500, profit: 56200, orders: 201 },
    ];

    const productReports = [
      { id: 1, name: "Aspirin 500mg", sold: 450, revenue: 22500, profit: 7200 },
      { id: 2, name: "Amoxicillin 250mg", sold: 320, revenue: 28800, profit: 9600 },
      { id: 3, name: "Ibuprofen 400mg", sold: 280, revenue: 16800, profit: 5040 },
      { id: 4, name: "Vitamin C 1000mg", sold: 520, revenue: 31200, profit: 10920 },
      { id: 5, name: "Metformin 500mg", sold: 180, revenue: 18000, profit: 5400 },
    ];

    const customerReports = [
      { id: 1, name: "Apollo Pharmacy", transactions: 45, totalSpent: 125000, status: "Active" },
      { id: 2, name: "Medlife Stores", transactions: 32, totalSpent: 98500, status: "Active" },
      { id: 3, name: "CVS Chain", transactions: 28, totalSpent: 85200, status: "Inactive" },
      { id: 4, name: "Local Clinic", transactions: 55, totalSpent: 165000, status: "Active" },
    ];

    const taxReports = [
      { month: "Oct", gstAmount: 18900, cgst: 9450, sgst: 9450 },
      { month: "Nov", gstAmount: 21750, cgst: 10875, sgst: 10875 },
      { month: "Dec", gstAmount: 25125, cgst: 12562.5, sgst: 12562.5 },
    ];

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] p-6 text-white">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Reports & Analytics
          </h1>
          <p className="text-slate-400 mt-2">Comprehensive business insights and performance metrics</p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center gap-3">
            <FaFilter className="text-blue-400" />
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white outline-none"
            >
              <option value="sales">Sales Report</option>
              <option value="products">Product Report</option>
              <option value="customers">Customer Report</option>
              <option value="tax">Tax Report</option>
            </select>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center gap-3">
            <FaCalendarAlt className="text-purple-400" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white outline-none"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center gap-3">
            <FaCalendarAlt className="text-green-400" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white outline-none"
            />
          </div>
        </div>

        {/* Sales Report */}
        {reportType === "sales" && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-blue-500/50 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-400 text-sm">Total Sales</p>
                    <p className="text-3xl font-bold mt-2">₹43.77L</p>
                    <p className="text-xs text-blue-400 mt-2">↑ 15.5% from last month</p>
                  </div>
                  <div className="bg-blue-500/20 p-4 rounded-lg">
                    <FaMoneyBillWave className="text-blue-400 text-2xl" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-green-500/50 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-400 text-sm">Total Profit</p>
                    <p className="text-3xl font-bold mt-2">₹14.67L</p>
                    <p className="text-xs text-green-400 mt-2">↑ 18.2% from last month</p>
                  </div>
                  <div className="bg-green-500/20 p-4 rounded-lg">
                    <FaChartLine className="text-green-400 text-2xl" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-purple-500/50 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-400 text-sm">Total Orders</p>
                    <p className="text-3xl font-bold mt-2">535</p>
                    <p className="text-xs text-purple-400 mt-2">↑ 12.3% from last month</p>
                  </div>
                  <div className="bg-purple-500/20 p-4 rounded-lg">
                    <FaChartBar className="text-purple-400 text-2xl" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-6 rounded-xl hover:border-orange-500/50 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-400 text-sm">Avg Order Value</p>
                    <p className="text-3xl font-bold mt-2">₹8,176</p>
                    <p className="text-xs text-orange-400 mt-2">↑ 3.1% from last month</p>
                  </div>
                  <div className="bg-orange-500/20 p-4 rounded-lg">
                    <FaMoneyBillWave className="text-orange-400 text-2xl" />
                  </div>
                </div>
              </div>
            </div>

            {/* Sales Trend Table */}
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-blue-900/30 to-transparent p-6 border-b border-slate-700">
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  <FaChartLine className="text-blue-400" /> Sales Trend
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-700/50 border-b border-slate-700">
                      <th className="px-6 py-4 text-left font-medium text-slate-300">Period</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Sales</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Profit</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Orders</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesData.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-700 hover:bg-slate-700/30">
                        <td className="px-6 py-4">{item.month}</td>
                        <td className="px-6 py-4 text-right font-medium">₹{item.sales.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-medium text-green-400">₹{item.profit.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">{item.orders}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-sm">
                            {((item.profit / item.sales) * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Product Report */}
        {reportType === "products" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-purple-900/30 to-transparent p-6 border-b border-slate-700">
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  <FaBox className="text-purple-400" /> Top Selling Products
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-700/50 border-b border-slate-700">
                      <th className="px-6 py-4 text-left font-medium text-slate-300">Product</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Units Sold</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Revenue</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Profit</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productReports.map((item) => (
                      <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-700/30">
                        <td className="px-6 py-4">{item.name}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full">{item.sold}</span>
                        </td>
                        <td className="px-6 py-4 text-right font-medium">₹{item.revenue.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right text-green-400 font-medium">₹{item.profit.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-sm">
                            {((item.profit / item.revenue) * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Customer Report */}
        {reportType === "customers" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-green-900/30 to-transparent p-6 border-b border-slate-700">
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  <FaUsers className="text-green-400" /> Customer Performance
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-700/50 border-b border-slate-700">
                      <th className="px-6 py-4 text-left font-medium text-slate-300">Customer Name</th>
                      <th className="px-6 py-4 text-center font-medium text-slate-300">Transactions</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Total Spent</th>
                      <th className="px-6 py-4 text-center font-medium text-slate-300">Status</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Avg Per Order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerReports.map((item) => (
                      <tr key={item.id} className="border-b border-slate-700 hover:bg-slate-700/30">
                        <td className="px-6 py-4 font-medium">{item.name}</td>
                        <td className="px-6 py-4 text-center">{item.transactions}</td>
                        <td className="px-6 py-4 text-right font-medium">₹{item.totalSpent.toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              item.status === "Active"
                                ? "bg-green-500/20 text-green-300"
                                : "bg-red-500/20 text-red-300"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">₹{(item.totalSpent / item.transactions).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tax Report */}
        {reportType === "tax" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-orange-900/30 to-transparent p-6 border-b border-slate-700">
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  <FaMoneyBillWave className="text-orange-400" /> Tax Summary
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-700/50 border-b border-slate-700">
                      <th className="px-6 py-4 text-left font-medium text-slate-300">Period</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Total GST</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">CGST (9%)</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">SGST (9%)</th>
                      <th className="px-6 py-4 text-right font-medium text-slate-300">Tax Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxReports.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-700 hover:bg-slate-700/30">
                        <td className="px-6 py-4">{item.month}</td>
                        <td className="px-6 py-4 text-right font-bold text-orange-400">₹{item.gstAmount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">₹{item.cgst.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">₹{item.sgst.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="px-3 py-1 bg-orange-500/20 text-orange-300 rounded-full text-sm">18%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Export Button */}
        <div className="mt-8 flex justify-end">
          <button className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-3 rounded-lg font-medium transition-all">
            <FaFileDownload /> Export Report
          </button>
        </div>
      </div>
    );
  }
