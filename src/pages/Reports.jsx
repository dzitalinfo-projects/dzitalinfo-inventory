import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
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
 
  const { theme } = useTheme();
  const isLight = theme === "light";

  // ── Theme classes (light / dark) ──
  const c = {
    page: isLight
      ? "bg-slate-50 text-slate-900"
      : "bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white",
    muted: isLight ? "text-slate-500" : "text-slate-400",
    bar: isLight ? "bg-white border border-slate-200" : "bg-slate-800/50 border border-slate-700",
    input: isLight
      ? "bg-white border border-slate-300 text-slate-900"
      : "bg-slate-700 border border-slate-600 text-white",
    card: isLight
      ? "bg-white border border-slate-200"
      : "bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700",
    cardHd: isLight
      ? "bg-slate-100 border-b border-slate-200"
      : "bg-gradient-to-r from-orange-900/30 to-transparent border-b border-slate-700",
    thead: isLight ? "bg-slate-100 border-b border-slate-200" : "bg-slate-700/50 border-b border-slate-700",
    th: isLight ? "text-slate-600" : "text-slate-300",
    row: isLight
      ? "border-b border-slate-200 hover:bg-slate-50"
      : "border-b border-slate-700 hover:bg-slate-700/30",
    tabOff: isLight ? "bg-slate-200 text-slate-800" : "bg-slate-700 text-white",
  };

  const [searchParams] = useSearchParams();
  const [reportType, setReportType] = useState(searchParams.get("type") || "sales");
  const [dateRange, setDateRange] = useState("monthly");
  const [selectedMonth, setSelectedMonth] = useState("2024-12");

  // open the right report when the menu link changes ?type=
  useEffect(() => {
    const t = searchParams.get("type");
    if (t) setReportType(t);
  }, [searchParams]);

  
  // Mock data for the other reports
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

  const Th = ({ children, align = "left" }) => (
    <th className={`px-6 py-4 text-${align} font-medium ${c.th}`}>{children}</th>
  );

  return (
    <div className={`min-h-screen p-6 ${c.page}`}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent">
          Reports & Analytics
        </h1>
        <p className={`${c.muted} mt-2`}>Comprehensive business insights and performance metrics</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className={`${c.bar} rounded-lg p-4 flex items-center gap-3`}>
          <FaFilter className="text-blue-500" />
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className={`flex-1 ${c.input} rounded px-3 py-2 outline-none`}
          >
            <option value="sales">Sales Report</option>
            <option value="products">Product Report</option>
            <option value="customers">Customer Report</option>
            <option value="tax">Tax Report</option>
            
          </select>
        </div>

        <div className={`${c.bar} rounded-lg p-4 flex items-center gap-3`}>
          <FaCalendarAlt className="text-purple-500" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className={`flex-1 ${c.input} rounded px-3 py-2 outline-none`}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>

        <div className={`${c.bar} rounded-lg p-4 flex items-center gap-3`}>
          <FaCalendarAlt className="text-green-500" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className={`flex-1 ${c.input} rounded px-3 py-2 outline-none`}
          />
        </div>
      </div>

      {/* Sales Report */}
      {reportType === "sales" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              ["Total Sales", "₹43.77L", "↑ 15.5% from last month", "text-blue-500", "bg-blue-500/20", FaMoneyBillWave],
              ["Total Profit", "₹14.67L", "↑ 18.2% from last month", "text-green-500", "bg-green-500/20", FaChartLine],
              ["Total Orders", "535", "↑ 12.3% from last month", "text-purple-500", "bg-purple-500/20", FaChartBar],
              ["Avg Order Value", "₹8,176", "↑ 3.1% from last month", "text-orange-500", "bg-orange-500/20", FaMoneyBillWave],
            ].map(([label, val, sub, color, bg, Icon]) => (
              <div key={label} className={`${c.card} p-6 rounded-xl transition-all`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`${c.muted} text-sm`}>{label}</p>
                    <p className="text-3xl font-bold mt-2">{val}</p>
                    <p className={`text-xs ${color} mt-2`}>{sub}</p>
                  </div>
                  <div className={`${bg} p-4 rounded-lg`}>
                    <Icon className={`${color} text-2xl`} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={`${c.card} rounded-xl overflow-hidden`}>
            <div className={`${c.cardHd} p-6`}>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <FaChartLine className="text-blue-500" /> Sales Trend
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={c.thead}>
                    <Th>Period</Th>
                    <Th align="right">Sales</Th>
                    <Th align="right">Profit</Th>
                    <Th align="right">Orders</Th>
                    <Th align="right">Margin %</Th>
                  </tr>
                </thead>
                <tbody>
                  {salesData.map((item, idx) => (
                    <tr key={idx} className={c.row}>
                      <td className="px-6 py-4">{item.month}</td>
                      <td className="px-6 py-4 text-right font-medium">₹{item.sales.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right font-medium text-green-500">₹{item.profit.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">{item.orders}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-3 py-1 bg-green-500/20 text-green-600 rounded-full text-sm">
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
          <div className={`${c.card} rounded-xl overflow-hidden`}>
            <div className={`${c.cardHd} p-6`}>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <FaBox className="text-purple-500" /> Top Selling Products
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={c.thead}>
                    <Th>Product</Th>
                    <Th align="right">Units Sold</Th>
                    <Th align="right">Revenue</Th>
                    <Th align="right">Profit</Th>
                    <Th align="right">Margin</Th>
                  </tr>
                </thead>
                <tbody>
                  {productReports.map((item) => (
                    <tr key={item.id} className={c.row}>
                      <td className="px-6 py-4">{item.name}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-600 rounded-full">{item.sold}</span>
                      </td>
                      <td className="px-6 py-4 text-right font-medium">₹{item.revenue.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right text-green-500 font-medium">₹{item.profit.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-3 py-1 bg-green-500/20 text-green-600 rounded-full text-sm">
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
          <div className={`${c.card} rounded-xl overflow-hidden`}>
            <div className={`${c.cardHd} p-6`}>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <FaUsers className="text-green-500" /> Customer Performance
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={c.thead}>
                    <Th>Customer Name</Th>
                    <Th align="center">Transactions</Th>
                    <Th align="right">Total Spent</Th>
                    <Th align="center">Status</Th>
                    <Th align="right">Avg Per Order</Th>
                  </tr>
                </thead>
                <tbody>
                  {customerReports.map((item) => (
                    <tr key={item.id} className={c.row}>
                      <td className="px-6 py-4 font-medium">{item.name}</td>
                      <td className="px-6 py-4 text-center">{item.transactions}</td>
                      <td className="px-6 py-4 text-right font-medium">₹{item.totalSpent.toLocaleString()}</td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            item.status === "Active"
                              ? "bg-green-500/20 text-green-600"
                              : "bg-red-500/20 text-red-600"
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
          <div className={`${c.card} rounded-xl overflow-hidden`}>
            <div className={`${c.cardHd} p-6`}>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <FaMoneyBillWave className="text-orange-500" /> Tax Summary
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={c.thead}>
                    <Th>Period</Th>
                    <Th align="right">Total GST</Th>
                    <Th align="right">CGST (9%)</Th>
                    <Th align="right">SGST (9%)</Th>
                    <Th align="right">Tax Rate</Th>
                  </tr>
                </thead>
                <tbody>
                  {taxReports.map((item, idx) => (
                    <tr key={idx} className={c.row}>
                      <td className="px-6 py-4">{item.month}</td>
                      <td className="px-6 py-4 text-right font-bold text-orange-500">₹{item.gstAmount.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">₹{item.cgst.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">₹{item.sgst.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-3 py-1 bg-orange-500/20 text-orange-600 rounded-full text-sm">18%</span>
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
        <button className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-3 rounded-lg font-medium transition-all">
          <FaFileDownload /> Export Report
        </button>
      </div>
    </div>
  );
}