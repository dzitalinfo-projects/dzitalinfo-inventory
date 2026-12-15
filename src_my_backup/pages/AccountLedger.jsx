import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";

export default function AccountLedger() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [toDate, setToDate]     = useState(() => new Date().toISOString().split("T")[0]);
  const [ledgerData, setLedgerData]       = useState([]);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [openingLabel, setOpeningLabel]     = useState("");
  const [openingCredit, setOpeningCredit]   = useState(0);
  const [openingDebit, setOpeningDebit]     = useState(0);
  const [totalCredit, setTotalCredit]       = useState(0);
  const [totalDebit, setTotalDebit]         = useState(0);
  const [netClosing, setNetClosing]         = useState(0);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [fetched, setFetched]   = useState(false);

  useEffect(() => { fetchAccounts(); }, []);

  const fetchAccounts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/accounts.php?action=get`);
      if (response.data.status === "success") setAccounts(response.data.data || []);
    } catch (err) {
      console.error("Error fetching accounts:", err.message);
    }
  };

  const fetchLedger = async () => {
    if (!fromDate || !toDate) {
      alert("Please select both From Date and To Date");
      return;
    }
    try {
      setLoading(true);
      setError("");
      setFetched(false);

      const url =
        `${API_BASE}/payments_receipts.php` +
        `?key=pharmacy_key&pswd=phar@123&transac=get_accountledger` +
        `&from=${fromDate}&to=${toDate}` +
        (selectedAccount ? `&account_id=${selectedAccount}` : "");

      const response = await axios.get(url);

      if (response.data.status === "success") {
        const d = response.data;
        setLedgerData(d.data || []);
        setOpeningBalance(parseFloat(d.opening_balance || 0));
        setOpeningLabel(d.opening_label || "");
        setOpeningCredit(parseFloat(d.opening_credit || 0));
        setOpeningDebit(parseFloat(d.opening_debit || 0));
        setTotalCredit(parseFloat(d.total_credit || 0));
        setTotalDebit(parseFloat(d.total_debit || 0));
        setNetClosing(parseFloat(d.net_closing || 0));
        setFetched(true);
      } else {
        setError(response.data.message || "Failed to fetch ledger");
        setLedgerData([]);
      }
    } catch (err) {
      setError("Error fetching ledger: " + err.message);
      setLedgerData([]);
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n) =>
    parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });

  const selectedAccountName =
    accounts.find((a) => String(a.id) === String(selectedAccount))
      ?.account_name || "All Accounts";

  // ── Export helpers ──────────────────────────────────────────────

  const exportCSV = () => {
    const headers = ["S.No", "Date", "Narration", "Invoice No", "Credit", "Debit", "Closing"];
    const openingRow = [
      "", "",
      openingLabel || "Opening Balance",
      "",
      openingCredit > 0 ? parseFloat(openingCredit).toFixed(2) : "0.00",
      openingDebit  > 0 ? parseFloat(openingDebit).toFixed(2)  : "0.00",
      parseFloat(openingBalance).toFixed(2),
    ];
    const dataRows = ledgerData.map((row, i) => [
      i + 1,
      row.invoice_date || "-",
      row.narration || "-",
      row.invoice_no || "-",
      parseFloat(row.credit || 0).toFixed(2),
      parseFloat(row.debit  || 0).toFixed(2),
      parseFloat(row.closing || 0).toFixed(2),
    ]);
    const totalRow = [
      "", "", "Net Balance", "",
      parseFloat(totalCredit).toFixed(2),
      parseFloat(totalDebit).toFixed(2),
      parseFloat(netClosing).toFixed(2),
    ];

    const csvContent = [headers, openingRow, ...dataRows, totalRow]
      .map((r) => r.map((c) => `"${c}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `ledger_${fromDate}_to_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    // Build an HTML table and use it as Excel-compatible XLS
    const rows = [
      ["S.No", "Date", "Narration", "Invoice No", "Credit", "Debit", "Closing"],
      [
        "", "",
        openingLabel || "Opening Balance",
        "",
        openingCredit > 0 ? parseFloat(openingCredit).toFixed(2) : "0.00",
        openingDebit  > 0 ? parseFloat(openingDebit).toFixed(2)  : "0.00",
        parseFloat(openingBalance).toFixed(2),
      ],
      ...ledgerData.map((row, i) => [
        i + 1,
        row.invoice_date || "-",
        row.narration || "-",
        row.invoice_no || "-",
        parseFloat(row.credit || 0).toFixed(2),
        parseFloat(row.debit  || 0).toFixed(2),
        parseFloat(row.closing || 0).toFixed(2),
      ]),
      [
        "", "", "Net Balance", "",
        parseFloat(totalCredit).toFixed(2),
        parseFloat(totalDebit).toFixed(2),
        parseFloat(netClosing).toFixed(2),
      ],
    ];

    let tableHtml = `<table border="1"><thead><tr>${rows[0].map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>`;
    rows.slice(1).forEach(r => {
      tableHtml += `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`;
    });
    tableHtml += "</tbody></table>";

    const blob = new Blob(
      [`<html xmlns:o='urn:schemas-microsoft-com:office:office'><head><meta charset='utf-8'/></head><body>${tableHtml}</body></html>`],
      { type: "application/vnd.ms-excel;charset=utf-8;" }
    );
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `ledger_${fromDate}_to_${toDate}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Account Ledger</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 11px; color: #000; margin: 10mm; }
          h3   { text-align: center; color: #c00; margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; }
          th { background: #1e40af; color: #fff; padding: 6px 8px; border: 1px solid #999; text-align: left; }
          td { padding: 5px 8px; border: 1px solid #ccc; }
          tr:nth-child(even) td { background: #f5f5f5; }
          .total-row td { font-weight: bold; background: #e8f0fe; }
          .opening-row td { font-weight: bold; background: #fffbea; }
          .text-right { text-align: right; }
        </style>
      </head>
      <body>
        <h3>ACCOUNT COPY FROM ${selectedAccountName.toUpperCase()} PERIOD OF ${fromDate} TO ${toDate}</h3>
        <table>
          <thead>
            <tr>
              <th>S.No</th><th>Date</th><th>Narration</th><th>Invoice No</th>
              <th class="text-right">Credit</th><th class="text-right">Debit</th><th class="text-right">Closing</th>
            </tr>
          </thead>
          <tbody>
            <tr class="opening-row">
              <td colspan="2"></td>
              <td>${openingLabel || "Opening Balance"}</td>
              <td></td>
              <td class="text-right">${openingCredit > 0 ? fmt(openingCredit) : "0.00"}</td>
              <td class="text-right">${openingDebit  > 0 ? fmt(openingDebit)  : "0.00"}</td>
              <td class="text-right">${fmt(openingBalance)}</td>
            </tr>
            ${ledgerData.map((row, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${row.invoice_date || "-"}</td>
                <td>${row.narration || "-"}</td>
                <td>${row.invoice_no || "-"}</td>
                <td class="text-right">${parseFloat(row.credit || 0) > 0 ? fmt(row.credit) : ""}</td>
                <td class="text-right">${parseFloat(row.debit  || 0) > 0 ? fmt(row.debit)  : ""}</td>
                <td class="text-right">${fmt(row.closing)}</td>
              </tr>
            `).join("")}
            <tr class="total-row">
              <td colspan="3" style="text-align:right">Net Balance :</td>
              <td></td>
              <td class="text-right">₹${fmt(totalCredit)}</td>
              <td class="text-right">₹${fmt(totalDebit)}</td>
              <td class="text-right">₹${fmt(netClosing)}</td>
            </tr>
          </tbody>
        </table>
      </body>
      </html>
    `;
    const win = window.open("", "_blank");
    win.document.write(printContent);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const handlePrint = () => window.print();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          body { background: white !important; color: #000 !important; }
          .print\\:hidden { display: none !important; }
          .print-area { color: #000 !important; background: white !important; }
        }
      `}</style>

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 print:hidden">
          <h1 className="text-4xl font-bold mb-2">Account Ledger</h1>
          <p className="text-slate-400">View account-wise ledger by date range</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300 print:hidden">
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="mb-6 p-5 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-300">From Date</label>
              <input
                type="date" value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-300">To Date</label>
              <input
                type="date" value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-300">Account</label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                style={{ colorScheme: "dark" }}
              >
                <option value="">All Accounts</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.account_name}</option>
                ))}
              </select>
            </div>
            <div>
              <button
                onClick={fetchLedger} disabled={loading}
                className="w-full px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-green-500/50 transition disabled:opacity-50"
              >
                {loading ? "Loading..." : "Fetch Data"}
              </button>
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        {loading ? (
          <div className="text-center py-12 print:hidden">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading ledger...</p>
          </div>
        ) : fetched ? (
          <div className="print-area">
            {/* Title */}
            <div style={{ textAlign: "center", marginBottom: "12px" }}>
              <div className="font-semibold text-sm text-red-400" style={{ color: "#dc2626" }}>
                ACCOUNT COPY FROM {selectedAccountName.toUpperCase()} PERIOD OF {fromDate} TO {toDate}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 mb-4 print:hidden">
              <button
                onClick={exportCSV}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-medium transition text-sm"
              >
                📄 CSV
              </button>
              <button
                onClick={exportExcel}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-600 rounded-lg text-white font-medium transition text-sm"
              >
                📊 Excel
              </button>
              <button
                onClick={exportPDF}
                className="px-5 py-2 bg-red-700 hover:bg-red-600 rounded-lg text-white font-medium transition text-sm"
              >
                📕 PDF
              </button>
              <button
                onClick={handlePrint}
                className="px-5 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-white font-medium transition text-sm"
              >
                🖨️ PRINT
              </button>
            </div>

            <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden print:border print:border-gray-400 print:bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-sm print:text-black">
                  <thead>
                    <tr className="bg-blue-700">
                      <th className="px-4 py-3 text-left font-semibold text-white border border-blue-600">S.No</th>
                      <th className="px-4 py-3 text-left font-semibold text-white border border-blue-600">Date</th>
                      <th className="px-4 py-3 text-left font-semibold text-white border border-blue-600">NARRATION</th>
                      <th className="px-4 py-3 text-left font-semibold text-white border border-blue-600">INVOICE NO</th>
                      <th className="px-4 py-3 text-right font-semibold text-white border border-blue-600">CREDIT</th>
                      <th className="px-4 py-3 text-right font-semibold text-white border border-blue-600">DEBIT</th>
                      <th className="px-4 py-3 text-right font-semibold text-white border border-blue-600">CLOSING</th>
                    </tr>
                  </thead>
                  <tbody>

                    {/* ── Opening Balance Row ── */}
                    <tr className="bg-[#0f1624] print:bg-gray-50">
                      <td className="px-4 py-3 text-slate-400 print:text-gray-500 border border-[#2d3e5f] print:border-gray-300" colSpan={2}></td>
                      <td className="px-4 py-3 font-semibold text-yellow-300 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        {openingLabel || "Opening Balance"}
                      </td>
                      <td className="px-4 py-3 border border-[#2d3e5f] print:border-gray-300"></td>
                      <td className="px-4 py-3 text-right text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        {openingCredit > 0 ? fmt(openingCredit) : "0.00"}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        {openingDebit > 0 ? fmt(openingDebit) : "0.00"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-yellow-300 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        {fmt(openingBalance)}
                      </td>
                    </tr>

                    {/* ── Transaction Rows ── */}
                    {ledgerData.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 text-center text-slate-400 print:text-gray-500 border border-[#2d3e5f]">
                          No transactions found in selected date range
                        </td>
                      </tr>
                    ) : (
                      ledgerData.map((row, index) => {
                        const credit  = parseFloat(row.credit  || 0);
                        const debit   = parseFloat(row.debit   || 0);
                        const closing = parseFloat(row.closing || 0);
                        return (
                          <tr
                            key={index}
                            className={`border-b border-[#2d3e5f] print:border-gray-300 ${
                              index % 2 === 0 ? "bg-[#0f1419] print:bg-white" : "bg-[#1a2332] print:bg-gray-50"
                            }`}
                          >
                            <td className="px-4 py-3 text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">{index + 1}</td>
                            <td className="px-4 py-3 text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">{row.invoice_date || "-"}</td>
                            <td className="px-4 py-3 text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">{row.narration || "-"}</td>
                            <td className="px-4 py-3 text-slate-300 print:text-black border border-[#2d3e5f] print:border-gray-300">{row.invoice_no || "-"}</td>
                            <td className="px-4 py-3 text-right text-green-400 print:text-black border border-[#2d3e5f] print:border-gray-300">
                              {credit > 0 ? fmt(credit) : ""}
                            </td>
                            <td className="px-4 py-3 text-right text-red-400 print:text-black border border-[#2d3e5f] print:border-gray-300">
                              {debit > 0 ? fmt(debit) : ""}
                            </td>
                            <td className="px-4 py-3 text-right text-white print:text-black border border-[#2d3e5f] print:border-gray-300">
                              {fmt(closing)}
                            </td>
                          </tr>
                        );
                      })
                    )}

                    {/* ── Net Balance / Totals Row ── */}
                    <tr className="bg-[#0a0f14] print:bg-gray-100 font-bold border-t-2 border-blue-500">
                      <td colSpan={4} className="px-4 py-3 text-right text-white print:text-black border border-[#2d3e5f] print:border-gray-300">
                        Net Balance :
                      </td>
                      <td className="px-4 py-3 text-right text-green-400 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        ₹{fmt(totalCredit)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-400 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        ₹{fmt(totalDebit)}
                      </td>
                      <td className="px-4 py-3 text-right text-yellow-300 print:text-black border border-[#2d3e5f] print:border-gray-300">
                        ₹{fmt(netClosing)}
                      </td>
                    </tr>

                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg print:hidden">
            <p className="text-slate-400 text-lg">Select date range and click Fetch Data</p>
          </div>
        )}
      </div>
    </div>
  );
}