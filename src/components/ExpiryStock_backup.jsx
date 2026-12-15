import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter } from "react-icons/fi";
import { FaFileCsv, FaFileExcel, FaFilePdf } from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { AiOutlineWarning } from "react-icons/ai";

export default function ExpiryStock() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/expiry_stock.php`, {
        params: { from, to, supplier },
      });

      setSuppliers(res.data.suppliers || []);
      setRows(res.data.data || []);
    } catch (error) {
      console.error("Error loading data:", error);
      alert("Error loading expiry stock data");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Load suppliers first
    const loadSuppliers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/expiry_stock.php`);
        setSuppliers(res.data.suppliers || []);
      } catch (error) {
        console.error("Error loading suppliers:", error);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (from && to) {
      loadData();
    }
  }, [from, to, supplier]);

  const exportToExcel = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Expiry Stock");
    XLSX.writeFile(workbook, `ExpiryStock_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `ExpiryStock_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF();
    doc.text("EXPIRY STOCK POSITION", 14, 10);
    doc.text(`From: ${from} To: ${to}`, 14, 20);

    doc.autoTable({
      head: [["SNO", "Batch", "Product", "MRP", "Stock", "Expiry Date"]],
      body: rows.map((r, idx) => [
        idx + 1,
        r.batch || "-",
        r.name || "-",
        r.mrp || "-",
        r.stock || "-",
        r.expiry || "-",
      ]),
      startY: 30,
      styles: { fontSize: 9 },
    });

    doc.save(`ExpiryStock_${from}_to_${to}.pdf`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-red-600 rounded-lg">
            <AiOutlineWarning className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Expiry Stock</h1>
            <p className="text-slate-400 text-xs">Total: {rows.length} items</p>
          </div>
        </div>
      </div>

      {/* Info Message */}
      <div className="bg-[#0f1419] border border-red-800/30 rounded-lg p-3 mb-4">
        <p className="text-slate-400 text-xs">
          ℹ️ Products expiring before the selected date will be displayed
        </p>
      </div>

      {/* Filters Card */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
        {/* Dates and Supplier */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-red-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-red-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">Supplier</span>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-red-500 focus:outline-none"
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

        {/* Buttons */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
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
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 800 }}>
            <thead className="bg-slate-900 border-b border-slate-800 sticky top-0">
              <tr>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-left">
                  #
                </th>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-left">
                  Batch
                </th>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-left">
                  Product
                </th>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-right">
                  MRP
                </th>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-right">
                  Stock
                </th>
                <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase text-left">
                  Expiry Date
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-12">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-slate-400">
                    No expiry records found
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr
                    key={i}
                    className="border-b border-slate-800 hover:bg-[#161b22] transition"
                  >
                    <td className="py-3 px-3 text-slate-400">{i + 1}</td>
                    <td className="py-3 px-3 text-slate-300 font-mono text-xs">
                      {r.batch || "-"}
                    </td>
                    <td className="py-3 px-3 text-white font-medium">
                      {r.name || "-"}
                    </td>
                    <td className="py-3 px-3 text-slate-300 text-right">
                      ₹{r.mrp || "-"}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold">
                      <span className="text-red-400">{r.stock || "-"}</span>
                    </td>
                    <td className="py-3 px-3 text-red-400 font-semibold">
                      {r.expiry || "-"}
                    </td>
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
