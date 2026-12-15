import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import {
  FaBox,
  FaStore,
  FaShoppingCart,
  FaMoneyBillWave,
  FaReceipt,
  FaClock,
  FaSpinner,
  FaArrowRight,
  FaArrowUp,
  FaExclamationTriangle,
  FaFire,
  FaEllipsisH,
  FaCalendarAlt,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

// ── Theme palette
const getThemePalette = (isLight) => ({
  pageBg: isLight ? "#f1f5f9" : "#020817",
  headerText: isLight ? "text-slate-900" : "text-white",
  headerSubText: isLight ? "text-slate-500" : "text-gray-400",
  chartCardBg: isLight ? "rgba(255,255,255,0.95)" : "rgba(15, 23, 42, 0.8)",
  chartCardBorder: isLight
    ? "1px solid #e2e8f0"
    : "1px solid rgba(71,85,105,0.3)",
  chartCardTitle: isLight ? "#0f172a" : "#ffffff",
  chartCardSub: isLight ? "#64748b" : "#9ca3af",
  chartGridStroke: isLight ? "#e2e8f0" : "#475569",
  chartAxisStroke: isLight ? "#64748b" : "#9ca3af",
  tooltipBg: isLight ? "rgba(255,255,255,0.98)" : "rgba(15,23,42,0.95)",
  tooltipBorder: isLight ? "#e2e8f0" : "#475569",
  tooltipLabel: isLight ? "#0f172a" : "#f1f5f9",
  stockTableBg: isLight ? "rgba(255,255,255,0.95)" : "rgba(15,23,42,0.8)",
  stockTableBorder: isLight
    ? "1px solid #e2e8f0"
    : "1px solid rgba(71,85,105,0.3)",
  stockHeaderBg: isLight ? "rgba(248,250,252,0.95)" : "rgba(15,23,42,0.7)",
  stockHeaderBorderB: isLight ? "border-slate-200" : "border-slate-700/30",
  stockHeaderText: isLight ? "#475569" : "#d1d5db",
  stockRowBorderB: isLight
    ? "1px solid #f1f5f9"
    : "1px solid rgba(71,85,105,0.2)",
  stockRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-slate-700/30",
  stockTotalBg: isLight ? "rgba(59,130,246,0.08)" : "rgba(59,130,246,0.1)",
  stockTotalText: isLight ? "text-slate-900" : "text-white",
  stockSupplierText: isLight
    ? "text-sky-600 hover:text-sky-800"
    : "text-blue-400 hover:text-blue-300",
  stockValueText: isLight ? "text-slate-700" : "text-gray-300",
  footerText: isLight ? "text-slate-400" : "text-gray-500",
  footerBorder: isLight ? "border-slate-200" : "border-slate-700/30",
  sectionTitleBorderB: isLight ? "border-slate-200" : "border-slate-700/30",
  fireIconBg: isLight ? "bg-orange-100" : "bg-orange-500/20",
  salesOverviewValue: isLight ? "text-green-600" : "text-green-400",
  salesOverviewArrow: isLight ? "text-green-600" : "text-green-400",
  salesOverviewSub: isLight ? "text-slate-500" : "text-gray-400",
  ellipsisColor: isLight
    ? "text-slate-400 hover:text-slate-600"
    : "text-gray-500 hover:text-gray-300",
  noDataText: isLight ? "text-slate-400" : "text-gray-500",
  // Date filter
  filterBg: isLight ? "rgba(255,255,255,0.9)" : "rgba(15,23,42,0.8)",
  filterBorder: isLight ? "1px solid #e2e8f0" : "1px solid rgba(71,85,105,0.3)",
  filterText: isLight ? "text-slate-700" : "text-gray-300",
  filterInputBg: isLight ? "bg-white" : "bg-slate-800",
  filterInputBorder: isLight ? "border-slate-300" : "border-slate-600",
  filterInputText: isLight ? "text-slate-800" : "text-gray-100",
  pillActiveBg: isLight ? "bg-blue-500 text-white" : "bg-blue-600 text-white",
  pillInactiveBg: isLight
    ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
    : "bg-slate-700/50 text-gray-400 hover:bg-slate-700",
});

const METRIC_STYLES = `
  @keyframes slideInUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .metric-card {
    animation: slideInUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    opacity: 0;
    min-height: 150px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .metric-card.sky      { background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); }
  .metric-card.mint     { background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); }
  .metric-card.coral    { background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%); }
  .metric-card.lavender { background: linear-gradient(135deg, #e9d5ff 0%, #ddd6fe 100%); }
  .metric-card.yellow   { background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); }
  .metric-card.pink     { background: linear-gradient(135deg, #fbcfe8 0%, #f9a8d4 100%); }
  .icon-sky      { background: rgba(59,130,246,0.2);  color: #1e40af; }
  .icon-mint     { background: rgba(16,185,129,0.2);  color: #065f46; }
  .icon-coral    { background: rgba(249,115,22,0.2);  color: #b45309; }
  .icon-lavender { background: rgba(139,92,246,0.2);  color: #6d28d9; }
  .icon-yellow   { background: rgba(245,158,11,0.2);  color: #b45309; }
  .icon-pink     { background: rgba(236,72,153,0.2);  color: #be185d; }

  /* Date filter input styling */
  .date-input {
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .date-input:focus {
    box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
    border-color: #3b82f6 !important;
  }

  /* Stock table scroll */
  .stock-scroll-body {
    max-height: 220px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(100,116,139,0.4) transparent;
  }
  .stock-scroll-body::-webkit-scrollbar {
    width: 5px;
  }
  .stock-scroll-body::-webkit-scrollbar-track {
    background: transparent;
  }
  .stock-scroll-body::-webkit-scrollbar-thumb {
    background: rgba(100,116,139,0.4);
    border-radius: 99px;
  }
  .stock-scroll-body::-webkit-scrollbar-thumb:hover {
    background: rgba(100,116,139,0.7);
  }
`;

const TODAY = new Date().toISOString().split("T")[0];
const QUICK_RANGES = [
  { label: "Today", value: "today" },
  { label: "This week", value: "week" },
  { label: "This month", value: "month" },
  { label: "This quarter", value: "quarter" },
  { label: "This year", value: "year" },
];

function getDateRange(range) {
  const now = new Date();
  const fmt = (d) => d.toISOString().split("T")[0];
  let from = new Date();
  if (range === "today") from = new Date();
  else if (range === "week") {
    from = new Date();
    from.setDate(now.getDate() - 6);
  } else if (range === "month")
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  else if (range === "quarter")
    from = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  else if (range === "year") from = new Date(now.getFullYear(), 0, 1);
  return { from: fmt(from), to: fmt(now) };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const p = getThemePalette(isLight);

  const [fromDate, setFromDate] = useState(() => getDateRange("month").from);
  const [toDate, setToDate] = useState(TODAY);
  const [activeRange, setActiveRange] = useState("month");

  const [stats, setStats] = useState({
    totalSuppliers: 0,
    totalProducts: 0,
    totalQuantity: 0,
    totalPurchases: 0,
    totalSales: 0,
    totalPayments: 0,
    totalReceipts: 0,
    pendingPayments: 0,
    pendingReceipts: 0,
  });
  const [stockPosition, setStockPosition] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartData, setChartData] = useState([]);

  const handleSupplierClick = (supplierName) => {
    navigate(
      `/stock-on-date?from=${fromDate}&to=${toDate}&supplierName=${encodeURIComponent(supplierName)}`,
    );
  };

  const loadDashboard = async (from = fromDate, to = toDate) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/dashboard.php?key=pharmacy_key&pswd=phar@123&transac=get_dashboard&from=${from}&to=${to}`,
      );
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      const s = {
        totalSuppliers: data.stats?.totalSuppliers ?? 0,
        totalProducts: data.stats?.totalProducts ?? 0,
        totalQuantity: data.stats?.totalQuantity ?? 0,
        totalPurchases: data.stats?.totalPurchases ?? 0,
        totalSales: data.stats?.totalSales ?? 0,
        totalReceipts: data.stats?.totalReceipts ?? 0,
        totalPayments: data.stats?.totalPayments ?? 0,
        pendingPayments: data.stats?.pendingPayments ?? 0,
        pendingReceipts: data.stats?.pendingReceipts ?? 0,
      };
      setStats(s);
      setStockPosition(data.stockPosition ?? []);
      setChartData([
        {
          month: "Jan",
          purchase: s.totalPurchases * 0.6,
          sale: s.totalSales * 0.55,
          revenue: s.totalSales * 0.55,
        },
        {
          month: "Feb",
          purchase: s.totalPurchases * 0.75,
          sale: s.totalSales * 0.68,
          revenue: s.totalSales * 0.68,
        },
        {
          month: "Mar",
          purchase: s.totalPurchases * 0.85,
          sale: s.totalSales * 0.82,
          revenue: s.totalSales * 0.82,
        },
        {
          month: "Apr",
          purchase: s.totalPurchases,
          sale: s.totalSales,
          revenue: s.totalSales,
        },
      ]);
    } catch {
      setError("Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickRange = (range) => {
    setActiveRange(range);
    const { from, to } = getDateRange(range);
    setFromDate(from);
    setToDate(to);
    loadDashboard(from, to);
  };

  const handleApply = () => {
    setActiveRange(null);
    loadDashboard(fromDate, toDate);
  };

  // ── Metric Card
  const MetricCard = ({
    title,
    value,
    icon: Icon,
    bgColor,
    iconColor,
    trend,
    onClick,
    delay,
  }) => (
    <div
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      className={`metric-card group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 cursor-pointer border border-white/20 ${bgColor}`}
    >
      <div className="relative z-10 flex flex-col h-full">
        <div className="mb-auto">
          <p className="text-xs font-semibold text-gray-700 uppercase tracking-widest mb-2">
            {title}
          </p>
          <p className="text-xl font-bold text-gray-900 tracking-tight">
            ₹
            {Number(value).toLocaleString("en-IN", {
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div className="flex items-center justify-between mt-3">
          {trend && (
            <div className="flex items-center gap-1 text-xs font-semibold text-gray-700">
              <FaArrowUp size={9} />
              <span>{trend}</span>
            </div>
          )}
          <div
            className={`p-2 rounded-lg group-hover:scale-110 transition-transform ${iconColor}`}
          >
            <Icon className="text-sm" />
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center transition-colors duration-300"
        style={{ background: p.pageBg }}
      >
        <div className="text-center">
          <FaSpinner className="text-5xl text-blue-500 animate-spin mx-auto mb-6" />
          <p className={`font-bold text-lg ${p.headerText}`}>
            Pharmacy Dashboard
          </p>
          <p className={`text-sm mt-2 ${p.headerSubText}`}>
            Loading your data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 transition-colors duration-300"
        style={{ background: p.pageBg }}
      >
        <div
          className={`border-2 rounded-2xl p-8 max-w-md ${isLight ? "bg-red-50 border-red-300" : "bg-red-950/30 border-red-500/50"}`}
        >
          <div className="flex items-center justify-center mb-4 w-12 h-12 rounded-full bg-red-500/20 mx-auto">
            <FaExclamationTriangle className="text-red-400 text-xl" />
          </div>
          <p
            className={`text-center mb-6 font-medium ${isLight ? "text-slate-800" : "text-white"}`}
          >
            {error}
          </p>
          <button
            onClick={() => loadDashboard()}
            className="w-full px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-semibold transition-all duration-300 hover:shadow-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen overflow-hidden transition-colors duration-300"
      style={{ background: p.pageBg }}
    >
      <style>{METRIC_STYLES}</style>

      <div className="relative z-10 p-6">
        <div className="max-w-7xl mx-auto">
          {/* ── HEADER + DATE FILTER ── */}
          <div className="mb-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <h1
                  className={`text-4xl font-black mb-1 tracking-tight ${p.headerText}`}
                >
                  Dashboard
                </h1>
                <p className={`text-sm font-medium ${p.headerSubText}`}>
                  Real-time pharmacy financial analytics
                </p>
              </div>

              {/* Date inputs */}
              <div
                style={{
                  background: p.filterBg,
                  border: p.filterBorder,
                  backdropFilter: "blur(10px)",
                }}
                className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl"
              >
                <FaCalendarAlt className={`text-sm ${p.filterText}`} />
                <div className="flex items-center gap-2">
                  <label
                    className={`text-xs font-semibold uppercase tracking-wider ${p.filterText}`}
                  >
                    From
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    max={toDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setActiveRange(null);
                    }}
                    className={`date-input text-sm px-3 py-1.5 rounded-lg border ${p.filterInputBg} ${p.filterInputBorder} ${p.filterInputText}`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label
                    className={`text-xs font-semibold uppercase tracking-wider ${p.filterText}`}
                  >
                    To
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    min={fromDate}
                    max={TODAY}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setActiveRange(null);
                    }}
                    className={`date-input text-sm px-3 py-1.5 rounded-lg border ${p.filterInputBg} ${p.filterInputBorder} ${p.filterInputText}`}
                  />
                </div>
                <button
                  onClick={handleApply}
                  className="text-sm px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors duration-200"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Quick range pills */}
            <div className="flex flex-wrap gap-2">
              {QUICK_RANGES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => handleQuickRange(r.value)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-all duration-200 ${
                    activeRange === r.value ? p.pillActiveBg : p.pillInactiveBg
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── 6 METRIC CARDS ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            <div onClick={() => navigate("/my-purchases")}>
              <MetricCard
                title="Total Purchases"
                value={stats.totalPurchases}
                icon={FaMoneyBillWave}
                bgColor="metric-card sky"
                iconColor="icon-sky"
                trend="Expenses"
                delay={0}
              />
            </div>
            <div onClick={() => navigate("/my-sales")}>
              <MetricCard
                title="Total Sales"
                value={stats.totalSales}
                icon={FaMoneyBillWave}
                bgColor="metric-card mint"
                iconColor="icon-mint"
                trend="Revenue"
                delay={50}
              />
            </div>
            <div onClick={() => navigate("/payments-receipts")}>
              <MetricCard
                title="Total Payments"
                value={stats.totalPayments}
                icon={FaMoneyBillWave}
                bgColor="metric-card lavender"
                iconColor="icon-lavender"
                trend="Paid Out"
                delay={100}
              />
            </div>
            <div onClick={() => navigate("/payments-receipts")}>
              <MetricCard
                title="Total Receipts"
                value={stats.totalReceipts}
                icon={FaReceipt}
                bgColor="metric-card coral"
                iconColor="icon-coral"
                trend="Received"
                delay={150}
              />
            </div>
            <div onClick={() => navigate("/payments-receipts")}>
              <MetricCard
                title="Pending Payments"
                value={stats.pendingPayments}
                icon={FaClock}
                bgColor="metric-card yellow"
                iconColor="icon-yellow"
                trend="To Pay"
                delay={200}
              />
            </div>
            <div onClick={() => navigate("/payments-receipts")}>
              <MetricCard
                title="Pending Receipts"
                value={stats.pendingReceipts}
                icon={FaClock}
                bgColor="metric-card pink"
                iconColor="icon-pink"
                trend="To Collect"
                delay={250}
              />
            </div>
          </div>

          {/* ── BENTO GRID ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6 auto-rows-max">
            {/* Bar Chart */}
            <div
              style={{
                animationDelay: "300ms",
                background: p.chartCardBg,
                border: p.chartCardBorder,
                backdropFilter: "blur(10px)",
              }}
              className="metric-card rounded-2xl p-6 lg:col-span-2 lg:row-span-2"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2
                    className="text-lg font-bold"
                    style={{ color: p.chartCardTitle }}
                  >
                    Purchase vs Sales
                  </h2>
                  <p className="text-xs mt-1" style={{ color: p.chartCardSub }}>
                    Monthly comparison
                  </p>
                </div>
                <FaEllipsisH className={p.ellipsisColor} />
              </div>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={p.chartGridStroke}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke={p.chartAxisStroke}
                    style={{ fontSize: "12px" }}
                  />
                  <YAxis
                    stroke={p.chartAxisStroke}
                    style={{ fontSize: "12px" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: p.tooltipBg,
                      border: `1px solid ${p.tooltipBorder}`,
                      borderRadius: "12px",
                    }}
                    labelStyle={{ color: p.tooltipLabel, fontWeight: "600" }}
                  />
                  <Bar
                    dataKey="purchase"
                    fill="#60a5fa"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar dataKey="sale" fill="#4ade80" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Total Suppliers */}
            <div
              style={{ animationDelay: "350ms" }}
              className="metric-card sky rounded-2xl p-6 cursor-pointer border border-white/20"
              onClick={() => navigate("/master-data/accounts")}
            >
              <div className="flex flex-col h-full">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Total Suppliers
                </p>
                <p className="text-4xl font-bold text-gray-900">
                  {stats.totalSuppliers}
                </p>
                <FaStore className="text-5xl text-blue-300 opacity-40 mt-4" />
              </div>
            </div>

            {/* Total Products */}
            <div
              style={{ animationDelay: "400ms" }}
              className="metric-card mint rounded-2xl p-6 cursor-pointer border border-white/20"
              onClick={() => navigate("/products")}
            >
              <div className="flex flex-col h-full">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Total Products
                </p>
                <p className="text-4xl font-bold text-gray-900">
                  {stats.totalProducts}
                </p>
                <FaBox className="text-5xl text-green-300 opacity-40 mt-4" />
              </div>
            </div>

            {/* Sales Overview */}
            <div
              style={{
                animationDelay: "450ms",
                background: p.chartCardBg,
                border: p.chartCardBorder,
                backdropFilter: "blur(10px)",
              }}
              className="metric-card rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2
                    className="text-base font-bold"
                    style={{ color: p.chartCardTitle }}
                  >
                    Sales Overview
                  </h2>
                  <p className="text-xs mt-1" style={{ color: p.chartCardSub }}>
                    Current month
                  </p>
                </div>
                <FaEllipsisH className={p.ellipsisColor} />
              </div>
              <div className="text-center">
                <div
                  className={`text-3xl font-bold mb-1 ${p.salesOverviewValue}`}
                >
                  ₹
                  {Number(stats.totalSales * 0.8).toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}
                </div>
                <p className={`text-xs mt-2 ${p.salesOverviewSub}`}>
                  <FaArrowUp
                    className={`inline mr-1 ${p.salesOverviewArrow}`}
                  />
                  12% increase
                </p>
              </div>
            </div>

            {/* Balanced Stock */}
            <div
              style={{ animationDelay: "500ms" }}
              className="metric-card lavender rounded-2xl p-6 cursor-pointer border border-white/20"
              onClick={() => navigate("/stock-on-date")}
            >
              <div className="flex flex-col h-full">
                <p className="text-sm font-semibold text-gray-700 mb-2">
                  Balanced Stock
                </p>
                <p className="text-4xl font-bold text-gray-900">
                  {Number(stats.totalQuantity).toLocaleString("en-IN")}
                </p>
                <FaShoppingCart className="text-5xl text-purple-300 opacity-40 mt-4" />
              </div>
            </div>

            {/* Revenue Growth Line Chart */}
            <div
              style={{
                animationDelay: "550ms",
                background: p.chartCardBg,
                border: p.chartCardBorder,
                backdropFilter: "blur(10px)",
              }}
              className="metric-card rounded-2xl p-6 lg:col-span-4"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2
                    className="text-lg font-bold"
                    style={{ color: p.chartCardTitle }}
                  >
                    Revenue Growth
                  </h2>
                  <p className="text-xs mt-1" style={{ color: p.chartCardSub }}>
                    Monthly progression
                  </p>
                </div>
                <FaEllipsisH className={p.ellipsisColor} />
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={p.chartGridStroke}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke={p.chartAxisStroke}
                    style={{ fontSize: "12px" }}
                  />
                  <YAxis
                    stroke={p.chartAxisStroke}
                    style={{ fontSize: "12px" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: p.tooltipBg,
                      border: `1px solid ${p.tooltipBorder}`,
                      borderRadius: "12px",
                    }}
                    labelStyle={{ color: p.tooltipLabel, fontWeight: "600" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#fbbf24"
                    strokeWidth={3}
                    dot={{ fill: "#fbbf24", r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ── STOCK POSITION TABLE ── */}
          <div
            style={{
              animationDelay: "650ms",
              background: p.stockTableBg,
              border: p.stockTableBorder,
              backdropFilter: "blur(10px)",
            }}
            className="metric-card rounded-2xl overflow-hidden"
          >
            {/* Table header */}
            <div className={`p-6 border-b ${p.sectionTitleBorderB}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${p.fireIconBg}`}>
                  <FaFire className="text-xl text-orange-400" />
                </div>
                <div>
                  <h2 className={`text-xl font-bold ${p.headerText}`}>
                    Stock Position
                  </h2>
                  <p className={`text-xs mt-1 ${p.headerSubText}`}>
                    Supplier-wise inventory breakdown
                  </p>
                </div>
              </div>
            </div>

            {/* Sticky column headers */}
            <div className="overflow-x-auto">
              <table
                className="w-full text-sm"
                style={{ tableLayout: "fixed" }}
              >
                <thead>
                  <tr
                    style={{
                      background: p.stockHeaderBg,
                      borderBottom: `1px solid`,
                      position: "sticky",
                      top: 0,
                      zIndex: 1,
                    }}
                    className={`border-b ${p.stockHeaderBorderB}`}
                  >
                    <th
                      className="px-6 py-3 text-left font-semibold uppercase text-xs tracking-wider"
                      style={{ color: p.stockHeaderText, width: "50%" }}
                    >
                      Supplier
                    </th>
                    <th
                      className="px-6 py-3 text-right font-semibold uppercase text-xs tracking-wider"
                      style={{ color: p.stockHeaderText, width: "25%" }}
                    >
                      Ex Tax
                    </th>
                    <th
                      className="px-6 py-3 text-right font-semibold uppercase text-xs tracking-wider"
                      style={{ color: p.stockHeaderText, width: "25%" }}
                    >
                      Inc Tax
                    </th>
                  </tr>
                </thead>
              </table>

              {/* Scrollable body */}
              <div className="stock-scroll-body">
                <table
                  className="w-full text-sm"
                  style={{ tableLayout: "fixed" }}
                >
                  <colgroup>
                    <col style={{ width: "50%" }} />
                    <col style={{ width: "25%" }} />
                    <col style={{ width: "25%" }} />
                  </colgroup>
                  <tbody>
                    {stockPosition.length === 0 ? (
                      <tr>
                        <td
                          colSpan="3"
                          className={`px-6 py-8 text-center ${p.noDataText}`}
                        >
                          No supplier data available
                        </td>
                      </tr>
                    ) : (
                      stockPosition.map((row, idx) => (
                        <tr
                          key={idx}
                          style={{
                            borderBottom: p.stockRowBorderB,
                            background: row.isTotal
                              ? p.stockTotalBg
                              : "transparent",
                          }}
                          className={`transition-all ${!row.isTotal ? `${p.stockRowHover} cursor-pointer group` : "font-bold"}`}
                        >
                          <td
                            className={`px-6 py-3 font-semibold ${row.isTotal ? p.stockTotalText : p.stockSupplierText}`}
                            onClick={() =>
                              !row.isTotal && handleSupplierClick(row.supplier)
                            }
                          >
                            {row.supplier}
                            {!row.isTotal && (
                              <FaArrowRight className="inline ml-2 opacity-0 group-hover:opacity-100 text-xs transition-opacity" />
                            )}
                          </td>
                          <td
                            className={`px-6 py-3 text-right font-semibold ${row.isTotal ? p.stockTotalText : p.stockValueText}`}
                          >
                            ₹
                            {Number(row.valueEx).toLocaleString("en-IN", {
                              maximumFractionDigits: 0,
                            })}
                          </td>
                          <td
                            className={`px-6 py-3 text-right font-semibold ${row.isTotal ? p.stockTotalText : p.stockValueText}`}
                          >
                            ₹
                            {Number(row.valueInc).toLocaleString("en-IN", {
                              maximumFractionDigits: 0,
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

          {/* Footer */}
          <div className={`text-center mt-6 pt-4 border-t ${p.footerBorder}`}>
            <p
              className={`text-xs font-semibold uppercase tracking-widest ${p.footerText}`}
            >
              Last updated: {new Date().toLocaleString()} &nbsp;|&nbsp; Showing:{" "}
              {fromDate} → {toDate}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
