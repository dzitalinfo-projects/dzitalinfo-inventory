import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaFileInvoiceDollar,
  FaSearch,
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
} from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

// ── Date and money helpers ──
const pad = (n) => String(n).padStart(2, "0");
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toStr(d);
};
// Start of the current financial year (1 April)
const fyStart = () => {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-04-01`;
};
const fmtDate = (s) => {
  const [y, m, d] = (s || "").split("T")[0].split("-");
  return y ? `${d}-${m}-${y}` : "-";
};
const money = (v) => `₹${parseFloat(v || 0).toFixed(2)}`;

// Display label: Unpaid bills that already have some payment show as Partial
const statusLabel = (r) =>
  r.status === "Paid" ? "Paid" : parseFloat(r.paid || 0) > 0 ? "Partial" : "Unpaid";

const pillCls = {
  Paid: "bg-emerald-100 text-emerald-700",
  Partial: "bg-amber-100 text-amber-700",
  Unpaid: "bg-red-100 text-red-700",
};

export default function BillsOutstanding() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const navigate = useNavigate();

  const [type, setType] = useState("sales"); // "sales" | "purchase"
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(toStr(new Date()));
  const [accountId, setAccountId] = useState("");
  const [status, setStatus] = useState("Unpaid"); // "All" | "Paid" | "Unpaid"
  const [search, setSearch] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  // ── Theme tokens (same look as My Sales / Order Report) ──
  const c = {
    pageBg: isLight
      ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)"
      : "linear-gradient(to bottom, #080c10, #0d1218, #111823)",
    card: isLight ? "#ffffff" : "#111823",
    border: isLight ? "#e5e9f0" : "#1e2d42",
    text: isLight ? "text-slate-900" : "text-white",
    muted: isLight ? "text-slate-500" : "text-slate-400",
    input: isLight
      ? "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400"
      : "bg-[#0d1218] border-[#1e2d42] text-white placeholder-slate-600",
    groupBg: isLight ? "#f8fafc" : "#0d1218",
    totalBg: isLight ? "#fff7ed" : "#1c1410",
    chip: isLight
      ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
      : "bg-[#0d1218] border-[#1e2d42] text-slate-300 hover:bg-[#141c27]",
  };

  // ── Load accounts for the filter dropdown ──
  useEffect(() => {
    fetch(`${API_BASE}/get_suppliers.php`)
      .then((r) => r.json())
      .then((d) => setAccounts(Array.isArray(d) ? d : []))
      .catch(() => setAccounts([]));
  }, []);

  // ── Load report rows whenever a filter changes ──
  const load = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        type,
        from_date: from,
        to_date: to,
        account_id: accountId || "0",
        status,
      });
      const res = await fetch(`${API_BASE}/bills_outstanding.php?${q.toString()}`);
      const json = await res.json();
      setRows(json.status === "success" ? json.data || [] : []);
    } catch (e) {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [type, from, to, accountId, status]);

  // ── Client-side search on invoice no / account name ──
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter(
      (r) =>
        (r.invoice_no || "").toLowerCase().includes(s) ||
        (r.customer_name || "").toLowerCase().includes(s),
    );
  }, [rows, search]);

  const sumOf = (list, key) => list.reduce((t, r) => t + parseFloat(r[key] || 0), 0);
  const totNet = sumOf(filtered, "net");
  const totPaid = sumOf(filtered, "paid");
  const totBal = sumOf(filtered, "balance");

  // ── Group rows by invoice date (with running serial number) ──
  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((r) => {
      const key = (r.invoice_date || "").split("T")[0];
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    let counter = 0;
    return Array.from(map.entries()).map(([date, list]) => {
      const start = counter;
      counter += list.length;
      return { date, list, start };
    });
  }, [filtered]);

  const dayChip = (date) => {
    if (date === toStr(new Date())) return "Today";
    if (date === daysAgo(1)) return "Yesterday";
    return "";
  };

  // ── Quick range buttons ──
  const setRange = (n) => {
    setFrom(daysAgo(n));
    setTo(toStr(new Date()));
  };

  // ── Manually mark a bill Paid / Unpaid (balance column is not changed) ──
  const changeStatus = async (row, newStatus) => {
    if (!window.confirm(`Mark invoice ${row.invoice_no} as ${newStatus}?`)) return;
    await fetch(`${API_BASE}/bills_outstanding.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_status", id: row.id, status: newStatus }),
    });
    load();
  };

  // ── Open the collection entry form prefilled for this bill ──
  const collect = (row) => {
    const q = new URLSearchParams({
      bill: row.invoice_no,
      account: row.customer_id,
      name: row.customer_name || "Walk-in Customer",
      amount: parseFloat(row.balance || 0).toFixed(2),
      type,
    });
    navigate(`/payments-receipts?${q.toString()}`);
  };

  // ── Exports ──
  const exportRows = () =>
    filtered.map((r, i) => ({
      "S.No": i + 1,
      "Invoice Date": fmtDate(r.invoice_date),
      Invoice: r.invoice_no,
      Account: r.customer_name || "",
      Net: parseFloat(r.net || 0),
      Paid: parseFloat(r.paid || 0),
      Balance: parseFloat(r.balance || 0),
      Status: statusLabel(r),
    }));

  const fileName = `bills_outstanding_${type}_${from}_${to}`;

  const exportCSV = () => {
    if (!filtered.length) return;
    const data = exportRows();
    const head = Object.keys(data[0]).join(",");
    const body = data
      .map((r) => Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([head + "\n" + body], { type: "text/csv" }));
    a.download = `${fileName}.csv`;
    a.click();
  };

  const exportExcel = () => {
    if (!filtered.length) return;
    const ws = XLSX.utils.json_to_sheet(exportRows());
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bills Outstanding");
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  };

  const exportPDF = () => {
    if (!filtered.length) return;
    const doc = new jsPDF("l", "mm", "a4");
    doc.setFontSize(16);
    doc.text(`Bills Outstanding - ${type === "sales" ? "Sales" : "Purchase"}`, 148, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text(`From: ${fmtDate(from)}    To: ${fmtDate(to)}`, 148, 22, { align: "center" });
    autoTable(doc, {
      startY: 28,
      head: [["S.No", "Invoice Date", "Invoice", "Account", "Net", "Paid", "Balance", "Status"]],
      body: exportRows().map((r) => [
        r["S.No"], r["Invoice Date"], r.Invoice, r.Account,
        r.Net.toFixed(2), r.Paid.toFixed(2), r.Balance.toFixed(2), r.Status,
      ]),
      foot: [["", "", "", "Total", totNet.toFixed(2), totPaid.toFixed(2), totBal.toFixed(2), ""]],
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [234, 88, 12], textColor: [255, 255, 255] },
      footStyles: { fillColor: [255, 247, 237], textColor: [0, 0, 0] },
    });
    doc.save(`${fileName}.pdf`);
  };

  // ── Small UI pieces ──
  const SummaryCard = ({ label, value, color }) => (
    <div className="rounded-xl p-5" style={{ background: c.card, border: `1px solid ${c.border}` }}>
      <p className={`text-[11px] uppercase tracking-wider font-semibold mb-2 ${c.muted}`}>{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );

  const tabCls = (active) =>
    `px-4 py-2 rounded-full text-sm font-semibold border transition ${
      active ? "bg-orange-600 border-orange-600 text-white" : c.chip
    }`;

  const th = "px-4 py-3 text-xs font-semibold uppercase tracking-wider";

  return (
    <div className="min-h-screen p-3 sm:p-6" style={{ background: c.pageBg }}>
      <div className="max-w-7xl mx-auto">
        {/* ── Page title ── */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-orange-100 flex items-center justify-center">
            <FaFileInvoiceDollar className="text-orange-500 text-lg" />
          </div>
          <div>
            <h1 className={`text-xl font-bold leading-tight ${c.text}`}>Bills Outstanding</h1>
            <p className={`text-xs ${c.muted}`}>
              {filtered.length} records ·{" "}
              <span className="text-orange-600 font-semibold">
                {money(totNet)} | Paid: {money(totPaid)} | Balance: {money(totBal)}
              </span>
            </p>
          </div>
        </div>

        {/* ── Summary cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <SummaryCard label="Bills" value={filtered.length} color="text-orange-600" />
          <SummaryCard label="Total Amount" value={money(totNet)} color="text-orange-600" />
          <SummaryCard label="Paid" value={money(totPaid)} color="text-blue-600" />
          <SummaryCard label="Balance" value={money(totBal)} color="text-orange-600" />
        </div>

        {/* ── Filters ── */}
        <div className="rounded-xl mb-5" style={{ background: c.card, border: `1px solid ${c.border}` }}>
          <div className="p-4 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <FaSearch className={`absolute left-3 top-1/2 -translate-y-1/2 text-xs ${c.muted}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice or account..."
                className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm focus:outline-none ${c.input}`}
              />
            </div>

            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className={`px-3 py-2.5 rounded-lg border text-sm w-56 ${c.input}`}
            >
              <option value="">All accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`px-3 py-2.5 rounded-lg border text-sm ${c.input}`}
            >
              <option value="All">All bills</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Paid">Paid</option>
            </select>

            <div className="flex items-center gap-2">
              <span className={`text-xs ${c.muted}`}>From</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
                className={`px-3 py-2 rounded-lg border text-sm ${c.input}`} />
              <span className={`text-xs ${c.muted}`}>To</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
                className={`px-3 py-2 rounded-lg border text-sm ${c.input}`} />
            </div>

            <div className="flex gap-1.5">
              {[["Today", 0], ["7D", 6], ["30D", 29], ["90D", 89]].map(([label, n]) => (
                <button key={label} onClick={() => setRange(n)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium ${c.chip}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 pb-4 flex flex-wrap items-center justify-between gap-3"
               style={{ borderTop: `1px solid ${c.border}`, paddingTop: 14 }}>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${c.muted}`}>View</span>
              <button className={tabCls(type === "sales")} onClick={() => setType("sales")}>Sales Bills</button>
              <button className={tabCls(type === "purchase")} onClick={() => setType("purchase")}>Purchase Bills</button>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${c.muted}`}>Export as</span>
              <button onClick={exportCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <FaFileCsv /> CSV
              </button>
              <button onClick={exportExcel}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <FaFileExcel /> Excel
              </button>
              <button onClick={exportPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
                <FaFilePdf /> PDF
              </button>
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="rounded-xl overflow-hidden" style={{ background: c.card, border: `1px solid ${c.border}` }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead style={{ background: c.groupBg }}>
                <tr className={c.muted}>
                  <th className={`${th} text-left`}>#</th>
                  <th className={`${th} text-left`}>Invoice</th>
                  <th className={`${th} text-left`}>Date</th>
                  <th className={`${th} text-left`}>{type === "sales" ? "Customer" : "Account"}</th>
                  <th className={`${th} text-right`}>Net</th>
                  <th className={`${th} text-right text-blue-500`}>Paid</th>
                  <th className={`${th} text-right text-orange-500`}>Balance</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className={`text-center py-12 ${c.muted}`}>Loading...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={9} className={`text-center py-12 ${c.muted}`}>No bills found</td></tr>
                ) : (
                  groups.map((g) => (
                    <React.Fragment key={g.date}>
                      {/* Date group header */}
                      <tr style={{ background: c.groupBg, borderBottom: `1px solid ${c.border}` }}>
                        <td colSpan={9} className="px-4 py-2.5">
                          <div className="flex items-center gap-3">
                            <span className="w-1 h-5 rounded bg-orange-500" />
                            <span className="text-sm font-bold text-orange-600">{fmtDate(g.date)}</span>
                            {dayChip(g.date) && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-700">
                                {dayChip(g.date)}
                              </span>
                            )}
                            <span className={`text-xs ${c.muted}`}>{g.list.length} bills</span>
                          </div>
                        </td>
                      </tr>

                      {/* Bill rows */}
                      {g.list.map((r, i) => {
                        const bal = parseFloat(r.balance || 0);
                        const isPaid = r.status === "Paid";
                        const label = statusLabel(r);
                        return (
                          <tr key={r.id} style={{ borderBottom: `1px solid ${c.border}` }}>
                            <td className={`px-4 py-3.5 text-xs ${c.muted}`}>{g.start + i + 1}</td>
                            <td className="px-4 py-3.5 text-xs font-semibold text-orange-600">{r.invoice_no}</td>
                            <td className={`px-4 py-3.5 text-xs ${c.text}`}>{fmtDate(r.invoice_date)}</td>
                            <td className={`px-4 py-3.5 text-xs font-medium ${c.text}`}>{r.customer_name || "-"}</td>
                            <td className={`px-4 py-3.5 text-xs text-right font-semibold ${c.text}`}>{money(r.net)}</td>
                            <td className="px-4 py-3.5 text-xs text-right font-semibold text-blue-600">{money(r.paid)}</td>
                            {/* Balance always shows the real balance, even when status is Paid */}
                            <td className="px-4 py-3.5 text-xs text-right font-bold text-orange-600">{money(bal)}</td>
                            <td className="px-4 py-3.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${pillCls[label]}`}>
                                {label}{isPaid && String(r.manual) === "1" ? " (Manual)" : ""}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="flex justify-center gap-1.5">
                                {!isPaid && bal > 0 && (
                                  <button onClick={() => collect(r)}
                                    className="px-2.5 py-1 rounded text-xs font-medium bg-orange-600 text-white">
                                    Collect
                                  </button>
                                )}
                                {!isPaid ? (
                                  <button onClick={() => changeStatus(r, "Paid")}
                                    className="px-2.5 py-1 rounded text-xs font-medium bg-emerald-600 text-white">
                                    Mark Paid
                                  </button>
                                ) : (
                                  String(r.manual) === "1" && (
                                    <button onClick={() => changeStatus(r, "Unpaid")}
                                      className="px-2.5 py-1 rounded text-xs font-medium bg-amber-500 text-white">
                                      Mark Unpaid
                                    </button>
                                  )
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Date subtotal */}
                      <tr style={{ background: c.totalBg, borderBottom: `1px solid ${c.border}` }}>
                        <td colSpan={4} className={`px-4 py-2.5 text-xs font-semibold ${c.text}`}>
                          Subtotal — {g.list.length} bills
                        </td>
                        <td className={`px-4 py-2.5 text-xs text-right font-bold ${c.text}`}>{money(sumOf(g.list, "net"))}</td>
                        <td className="px-4 py-2.5 text-xs text-right font-bold text-blue-600">{money(sumOf(g.list, "paid"))}</td>
                        <td className="px-4 py-2.5 text-xs text-right font-bold text-orange-600">{money(sumOf(g.list, "balance"))}</td>
                        <td colSpan={2} />
                      </tr>
                    </React.Fragment>
                  ))
                )}
              </tbody>

              {!loading && filtered.length > 0 && (
                <tfoot>
                  <tr style={{ background: c.totalBg }}>
                    <td colSpan={4} className={`px-4 py-3.5 text-sm font-bold ${c.text}`}>
                      Grand Total — {filtered.length} records
                    </td>
                    <td className={`px-4 py-3.5 text-sm text-right font-bold ${c.text}`}>{money(totNet)}</td>
                    <td className="px-4 py-3.5 text-sm text-right font-bold text-blue-600">{money(totPaid)}</td>
                    <td className="px-4 py-3.5 text-sm text-right font-bold text-orange-600">{money(totBal)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}