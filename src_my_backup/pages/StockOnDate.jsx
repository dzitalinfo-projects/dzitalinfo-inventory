import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { FiPrinter } from "react-icons/fi";
import { FaFileCsv, FaFileExcel, FaFilePdf } from "react-icons/fa";
import { AiOutlineBarChart } from "react-icons/ai";

export default function StockOnDate() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/stock_on_date.php`, {
        params: { from, to, supplier },
      });
      setSuppliers(res.data.suppliers || []);
      setRows(res.data.data || []);
      setTotals(res.data.totals || null);
    } catch (error) {
      console.error("Error loading data:", error);
      alert("Error loading stock data");
      setRows([]);
      setTotals(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const supplierParam = searchParams.get("supplier");
    if (fromParam) setFrom(fromParam);
    if (toParam) setTo(toParam);
    if (supplierParam) setSupplier(supplierParam);
    const loadSuppliers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/stock_on_date.php`);
        setSuppliers(res.data.suppliers || []);
      } catch (error) {
        console.error("Error loading suppliers:", error);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (from && to) loadData();
  }, [supplier]);

  const exportToExcel = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const exportRows = rows.map((r, idx) => ({
      "#": idx + 1,
      Product: r.product,
      "Opening Stock": r.open_stock,
      "Opening Value": r.open_value.toFixed(2),
      "Received Stock": r.received_stock,
      "Received Value": r.received_value.toFixed(2),
      "Issued Stock": r.issued_stock,
      "Issued Value": r.issued_value.toFixed(2),
      "Closing Stock": r.close_stock,
      "Closing Value": r.close_value.toFixed(2),
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Stock On Date");
    XLSX.writeFile(workbook, `StockOnDate_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const exportRows = rows.map((r, idx) => ({
      "#": idx + 1,
      Product: r.product,
      "Opening Stock": r.open_stock,
      "Opening Value": r.open_value.toFixed(2),
      "Received Stock": r.received_stock,
      "Received Value": r.received_value.toFixed(2),
      "Issued Stock": r.issued_stock,
      "Issued Value": r.issued_value.toFixed(2),
      "Closing Stock": r.close_stock,
      "Closing Value": r.close_value.toFixed(2),
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `StockOnDate_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF({ orientation: "landscape" });
    doc.text("STOCK POSITION REPORT", 14, 10);
    doc.text(`From: ${from}  To: ${to}`, 14, 18);
    doc.autoTable({
      head: [
        [
          "#",
          "Product",
          "Opening Stock",
          "Opening Value",
          "Received Stock",
          "Received Value",
          "Issued Stock",
          "Issued Value",
          "Closing Stock",
          "Closing Value",
        ],
      ],
      body: [
        ...rows.map((r, idx) => [
          idx + 1,
          r.product,
          r.open_stock,
          r.open_value.toFixed(2),
          r.received_stock,
          r.received_value.toFixed(2),
          r.issued_stock,
          r.issued_value.toFixed(2),
          r.close_stock,
          r.close_value.toFixed(2),
        ]),
        totals
          ? [
              "",
              "TOTAL",
              totals.open_stock,
              totals.open_value.toFixed(2),
              totals.received_stock,
              totals.received_value.toFixed(2),
              totals.issued_stock,
              totals.issued_value.toFixed(2),
              totals.close_stock,
              totals.close_value.toFixed(2),
            ]
          : [],
      ],
      startY: 25,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 41, 59] },
      didParseCell: (data) => {
        if (data.row.index === rows.length) {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [20, 30, 48];
          data.cell.styles.textColor = [251, 191, 36];
        }
      },
    });
    doc.save(`StockOnDate_${from}_to_${to}.pdf`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-amber-600 rounded-lg">
            <AiOutlineBarChart className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Stock Position</h1>
            <p className="text-slate-400 text-xs">
              Total: {rows.length} products
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-amber-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-amber-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">Supplier</span>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-amber-500 focus:outline-none"
            >
              <option value="">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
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
                  ["Received Value", "right"],
                  ["Issued Stock", "right"],
                  ["Issued Value", "right"],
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
                  <td colSpan="10" className="text-center py-12">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600" />
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center py-12 text-slate-400">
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
                        {r.open_stock}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-right">
                        {r.open_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-emerald-400 text-right">
                        {r.received_stock}
                      </td>
                      <td className="py-3 px-3 text-emerald-400 text-right">
                        {r.received_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-red-400 text-right">
                        {r.issued_stock}
                      </td>
                      <td className="py-3 px-3 text-red-400 text-right">
                        {r.issued_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-white font-semibold text-right">
                        {r.close_stock}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-semibold text-right">
                        {r.close_value.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {totals && (
                    <tr className="border-t-2 border-amber-600/50 bg-[#0d1520]">
                      <td
                        className="py-3 px-3 text-amber-400 font-bold"
                        colSpan="2"
                      >
                        TOTAL
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.open_stock}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.open_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.received_stock}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.received_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.issued_stock}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.issued_value.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.close_stock}
                      </td>
                      <td className="py-3 px-3 text-amber-400 font-bold text-right">
                        {totals.close_value.toFixed(2)}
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
