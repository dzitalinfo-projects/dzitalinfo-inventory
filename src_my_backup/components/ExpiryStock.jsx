import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { FiPrinter } from "react-icons/fi";
import { FaFileCsv, FaFileExcel, FaFilePdf } from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable"; // ✅ FIXED: named import instead of side-effect import
import { AiOutlineWarning } from "react-icons/ai";

export default function ExpiryStock() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterDays, setFilterDays] = useState(null);

  // Helper to get date X days from today
  const getDateFromNow = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split("T")[0];
  };

  // Helper to get today's date
  const getToday = () => {
    return new Date().toISOString().split("T")[0];
  };

  // Quick filter handlers
  const handleQuickFilter = (days) => {
    const today = getToday();
    const futureDate = getDateFromNow(days);
    setFrom(today);
    setTo(futureDate);
    setFilterDays(days);
  };

  // ✅ NEW: Expired filter — from far past to today
  const handleExpiredFilter = () => {
    setFrom("2000-01-01");
    setTo(getToday());
    setFilterDays("expired");
  };

  // Clear filters
  const handleClearFilters = () => {
    setFrom("");
    setTo("");
    setSupplier("");
    setFilterDays(null);
    setRows([]);
  };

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

  // ✅ FIXED PDF: use autoTable(doc, {...}) instead of doc.autoTable({...})
  const exportToPDF = () => {
    if (rows.length === 0) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("EXPIRY STOCK POSITION", 14, 14);
    doc.setFontSize(10);
    doc.text(`From: ${from}   To: ${to}`, 14, 22);

    autoTable(doc, {
      head: [["SNO", "Batch", "Product", "MRP", "Stock", "Expiry Date"]],
      body: rows.map((r, idx) => [
        idx + 1,
        r.batch || "-",
        r.name || "-",
        r.mrp || "-",
        r.stock || "-",
        r.expiry || "-",
      ]),
      startY: 28,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [220, 38, 38] }, // red header to match theme
    });

    doc.save(`ExpiryStock_${from}_to_${to}.pdf`);
  };

  // ✅ FIXED PRINT: Simple, clean print layout - removes horizontal scrolling completely
  const handlePrint = () => {
    const styleId = "expiry-print-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.innerHTML = `
        @media print {
          * { margin: 0; padding: 0; }
          body { visibility: hidden; }
          #expiry-print-table { visibility: visible; position: absolute; top: 0; left: 0; width: 100%; }
          #expiry-print-table * { visibility: visible; }
          
          #expiry-print-table {
            background: white;
            color: black;
            padding: 10mm;
            font-family: Arial, sans-serif;
          }
          
          .print-header { text-align: center; margin-bottom: 12px; }
          .print-title { font-size: 14px; font-weight: bold; margin-bottom: 2px; }
          .print-subtitle { font-size: 10px; color: #333; }
          
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8px;
          }
          
          th, td {
            border: 1px solid #000;
            padding: 3px 4px;
            text-align: left;
          }
          
          th {
            background: #ccc;
            font-weight: bold;
            color: black;
          }
          
          td {
            color: black;
            background: white;
          }
          
          thead { display: table-header-group; }
          tr { page-break-inside: avoid; }
          
          .overflow-x-auto {
            overflow: visible;
          }
        }
      `;
      document.head.appendChild(style);
    }
    window.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 bg-red-600 rounded-lg">
              <AiOutlineWarning className="text-xl text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Expiry Stock</h1>
              <p className="text-slate-400 text-sm">
                Total: {rows.length} items
              </p>
            </div>
          </div>
        </div>

        {/* Info Message */}
        <div className="bg-[#0f1419] border border-red-800/30 rounded-lg p-3 mb-4">
          <p className="text-slate-400 text-xs">
            ℹ️ Products expiring before the selected date will be displayed
            <br />
            <span className="text-slate-500 text-[10px] mt-1 block">
              💡 Expiry Date shown = Manufacturer's Expiry Date (shelf life of
              the product)
            </span>
          </p>
        </div>

        {/* Quick Filter Buttons */}
        <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-slate-400 text-xs font-medium">
              Quick Filter:
            </span>

            {/* ✅ NEW: Expired button */}
            <button
              onClick={handleExpiredFilter}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                filterDays === "expired"
                  ? "bg-red-700 text-white"
                  : "bg-slate-800 text-red-400 hover:bg-red-900/40 border border-red-800/40"
              }`}
            >
              🔴 Expired
            </button>

            <button
              onClick={() => handleQuickFilter(30)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                filterDays === 30
                  ? "bg-orange-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => handleQuickFilter(60)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                filterDays === 60
                  ? "bg-yellow-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              60 Days
            </button>
            <button
              onClick={() => handleQuickFilter(90)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                filterDays === 90
                  ? "bg-yellow-500 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              90 Days
            </button>
            <button
              onClick={handleClearFilters}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
            >
              Clear
            </button>
          </div>

          {/* Filters Card */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-medium">From</span>
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setFilterDays(null);
                }}
                className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-red-500 focus:outline-none"
                style={{ colorScheme: "dark" }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-medium">To</span>
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setFilterDays(null);
                }}
                className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-red-500 focus:outline-none"
                style={{ colorScheme: "dark" }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-medium">
                Supplier
              </span>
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
            {/* ✅ FIXED Print: calls handlePrint with improved CSS */}
            <button
              onClick={handlePrint}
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

        {/* ✅ Table wrapped with id for print targeting */}
        <div
          id="expiry-print-table"
          className="bg-[#0f1419] border border-slate-800 rounded-lg overflow-hidden flex flex-col"
        >
          {/* Print-only header */}
          <div className="print-header">
            <div className="print-title">EXPIRY STOCK POSITION</div>
            <div className="print-subtitle">
              From: {from} &nbsp; To: {to}
            </div>
          </div>

          <div className="flex-1">
            <table className="w-full text-sm" style={{ minWidth: "100%" }}>
              <thead className="bg-slate-900 border-b border-slate-800 sticky top-0">
                <tr>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                    #
                  </th>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                    Batch
                  </th>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                    Product
                  </th>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                    MRP
                  </th>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                    Stock
                  </th>
                  <th className="py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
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
                    <td
                      colSpan="6"
                      className="text-center py-12 text-slate-400"
                    >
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
                      <td className="py-3 px-3 text-slate-300">
                        ₹{r.mrp || "-"}
                      </td>
                      <td className="py-3 px-3 font-semibold">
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
    </div>
  );
}
