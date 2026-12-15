import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter } from "react-icons/fi";
import { FaFileCsv, FaFileExcel, FaFilePdf } from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { AiOutlineLineChart } from "react-icons/ai";

export default function ProfitLoss() {
  const today = new Date().toISOString().slice(0, 10);

  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/profit_loss.php`, {
        params: { from, to },
      });
      const data = res.data.data || [];
      setRows(data);

      if (data.length > 0) {
        setTotals({
          openingStock: data.reduce((s, r) => s + r.openingStock, 0),
          openingValue: data.reduce((s, r) => s + r.openingValue, 0),
          receivedStock: data.reduce((s, r) => s + r.receivedStock, 0),
          salesStock: data.reduce((s, r) => s + r.salesStock, 0),
          purchaseValue: data.reduce((s, r) => s + r.purchaseValue, 0),
          saleValue: data.reduce((s, r) => s + r.saleValue, 0),
          profitLoss: data.reduce((s, r) => s + r.profitLoss, 0),
          closingStock: data.reduce((s, r) => s + r.closingStock, 0),
          closingValue: data.reduce((s, r) => s + r.closingValue, 0),
        });
      } else {
        setTotals(null);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      alert("Error loading profit & loss data");
      setRows([]);
      setTotals(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const exportToExcel = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const exportRows = rows.map((r, idx) => ({
      "#": idx + 1,
      Product: r.product,
      "Opening Stock": r.openingStock,
      "Opening Value": r.openingValue,
      "Received Stock": r.receivedStock,
      "Sales Stock": r.salesStock,
      "Purchase Value": r.purchaseValue,
      "Sale Value": r.saleValue,
      "Profit & Loss": r.profitLoss,
      "Closing Stock": r.closingStock,
      "Closing Value": r.closingValue,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Profit & Loss");
    XLSX.writeFile(workbook, `ProfitLoss_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const exportRows = rows.map((r, idx) => ({
      "#": idx + 1,
      Product: r.product,
      "Opening Stock": r.openingStock,
      "Opening Value": r.openingValue,
      "Received Stock": r.receivedStock,
      "Sales Stock": r.salesStock,
      "Purchase Value": r.purchaseValue,
      "Sale Value": r.saleValue,
      "Profit & Loss": r.profitLoss,
      "Closing Stock": r.closingStock,
      "Closing Value": r.closingValue,
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `ProfitLoss_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF({ orientation: "landscape" });
    doc.text("PROFIT & LOSS REPORT", 14, 10);
    doc.text(`From: ${from}  To: ${to}`, 14, 18);
    doc.autoTable({
      head: [
        [
          "#",
          "Product",
          "Opening Stock",
          "Opening Value",
          "Received Stock",
          "Sales Stock",
          "Purchase Value",
          "Sale Value",
          "Profit & Loss",
          "Closing Stock",
          "Closing Value",
        ],
      ],
      body: [
        ...rows.map((r, idx) => [
          idx + 1,
          r.product,
          r.openingStock,
          r.openingValue,
          r.receivedStock,
          r.salesStock,
          r.purchaseValue,
          r.saleValue,
          r.profitLoss,
          r.closingStock,
          r.closingValue,
        ]),
        totals
          ? [
              "",
              "TOTAL",
              totals.openingStock,
              totals.openingValue.toFixed(2),
              totals.receivedStock,
              totals.salesStock,
              totals.purchaseValue.toFixed(2),
              totals.saleValue.toFixed(2),
              totals.profitLoss.toFixed(2),
              totals.closingStock,
              totals.closingValue.toFixed(2),
            ]
          : [],
      ],
      startY: 25,
      styles: { fontSize: 7 },
      headStyles: { fillColor: [88, 28, 135] },
      didParseCell: (data) => {
        if (data.row.index === rows.length) {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [50, 10, 80];
          data.cell.styles.textColor = [192, 132, 252];
        }
      },
    });
    doc.save(`ProfitLoss_${from}_to_${to}.pdf`);
  };

  const fmt = (n) => (typeof n === "number" ? n.toFixed(2) : n);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-purple-600 rounded-lg">
            <AiOutlineLineChart className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Profit & Loss</h1>
            <p className="text-slate-400 text-xs">
              Total: {rows.length} products
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-purple-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-purple-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Submit"}
          </button>
          <button
            onClick={() => window.print()}
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-green-500/30 text-xs font-semibold transition"
          >
            <FiPrinter size={12} /> Print
          </button>
          <button
            onClick={exportToExcel}
            disabled={rows.length === 0 || loading}
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-emerald-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileExcel size={12} /> Excel
          </button>
          <button
            onClick={exportToCSV}
            disabled={rows.length === 0 || loading}
            style={{ background: "rgba(251,146,60,0.1)", color: "#fb923c" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-orange-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileCsv size={12} /> CSV
          </button>
          <button
            onClick={exportToPDF}
            disabled={rows.length === 0 || loading}
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-red-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFilePdf size={12} /> PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 1200 }}>
            <thead className="bg-slate-900 border-b border-slate-800 sticky top-0">
              <tr>
                {[
                  ["#", "left"],
                  ["Product", "left"],
                  ["Opening Stock", "right"],
                  ["Opening Value", "right"],
                  ["Received Stock", "right"],
                  ["Sales Stock", "right"],
                  ["Purchase Value", "right"],
                  ["Sale Value", "right"],
                  ["Profit & Loss", "right"],
                  ["Closing Stock", "right"],
                  ["Closing Value", "right"],
                ].map(([label, align]) => (
                  <th
                    key={label}
                    className={`py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-${align}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11" className="text-center py-12">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="11" className="text-center py-12 text-slate-400">
                    No records found
                  </td>
                </tr>
              ) : (
                <>
                  {rows.map((r, i) => (
                    <tr
                      key={i}
                      className="border-b border-slate-800 hover:bg-[#161b22] transition"
                    >
                      <td className="py-3 px-3 text-slate-400">{i + 1}</td>
                      <td className="py-3 px-3 text-white font-medium">
                        {r.product}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-right">
                        {r.openingStock}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-right">
                        {fmt(r.openingValue)}
                      </td>
                      <td className="py-3 px-3 text-emerald-400 text-right">
                        {r.receivedStock}
                      </td>
                      <td className="py-3 px-3 text-red-400 text-right">
                        {r.salesStock}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-right">
                        {fmt(r.purchaseValue)}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-right">
                        {fmt(r.saleValue)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-semibold ${r.profitLoss >= 0 ? "text-emerald-400" : "text-red-400"}`}
                      >
                        {fmt(r.profitLoss)}
                      </td>
                      <td className="py-3 px-3 text-white font-semibold text-right">
                        {r.closingStock}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-semibold text-right">
                        {fmt(r.closingValue)}
                      </td>
                    </tr>
                  ))}

                  {totals && (
                    <tr className="border-t-2 border-purple-600/50 bg-[#0d1520]">
                      <td
                        className="py-3 px-3 text-purple-400 font-bold"
                        colSpan="2"
                      >
                        TOTAL
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.openingStock}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.openingValue.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.receivedStock}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.salesStock}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.purchaseValue.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.saleValue.toFixed(2)}
                      </td>
                      <td
                        className={`py-3 px-3 font-bold text-right ${totals.profitLoss >= 0 ? "text-emerald-400" : "text-red-400"}`}
                      >
                        {totals.profitLoss.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.closingStock}
                      </td>
                      <td className="py-3 px-3 text-purple-400 font-bold text-right">
                        {totals.closingValue.toFixed(2)}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
