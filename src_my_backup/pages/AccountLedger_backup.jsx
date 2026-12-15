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

  const handlePrint = () => window.print();

  const fmt = (n) =>
    parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 });

  const selectedAccountName =
    accounts.find((a) => String(a.id) === String(selectedAccount))
      ?.account_name || "All Accounts";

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

            {/* Print Button */}
            <div className="flex justify-end mb-4 print:hidden">
              <button
                onClick={handlePrint}
                className="px-6 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-white font-medium transition"
              >
                PRINT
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
                        <td colSpan={6} className="px-4 py-6 text-center text-slate-400 print:text-gray-500 border border-[#2d3e5f]">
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
                      <td colSpan={3} className="px-4 py-3 text-right text-white print:text-black border border-[#2d3e5f] print:border-gray-300">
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

