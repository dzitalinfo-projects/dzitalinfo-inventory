import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import ReactDOM from "react-dom";
import axios from "axios";
import { useSearchParams, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import {
  FiPlus, FiTrash2, FiCheck, FiX, FiAlertCircle, FiClipboard,
  FiUser, FiHash, FiRefreshCw, FiList, FiNavigation,
} from "react-icons/fi";
import { BsBoxSeam } from "react-icons/bs";
import { useTheme } from "../context/ThemeContext";

if (typeof document !== "undefined") {
  const s = document.createElement("style");
  s.innerHTML = `
    input[type="number"]::-webkit-outer-spin-button,
    input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
    input[type="number"] { -moz-appearance: textfield; }
  `;
  document.head.appendChild(s);
}

const todayStr = () => new Date().toISOString().slice(0, 10);
const fmtBal = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const balColor = (v, active) => {
  if (active) return "#fff";
  const n = parseFloat(v || 0);
  if (n > 0) return "#10b981";
  if (n < 0) return "#ef4444";
  return "#94a3b8";
};

const blankItem = () => ({
  _id: Date.now() + Math.random(),
  product_id: "",
  product_name: "",
  cases: "1",
  pieces: "1",
  _search: "",
  _items: [],
  _show: false,
  _hi: -1,
});

/* ───────────── Product dropdown (portal, so table overflow can't clip it) ───────────── */
const ProductDropdown = React.memo(function ProductDropdown({
  items, highlight, anchorEl, onSelect, visible, onHover, isLight,
}) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!visible || !anchorEl) return setPos(null);
    const r = anchorEl.getBoundingClientRect();
    const w = Math.min(Math.max(r.width, 420), window.innerWidth - 16);
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, window.innerWidth - w - 8),
      width: w,
    });
  }, [visible, items.length, anchorEl]);

  useEffect(() => {
    ref.current?.querySelector(`[data-hi="${highlight}"]`)?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !pos) return null;
  return ReactDOM.createPortal(
    <div
      ref={ref}
      style={{
        position: "absolute", top: pos.top, left: pos.left, width: pos.width, zIndex: 99999,
        background: isLight ? "#fff" : "#0f1923",
        border: `1px solid ${isLight ? "#bae6fd" : "#1e3148"}`,
        borderRadius: 6, maxHeight: 260, overflowY: "auto",
        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
      }}
    >
      {items.length === 0 ? (
        <div style={{ padding: 14, textAlign: "center", fontSize: 13, color: "#94a3b8", fontStyle: "italic" }}>
          No products found
        </div>
      ) : (
        items.map((p, i) => {
          const active = i === highlight;
          const brand = p.brand_name || p.brand;
          return (
            <div
              key={p.id || p.product_id || i}
              data-hi={i}
              onMouseDown={(e) => { e.preventDefault(); onSelect(p); }}
              onMouseEnter={() => onHover(i)}
              style={{
                padding: "8px 12px", cursor: "pointer", fontSize: 13, fontWeight: 600,
                background: active ? (isLight ? "#0284c7" : "#1e3a5f") : "transparent",
                color: active ? "#fff" : isLight ? "#1e293b" : "#e2e8f0",
                borderBottom: `1px solid ${isLight ? "#f0f9ff" : "#0d1720"}`,
              }}
            >
              {p.name || p.product_name}
              {brand && <span style={{ opacity: 0.8, fontWeight: 500 }}> ({brand})</span>}
              {p.shortten_name && (
                <span style={{ marginLeft: 8, fontSize: 10, padding: "1px 5px", borderRadius: 3, background: "#fef3c7", color: "#92400e" }}>
                  {p.shortten_name}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>,
    document.body,
  );
});

function HF({ label, icon: Icon, children, isLight, minW = 140 }) {
  return (
    <div style={{ flex: 1, minWidth: minW, display: "flex", flexDirection: "column", gap: 3 }}>
      <span
        style={{
          fontSize: 9, fontWeight: 800, letterSpacing: "0.09em", textTransform: "uppercase",
          color: isLight ? "#64748b" : "#94a3b8", display: "flex", alignItems: "center", gap: 3,
          paddingLeft: 6, borderLeft: `2px solid ${isLight ? "#cbd5e1" : "#334155"}`,
        }}
      >
        {Icon && <Icon size={8} />}
        {label}
      </span>
      {children}
    </div>
  );
}

export default function Orders() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [searchParams] = useSearchParams();
  const editOrderNumber = searchParams.get("order_number");

  const currentUserName = useMemo(() => {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      return localStorage.getItem("user_name") || u?.login_name || "";
    } catch {
      return localStorage.getItem("user_name") || "";
    }
  }, []);

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const productsRef = useRef([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [allRoutes, setAllRoutes] = useState([]);
  const [showRoute, setShowRoute] = useState(false);

  const BLANK_FORM = useMemo(
    () => ({
      order_number: "",
      order_date: todayStr(),
      customer_id: "",
      customer: "",
      sales_man: currentUserName,
      order_remarks: "",
      route: "",
    }),
    [currentUserName],
  );
  const [form, setForm] = useState(BLANK_FORM);
  const [items, setItems] = useState([blankItem()]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const [showCust, setShowCust] = useState(false);
  const [custList, setCustList] = useState([]);
  const [custHi, setCustHi] = useState(-1);

  const inputRefs = useRef({});

  /* ── theme helpers ── */
  const inputStyle = {
    width: "100%", padding: "5px 9px", fontSize: 12, fontWeight: 500, borderRadius: 5, outline: "none",
    boxSizing: "border-box", colorScheme: isLight ? "light" : "dark",
    border: `1px solid ${isLight ? "#e2e8f0" : "#2d3a4a"}`,
    background: isLight ? "#f8fafc" : "#0d1520",
    color: isLight ? "#0f172a" : "#e2e8f0",
  };
  const cellInput = `w-full px-2 py-1 border rounded text-sm focus:outline-none ${
    isLight
      ? "bg-white border-slate-300 text-slate-800 focus:border-sky-500"
      : "bg-[#0a0f14] border-slate-700 text-white focus:border-indigo-500"
  }`;
  const textPrimary = isLight ? "text-slate-800" : "text-white";
  const textSecondary = isLight ? "text-slate-500" : "text-slate-400";

  /* ── data loading ── */
  const getNextNumber = useCallback(async () => {
    try {
      const r = await axios.get(`${API_BASE}/orders.php?action=next_number`);
      if (r.data.status === "success") return r.data.order_number;
    } catch (e) { console.error(e); }
    return "ORD-0001";
  }, []);

  const loadOrder = useCallback(async (on, customersList) => {
    const r = await axios.get(`${API_BASE}/orders.php?action=get_one&order_number=${encodeURIComponent(on)}`);
    if (r.data.status !== "success") return;
    const { header, items: its } = r.data.data;
    setForm({
      order_number: header.order_number,
      order_date: header.order_date || todayStr(),
      customer_id: header.customer_id || "",
      route: header.route || "",
      customer: header.customer || "",
      sales_man: header.sales_man || currentUserName,
      order_remarks: header.order_remarks || "",
    });
    setItems(
      its.length
        ? its.map((i) => ({
            ...blankItem(),
            product_id: i.product_id,
            product_name: i.product_name,
            _search: i.product_name,
            cases: String(parseFloat(i.cases)),
            pieces: String(parseFloat(i.pieces)),
          }))
        : [blankItem()],
    );
    setEditingId(header.id);
  }, [currentUserName]);

  useEffect(() => {
    (async () => {
      try {
        const [cr, pr, rt, co] = await Promise.allSettled([
          axios.get(`${API_BASE}/get_suppliers.php`),
          axios.get(`${API_BASE}/products.php?action=get`),
          axios.get(`${API_BASE}/routes.php?action=get`),
          axios.get(`${API_BASE}/company.php`),
        ]);
        if (rt.status === "fulfilled") {
          const rd = rt.value.data;
          setAllRoutes(rd?.data || (Array.isArray(rd) ? rd : []));
        }
        if (co.status === "fulfilled") {
          const cd = co.value.data;
          const c = cd?.data?.[0] || (Array.isArray(cd) ? cd[0] : null) || cd || {};
          setShowRoute(
            c.show_route === 1 || c.show_route === "1" ||
            c.show_route === true || c.show_route === "true",
          );
        }
        let list = [];
        if (cr.status === "fulfilled") {
          list = Array.isArray(cr.value.data) ? cr.value.data : [];
          setCustomers(list);
        }
        if (pr.status === "fulfilled") {
          const pd = pr.value.data;
          let pl = Array.isArray(pd) ? pd : pd?.data || [];
          pl = pl.filter((x) => String(x.status) !== "0");
          productsRef.current = pl;
          setProducts(pl);
        }
        if (editOrderNumber) await loadOrder(editOrderNumber, list);
        else {
          const n = await getNextNumber();
          setForm((f) => ({ ...f, order_number: n }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setPageLoading(false);
      }
    })();
  }, [editOrderNumber]);

  /* ── customer search ── */
  const onCustInput = (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, customer: v, customer_id: "" }));
    setCustHi(-1);
    const l = customers.filter((c) => (c.name || "").toLowerCase().includes(v.toLowerCase()));
    setCustList(l);
    setShowCust(l.length > 0);
  };
  const selectCust = (c) => {
    setForm((f) => ({ ...f, customer: c.name, customer_id: c.id }));
    setShowCust(false);
  };
  const onCustKey = (e) => {
    if (!showCust || !custList.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setCustHi((p) => Math.min(p + 1, custList.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setCustHi((p) => Math.max(p - 1, -1)); }
    if (e.key === "Enter" && custHi >= 0) { e.preventDefault(); selectCust(custList[custHi]); }
    if (e.key === "Escape") setShowCust(false);
  };

  /* ── items ── */
  const patchItem = useCallback((idx, patch) => {
    setItems((prev) => {
      if (!prev[idx]) return prev;
      const n = [...prev];
      n[idx] = { ...n[idx], ...patch };
      return n;
    });
  }, []);

  const searchProducts = (idx, q) => {
    patchItem(idx, { _search: q, product_name: q, product_id: "" });
    const ql = q.trim().toLowerCase();
    if (ql.length < 2) return patchItem(idx, { _items: [], _show: false, _hi: -1 });
    const filtered = productsRef.current
      .filter((p) => {
        const n = (p.name || p.product_name || "").toLowerCase();
        const s = (p.shortten_name || "").toLowerCase();
        const b = (p.brand_name || p.brand || "").toLowerCase();
        return n.includes(ql) || s.includes(ql) || b.includes(ql);
      })
      .sort((a, b) => {
        const an = (a.name || a.product_name || "").toLowerCase();
        const bn = (b.name || b.product_name || "").toLowerCase();
        const aS = an.startsWith(ql), bS = bn.startsWith(ql);
        if (aS && !bS) return -1;
        if (!aS && bS) return 1;
        return an.localeCompare(bn);
      })
      .slice(0, 60);
    patchItem(idx, { _items: filtered, _show: true, _hi: filtered.length ? 0 : -1 });
  };

  const selectProduct = (idx, p) => {
    const name = p.name || p.product_name || "";
    patchItem(idx, {
      product_id: p.id || p.product_id || "",
      product_name: name,
      _search: name,
      _items: [],
      _show: false,
      _hi: -1,
    });
    setTimeout(() => inputRefs.current[`${idx}-cases`]?.focus(), 40);
  };

  const addRow = useCallback(() => {
    setItems((prev) => {
      setTimeout(() => inputRefs.current[`${prev.length}-product`]?.focus(), 60);
      return [...prev, blankItem()];
    });
  }, []);

  const deleteRow = (idx) =>
    setItems((prev) => {
      const n = prev.filter((_, i) => i !== idx);
      return n.length ? n : [blankItem()];
    });

  const FIELDS = ["product", "cases", "pieces"];
  const onCellKey = (e, idx, field) => {
    const it = itemsRef.current[idx];
    if (field === "product" && it?._show && it._items.length) {
      if (e.key === "ArrowDown") { e.preventDefault(); return patchItem(idx, { _hi: Math.min(it._hi + 1, it._items.length - 1) }); }
      if (e.key === "ArrowUp") { e.preventDefault(); return patchItem(idx, { _hi: Math.max(it._hi - 1, 0) }); }
      if ((e.key === "Enter" || e.key === "Tab") && it._hi >= 0) {
        e.preventDefault();
        return selectProduct(idx, it._items[it._hi]);
      }
      if (e.key === "Escape") return patchItem(idx, { _show: false });
    }
    const fi = FIELDS.indexOf(field);
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      if (fi < FIELDS.length - 1) inputRefs.current[`${idx}-${FIELDS[fi + 1]}`]?.focus();
      else if (idx === itemsRef.current.length - 1) addRow();
      else inputRefs.current[`${idx + 1}-product`]?.focus();
    } else if (e.key === "ArrowDown" && field !== "product") {
      e.preventDefault();
      if (idx < itemsRef.current.length - 1) inputRefs.current[`${idx + 1}-${field}`]?.focus();
    } else if (e.key === "ArrowUp" && field !== "product" && idx > 0) {
      e.preventDefault();
      inputRefs.current[`${idx - 1}-${field}`]?.focus();
    }
  };

  const totalQty = useMemo(
    () => items.reduce((t, i) => t + (parseFloat(i.cases) || 0) * (parseFloat(i.pieces) || 0), 0),
    [items],
  );

  /* ── save ── */
  const resetForm = async () => {
    const n = await getNextNumber();
    setForm({ ...BLANK_FORM, order_number: n, order_date: todayStr() });
    setItems([blankItem()]);
    setEditingId(null);
    setErrorMsg("");
  };

  const handleSubmit = async () => {
    if (!form.order_number || !form.order_date) return setErrorMsg("Order No and Order Date are required");
    if (!form.customer.trim()) return setErrorMsg("Please select a customer");
    const unknown = items.filter((i) => i.product_name && !i.product_id);
    if (unknown.length) return setErrorMsg(`${unknown.length} product(s) must be selected from the dropdown.`);
    const valid = items.filter((i) => i.product_id);
    if (!valid.length) return setErrorMsg("At least one item is required");

    setSaving(true);
    setErrorMsg("");
    try {
      const payload = {
        order_number: form.order_number,
        order_date: form.order_date,
        sales_man: form.sales_man,
        customer: form.customer,
        customer_id: form.customer_id || 0,
        route: form.route || "",
        order_remarks: form.order_remarks,
        items: valid.map((i) => ({
          product_id: i.product_id,
          product_name: i.product_name,
          cases: parseFloat(i.cases) || 1,
          pieces: parseFloat(i.pieces) || 1,
        })),
      };
      const url = editingId
        ? `${API_BASE}/orders.php?action=update&id=${editingId}`
        : `${API_BASE}/orders.php?action=create`;
      const res = await axios.post(url, payload);
      if (res.data.status === "success") {
        setSuccessMsg(editingId ? "Order updated successfully!" : "Order submitted successfully!");
        setTimeout(() => setSuccessMsg(""), 1800);
        if (editingId) navigate("/my-orders");
        else await resetForm();
      } else setErrorMsg(res.data.message || "Save failed");
    } catch (e) {
      setErrorMsg(e.response?.data?.message || e.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  if (pageLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isLight ? "bg-slate-50" : "bg-[#0a0f14]"} ${textSecondary}`}>
        Loading orders…
      </div>
    );
  }

  const sectionLine = { borderBottom: `1px solid ${isLight ? "#f1f5f9" : "#1e2d3d"}` };

  return (
    <div className={`min-h-screen ${isLight ? "bg-slate-50" : "bg-[#0a0f14]"} ${textPrimary}`}>
      <style>{`
        .inv-input:focus { border-color: #94a3b8 !important; box-shadow: 0 0 0 2px rgba(148,163,184,0.18) !important; }
      `}</style>

      <div className="p-3">
        {successMsg && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className={`border border-green-400 rounded-lg p-6 max-w-sm text-center shadow-xl ${isLight ? "bg-white" : "bg-[#0b1116]"}`}>
              <FiCheck className="text-green-500 text-4xl mx-auto mb-3" />
              <p className={isLight ? "text-green-700 font-medium" : "text-green-300"}>{successMsg}</p>
            </div>
          </div>
        )}

        {editingId && (
          <div className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${isLight ? "bg-green-50 border border-green-300 text-green-700" : "bg-green-900/30 border border-green-700 text-green-300"}`}>
            <FiAlertCircle size={13} />
            <span className="font-semibold">Editing Order #{form.order_number}</span>
          </div>
        )}

        {errorMsg && (
          <div className={`mb-2 p-2.5 rounded-lg flex items-center gap-2 text-sm ${isLight ? "bg-red-50 border border-red-300 text-red-700" : "bg-red-900/30 border border-red-700 text-red-300"}`}>
            <FiAlertCircle size={13} />
            {errorMsg}
            <button onClick={() => setErrorMsg("")} className="ml-auto"><FiX size={13} /></button>
          </div>
        )}

        <div className={`rounded-xl overflow-hidden ${isLight ? "bg-white border border-slate-200 shadow-sm" : "border border-slate-700"}`}>
          {/* Title bar */}
          <div
            style={{
              padding: "8px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", ...sectionLine,
              background: isLight ? "linear-gradient(90deg,#fff7ed 0%,#fff 60%)" : "linear-gradient(90deg,#1a0e00 0%,#0b1116 60%)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 26, height: 26, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center",
                  background: isLight ? "#fff7ed" : "#431407", border: `1.5px solid ${isLight ? "#fed7aa" : "#9a3412"}`,
                }}
              >
                <FiClipboard size={12} style={{ color: isLight ? "#ea580c" : "#fb923c" }} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, lineHeight: 1, color: isLight ? "#0f172a" : "#f1f5f9" }}>Order Entry</div>
                <div style={{ fontSize: 10, marginTop: 1, color: isLight ? "#94a3b8" : "#64748b" }}>
                  <span style={{ color: isLight ? "#ea580c" : "#fb923c", fontWeight: 700 }}>{form.order_number || "New Order"}</span>
                  {" · "}{form.order_date}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => navigate("/my-orders")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${isLight ? "bg-slate-100 text-slate-600 border border-slate-200" : "bg-slate-800 text-slate-300 border border-slate-700"}`}
              >
                <FiList size={11} /> My Orders
              </button>
              <button
                onClick={resetForm}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${isLight ? "bg-slate-100 text-slate-600 border border-slate-200" : "bg-slate-800 text-slate-300 border border-slate-700"}`}
              >
                <FiRefreshCw size={11} /> Reset
              </button>
            </div>
          </div>

          {/* Order details */}
          <div style={{ padding: "10px 14px", ...sectionLine }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 10px", alignItems: "start" }}>
              <HF label="Customer *" icon={FiUser} isLight={isLight} minW={200}>
                <div style={{ position: "relative" }}>
                  <input
                    type="text"
                    placeholder="Search customer…"
                    value={form.customer}
                    onChange={onCustInput}
                    onKeyDown={onCustKey}
                    onFocus={(e) => {
                      e.target.select();
                      setCustList(customers);
                      setShowCust(customers.length > 0);
                      setCustHi(-1);
                    }}
                    onBlur={() => setTimeout(() => setShowCust(false), 200)}
                    className="inv-input"
                    style={inputStyle}
                  />
                  {showCust && custList.length > 0 && (
                    <div
                      style={{
                        position: "absolute", top: "100%", left: 0, right: 0, zIndex: 9999, marginTop: 3,
                        background: isLight ? "#fff" : "#0f1923",
                        border: `1px solid ${isLight ? "#e2e8f0" : "#1e3148"}`,
                        borderRadius: 6, boxShadow: "0 8px 24px rgba(0,0,0,0.18)", maxHeight: 180, overflowY: "auto",
                      }}
                    >
                      {custList.map((c, i) => (
                        <div
                          key={c.id}
                          onMouseDown={(e) => { e.preventDefault(); selectCust(c); }}
                          style={{
                            padding: "6px 10px", fontSize: 12, cursor: "pointer",
                            background: i === custHi ? (isLight ? "#0284c7" : "#1e3a5f") : "transparent",
                            color: i === custHi ? "#fff" : isLight ? "#0f172a" : "#e2e8f0",
                            borderBottom: `1px solid ${isLight ? "#f0f9ff" : "#0d1720"}`,
                          }}
                        >
                          {c.name}
                          <span style={{ marginLeft: 6, fontWeight: 600, color: balColor(c.closing_balance, i === custHi) }}>
                            ({fmtBal(c.closing_balance)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </HF>

              <HF label="Order No *" icon={FiHash} isLight={isLight}>
                <input
                  type="text"
                  value={form.order_number}
                  onChange={(e) => setForm({ ...form, order_number: e.target.value })}
                  onFocus={(e) => e.target.select()}
                  className="inv-input"
                  style={{
                    ...inputStyle, fontWeight: 700, letterSpacing: "0.03em",
                    background: isLight ? "#f1f5f9" : "#0d1117", color: isLight ? "#92400e" : "#fde68a",
                  }}
                />
              </HF>

              <HF label="Order Date *" isLight={isLight}>
                <input
                  type="date"
                  value={form.order_date}
                  onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                  className="inv-input"
                  style={inputStyle}
                />
              </HF>

              <HF label="Order By" icon={FiUser} isLight={isLight}>
                <input
                  type="text"
                  readOnly
                  value={form.sales_man}
                  className="inv-input"
                  style={{ ...inputStyle, fontWeight: 700, cursor: "not-allowed" }}
                />
              </HF>

              {showRoute && (
                <HF label="Route" icon={FiNavigation} isLight={isLight}>
                  <select
                    value={form.route}
                    onChange={(e) => setForm({ ...form, route: e.target.value })}
                    className="inv-input"
                    style={{ ...inputStyle, cursor: "pointer" }}
                  >
                    <option value="">Route…</option>
                    {allRoutes.map((r) => (
                      <option key={r.id} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </HF>
              )}

              <HF label="Remarks" isLight={isLight} minW={220}>
                <input
                  type="text"
                  placeholder="Optional…"
                  value={form.order_remarks}
                  onChange={(e) => setForm({ ...form, order_remarks: e.target.value })}
                  className="inv-input"
                  style={inputStyle}
                />
              </HF>
            </div>
          </div>

          {/* Items */}
          <div className={isLight ? "bg-white" : "bg-[#0b1116]"}>
            <div className={`px-3 py-2 flex items-center justify-between ${isLight ? "border-b border-slate-200" : "border-b border-slate-700"}`}>
              <span className="font-semibold text-sm flex items-center gap-2">
                <BsBoxSeam style={{ color: isLight ? "#f97316" : "#fb923c" }} /> Items
              </span>
              <button
                onClick={addRow}
                className="flex items-center gap-1 px-3 py-1 rounded text-xs text-white bg-orange-500 hover:bg-orange-600 transition"
              >
                <FiPlus size={12} /> Add Row
              </button>
            </div>

            <div style={{ maxHeight: 420, overflow: "auto" }}>
              <table className="w-full text-sm">
                <thead className={`sticky top-0 z-10 ${isLight ? "bg-slate-50" : "bg-[#0d1520]"}`}>
                  <tr className={isLight ? "border-b border-slate-200" : "border-b border-slate-700"}>
                    {[
                      ["#", 40, "center"], ["Item / Product Name", 0, "left"],
                      ["Cases", 100, "center"], ["Pcs", 100, "center"], ["Qty", 80, "center"], ["", 40, "center"],
                    ].map(([l, w, a]) => (
                      <th key={l || "x"} style={{ width: w || undefined, textAlign: a }} className={`px-2 py-2 font-semibold text-xs uppercase ${textSecondary}`}>
                        {l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={it._id} className={`${isLight ? "border-b border-slate-100 hover:bg-slate-50" : "border-b border-slate-800 hover:bg-slate-800/30"} transition`}>
                      <td className={`px-2 py-1.5 text-center ${textSecondary}`}>{idx + 1}</td>
                      <td className="px-2 py-1.5">
                        <input
                          ref={(r) => (inputRefs.current[`${idx}-product`] = r)}
                          type="text"
                          placeholder="Type 2+ chars to search product…"
                          value={it._search}
                          onChange={(e) => searchProducts(idx, e.target.value)}
                          onKeyDown={(e) => onCellKey(e, idx, "product")}
                          onFocus={(e) => {
                            e.target.select();
                            if (it._search?.trim().length >= 2 && !it.product_id) searchProducts(idx, it._search);
                          }}
                          onBlur={() => setTimeout(() => patchItem(idx, { _show: false }), 200)}
                          className={cellInput}
                        />
                        <ProductDropdown
                          items={it._items}
                          highlight={it._hi}
                          anchorEl={inputRefs.current[`${idx}-product`]}
                          visible={it._show}
                          onSelect={(p) => selectProduct(idx, p)}
                          onHover={(hi) => patchItem(idx, { _hi: hi })}
                          isLight={isLight}
                        />
                      </td>
                      {["cases", "pieces"].map((f) => (
                        <td key={f} className="px-2 py-1.5">
                          <input
                            ref={(r) => (inputRefs.current[`${idx}-${f}`] = r)}
                            type="number"
                            step="any"
                            min="0"
                            value={it[f]}
                            onChange={(e) => {
                              let v = e.target.value;
                              if (it[f] === "0" && v.length > 1 && v !== "0.") v = v.substring(1);
                              patchItem(idx, { [f]: v });
                            }}
                            onKeyDown={(e) => onCellKey(e, idx, f)}
                            onFocus={(e) => e.target.select()}
                            className={`${cellInput} text-center`}
                          />
                        </td>
                      ))}
                      <td className={`px-2 py-1.5 text-center font-semibold ${textSecondary}`}>
                        {(parseFloat(it.cases) || 0) * (parseFloat(it.pieces) || 0)}
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button onClick={() => deleteRow(idx)} className="text-red-400 hover:text-red-600 transition">
                          <FiTrash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className={`px-3 py-2.5 flex flex-wrap items-center justify-between gap-3 ${isLight ? "bg-slate-50 border-t border-slate-200" : "bg-[#0d1520] border-t border-slate-700"}`}>
            <div className="flex gap-6">
              <div>
                <p className={`text-xs ${textSecondary}`}>Total Items</p>
                <p className="text-base font-bold">{items.filter((i) => i.product_id).length}</p>
              </div>
              <div>
                <p className={`text-xs ${textSecondary}`}>Total Qty</p>
                <p className="text-base font-bold">{totalQty}</p>
              </div>
            </div>
            <div className="flex gap-1.5 min-w-[240px]">
              {editingId && (
                <button
                  onClick={() => navigate("/my-orders")}
                  className={`flex-1 px-3 py-1.5 rounded text-sm transition ${isLight ? "bg-slate-200 hover:bg-slate-300 text-slate-700" : "bg-slate-700 hover:bg-slate-600 text-white"}`}
                >
                  Cancel
                </button>
              )}
              <button
                onClick={handleSubmit}
                disabled={saving}
                className="flex-1 px-4 py-1.5 rounded text-sm font-semibold transition disabled:opacity-60 bg-orange-500 hover:bg-orange-600 text-white"
              >
                {saving ? "Saving..." : editingId ? "Update Order" : "Submit Order"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}