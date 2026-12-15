import React, { useState } from "react";
import { FaChartBar, FaChartLine, FaArrowUp, FaCalendar } from "react-icons/fa";

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("month");

  const salesTrend = [
    { date: "Dec 1", sales: 45000, profit: 12000 },
    { date: "Dec 2", sales: 52000, profit: 14000 },
    { date: "Dec 3", sales: 48000, profit: 13000 },
    { date: "Dec 4", sales: 61000, profit: 16000 },
    { date: "Dec 5", sales: 55000, profit: 15000 },
    { date: "Dec 6", sales: 67000, profit: 18000 },
    { date: "Dec 7", sales: 72000, profit: 19000 },
  ];

  const categoryPerformance = [
    { category: "Pain Relief", sales: 185000, percentage: 28 },
    { category: "Antibiotics", sales: 165000, percentage: 25 },
    { category: "Vitamins", sales: 142000, percentage: 21 },
    { category: "Diabetes", sales: 118000, percentage: 18 },
    { category: "Cold & Cough", sales: 52000, percentage: 8 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold mb-2">Analytics & Reports</h1>
          <p className="text-slate-400">Business performance and insights</p>
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded px-4 py-2 text-white"
        >
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-400 text-sm">Total Revenue</p>
            <FaChartBar className="text-blue-500 text-xl" />
          </div>
          <p className="text-3xl font-bold">₹4,50,000</p>
          <p className="text-green-400 text-sm mt-2">↑ 12% from last month</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-400 text-sm">Gross Profit</p>
            <FaArrowUp className="text-green-500 text-xl" />
          </div>
          <p className="text-3xl font-bold">₹1,12,500</p>
          <p className="text-green-400 text-sm mt-2">↑ 15% from last month</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-400 text-sm">Avg Order Value</p>
            <FaChartLine className="text-purple-500 text-xl" />
          </div>
          <p className="text-3xl font-bold">₹2,450</p>
          <p className="text-red-400 text-sm mt-2">↓ 5% from last month</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-400 text-sm">Total Orders</p>
            <FaCalendar className="text-orange-500 text-xl" />
          </div>
          <p className="text-3xl font-bold">184</p>
          <p className="text-green-400 text-sm mt-2">↑ 8% from last month</p>
        </div>
      </div>

      {/* Sales Trend Chart */}
      <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Sales Trend</h2>
        <div className="space-y-4">
          {salesTrend.map((item, idx) => (
            <div key={idx} className="flex items-center gap-4">
              <div className="w-16 text-sm text-slate-400">{item.date}</div>
              <div className="flex-1 h-8 bg-slate-700 rounded overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 to-blue-400"
                  style={{ width: `${(item.sales / 72000) * 100}%` }}
                />
              </div>
              <div className="text-right">
                <p className="font-semibold">₹{(item.sales / 1000).toFixed(0)}K</p>
                <p className="text-xs text-green-400">Profit: ₹{(item.profit / 1000).toFixed(0)}K</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Performance */}
      <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Category Performance</h2>
        <div className="space-y-4">
          {categoryPerformance.map((cat, idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex justify-between items-center">
                <p className="font-semibold">{cat.category}</p>
                <p className="text-slate-400">₹{(cat.sales / 1000).toFixed(0)}K</p>
              </div>
              <div className="h-2 bg-slate-700 rounded overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-600 to-green-400"
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
              <p className="text-xs text-slate-400">{cat.percentage}% of total sales</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
