import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiPrinter, FiSearch } from "react-icons/fi";
import { AiOutlineShoppingCart } from "react-icons/ai";
import {
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaChevronRight,
  FaChevronLeft,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function MyPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [filteredPurchases, setFilteredPurchases] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);
  const navigate = useNavigate();

  // Modal State
  const [popup, setPopup] = useState({
    show: false,
    type: "success", // success, error, delete
    title: "",
    message: "",
    id: null,
  });

  const formatDateInput = (date) => {
    if (!date) return "";
    const [y, m, d] = date.split("-");
    return `${m}/${d}/${y}`;
  };

  // ✅ Initialize from localStorage, fallback to today
  useEffect(() => {
    const savedFromDate = localStorage.getItem("purchaseFilterFromDate");
    const savedToDate = localStorage.getItem("purchaseFilterToDate");

    if (savedFromDate && savedToDate) {
      setFromDate(savedFromDate);
      setToDate(savedToDate);
    } else {
      const today = new Date().toISOString().split("T")[0];
      setFromDate(today);
      setToDate(today);
    }
  }, []);

  // ✅ Save dates to localStorage when they change and load purchases
  useEffect(() => {
    if (fromDate && toDate) {
      localStorage.setItem("purchaseFilterFromDate", fromDate);
      localStorage.setItem("purchaseFilterToDate", toDate);
      loadPurchases();
    }
  }, [fromDate, toDate]);

  const loadPurchases = async () => {
    setLoading(true);
    setCurrentPage(1);
    setSearchQuery("");
    try {
      const res = await axios.get(
        `${API_BASE}/purchase.php?from_date=${fromDate}&to_date=${toDate}`,
      );
      if (res.data.status === "success") {
        setPurchases(res.data.data);
        setFilteredPurchases(res.data.data);
      }
    } catch (err) {
      console.error("Error loading purchases:", err);
      showPopup("error", "Error", "Failed to load purchases");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
    if (!query.trim()) {
      setFilteredPurchases(purchases);
      return;
    }
    const filtered = purchases.filter((p) => {
      const s = query.toLowerCase();
      return (
        p.invoice_no?.toLowerCase().includes(s) ||
        p.customer_name?.toLowerCase().includes(s) ||
        p.transaction_number?.toLowerCase().includes(s) ||
        p.place_of_supply?.toLowerCase().includes(s)
      );
    });
    setFilteredPurchases(filtered);
  };

  const showPopup = (type, title, message, id = null) => {
    setPopup({ show: true, type, title, message, id });
    if (type !== "delete") {
      setTimeout(() => setPopup({ ...popup, show: false }), 3000);
    }
  };

  const deletePurchase = async (purchaseId) => {
    showPopup(
      "delete",
      "Delete Confirm",
      "Are you sure you want to delete this purchase?",
      purchaseId,
    );
  };

  const confirmDelete = async (purchaseId) => {
    try {
      const res = await axios.post(`${API_BASE}/purchase.php`, {
        action: "delete",
        id: purchaseId,
      });
      if (res.data.status === "success") {
        setPopup({ ...popup, show: false });
        loadPurchases();
        showPopup("success", "Deleted!", "Purchase deleted successfully!");
      } else {
        showPopup(
          "error",
          "Error",
          res.data.message || "Failed to delete purchase",
        );
      }
    } catch (err) {
      showPopup("error", "Error", "Error deleting purchase");
    }
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    const [y, m, day] = d.split("-");
    if (!y || !m || !day) return d;
    return `${day}-${m}-${y}`;
  };

  const totalPages = Math.ceil(filteredPurchases.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPurchases = filteredPurchases.slice(startIndex, endIndex);

  const exportToCSV = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const headers = [
      "S.No",
      "Txn No",
      "Invoice No",
      "Date",
      "Supplier",
      "Place of Supply",
      "Exp Date",
      "Disc%",
      "Disc Amt",
      "CGST",
      "SGST",
      "IGST",
      "Taxable",
      "Tax",
      "Total",
    ];
    const rows = filteredPurchases.map((p, i) => [
      i + 1,
      p.transaction_number,
      p.invoice_no,
      fmtDate(p.invoice_date),
      p.customer_name,
      p.place_of_supply,
      fmtDate(p.exp_date) || "-",
      parseFloat(p.invoice_disc_per || 0).toFixed(2),
      parseFloat(p.invoice_disc_amt || 0).toFixed(2),
      parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
      parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
      parseFloat(p.invoice_igst_amt || 0).toFixed(2),
      parseFloat(p.invoice_taxable || 0).toFixed(2),
      parseFloat(p.invoice_tax_amt || 0).toFixed(2),
      parseFloat(p.paid_amount || 0).toFixed(2),
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `purchases_${fromDate}_to_${toDate}.csv`;
    a.click();
    showPopup("success", "Exported!", "CSV exported successfully!");
  };

  const exportToExcel = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const data = filteredPurchases.map((p, i) => ({
      "S.No": i + 1,
      "Txn No": p.transaction_number,
      "Invoice No": p.invoice_no,
      Date: fmtDate(p.invoice_date),
      Supplier: p.customer_name,
      "Place of Supply": p.place_of_supply,
      "Exp Date": fmtDate(p.exp_date) || "-",
      "Disc%": parseFloat(p.invoice_disc_per || 0).toFixed(2),
      "Disc Amt": parseFloat(p.invoice_disc_amt || 0).toFixed(2),
      CGST: parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
      SGST: parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
      IGST: parseFloat(p.invoice_igst_amt || 0).toFixed(2),
      Taxable: parseFloat(p.invoice_taxable || 0).toFixed(2),
      Tax: parseFloat(p.invoice_tax_amt || 0).toFixed(2),
      Total: parseFloat(p.paid_amount || 0).toFixed(2),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchases");
    XLSX.writeFile(wb, `purchases_${fromDate}_to_${toDate}.xlsx`);
    showPopup("success", "Exported!", "Excel exported successfully!");
  };

  const exportToPDF = () => {
    if (!filteredPurchases.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    const doc = new jsPDF("l", "mm", "a4");
    const pw = doc.internal.pageSize.getWidth();
    doc.setFontSize(16);
    doc.text("Purchase History Report", pw / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(
      `From: ${formatDateInput(fromDate)} To: ${formatDateInput(toDate)}`,
      pw / 2,
      22,
      { align: "center" },
    );
    doc.autoTable({
      head: [
        [
          "S.No",
          "Txn No",
          "Invoice No",
          "Date",
          "Supplier",
          "Place",
          "Exp Date",
          "Disc%",
          "Disc Amt",
          "CGST",
          "SGST",
          "IGST",
          "Taxable",
          "Tax",
          "Total",
        ],
      ],
      body: filteredPurchases.map((p, i) => [
        i + 1,
        p.transaction_number,
        p.invoice_no,
        fmtDate(p.invoice_date),
        p.customer_name.substring(0, 12),
        p.place_of_supply.substring(0, 10),
        fmtDate(p.exp_date) || "-",
        parseFloat(p.invoice_disc_per || 0).toFixed(2),
        parseFloat(p.invoice_disc_amt || 0).toFixed(2),
        parseFloat(p.invoice_cgst_amt || 0).toFixed(2),
        parseFloat(p.invoice_sgst_amt || 0).toFixed(2),
        parseFloat(p.invoice_igst_amt || 0).toFixed(2),
        parseFloat(p.invoice_taxable || 0).toFixed(2),
        parseFloat(p.invoice_tax_amt || 0).toFixed(2),
        parseFloat(p.paid_amount || 0).toFixed(2),
      ]),
      startY: 28,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { top: 10, right: 5, bottom: 5, left: 5 },
    });
    doc.save(`purchases_${fromDate}_to_${toDate}.pdf`);
    showPopup("success", "Exported!", "PDF exported successfully!");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1116] via-[#0f1419] to-[#0b1116]">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 bg-blue-600 rounded-lg">
            <AiOutlineShoppingCart className="text-xl text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Purchase Orders</h1>
            <p className="text-slate-400 text-xs">
              Total: {purchases.length} orders
            </p>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg p-4 mb-4">
        {/* Search */}
        <div className="flex items-center gap-2 bg-[#0a0f14] border border-slate-700 rounded-lg px-3 py-2.5 mb-3">
          <FiSearch className="text-slate-500 shrink-0" size={16} />
          <input
            type="text"
            placeholder="Search invoice, supplier, trans ID..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-transparent text-white text-sm outline-none placeholder-slate-500"
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-blue-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-400 text-xs font-medium">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-slate-700 px-2.5 py-2 rounded text-slate-300 text-sm focus:border-blue-500 focus:outline-none"
              style={{ colorScheme: "dark" }}
            />
          </div>
        </div>

        {/* Export buttons */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportToCSV}
            disabled={!filteredPurchases.length}
            style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-green-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileCsv size={12} /> CSV
          </button>
          <button
            onClick={exportToExcel}
            disabled={!filteredPurchases.length}
            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-emerald-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFileExcel size={12} /> Excel
          </button>
          <button
            onClick={exportToPDF}
            disabled={!filteredPurchases.length}
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
            className="flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-transparent hover:border-red-500/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <FaFilePdf size={12} /> PDF
          </button>
        </div>
      </div>

      {/* Popup Modal */}
      {popup.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div
            className={`rounded-xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 ${
              popup.type === "success"
                ? "bg-gradient-to-br from-green-900/50 to-green-800/30 border border-green-500/30"
                : popup.type === "delete"
                  ? "bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border border-yellow-500/30"
                  : "bg-gradient-to-br from-red-900/50 to-red-800/30 border border-red-500/30"
            }`}
          >
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  popup.type === "success"
                    ? "bg-green-500/20"
                    : popup.type === "delete"
                      ? "bg-yellow-500/20"
                      : "bg-red-500/20"
                }`}
              >
                {popup.type === "success" && (
                  <svg
                    className="w-8 h-8 text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
                {popup.type === "delete" && (
                  <svg
                    className="w-8 h-8 text-yellow-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                )}
                {popup.type === "error" && (
                  <svg
                    className="w-8 h-8 text-red-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                )}
              </div>
            </div>

            {/* Title */}
            <h3
              className={`text-center text-xl font-bold mb-2 ${
                popup.type === "success"
                  ? "text-green-300"
                  : popup.type === "delete"
                    ? "text-yellow-300"
                    : "text-red-300"
              }`}
            >
              {popup.title}
            </h3>

            {/* Message */}
            <p className="text-center text-slate-300 mb-6">{popup.message}</p>

            {/* Buttons */}
            {popup.type === "delete" ? (
              <div className="flex gap-3">
                <button
                  onClick={() => confirmDelete(popup.id)}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition"
                >
                  Delete
                </button>
                <button
                  onClick={() => setPopup({ ...popup, show: false })}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPopup({ ...popup, show: false })}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-[#0f1419] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-sm" style={{ minWidth: 1400 }}>
            <thead className="bg-slate-900 border-b border-slate-800 sticky top-0">
              <tr>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  #
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Txn No
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Invoice No
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Date
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Supplier
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Place of Supply
                </th>
                <th className="text-left py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Exp Date
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Disc%
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Disc Amt
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  CGST
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  SGST
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  IGST
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Taxable
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Tax
                </th>
                <th className="text-right py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Total
                </th>
                <th className="text-center py-3 px-3 text-slate-400 text-xs font-semibold uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="16" className="text-center py-12">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : currentPurchases.length === 0 ? (
                <tr>
                  <td colSpan="16" className="text-center py-12 text-slate-400">
                    No purchases found
                  </td>
                </tr>
              ) : (
                currentPurchases.map((p, idx) => (
                  <tr
                    key={p.id}
                    className="border-b border-slate-800 hover:bg-[#161b22] transition"
                  >
                    <td className="py-3 px-3 text-slate-400 font-medium">
                      {startIndex + idx + 1}
                    </td>
                    <td className="py-3 px-3 text-slate-300 text-xs">
                      {p.transaction_number}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-blue-400 font-semibold">
                        {p.invoice_no}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      {fmtDate(p.invoice_date)}
                    </td>
                    <td className="py-3 px-3 text-white">{p.customer_name}</td>
                    <td className="py-3 px-3 text-slate-300">
                      {p.place_of_supply}
                    </td>
                    <td className="py-3 px-3 text-amber-400">
                      {fmtDate(p.exp_date) || "-"}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      {parseFloat(p.invoice_disc_per || 0).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      ₹{parseFloat(p.invoice_disc_amt || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      ₹{parseFloat(p.invoice_cgst_amt || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      ₹{parseFloat(p.invoice_sgst_amt || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      ₹{parseFloat(p.invoice_igst_amt || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-300">
                      ₹{parseFloat(p.invoice_taxable || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-emerald-400">
                      ₹{parseFloat(p.invoice_tax_amt || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-white font-semibold">
                      ₹{parseFloat(p.paid_amount || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-1.5 justify-center">
                        <button
                          onClick={() =>
                            navigate(
                              `/purchase?transaction_number=${p.transaction_number}`,
                            )
                          }
                          title="Edit"
                          style={{
                            background: "rgba(59,130,246,0.12)",
                            color: "#3b82f6",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiEdit size={12} />
                        </button>
                        <button
                          onClick={() =>
                            navigate(
                              `/purchase-invoice/${p.transaction_number}?print=true&from=my-purchases`,
                            )
                          }
                          title="Print"
                          style={{
                            background: "rgba(34,197,94,0.12)",
                            color: "#22c55e",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiPrinter size={12} />
                        </button>
                        <button
                          onClick={() =>
                            navigate(
                              `/purchase-thermal/${p.transaction_number}`,
                            )
                          }
                          title="Thermal"
                          style={{
                            background: "rgba(168,85,247,0.12)",
                            color: "#a855f7",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80 text-xs"
                        >
                          🧾
                        </button>
                        <button
                          onClick={() => deletePurchase(p.id)}
                          title="Delete"
                          style={{
                            background: "rgba(239,68,68,0.12)",
                            color: "#ef4444",
                          }}
                          className="w-[30px] h-[30px] rounded-[7px] flex items-center justify-center transition hover:opacity-80"
                        >
                          <FiTrash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredPurchases.length > 0 && (
          <div className="border-t border-slate-700 bg-[#161b22] px-4 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-slate-400 text-xs">
                Showing{" "}
                <span className="text-blue-400 font-semibold">
                  {startIndex + 1}
                </span>{" "}
                –{" "}
                <span className="text-blue-400 font-semibold">
                  {Math.min(endIndex, filteredPurchases.length)}
                </span>{" "}
                of{" "}
                <span className="text-blue-400 font-semibold">
                  {filteredPurchases.length}
                </span>{" "}
                purchases
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-700 text-white text-xs font-medium disabled:opacity-50 hover:bg-slate-600 transition"
                >
                  <FaChevronLeft size={10} /> Prev
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${currentPage === page ? "bg-blue-600 text-white" : "text-slate-300 hover:text-white hover:bg-slate-700"}`}
                      >
                        {page}
                      </button>
                    ),
                  )}
                </div>
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded bg-slate-700 text-white text-xs font-medium disabled:opacity-50 hover:bg-slate-600 transition"
                >
                  Next <FaChevronRight size={10} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
