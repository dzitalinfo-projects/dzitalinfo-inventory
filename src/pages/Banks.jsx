import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  FaPlus,
  FaTrash,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
  FaDownload,
  FaFileExcel,
  FaCheckSquare,
  FaCopy,
  FaPrint,
  FaFileCsv,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

const PAGE_SIZES = [10, 25, 50];

export default function Bank() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState("");
  const [opBal, setOpBal] = useState("");

  const [search, setSearch] = useState("");
  const [tableData, setTableData] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(new Set());

  const [popup, setPopup] = useState({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  const [importConflicts, setImportConflicts] = useState(null);

  // ── Theme Styles ──────────────────────────────────────
  const styles = {
    pageBg: isLight
      ? "linear-gradient(135deg,#f8fafc 0%,#f1f5f9 50%,#e2e8f0 100%)"
      : "linear-gradient(to bottom,#0a0f14,#0f1419,#1a1f2e)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    cardBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
    tableHeaderBg: isLight ? "#f1f5f9" : "#0d1218",
    tableHeaderText: isLight ? "text-slate-700" : "text-white",
    tableRowEven: isLight ? "bg-white" : "bg-[#0f1419]",
    tableRowOdd: isLight ? "bg-slate-50" : "bg-[#1a2332]",
    tableRowHover: isLight ? "hover:bg-sky-50" : "hover:bg-[#0a0f14]",
    tableText: isLight ? "text-slate-700" : "text-slate-300",
    tableTextPrimary: isLight
      ? "text-slate-900 font-medium"
      : "text-white font-medium",
    borderDivider: isLight ? "border-slate-200" : "border-[#2d3e5f]",
    bdc: isLight ? "#e2e8f0" : "#2d3e5f",
    inputBg: isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
      : "bg-[#0a0f14] border-[#2d3e5f] text-white placeholder-slate-500",
    textMuted: isLight ? "text-slate-500" : "text-slate-400",
    modalBg: isLight
      ? "linear-gradient(135deg,#ffffff 0%,#f8fafc 100%)"
      : "linear-gradient(to bottom,#1a2332,#0f1419)",
    overlayBg: isLight ? "bg-black/40" : "bg-black/70",
    btnPrimary: isLight
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:shadow-lg hover:shadow-blue-500/50",
    btnOrange: "bg-orange-600 hover:bg-orange-700",
    exportBtn: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
      : "bg-slate-700 hover:bg-slate-600 text-white border border-slate-600",
    cancelBtnBg: isLight
      ? "bg-slate-200 hover:bg-slate-300 text-slate-700"
      : "bg-slate-700 hover:bg-slate-600 text-white",
    paginBg: isLight ? "rgba(248,250,252,0.5)" : "rgba(13,18,24,0.5)",
    successPopupBg: isLight
      ? "bg-green-50 border-green-300"
      : "bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-500/30",
    successPopupText: isLight ? "text-green-800" : "text-green-300",
    successIconBg: isLight ? "bg-green-100" : "bg-green-500/20",
    successIconColor: isLight ? "text-green-600" : "text-green-400",
    errorPopupBg: isLight
      ? "bg-red-50 border-red-300"
      : "bg-gradient-to-br from-red-900/50 to-red-800/30 border-red-500/30",
    errorPopupText: isLight ? "text-red-800" : "text-red-300",
    errorIconBg: isLight ? "bg-red-100" : "bg-red-500/20",
    errorIconColor: isLight ? "text-red-600" : "text-red-400",
    popupMsgText: isLight ? "text-slate-600" : "text-slate-300",
  };

  // ── Popup Handler ─────────────────────────────────────
  const showPopup = (type, title, message) => {
    setPopup({ show: true, type, title, message });
    setTimeout(() => setPopup((prev) => ({ ...prev, show: false })), 3000);
  };

  // ── Submit Handler ────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!bankName.trim() || status === "" || opBal === "") {
      showPopup("error", "Validation Error", "Please fill all fields");
      return;
    }

    const newRow = {
      id: Date.now(),
      bankName: bankName.trim(),
      status,
      opBal: parseFloat(opBal),
    };

    setTableData([...tableData, newRow]);
    setBankName("");
    setStatus("");
    setOpBal("");
    showPopup("success", "Success!", "Bank added successfully!");
  };

  // ── Delete Handler ────────────────────────────────────
  const handleDelete = (id) => {
    setTableData(tableData.filter((row) => row.id !== id));
    showPopup("success", "Deleted!", "Bank deleted successfully!");
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) {
      showPopup("error", "No Selection", "Please select items to delete");
      return;
    }
    setTableData(tableData.filter((row) => !selected.has(row.id)));
    setSelected(new Set());
    showPopup("success", "Deleted!", `${selected.size} banks deleted!`);
  };

  // ── Import Handler ────────────────────────────────────
  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
          defval: "",
        });

        if (rows.length === 0) {
          showPopup("error", "Empty File", "Excel file is empty!");
          return;
        }

        const existingNames = new Set(
          tableData.map((d) => (d.bankName || "").toLowerCase()),
        );
        const conflicts = [],
          validRows = [];

        rows.forEach((row) => {
          const name = (row.bankName || row["Bank Name"] || "").trim();
          if (!name) return;

          if (existingNames.has(name.toLowerCase())) {
            conflicts.push(name);
          } else {
            validRows.push({
              id: Date.now() + Math.random(),
              bankName: name,
              status: row.status || "Active",
              opBal: parseFloat(row.opBal || 0),
            });
          }
        });

        if (conflicts.length > 0) {
          setImportConflicts({ conflicts, validRows });
          return;
        }

        if (validRows.length > 0) {
          importValidRows(validRows);
        } else {
          showPopup("error", "All Duplicates", "All items already exist!");
        }
        e.target.value = "";
      } catch {
        showPopup("error", "Parse Error", "Failed to parse Excel file!");
      }
    };
    reader.readAsBinaryString(file);
  };

  const importValidRows = (rows) => {
    setTableData([...tableData, ...rows]);
    showPopup(
      "success",
      "Import Complete! ✅",
      `${rows.length} banks imported!`,
    );
  };

  const downloadSample = () => {
    const ws = XLSX.utils.json_to_sheet([
      { bankName: "ICIC Bank", status: "Active", opBal: 50000 },
      { bankName: "HDFC Bank", status: "Active", opBal: 75000 },
      { bankName: "SBI Bank", status: "Inactive", opBal: 100000 },
      { bankName: "Axis Bank", status: "Active", opBal: 60000 },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Banks");
    XLSX.writeFile(wb, "banks_sample.xlsx");
    showPopup("success", "Downloaded!", "banks_sample.xlsx ready!");
  };

  // ── Export Handlers ────────────────────────────────────
  const exportToCSV = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to export");
      return;
    }
    let csv = "Bank Name,Status,Opening Balance\n";
    tableData.forEach((d) => {
      csv += `"${d.bankName}","${d.status}","${d.opBal}"\n`;
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "banks.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to copy");
      return;
    }
    let text = "Bank Name\tStatus\tOpening Balance\n";
    tableData.forEach((d) => {
      text += `${d.bankName}\t${d.status}\t${d.opBal}\n`;
    });
    navigator.clipboard
      .writeText(text)
      .then(() => showPopup("success", "Copied!", "Data copied to clipboard!"));
  };

  const printTable = () => {
    if (!tableData.length) {
      showPopup("error", "No Data", "No data to print");
      return;
    }
    let html =
      "<h2>Banks Report</h2><table border='1' style='width:100%;border-collapse:collapse'><tr><th>Bank Name</th><th>Status</th><th>Opening Balance</th></tr>";
    tableData.forEach((d) => {
      html += `<tr><td>${d.bankName}</td><td>${d.status}</td><td>${d.opBal}</td></tr>`;
    });
    const w = window.open("", "", "height=800,width=1200");
    w.document.write(html);
    w.document.close();
    w.print();
  };

  // ── Pagination & Selection ────────────────────────────
  const filtered = tableData.filter(
    (row) =>
      row.bankName.toLowerCase().includes(search.toLowerCase()) ||
      row.status.toLowerCase().includes(search.toLowerCase()) ||
      String(row.opBal).includes(search),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const goTo = (p) => setPage(Math.min(Math.max(1, p), totalPages));

  const pageNumbers = () => {
    const delta = 2,
      r = [];
    for (
      let i = Math.max(1, page - delta);
      i <= Math.min(totalPages, page + delta);
      i++
    )
      r.push(i);
    return r;
  };

  const toggleOne = (id) => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };

  const isPageFull =
    paginated.length > 0 && paginated.every((d) => selected.has(d.id));
  const isAllSel = filtered.length > 0 && selected.size === filtered.length;
  const isIndet = selected.size > 0 && !isPageFull;

  const togglePage = () => {
    const n = new Set(selected);
    isPageFull
      ? paginated.forEach((d) => n.delete(d.id))
      : paginated.forEach((d) => n.add(d.id));
    setSelected(n);
  };

  const toggleAll = () =>
    isAllSel
      ? setSelected(new Set())
      : setSelected(new Set(filtered.map((d) => d.id)));

  const StatusBadge = ({ status }) => {
    const isActive = status === "Active";
    return (
      <span
        className={`px-2.5 py-1 rounded-full text-xs font-medium ${isActive ? (isLight ? "bg-green-100 text-green-700" : "bg-green-500/20 text-green-400") : isLight ? "bg-red-100 text-red-700" : "bg-red-500/20 text-red-400"}`}
      >
        {isActive ? "Active" : "Inactive"}
      </span>
    );
  };

  return (
    <div
      className="min-h-screen p-3 sm:p-6 transition-colors duration-300"
      style={{ background: styles.pageBg }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1
            className={`text-3xl sm:text-4xl font-bold mb-2 ${styles.headerText}`}
          >
            Banks
          </h1>
          <p className={`text-sm sm:text-base ${styles.headerSubText}`}>
            Manage your bank accounts and balances
          </p>
        </div>

        {/* Form Card */}
        <div
          className="rounded-xl overflow-hidden mb-6 shadow-xl"
          style={{ background: styles.cardBg, border: styles.cardBorder }}
        >
          <div className={`px-6 py-4 border-b ${styles.borderDivider}`}>
            <h2 className={`text-xl font-semibold ${styles.headerText}`}>
              Add New Bank
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Bank Name */}
              <div className="flex flex-col">
                <label
                  className={`block text-xs font-medium mb-2 ${styles.textMuted}`}
                >
                  Bank Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. ICIC Bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${styles.inputBg}`}
                />
              </div>

              {/* Status */}
              <div className="flex flex-col">
                <label
                  className={`block text-xs font-medium mb-2 ${styles.textMuted}`}
                >
                  Status <span className="text-red-400">*</span>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${styles.inputBg}`}
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* OP Bal */}
              <div className="flex flex-col">
                <label
                  className={`block text-xs font-medium mb-2 ${styles.textMuted}`}
                >
                  Opening Balance <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={opBal}
                  onChange={(e) => setOpBal(e.target.value)}
                  className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${styles.inputBg}`}
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className={`flex items-center justify-center gap-2 w-full px-6 py-2.5 rounded-lg font-medium transition text-white ${styles.btnPrimary}`}
                >
                  <FaPlus className="text-sm" />
                  <span className="hidden sm:inline">Submit</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Actions */}
        <div className="mb-4 sm:mb-6 flex gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={() => document.getElementById("bank-import").click()}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm ${styles.btnOrange}`}
          >
            <FaFileExcel className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            id="bank-import"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: "none" }}
            onChange={handleExcelImport}
          />
          <button
            onClick={downloadSample}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-sm ${styles.exportBtn}`}
          >
            <FaDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Sample</span>
          </button>
          <button
            onClick={exportToCSV}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${styles.exportBtn}`}
          >
            <FaFileCsv className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            onClick={copyToClipboard}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${styles.exportBtn}`}
          >
            <FaCopy className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Copy</span>
          </button>
          <button
            onClick={printTable}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-lg font-medium transition text-sm ${styles.exportBtn}`}
          >
            <FaPrint className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Print</span>
          </button>
          {selected.size > 0 && (
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-3 sm:px-6 py-2.5 rounded-lg font-medium transition text-white text-sm bg-red-600 hover:bg-red-700"
            >
              <FaTrash className="text-xs sm:text-sm" />
              <span className="hidden sm:inline">Delete</span> ({selected.size})
            </button>
          )}
        </div>

        {/* Search + Rows */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <FaSearch
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${styles.textMuted} text-xs`}
            />
            <input
              className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${styles.inputBg}`}
              placeholder="Search banks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs whitespace-nowrap ${styles.textMuted}`}>
              Rows:
            </span>
            <select
              className={`border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition ${styles.inputBg}`}
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selection Banner */}
        {selected.size > 0 && (
          <div
            className={`mb-3 rounded-xl px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <span
                className={`flex items-center gap-2 text-sm font-semibold ${isLight ? "text-blue-700" : "text-blue-300"}`}
              >
                <FaCheckSquare />
                {selected.size} selected
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${isAllSel ? (isLight ? "bg-green-100 text-green-700" : "bg-green-900/40 text-green-300") : isLight ? "bg-blue-100 text-blue-700" : "bg-blue-800/50 text-blue-300"}`}
              >
                {isAllSel
                  ? `All ${filtered.length}`
                  : `${selected.size} of ${filtered.length}`}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isAllSel && (
                <button
                  onClick={toggleAll}
                  className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-green-300 text-green-700 hover:bg-green-50" : "border-green-500/40 text-green-400 hover:bg-green-900/30"}`}
                >
                  Select all
                </button>
              )}
              {isAllSel && (
                <button
                  onClick={() => setSelected(new Set())}
                  className={`text-xs px-3 py-1 rounded-lg border font-medium transition ${isLight ? "border-slate-300 text-slate-600 hover:bg-slate-100" : "border-slate-500/40 text-slate-400 hover:bg-slate-700/30"}`}
                >
                  Deselect all
                </button>
              )}
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-1 text-xs px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
              >
                <FaTrash size={10} />
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={() => setSelected(new Set())}
                className={`text-xs px-3 py-2 rounded-lg font-medium transition ${isLight ? "bg-slate-200 hover:bg-slate-300 text-slate-600" : "bg-slate-700 hover:bg-slate-600 text-slate-300"}`}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div
          className="rounded-xl overflow-hidden shadow-xl"
          style={{ background: styles.cardBg, border: styles.cardBorder }}
        >
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead
                style={{ background: styles.tableHeaderBg }}
                className={`${styles.tableHeaderText} uppercase text-xs font-semibold`}
              >
                <tr>
                  <th
                    className={`px-4 py-4 text-left w-12 border-b ${styles.borderDivider}`}
                  >
                    <input
                      type="checkbox"
                      checked={isPageFull}
                      ref={(el) => {
                        if (el) el.indeterminate = isIndet;
                      }}
                      onChange={togglePage}
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th
                    className={`px-4 py-4 text-left w-10 border-b ${styles.borderDivider}`}
                  >
                    S.No
                  </th>
                  <th
                    className={`px-4 py-4 text-left border-b ${styles.borderDivider}`}
                  >
                    Bank Name
                  </th>
                  <th
                    className={`px-4 py-4 text-left border-b ${styles.borderDivider}`}
                  >
                    Status
                  </th>
                  <th
                    className={`px-4 py-4 text-right border-b ${styles.borderDivider}`}
                  >
                    Opening Balance
                  </th>
                  <th
                    className={`px-4 py-4 text-center w-20 border-b ${styles.borderDivider}`}
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className={`text-center py-12 ${styles.textMuted}`}
                    >
                      <p className="text-sm">
                        No banks yet. Add one to get started!
                      </p>
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className={`text-center py-12 ${styles.textMuted} text-sm`}
                    >
                      No results for "{search}"
                    </td>
                  </tr>
                ) : (
                  paginated.map((row, idx) => {
                    const isSel = selected.has(row.id);
                    return (
                      <tr
                        key={row.id}
                        className={`border-b ${styles.borderDivider} ${isSel ? (isLight ? "!bg-blue-50" : "!bg-blue-900/20") : idx % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd} ${styles.tableRowHover} transition-colors`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSel}
                            onChange={() => toggleOne(row.id)}
                            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td
                          className={`px-4 py-4 ${styles.textMuted} text-xs font-mono`}
                        >
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className={`px-4 py-4 ${styles.tableTextPrimary}`}>
                          {row.bankName}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={row.status} />
                        </td>
                        <td
                          className={`px-4 py-4 text-right ${styles.tableTextPrimary}`}
                        >
                          ₹{row.opBal.toLocaleString()}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleDelete(row.id)}
                            className="px-3 py-2 rounded text-xs flex items-center justify-center gap-1 font-medium bg-red-600 hover:bg-red-700 text-white transition"
                          >
                            <FaTrash /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden">
            {tableData.length === 0 ? (
              <div className={`text-center py-12 ${styles.textMuted}`}>
                <p className="text-sm">No banks yet. Add one to get started!</p>
              </div>
            ) : paginated.length === 0 ? (
              <div
                className={`text-center py-12 ${styles.textMuted} text-sm px-4`}
              >
                No results for "{search}"
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: styles.bdc }}>
                {paginated.map((row, idx) => {
                  const isSel = selected.has(row.id);
                  return (
                    <div
                      key={row.id}
                      className={`p-4 transition-colors ${isSel ? (isLight ? "bg-blue-50" : "bg-blue-900/20") : idx % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() => toggleOne(row.id)}
                          className="w-5 h-5 rounded accent-blue-600 cursor-pointer mt-0.5 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h3
                              className={`font-semibold text-sm ${styles.tableTextPrimary} truncate`}
                            >
                              {row.bankName}
                            </h3>
                            <span className={`text-xs ${styles.textMuted}`}>
                              #{(page - 1) * pageSize + idx + 1}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <StatusBadge status={row.status} />
                            <span
                              className={`text-sm font-medium ${styles.tableTextPrimary}`}
                            >
                              ₹{row.opBal.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition"
                      >
                        <FaTrash /> Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination */}
          {tableData.length > 0 && (
            <div
              className={`flex flex-col gap-3 px-4 py-4 border-t ${styles.borderDivider}`}
              style={{ background: styles.paginBg }}
            >
              <p className={`text-xs ${styles.textMuted}`}>
                Showing{" "}
                <span className={styles.tableTextPrimary}>
                  {tableData.length === 0 ? 0 : (page - 1) * pageSize + 1}
                </span>{" "}
                –{" "}
                <span className={styles.tableTextPrimary}>
                  {Math.min(page * pageSize, filtered.length)}
                </span>{" "}
                of{" "}
                <span className={styles.tableTextPrimary}>
                  {filtered.length}
                </span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1">
                <button
                  onClick={() => goTo(1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${styles.exportBtn}`}
                >
                  «
                </button>
                <button
                  onClick={() => goTo(page - 1)}
                  disabled={page === 1}
                  className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${styles.exportBtn}`}
                >
                  <FaChevronLeft size={9} />
                </button>
                {pageNumbers().map((n) => (
                  <button
                    key={n}
                    onClick={() => goTo(n)}
                    className={`w-7 h-7 rounded text-xs font-semibold transition ${n === page ? "bg-blue-600 text-white" : isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  onClick={() => goTo(page + 1)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs disabled:opacity-30 ${styles.exportBtn}`}
                >
                  <FaChevronRight size={9} />
                </button>
                <button
                  onClick={() => goTo(totalPages)}
                  disabled={page === totalPages}
                  className={`px-2 py-2 rounded text-xs font-medium disabled:opacity-30 ${styles.exportBtn}`}
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Import Conflicts Modal */}
      {importConflicts && (
        <div
          className={`fixed inset-0 ${styles.overlayBg} backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4`}
        >
          <div
            className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg shadow-2xl max-h-[92vh] overflow-y-auto"
            style={{
              background: styles.modalBg,
              border: `1px solid ${styles.bdc}`,
            }}
          >
            <div
              className={`flex items-center justify-between px-5 py-4 border-b sticky top-0 z-10`}
              style={{
                background: styles.modalBg,
                borderColor: styles.bdc,
              }}
            >
              <h2 className={`text-lg font-semibold ${styles.headerText}`}>
                Duplicate Items Found ⚠️
              </h2>
              <button
                onClick={() => setImportConflicts(null)}
                className={`${styles.textMuted} p-1`}
              >
                <FaTimes />
              </button>
            </div>
            <div className="px-5 py-5 flex flex-col gap-4">
              <p className={`text-sm ${styles.textMuted}`}>
                The following already exist and will be skipped:
              </p>
              <div
                className={`rounded-lg p-4 max-h-48 overflow-y-auto border ${isLight ? "bg-red-50 border-red-200" : "bg-red-900/20 border-red-500/30"}`}
              >
                {importConflicts.conflicts.map((n, i) => (
                  <p
                    key={i}
                    className={`text-sm font-medium ${isLight ? "text-red-700" : "text-red-300"}`}
                  >
                    • {n}
                  </p>
                ))}
              </div>
              <div
                className={`rounded-lg p-4 border ${isLight ? "bg-blue-50 border-blue-200" : "bg-blue-900/20 border-blue-500/30"}`}
              >
                <p
                  className={`text-sm font-semibold mb-1 ${isLight ? "text-blue-700" : "text-blue-300"}`}
                >
                  ✅ Will be imported:
                </p>
                <p
                  className={`text-sm ${isLight ? "text-blue-600" : "text-blue-400"}`}
                >
                  {importConflicts.validRows.length} new item
                  {importConflicts.validRows.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <div
              className="flex gap-3 px-5 py-4 border-t sticky bottom-0"
              style={{
                background: styles.modalBg,
                borderColor: styles.bdc,
              }}
            >
              <button
                onClick={() => setImportConflicts(null)}
                className={`flex-1 py-2.5 rounded-lg font-medium transition ${styles.cancelBtnBg}`}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  importValidRows(importConflicts.validRows);
                  setImportConflicts(null);
                }}
                className={`flex-1 py-2.5 rounded-lg font-medium transition text-white ${styles.btnPrimary}`}
              >
                Import {importConflicts.validRows.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup */}
      {popup.show && (
        <div
          className={`fixed inset-0 ${styles.overlayBg} flex items-center justify-center z-[100] p-4`}
        >
          <div
            className={`rounded-xl shadow-2xl w-full max-w-sm p-6 border ${popup.type === "success" ? styles.successPopupBg : styles.errorPopupBg}`}
          >
            <div className="flex justify-center mb-4">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center ${popup.type === "success" ? styles.successIconBg : styles.errorIconBg}`}
              >
                {popup.type === "success" && (
                  <svg
                    className={`w-7 h-7 ${styles.successIconColor}`}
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
                {popup.type === "error" && (
                  <svg
                    className={`w-7 h-7 ${styles.errorIconColor}`}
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
            <h3
              className={`text-center text-lg font-bold mb-2 ${popup.type === "success" ? styles.successPopupText : styles.errorPopupText}`}
            >
              {popup.title}
            </h3>
            <p className={`text-center text-sm mb-6 ${styles.popupMsgText}`}>
              {popup.message}
            </p>
            <button
              onClick={() => setPopup((prev) => ({ ...prev, show: false }))}
              className="w-full px-4 py-2 text-white text-sm font-medium rounded-lg transition bg-blue-600 hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
