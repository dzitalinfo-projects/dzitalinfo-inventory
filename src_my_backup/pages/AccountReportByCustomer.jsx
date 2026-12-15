import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function AccountReportByCustomer() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [customer, setCustomer] = useState("");
  const [customers, setCustomers] = useState([]);
  const [data, setData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();

  const loadData = async () => {
    try {
      setLoading(true);
      console.log("Making request with:", { from, to, customer });
      
      const res = await axios.get(`${API_BASE}/account_report_by_customer.php`, {
        params: { from, to, customer }
      });

      console.log("Success! Response:", res.data);
      setCustomers(res.data.customers || []);
      setData(res.data.data || null);
      setTransactions(res.data.transactions || []);
    } catch (error) {
      console.error("Full Error:", error);
      console.error("Error Response:", error.response);
      console.error("Error Data:", error.response?.data);
      
      let errorMsg = "Error loading account report";
      if (error.response?.data) {
        if (typeof error.response.data === 'string') {
          errorMsg = error.response.data;
        } else if (error.response.data.error) {
          errorMsg = error.response.data.error;
        }
      }
      alert(errorMsg);
      
      setData(null);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');
    const customerParam = searchParams.get('customer');

    if (fromParam) setFrom(fromParam);
    if (toParam) setTo(toParam);
    if (customerParam) setCustomer(customerParam);

    const loadCustomers = async () => {
      try {
        const res = await axios.get(`${API_BASE}/account_report_by_customer.php`);
        setCustomers(res.data.customers || []);
      } catch (error) {
        console.error("Error loading customers:", error);
      }
    };
    loadCustomers();
  }, [searchParams]);

  useEffect(() => {
    if (from && to && customer) {
      loadData();
    }
  }, [from, to, customer]);

  const exportToExcel = () => {
    if (!data) {
      alert("No data to export");
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet([data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Account Report");
    XLSX.writeFile(workbook, `AccountReport_${from}_to_${to}.xlsx`);
  };

  const exportToCSV = () => {
    if (!data) {
      alert("No data to export");
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet([data]);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const link = document.createElement("a");
    link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    link.download = `AccountReport_${from}_to_${to}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (!data) {
      alert("No data to export");
      return;
    }
    const doc = new jsPDF();
    doc.text("ACCOUNT COPY OF FROM VETMAA ANIMAL HEALTH", 14, 10);
    doc.text(`PERIOD OF ${from} TO ${to}`, 14, 20);

    doc.autoTable({
      head: [["NARRATION", "CREDIT", "DEBIT", "CLOSING"]],
      body: [
        [`CLOSING B/L UP TO ${getPreviousDate(from)}`, data.opening_credit || 0, data.opening_debit || 0, data.opening_balance || 0],
        ["Net Balance :", data.credit || 0, data.debit || 0, data.closing || 0]
      ],
      startY: 30,
      styles: { fontSize: 11, fontStyle: "bold" }
    });

    doc.save(`AccountReport_${from}_to_${to}.pdf`);
  };

  // Format date for display
  const formatDateForDisplay = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Get previous date for closing balance display
  const getPreviousDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    date.setDate(date.getDate() - 1);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="p-6 text-white bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] min-h-screen">
      <h1 className="text-center text-red-600 font-bold text-lg mb-6">
        ACCOUNT COPY FROM PERIOD OF {from} TO {to}
      </h1>

      {/* FILTER */}
      <div className="flex justify-center gap-4 mb-6 flex-wrap">
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="bg-slate-700 text-white px-3 py-2 rounded border border-slate-600"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="bg-slate-700 text-white px-3 py-2 rounded border border-slate-600"
        />

        <select
          className="bg-slate-700 text-white px-4 py-2 rounded border border-slate-600"
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
        >
          <option value="">Choose Customer...</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <button
          onClick={loadData}
          className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded font-medium"
          disabled={loading}
        >
          {loading ? "Loading..." : "Submit"}
        </button>

        <button
          onClick={() => window.print()}
          className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded font-medium"
        >
          PRINT
        </button>

        <button
          onClick={exportToExcel}
          className="bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded font-medium disabled:opacity-50"
          disabled={!data || loading}
        >
          EXCEL
        </button>

        <button
          onClick={exportToCSV}
          className="bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded font-medium disabled:opacity-50"
          disabled={!data || loading}
        >
          CSV
        </button>

        <button
          onClick={exportToPDF}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded font-medium disabled:opacity-50"
          disabled={!data || loading}
        >
          PDF
        </button>
      </div>

      {/* DATA DISPLAY */}
      {loading ? (
        <div className="text-center py-8 text-slate-400">Loading...</div>
      ) : data ? (
        <>
          {/* ONE COMPLETE TABLE */}
          <div className="overflow-x-auto bg-slate-800 rounded-lg border border-slate-700 mb-6">
            <table className="min-w-full text-sm">
              {/* TABLE HEADER */}
              <thead className="bg-slate-900">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold border-b border-slate-600">DATE</th>
                  <th className="px-6 py-4 text-left font-semibold border-b border-slate-600">REMARK</th>
                  <th className="px-6 py-4 text-right font-semibold border-b border-slate-600">CREDIT</th>
                  <th className="px-6 py-4 text-right font-semibold border-b border-slate-600">DEBIT</th>
                  <th className="px-6 py-4 text-right font-semibold border-b border-slate-600">BALANCE</th>
                </tr>
              </thead>

              <tbody>
                {/* 1. OPENING BALANCE ROW */}
                <tr className="border-b border-slate-600 hover:bg-slate-700/50">
                  <td className="px-6 py-4" colSpan="4">CLOSING B/L UP TO {getPreviousDate(from)}</td>
                  <td className="px-6 py-4 text-right">{Number(data.opening_balance || 0).toFixed(0)}</td>
                </tr>

                {/* 2. TRANSACTIONS ROWS */}
                {transactions.length > 0 && transactions.map((t, i) => (
                  <tr key={i} className="border-b border-slate-600 hover:bg-slate-700/50">
                    <td className="px-6 py-4">{formatDateForDisplay(t.invoice_date)}</td>
                    <td className="px-6 py-4">{t.remark}</td>
                    <td className="px-6 py-4 text-right">{Number(t.credit || 0).toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">{Number(t.debit || 0).toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">{Number(t.balance || 0).toFixed(2)}</td>
                  </tr>
                ))}

                {/* 3. NET BALANCE ROW */}
                <tr className="bg-slate-700/50 border-b border-slate-600 font-semibold">
                  <td className="px-6 py-4" colSpan="2">Net Balance :</td>
                  <td className="px-6 py-4 text-right">{Number(data.credit || 0).toFixed(2)}</td>
                  <td className="px-6 py-4 text-right">{Number(data.debit || 0).toFixed(2)}</td>
                  <td className="px-6 py-4 text-right">{Number(data.closing || 0).toFixed(0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="text-center py-8 text-slate-400">No data available</div>
      )}
    </div>
  );
}

