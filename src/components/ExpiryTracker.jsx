import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import {
  analyzeExpiryRisk,
  calculateDaysTillExpiry,
  getExpiryStatusColor,
  getExpiryStatusLabel,
} from "../services/geminiService";
import { FiAlertTriangle, FiArrowUp, FiBarChart2 } from "react-icons/fi";

export default function ExpiryTracker() {
  const [batches, setBatches] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all"); // all, critical, warning, safe

  // Load batch data from API
  const loadBatchData = async () => {
    try {
      // Fetch from your purchase API that returns batch info
      const res = await axios.get(`${API_BASE}/get_batches.php`);
      if (res.data && res.data.length > 0) {
        setBatches(res.data);
        runAIAnalysis(res.data);
      }
    } catch (error) {
      console.error("Load batch data error:", error);
      // Use mock data for demo
      const mockBatches = [
        {
          id: 1,
          product_name: "Paracetamol 500mg",
          batch_no: "BAT001923",
          expiry_date: "2025-02-15",
          qty: 450,
          unit_price: 2.5,
        },
        {
          id: 2,
          product_name: "Amoxicillin 250mg",
          batch_no: "BAT002145",
          expiry_date: "2025-03-20",
          qty: 200,
          unit_price: 5.0,
        },
        {
          id: 3,
          product_name: "Ibuprofen 400mg",
          batch_no: "BAT001845",
          expiry_date: "2025-06-10",
          qty: 800,
          unit_price: 3.5,
        },
        {
          id: 4,
          product_name: "Cough Syrup",
          batch_no: "BAT002356",
          expiry_date: "2025-12-30",
          qty: 150,
          unit_price: 8.0,
        },
      ];
      setBatches(mockBatches);
      runAIAnalysis(mockBatches);
    }
  };

  useEffect(() => {
    loadBatchData();
  }, []);

  const runAIAnalysis = async (batchList) => {
    setLoading(true);
    const result = await analyzeExpiryRisk(batchList);
    setAnalysis(result);
    setLoading(false);
  };

  // Categorize batches by expiry status
  const categorizedBatches = {
    critical: batches.filter((b) => calculateDaysTillExpiry(b.expiry_date) <= 30),
    warning: batches.filter(
      (b) =>
        calculateDaysTillExpiry(b.expiry_date) > 30 &&
        calculateDaysTillExpiry(b.expiry_date) <= 60
    ),
    caution: batches.filter(
      (b) =>
        calculateDaysTillExpiry(b.expiry_date) > 60 &&
        calculateDaysTillExpiry(b.expiry_date) <= 90
    ),
    safe: batches.filter((b) => calculateDaysTillExpiry(b.expiry_date) > 90),
  };

  const getFilteredBatches = () => {
    if (filter === "critical") return categorizedBatches.critical;
    if (filter === "warning") return categorizedBatches.warning;
    if (filter === "safe") return categorizedBatches.safe;
    return batches;
  };

  const calculateTotalValue = (batchList) => {
    return batchList.reduce((total, b) => total + b.qty * b.unit_price, 0);
  };

  const filteredBatches = getFilteredBatches();

  return (
    <div className="p-6 space-y-6 text-white">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-semibold">Expiry & Batch Tracking</h1>
        <button
          onClick={() => runAIAnalysis(batches)}
          disabled={loading}
          className="bg-blue-600 px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Run AI Analysis"}
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 border border-slate-700 bg-[#0b1116] rounded-lg">
          <div className="text-slate-400 text-sm">Total Batches</div>
          <div className="text-2xl font-bold mt-2">{batches.length}</div>
        </div>

        <div className="p-4 border border-red-800 bg-red-900/20 rounded-lg">
          <div className="text-red-300 text-sm flex items-center gap-2">
            <FiAlertTriangle size={16} /> Critical
          </div>
          <div className="text-2xl font-bold mt-2 text-red-400">
            {categorizedBatches.critical.length}
          </div>
          <div className="text-xs text-red-300 mt-1">
            ₹{calculateTotalValue(categorizedBatches.critical).toFixed(0)}
          </div>
        </div>

        <div className="p-4 border border-yellow-800 bg-yellow-900/20 rounded-lg">
          <div className="text-yellow-300 text-sm flex items-center gap-2">
            <FiArrowUp size={16} /> Warning
          </div>
          <div className="text-2xl font-bold mt-2 text-yellow-400">
            {categorizedBatches.warning.length}
          </div>
          <div className="text-xs text-yellow-300 mt-1">
            ₹{calculateTotalValue(categorizedBatches.warning).toFixed(0)}
          </div>
        </div>

        <div className="p-4 border border-green-800 bg-green-900/20 rounded-lg">
          <div className="text-green-300 text-sm flex items-center gap-2">
            <FiBarChart2 size={16} /> Safe
          </div>
          <div className="text-2xl font-bold mt-2 text-green-400">
            {categorizedBatches.safe.length}
          </div>
          <div className="text-xs text-green-300 mt-1">
            ₹{calculateTotalValue(categorizedBatches.safe).toFixed(0)}
          </div>
        </div>
      </div>

      {/* AI ANALYSIS INSIGHTS */}
      {analysis && (
        <div className="p-4 border border-purple-700 bg-purple-900/20 rounded-lg">
          <h3 className="text-lg font-semibold mb-3 text-purple-300">
            🤖 AI Analysis & Recommendations
          </h3>
          {analysis.raw_analysis ? (
            <div className="text-sm text-slate-300 whitespace-pre-wrap">
              {analysis.raw_analysis}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {analysis.high_risk && analysis.high_risk.length > 0 && (
                <div className="p-3 bg-red-900/30 rounded border border-red-700">
                  <div className="font-semibold text-red-300 mb-2">
                    🔴 High Risk ({analysis.high_risk.length})
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {analysis.high_risk.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.medium_risk && analysis.medium_risk.length > 0 && (
                <div className="p-3 bg-yellow-900/30 rounded border border-yellow-700">
                  <div className="font-semibold text-yellow-300 mb-2">
                    🟡 Medium Risk ({analysis.medium_risk.length})
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {analysis.medium_risk.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.actions && analysis.actions.length > 0 && (
                <div className="p-3 bg-blue-900/30 rounded border border-blue-700 col-span-2">
                  <div className="font-semibold text-blue-300 mb-2">
                    💡 Recommended Actions
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {analysis.actions.map((action, idx) => (
                      <li key={idx}>• {action}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FILTER BUTTONS */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded border ${
            filter === "all"
              ? "bg-slate-600 border-slate-500"
              : "border-slate-700 hover:bg-slate-800"
          }`}
        >
          All ({batches.length})
        </button>
        <button
          onClick={() => setFilter("critical")}
          className={`px-4 py-2 rounded border ${
            filter === "critical"
              ? "bg-red-700 border-red-600"
              : "border-slate-700 hover:bg-red-900"
          }`}
        >
          Critical ({categorizedBatches.critical.length})
        </button>
        <button
          onClick={() => setFilter("warning")}
          className={`px-4 py-2 rounded border ${
            filter === "warning"
              ? "bg-yellow-700 border-yellow-600"
              : "border-slate-700 hover:bg-yellow-900"
          }`}
        >
          Warning ({categorizedBatches.warning.length})
        </button>
        <button
          onClick={() => setFilter("safe")}
          className={`px-4 py-2 rounded border ${
            filter === "safe"
              ? "bg-green-700 border-green-600"
              : "border-slate-700 hover:bg-green-900"
          }`}
        >
          Safe ({categorizedBatches.safe.length})
        </button>
      </div>

      {/* BATCHES TABLE */}
      <div className="border border-slate-700 rounded-lg overflow-hidden bg-[#0b1116]">
        <table className="w-full">
          <thead className="bg-[#1e293b] border-b border-slate-700">
            <tr>
              <th className="p-3 text-left text-sm">Product</th>
              <th className="p-3 text-left text-sm">Batch No</th>
              <th className="p-3 text-left text-sm">Expiry Date</th>
              <th className="p-3 text-center text-sm">Days Left</th>
              <th className="p-3 text-center text-sm">Status</th>
              <th className="p-3 text-right text-sm">Qty</th>
              <th className="p-3 text-right text-sm">Value</th>
            </tr>
          </thead>
          <tbody>
            {filteredBatches.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-4 text-center text-slate-400">
                  No batches found
                </td>
              </tr>
            ) : (
              filteredBatches.map((batch) => {
                const daysLeft = calculateDaysTillExpiry(batch.expiry_date);
                const status = getExpiryStatusLabel(daysLeft);
                const statusColor = getExpiryStatusColor(daysLeft);
                const value = batch.qty * batch.unit_price;

                return (
                  <tr
                    key={batch.id}
                    className="border-b border-slate-800 hover:bg-[#1e293b] transition"
                  >
                    <td className="p-3 text-sm">{batch.product_name}</td>
                    <td className="p-3 text-sm font-mono text-cyan-400">
                      {batch.batch_no}
                    </td>
                    <td className="p-3 text-sm">
                      {new Date(batch.expiry_date).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-center text-sm font-semibold">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          daysLeft < 0 ? "bg-red-900 text-red-100" : statusColor
                        }`}
                      >
                        {daysLeft < 0 ? "EXPIRED" : daysLeft}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-3 py-1 rounded text-xs font-semibold ${statusColor}`}
                      >
                        {daysLeft < 0 ? "EXPIRED" : status}
                      </span>
                    </td>
                    <td className="p-3 text-right text-sm">{batch.qty}</td>
                    <td className="p-3 text-right text-sm">₹{value.toFixed(2)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* BATCH DETAILS MODAL (Optional) */}
      <div className="p-4 border border-slate-700 bg-[#0b1116] rounded-lg text-sm text-slate-400">
        <div className="flex items-start gap-2">
          <div className="mt-1">ℹ️</div>
          <div>
            <strong>Color Legend:</strong> Red = Expiring &lt;30 days | Yellow = Expiring
            30-60 days | Orange = Expiring 60-90 days | Green = Safe (&gt;90 days)
          </div>
        </div>
      </div>
    </div>
  );
}
