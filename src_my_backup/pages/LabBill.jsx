import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FaFlask,
  FaTrash,
  FaPrint,
  FaSave,
  FaSearch,
  FaTimes,
  FaCheckCircle,
  FaArrowLeft,
  FaTag,
  FaUser,
  FaPhone,
  FaCalendarAlt,
  FaUserMd,
  FaVenusMars,
  FaBirthdayCake,
  FaIdCard,
  FaListAlt,
  FaReceipt,
  FaPercent,
  FaCheck,
  FaPlus,
  FaInfoCircle,
  FaLayerGroup,
  FaClipboardList,
} from "react-icons/fa";
import { API_BASE } from "../config";

const API = API_BASE;

function generateRegNo() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `R-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function getNow() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

// ✅ Browser's local system time → MySQL datetime format
function getBrowserDateTime() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    now.getFullYear() +
    "-" +
    pad(now.getMonth() + 1) +
    "-" +
    pad(now.getDate()) +
    " " +
    pad(now.getHours()) +
    ":" +
    pad(now.getMinutes()) +
    ":" +
    pad(now.getSeconds())
  );
}

function Toast({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className="lb-toast">
      <FaCheckCircle size={14} />
      <span>{message}</span>
      <button onClick={onClose} className="lb-toast-close">
        <FaTimes size={10} />
      </button>
    </div>
  );
}

function PrintInvoice({
  patient,
  billItems,
  subtotal,
  discountAmount,
  total,
  savedTransId,
  editData,
}) {
  const fmt = (d) =>
    (d ? new Date(d) : new Date()).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  const fmtDT = (d) =>
    (d ? new Date(d) : new Date()).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  const transId = savedTransId || editData?.trans_id || "—";
  return (
    <div className="lb-print-invoice">
      <div className="lbp-header">
        <div>
          <div className="lbp-lab-name">DIAGNOSTIC LABORATORY</div>
          <div className="lbp-lab-sub">
            Complete Blood &amp; Clinical Testing Services
          </div>
          <div className="lbp-lab-contact">
            Main Lab &nbsp;·&nbsp; Ph: 9999999999 &nbsp;·&nbsp; lab@example.com
          </div>
        </div>
        <div className="lbp-logo-box">
          <div className="lbp-logo-icon">&#9650;</div>
          <div className="lbp-logo-text">LAB INVOICE</div>
        </div>
      </div>
      <div className="lbp-thick-line" />
      <div className="lbp-meta-grid">
        <table className="lbp-meta-tbl">
          <tbody>
            <tr>
              <td className="lbp-ml">Name</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv lbp-bold">{patient.name || "—"}</td>
            </tr>
            <tr>
              <td className="lbp-ml">Age / Gender</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv">
                {patient.age ? `${patient.age} Yrs` : "—"} /{" "}
                {patient.gender || "—"}
              </td>
            </tr>
            <tr>
              <td className="lbp-ml">Mobile</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv">{patient.mobile || "—"}</td>
            </tr>
            <tr>
              <td className="lbp-ml">Referred By</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv">{patient.referred_by || "SELF"}</td>
            </tr>
          </tbody>
        </table>
        <table className="lbp-meta-tbl">
          <tbody>
            <tr>
              <td className="lbp-ml">Reg No</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv lbp-bold" style={{ color: "#1a3a7c" }}>
                {patient.reg_no || "—"}
              </td>
            </tr>
            <tr>
              <td className="lbp-ml">Trans ID</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv lbp-bold" style={{ color: "#92400e" }}>
                {transId}
              </td>
            </tr>
            <tr>
              <td className="lbp-ml">Collection</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv">{fmtDT(patient.collection_date)}</td>
            </tr>
            <tr>
              <td className="lbp-ml">Invoice Date</td>
              <td className="lbp-mc">:</td>
              <td className="lbp-mv">{fmt()}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="lbp-thin-line" />
      <div className="lbp-sec-title">TEST DETAILS</div>
      <table className="lbp-tbl">
        <thead>
          <tr>
            <th className="lbp-th" style={{ width: 30 }}>
              #
            </th>
            <th className="lbp-th">Test Name</th>
            <th className="lbp-th">Category</th>
            <th className="lbp-th">Method</th>
            <th className="lbp-th lbp-r">Price (₹)</th>
          </tr>
        </thead>
        <tbody>
          {billItems.map((item, idx) => (
            <tr
              key={item.id}
              style={{ background: idx % 2 === 0 ? "#fff" : "#f5f8ff" }}
            >
              <td className="lbp-td lbp-c lbp-muted">{idx + 1}</td>
              <td className="lbp-td lbp-bold">{item.name}</td>
              <td className="lbp-td lbp-muted">{item.category_name || "—"}</td>
              <td className="lbp-td lbp-muted">{item.method || "—"}</td>
              <td className="lbp-td lbp-r lbp-bold">{item.price.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="lbp-totals-wrap">
        <div className="lbp-totals-box">
          <div className="lbp-tot-row">
            <span>Total Tests</span>
            <span className="lbp-bold">{billItems.length}</span>
          </div>
          <div className="lbp-tot-row">
            <span>Subtotal</span>
            <span className="lbp-bold">₹ {subtotal.toFixed(2)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="lbp-tot-row" style={{ color: "#b91c1c" }}>
              <span>Discount</span>
              <span className="lbp-bold">− ₹ {discountAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="lbp-thin-line" style={{ margin: "6px 0" }} />
          <div className="lbp-tot-row lbp-grand">
            <span>TOTAL AMOUNT</span>
            <span>₹ {total.toFixed(2)}</span>
          </div>
        </div>
      </div>
      <div className="lbp-footer">
        <div className="lbp-note-box">
          <div className="lbp-note-title">Please Note</div>
          <div className="lbp-note-text">
            This is a computer-generated invoice. Payment once made is
            non-refundable. For queries, contact the lab reception.
          </div>
        </div>
        <div className="lbp-sig">
          <div className="lbp-sig-line" />
          <div className="lbp-sig-lbl">Authorized Signatory</div>
        </div>
      </div>
      <div className="lbp-foot-bar">
        <span>Generated: {fmtDT()}</span>
        <span>Trans ID: {transId}</span>
      </div>
    </div>
  );
}

export default function LabBill() {
  const navigate = useNavigate();
  const location = useLocation();
  const editData = location.state?.editData;
  const isEditMode = !!editData;

  const [patient, setPatient] = useState({
    reg_no: generateRegNo(),
    name: "",
    age: "",
    gender: "Male",
    mobile: "",
    referred_by: "",
    collection_date: getNow(),
  });
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedCategoryInterpretation, setSelectedCategoryInterpretation] =
    useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [billItems, setBillItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [savedTransId, setSavedTransId] = useState("");
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);

  useEffect(() => {
    fetchCategories();
    fetchSubCategories();
    fetchDoctors();
    if (isEditMode && editData) {
      loadEditData(editData);
      if (editData.trans_id) setSavedTransId(editData.trans_id);
    }
  }, []);

  const loadEditData = (data) => {
    setPatient({
      reg_no: data.reg_no || "",
      name: data.patient_name || "",
      age: data.age || "",
      gender: data.gender || "Male",
      mobile: data.mobile || "",
      referred_by: data.referred_by || "",
      collection_date: data.collection_date
        ? data.collection_date.slice(0, 16)
        : getNow(),
    });

    setDiscount(data.discount || 0);
    if (data.items && Array.isArray(data.items)) {
      setBillItems(
        data.items.map((item) => ({
          id: item.sub_category_id,
          name: item.test_name,
          category_name: item.category_name,
          category_id: item.category_id,
          interpretation: item.interpretation || "",
          units: item.units || "",
          refer_value_male: item.refer_value_male || "",
          refer_value_female: item.refer_value_female || "",
          method: item.method || "",
          price: parseFloat(item.price) || 0,
          result: item.result || "",
        })),
      );
    }
  };

  const fetchCategories = async () => {
    try {
      const r = await fetch(`${API}/categories.php`);
      const d = await r.json();
      setCategories(d.filter((c) => c.status === "Active"));
    } catch (e) {
      console.error(e);
    }
  };
  const fetchSubCategories = async () => {
    try {
      const r = await fetch(`${API}/sub_categories.php`);
      const d = await r.json();
      setSubCategories(d.filter((s) => s.status === "Active"));
    } catch (e) {
      console.error(e);
    }
  };
  const fetchDoctors = async () => {
    try {
      const r = await fetch(`${API}/doctor.php`);
      const d = await r.json();
      setDoctors(d);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    const cat = categories.find((c) => String(c.id) === String(catId));
    setSelectedCategoryInterpretation(cat?.interpretation || "");
    setSearchTerm("");
    setSearchResults([]);
  };

  useEffect(() => {
    if (searchTerm.trim().length > 0) {
      const t = searchTerm.toLowerCase();
      setSearchResults(
        subCategories.filter((s) => s.name.toLowerCase().includes(t)),
      );
    } else setSearchResults([]);
  }, [searchTerm, subCategories]);

  const getTestsForCategory = (catId) =>
    subCategories.filter((s) => String(s.category_id) === String(catId));

  const addTest = (test) => {
    if (billItems.find((item) => item.id === test.id)) return;
    const catData = categories.find(
      (c) => String(c.id) === String(test.category_id),
    );
    setBillItems((prev) => [
      ...prev,
      {
        id: test.id,
        name: test.name,
        category_name: test.category_name || catData?.name || "",
        category_id: test.category_id,
        interpretation: catData?.interpretation || "",
        units: test.units || "",
        refer_value_male: test.refer_value_male || "",
        refer_value_female: test.refer_value_female || "",
        method: test.method || "",
        price: parseFloat(test.price) || 0,
        result: "",
      },
    ]);
    setSearchTerm("");
    setSearchResults([]);
  };

  const toggleTest = (test) => {
    const exists = billItems.find((b) => b.id === test.id);
    if (exists) removeTest(test.id);
    else addTest(test);
  };

  const selectAllInCategory = () => {
    const tests = getTestsForCategory(selectedCategory);
    const allAdded = tests.every((t) => billItems.find((b) => b.id === t.id));
    if (allAdded) {
      setBillItems((prev) =>
        prev.filter((b) => !tests.find((t) => t.id === b.id)),
      );
    } else {
      const catData = categories.find(
        (c) => String(c.id) === String(selectedCategory),
      );
      const toAdd = tests.filter((t) => !billItems.find((b) => b.id === t.id));
      setBillItems((prev) => [
        ...prev,
        ...toAdd.map((test) => ({
          id: test.id,
          name: test.name,
          category_name: test.category_name || catData?.name || "",
          category_id: test.category_id,
          interpretation: catData?.interpretation || "",
          units: test.units || "",
          refer_value_male: test.refer_value_male || "",
          refer_value_female: test.refer_value_female || "",
          method: test.method || "",
          price: parseFloat(test.price) || 0,
          result: "",
        })),
      ]);
    }
  };

  const removeTest = (id) =>
    setBillItems((prev) => prev.filter((item) => item.id !== id));
  const updateResult = (id, value) =>
    setBillItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, result: value } : item)),
    );

  const subtotal = billItems.reduce((sum, item) => sum + item.price, 0);
  const discountAmount = Math.min(parseFloat(discount) || 0, subtotal);
  const total = subtotal - discountAmount;

  const handlePrint = () => setTimeout(() => window.print(), 100);

  const handleSave = async () => {
    if (!patient.name.trim()) return alert("Patient name is required");
    if (billItems.length === 0) return alert("Please add at least one test");
    setSaving(true);
    try {
      const payload = {
        ...patient,
        tests: billItems,
        subtotal,
        discount: discountAmount,
        total,
      };

      let method = "POST";
      if (isEditMode) {
        payload.id = editData.id;
        method = "PUT";
        // ✅ Send browser's local system time — stored in BOTH tables by PHP
        payload.updated_at = getBrowserDateTime();
      }

      const res = await fetch(`${API}/lab_bill.php`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        if (data.trans_id) setSavedTransId(data.trans_id);
        if (isEditMode) {
          setToast("Bill updated successfully!");
          setTimeout(() => navigate("/lab-bill-report"), 1500);
        } else {
          setToast(`Bill saved! Trans ID: ${data.trans_id}`);
          resetForm();
        }
      } else alert("Error: " + (data.error || "Could not save bill"));
    } catch (e) {
      console.error(e);
      alert("Server error");
    }
    setSaving(false);
  };

  const resetForm = () => {
    setPatient({
      reg_no: generateRegNo(),
      name: "",
      age: "",
      gender: "Male",
      mobile: "",
      referred_by: "",
      collection_date: getNow(),
    });
    setBillItems([]);
    setDiscount(0);
    setSelectedCategory("");
    setSelectedCategoryInterpretation("");
    setSearchTerm("");
    setSavedTransId("");
  };

  const testsInCategory = selectedCategory
    ? getTestsForCategory(selectedCategory)
    : [];
  const testsAddedInCategory = billItems.filter((b) =>
    testsInCategory.find((t) => t.id === b.id),
  ).length;
  const allInCatSelected =
    testsInCategory.length > 0 &&
    testsAddedInCategory === testsInCategory.length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=Outfit:wght@300;400;500;600;700&display=swap');

        @media print {
          body > * { display: none !important; }
          .lb-print-invoice { display: block !important; }
        }
        .lb-print-invoice { display:none; font-family:'Outfit',Arial,sans-serif; font-size:12px; color:#111; background:#fff; padding:28px 36px; line-height:1.55; }
        .lbp-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px; }
        .lbp-lab-name { font-size:20px; font-weight:700; color:#1a3a7c; letter-spacing:0.04em; }
        .lbp-lab-sub  { font-size:11px; color:#444; margin-top:2px; }
        .lbp-lab-contact { font-size:10px; color:#666; margin-top:3px; }
        .lbp-logo-box { text-align:center; }
        .lbp-logo-icon { font-size:26px; color:#1a56db; }
        .lbp-logo-text { font-size:10px; font-weight:700; letter-spacing:0.12em; color:#1a56db; margin-top:2px; }
        .lbp-thick-line { border:none; border-top:2.5px solid #1a3a7c; margin:8px 0 12px; }
        .lbp-thin-line  { border:none; border-top:1px solid #d1d5db; margin:10px 0; }
        .lbp-meta-grid  { display:grid; grid-template-columns:1fr 1fr; gap:0 32px; }
        .lbp-meta-tbl   { width:100%; border-collapse:collapse; }
        .lbp-meta-tbl td { padding:2px 0; vertical-align:top; }
        .lbp-ml { color:#555; width:90px; font-size:11px; }
        .lbp-mc { color:#555; width:10px; padding:2px 4px; }
        .lbp-mv { color:#111; font-size:11px; }
        .lbp-bold { font-weight:700; }
        .lbp-sec-title { font-size:10px; font-weight:700; letter-spacing:0.1em; color:#1a3a7c; background:#eef2ff; border-left:3px solid #1a3a7c; padding:5px 10px; margin:12px 0 0; }
        .lbp-tbl { width:100%; border-collapse:collapse; font-size:11px; }
        .lbp-th { background:#1a3a7c; color:#fff; padding:7px 10px; text-align:left; font-size:10px; font-weight:700; letter-spacing:0.06em; }
        .lbp-td { padding:6px 10px; border-bottom:0.5px solid #e5e7eb; }
        .lbp-r { text-align:right; } .lbp-c { text-align:center; } .lbp-muted { color:#555; }
        .lbp-totals-wrap { display:flex; justify-content:flex-end; margin-top:12px; }
        .lbp-totals-box { min-width:230px; border:1px solid #d1d5db; border-radius:6px; padding:10px 14px; }
        .lbp-tot-row { display:flex; justify-content:space-between; font-size:11px; padding:3px 0; color:#333; }
        .lbp-grand { font-size:14px; font-weight:700; color:#1a3a7c; padding-top:5px; }
        .lbp-footer { display:flex; justify-content:space-between; align-items:flex-end; margin-top:30px; padding-top:14px; border-top:1px solid #d1d5db; }
        .lbp-note-box { max-width:55%; }
        .lbp-note-title { font-size:10px; font-weight:700; text-transform:uppercase; color:#374151; margin-bottom:3px; letter-spacing:0.06em; }
        .lbp-note-text  { font-size:9.5px; color:#6b7280; line-height:1.5; }
        .lbp-sig { text-align:center; }
        .lbp-sig-line { width:140px; border-bottom:1px solid #374151; margin-bottom:4px; }
        .lbp-sig-lbl  { font-size:10px; color:#555; letter-spacing:0.04em; }
        .lbp-foot-bar { display:flex; justify-content:space-between; font-size:9px; color:#9ca3af; margin-top:14px; padding-top:6px; border-top:0.5px solid #e5e7eb; }

        .lb-root { --bg0:#05080f;--bg1:#090e19;--bg2:#0e1525;--bg3:#141d30;--border:rgba(255,255,255,0.07);--border-h:rgba(99,179,237,0.35);--accent:#3b9eff;--accent-dim:rgba(59,158,255,0.1);--green:#2dd98f;--green-dim:rgba(45,217,143,0.09);--amber:#f5a623;--amber-dim:rgba(245,166,35,0.1);--red:#ff5c5c;--red-dim:rgba(255,92,92,0.1);--t0:#f0f4ff;--t1:#9aaac5;--t2:#4e607c; font-family:'Outfit',sans-serif; background:var(--bg0); color:var(--t0); min-height:100vh; }
        .lb-root *,.lb-root *::before,.lb-root *::after{box-sizing:border-box;}
        .lb-root input,.lb-root select,.lb-root button{font-family:'Outfit',sans-serif;}
        .lb-root ::-webkit-scrollbar{width:4px;height:4px;}
        .lb-root ::-webkit-scrollbar-track{background:transparent;}
        .lb-root ::-webkit-scrollbar-thumb{background:var(--bg3);border-radius:4px;}

        .lb-topbar{height:58px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;background:var(--bg0);border-bottom:1px solid var(--border);}
        .lb-topbar-left{display:flex;align-items:center;gap:12px;}
        .lb-topbar-right{display:flex;align-items:center;gap:10px;}
        .lb-back-btn{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;background:var(--bg2);border:1px solid var(--border);color:var(--t1);font-size:12px;font-weight:500;cursor:pointer;transition:all .18s;}
        .lb-back-btn:hover{border-color:var(--border-h);color:var(--t0);}
        .lb-brand{display:flex;align-items:center;gap:10px;}
        .lb-brand-icon{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#14356b,#0a1f40);border:1px solid rgba(59,158,255,0.28);display:flex;align-items:center;justify-content:center;color:var(--accent);}
        .lb-brand-title{font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--t0);letter-spacing:-.2px;}
        .lb-brand-sub{font-size:11px;color:var(--t2);margin-top:1px;}
        .lb-btn-primary{display:flex;align-items:center;gap:7px;padding:9px 20px;border-radius:8px;background:linear-gradient(135deg,#2a7ef5,#1558cc);border:none;color:#fff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(42,126,245,.28);transition:all .18s;}
        .lb-btn-primary:hover{box-shadow:0 6px 22px rgba(42,126,245,.48);transform:translateY(-1px);}
        .lb-btn-primary:disabled{opacity:.42;cursor:not-allowed;transform:none;box-shadow:none;}
        .lb-btn-secondary{display:flex;align-items:center;gap:7px;padding:9px 17px;border-radius:8px;background:var(--bg2);border:1px solid var(--border);color:var(--t1);font-size:13px;font-weight:500;cursor:pointer;transition:all .18s;}
        .lb-btn-secondary:hover{border-color:var(--border-h);color:var(--t0);}
        .lb-btn-secondary:disabled{opacity:.35;cursor:not-allowed;}
        .lb-btn-ghost{background:none;border:none;color:var(--t2);font-size:12px;font-weight:500;cursor:pointer;padding:8px;border-radius:8px;width:100%;transition:color .18s;}
        .lb-btn-ghost:hover{color:var(--t1);}

        .lb-layout{display:grid;grid-template-columns:1fr 308px;min-height:calc(100vh - 58px);}
        .lb-main{padding:22px 22px 48px 26px;display:flex;flex-direction:column;gap:16px;}
        .lb-panel{border-left:1px solid var(--border);background:var(--bg1);padding:20px 18px;display:flex;flex-direction:column;gap:14px;position:sticky;top:0;height:100vh;overflow-y:auto;}

        .lb-card{background:var(--bg1);border:1px solid var(--border);border-radius:14px;overflow:hidden;}
        .lb-card-body{padding:18px 20px;}
        .lb-sh{display:flex;align-items:center;justify-content:space-between;padding:13px 20px;border-bottom:1px solid var(--border);background:var(--bg2);}
        .lb-sh-left{display:flex;align-items:center;gap:9px;}
        .lb-sh-icon{width:27px;height:27px;border-radius:7px;background:var(--accent-dim);border:1px solid rgba(59,158,255,.18);display:flex;align-items:center;justify-content:center;color:var(--accent);}
        .lb-sh-title{font-family:'Syne',sans-serif;font-size:12px;font-weight:700;color:var(--t0);letter-spacing:.03em;}
        .lb-g2{display:grid;grid-template-columns:1fr 1fr;gap:13px;}
        .lb-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:13px;}
        .lb-g4{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:13px;}
        .lb-field{display:flex;flex-direction:column;gap:5px;}
        .lb-label{display:flex;align-items:center;gap:5px;font-size:10px;font-weight:600;color:var(--t2);text-transform:uppercase;letter-spacing:.07em;}
        .lb-inp{background:var(--bg0);border:1px solid var(--border);border-radius:8px;padding:9px 12px;color:var(--t0);font-size:13px;outline:none;transition:border-color .16s;width:100%;}
        .lb-inp:focus{border-color:var(--accent);}
        .lb-inp:hover:not(:focus):not([readonly]){border-color:rgba(255,255,255,.12);}
        .lb-inp[readonly]{color:var(--t2);cursor:not-allowed;}
        .lb-inp option{background:#0e1525;}
        .lb-trans{display:flex;align-items:center;gap:8px;background:var(--bg0);border:1px solid rgba(245,166,35,.22);border-radius:8px;padding:9px 12px;min-height:38px;}
        .lb-trans-val{font-size:13px;font-weight:700;color:var(--amber);letter-spacing:.02em;}
        .lb-srch-wrap{position:relative;}
        .lb-srch-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--t2);pointer-events:none;}
        .lb-srch-clear{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--t2);cursor:pointer;padding:3px;display:flex;align-items:center;transition:color .14s;}
        .lb-srch-clear:hover{color:var(--t0);}
        .lb-srch-inp{padding-left:34px !important;padding-right:32px !important;}
        .lb-drop{position:absolute;top:calc(100% + 5px);left:0;right:0;background:var(--bg2);border:1px solid var(--border);border-radius:12px;z-index:999;max-height:240px;overflow-y:auto;box-shadow:0 18px 50px rgba(0,0,0,.65);}
        .lb-drop-item{display:flex;align-items:center;justify-content:space-between;padding:10px 15px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .12s;font-size:13px;color:var(--t1);}
        .lb-drop-item:last-child{border-bottom:none;}
        .lb-drop-item:hover{background:var(--accent-dim);color:var(--t0);}
        .lb-drop-item.added{color:var(--green);cursor:default;}
        .lb-drop-item-left{display:flex;align-items:center;gap:8px;}
        .lb-cat-row{display:flex;align-items:center;gap:10px;margin-bottom:14px;}
        .lb-cat-pill{display:flex;align-items:center;gap:5px;background:var(--accent-dim);border:1px solid rgba(59,158,255,.2);border-radius:20px;padding:4px 12px;font-size:11px;font-weight:700;color:var(--accent);white-space:nowrap;}
        .lb-interp{background:rgba(59,158,255,.05);border:1px solid rgba(59,158,255,.12);border-left:3px solid var(--accent);border-radius:8px;padding:11px 14px;margin-bottom:14px;display:flex;gap:9px;}
        .lb-interp-icon{color:var(--accent);flex-shrink:0;margin-top:1px;}
        .lb-interp-text{font-size:12px;color:var(--t1);line-height:1.7;}
        .lb-cb-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
        .lb-cb-count-lbl{font-size:11px;color:var(--t2);font-weight:600;}
        .lb-sel-all{display:flex;align-items:center;gap:5px;background:none;border:1px solid rgba(59,158,255,.25);color:var(--accent);border-radius:20px;padding:4px 12px;font-size:11px;font-weight:600;cursor:pointer;transition:all .14s;}
        .lb-sel-all:hover{background:var(--accent-dim);border-color:var(--accent);}
        .lb-cb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:6px;max-height:285px;overflow-y:auto;padding-right:2px;}
        .lb-cb-grid::-webkit-scrollbar{width:3px;}
        .lb-cb-grid::-webkit-scrollbar-thumb{background:var(--bg3);border-radius:3px;}
        .lb-cb{display:flex;align-items:center;gap:9px;padding:9px 11px;background:var(--bg0);border:1px solid var(--border);border-radius:8px;cursor:pointer;transition:all .14s;user-select:none;}
        .lb-cb:hover{border-color:var(--border-h);background:var(--accent-dim);}
        .lb-cb.on{background:var(--green-dim);border-color:rgba(45,217,143,.28);}
        .lb-cb-box{width:16px;height:16px;border-radius:5px;flex-shrink:0;border:1.5px solid var(--bg3);background:var(--bg2);display:flex;align-items:center;justify-content:center;transition:all .14s;}
        .lb-cb.on .lb-cb-box{background:var(--green);border-color:var(--green);}
        .lb-cb-lbl{font-size:12px;font-weight:500;color:var(--t1);flex:1;line-height:1.3;}
        .lb-cb.on .lb-cb-lbl{color:#86efac;}
        .lb-cb-price{font-size:11px;font-weight:700;color:var(--green);white-space:nowrap;}
        .lb-empty{display:flex;flex-direction:column;align-items:center;gap:9px;padding:32px 20px;color:var(--t2);text-align:center;}
        .lb-empty-ico{width:42px;height:42px;border-radius:11px;background:var(--bg2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--t2);}
        .lb-empty p{font-size:12px;line-height:1.65;max-width:200px;}
        .lb-tbl-wrap{overflow-x:auto;}
        .lb-tbl{width:100%;border-collapse:collapse;font-size:13px;}
        .lb-tbl th{text-align:left;font-size:10px;font-weight:700;color:var(--t2);padding:11px 15px;border-bottom:1px solid var(--border);background:var(--bg2);text-transform:uppercase;letter-spacing:.07em;white-space:nowrap;}
        .lb-tbl td{padding:11px 15px;border-bottom:1px solid var(--border);vertical-align:middle;}
        .lb-tbl tr:last-child td{border-bottom:none;}
        .lb-tbl tr:hover td{background:rgba(255,255,255,.013);}
        .lb-tbl-idx{color:var(--t2);font-weight:600;font-size:11px;}
        .lb-tbl-name{font-weight:600;color:var(--t0);}
        .lb-tbl-tag{display:inline-flex;align-items:center;font-size:10px;font-weight:700;background:var(--accent-dim);color:var(--accent);border:1px solid rgba(59,158,255,.18);border-radius:5px;padding:3px 8px;letter-spacing:.03em;}
        .lb-tbl-method{font-size:12px;color:var(--t2);}
        .lb-tbl-price{font-weight:700;color:var(--green);}
        .lb-result-inp{background:var(--bg0);border:1px solid rgba(245,166,35,.2);border-radius:7px;padding:7px 10px;color:var(--amber);font-size:12px;outline:none;width:100%;transition:border-color .14s;}
        .lb-result-inp:focus{border-color:var(--amber);}
        .lb-result-inp::placeholder{color:rgba(245,166,35,.3);}
        .lb-rm{background:none;border:none;cursor:pointer;color:var(--t2);padding:6px 8px;border-radius:7px;display:flex;align-items:center;justify-content:center;transition:all .14s;}
        .lb-rm:hover{color:var(--red);background:var(--red-dim);}
        .lb-panel-title{font-family:'Syne',sans-serif;font-size:11px;font-weight:700;color:var(--t2);text-transform:uppercase;letter-spacing:.1em;}
        .lb-pt-card{background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:13px 15px;}
        .lb-pt-name{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:var(--t0);margin-bottom:9px;}
        .lb-pt-row{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--t2);margin-bottom:5px;}
        .lb-pt-row:last-child{margin-bottom:0;}
        .lb-divider{height:1px;background:var(--border);margin:8px 0;}
        .lb-sum-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;}
        .lb-sum-lbl{color:var(--t2);}
        .lb-sum-val{font-weight:600;color:var(--t1);}
        .lb-disc-chip{display:flex;justify-content:space-between;align-items:center;background:var(--red-dim);border:1px solid rgba(255,92,92,.18);border-radius:8px;padding:9px 13px;font-size:13px;}
        .lb-total{background:linear-gradient(135deg,rgba(45,217,143,.08),rgba(45,217,143,.03));border:1px solid rgba(45,217,143,.2);border-radius:12px;padding:15px;}
        .lb-total-lbl{font-size:10px;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:5px;}
        .lb-total-amt{font-family:'Syne',sans-serif;font-size:28px;font-weight:800;color:var(--green);letter-spacing:-.4px;}
        .lb-act{display:flex;flex-direction:column;gap:7px;}
        .lb-full{width:100%;justify-content:center;}
        .lb-edit-badge{display:inline-flex;align-items:center;gap:5px;background:var(--amber-dim);border:1px solid rgba(245,166,35,.2);border-radius:20px;padding:3px 11px;font-size:10px;font-weight:700;color:var(--amber);}
        .lb-toast{position:fixed;top:18px;right:18px;z-index:9999;display:flex;align-items:center;gap:9px;background:#071a0f;border:1px solid rgba(45,217,143,.32);color:var(--green);padding:12px 16px;border-radius:12px;box-shadow:0 14px 44px rgba(0,0,0,.55);font-size:13px;font-weight:500;}
        .lb-toast-close{background:none;border:none;color:var(--green);cursor:pointer;margin-left:5px;display:flex;align-items:center;}
      `}</style>

      <PrintInvoice
        patient={patient}
        billItems={billItems}
        subtotal={subtotal}
        discountAmount={discountAmount}
        total={total}
        savedTransId={savedTransId}
        editData={editData}
      />

      <div className="lb-root">
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}

        <div className="lb-topbar">
          <div className="lb-topbar-left">
            {isEditMode && (
              <button
                className="lb-back-btn"
                onClick={() => navigate("/lab-bill-report")}
              >
                <FaArrowLeft size={10} /> Back
              </button>
            )}
            <div className="lb-brand">
              <div className="lb-brand-icon">
                <FaFlask size={14} />
              </div>
              <div>
                <div className="lb-brand-title">
                  {isEditMode ? "Edit Lab Bill" : "Lab Bill"}
                </div>
                <div className="lb-brand-sub">
                  {isEditMode
                    ? "Update billing & enter results"
                    : "Create & manage patient billing"}
                </div>
              </div>
            </div>
          </div>
          <div className="lb-topbar-right">
            <button
              className="lb-btn-secondary"
              onClick={handlePrint}
              disabled={billItems.length === 0}
            >
              <FaPrint size={12} /> Print Invoice
            </button>
            <button
              className="lb-btn-primary"
              onClick={handleSave}
              disabled={saving || billItems.length === 0}
            >
              <FaSave size={12} />
              {saving ? "Saving…" : isEditMode ? "Update Bill" : "Save Bill"}
            </button>
          </div>
        </div>

        <div className="lb-layout">
          <div className="lb-main">
            {/* Patient Info */}
            <div className="lb-card">
              <div className="lb-sh">
                <div className="lb-sh-left">
                  <span className="lb-sh-icon">
                    <FaUser size={12} />
                  </span>
                  <span className="lb-sh-title">Patient Information</span>
                </div>
              </div>
              <div className="lb-card-body">
                <div className="lb-g3" style={{ marginBottom: 13 }}>
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaIdCard size={10} />
                      Reg No
                    </label>
                    <input className="lb-inp" value={patient.reg_no} readOnly />
                  </div>
                  {(isEditMode || savedTransId) && (
                    <div className="lb-field">
                      <label className="lb-label">
                        <FaTag size={10} />
                        Transaction ID
                      </label>
                      <div className="lb-trans">
                        <FaTag
                          size={10}
                          style={{ color: "var(--amber)", flexShrink: 0 }}
                        />
                        <span className="lb-trans-val">
                          {savedTransId || editData?.trans_id || "—"}
                        </span>
                      </div>
                    </div>
                  )}
                  <div
                    className="lb-field"
                    style={{
                      gridColumn:
                        isEditMode || savedTransId ? "span 1" : "span 2",
                    }}
                  >
                    <label className="lb-label">
                      <FaUser size={10} />
                      Patient Name{" "}
                      <span style={{ color: "var(--red)" }}>*</span>
                    </label>
                    <input
                      className="lb-inp"
                      placeholder="Enter full name"
                      value={patient.name}
                      onChange={(e) =>
                        setPatient({ ...patient, name: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="lb-g4" style={{ marginBottom: 13 }}>
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaBirthdayCake size={10} />
                      Age
                    </label>
                    <input
                      className="lb-inp"
                      type="number"
                      min="0"
                      placeholder="Years"
                      value={patient.age}
                      onChange={(e) =>
                        setPatient({ ...patient, age: e.target.value })
                      }
                    />
                  </div>
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaVenusMars size={10} />
                      Gender
                    </label>
                    <select
                      className="lb-inp"
                      value={patient.gender}
                      onChange={(e) =>
                        setPatient({ ...patient, gender: e.target.value })
                      }
                    >
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaPhone size={10} />
                      Mobile
                    </label>
                    <input
                      className="lb-inp"
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit number"
                      value={patient.mobile}
                      onChange={(e) =>
                        setPatient({ ...patient, mobile: e.target.value })
                      }
                    />
                  </div>
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaUserMd size={10} />
                      Referred By
                    </label>
                    <select
                      className="lb-inp"
                      value={patient.referred_by}
                      onChange={(e) =>
                        setPatient({ ...patient, referred_by: e.target.value })
                      }
                    >
                      <option value="">-- Self / Doctor --</option>
                      <option value="SELF">SELF</option>
                      {doctors.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="lb-g2">
                  <div className="lb-field">
                    <label className="lb-label">
                      <FaCalendarAlt size={10} />
                      Collection Date &amp; Time
                    </label>
                    <input
                      className="lb-inp"
                      type="datetime-local"
                      value={patient.collection_date}
                      onChange={(e) =>
                        setPatient({
                          ...patient,
                          collection_date: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Add Tests */}
            <div className="lb-card">
              <div className="lb-sh">
                <div className="lb-sh-left">
                  <span className="lb-sh-icon">
                    <FaFlask size={12} />
                  </span>
                  <span className="lb-sh-title">Add Tests</span>
                </div>
                {selectedCategory && (
                  <span className="lb-cat-pill">
                    <FaListAlt size={9} />
                    {testsAddedInCategory} / {testsInCategory.length}
                  </span>
                )}
              </div>
              <div className="lb-card-body">
                <div
                  className="lb-srch-wrap"
                  ref={searchRef}
                  style={{ marginBottom: 15 }}
                >
                  <FaSearch size={11} className="lb-srch-icon" />
                  <input
                    className="lb-inp lb-srch-inp"
                    placeholder="Search tests across all categories…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoComplete="off"
                  />
                  {searchTerm && (
                    <button
                      className="lb-srch-clear"
                      onClick={() => setSearchTerm("")}
                    >
                      <FaTimes size={11} />
                    </button>
                  )}
                  {searchResults.length > 0 && (
                    <div className="lb-drop">
                      {searchResults.map((s) => {
                        const added = billItems.find((b) => b.id === s.id);
                        return (
                          <div
                            key={s.id}
                            className={`lb-drop-item${added ? " added" : ""}`}
                            onClick={() => !added && addTest(s)}
                          >
                            <span className="lb-drop-item-left">
                              {added ? (
                                <FaCheckCircle
                                  size={11}
                                  style={{ color: "var(--green)" }}
                                />
                              ) : (
                                <FaPlus
                                  size={10}
                                  style={{ color: "var(--accent)" }}
                                />
                              )}
                              {s.name}
                            </span>
                            <span
                              style={{
                                fontSize: 11,
                                color: "var(--t2)",
                                fontWeight: 700,
                              }}
                            >
                              ₹{s.price}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {!searchTerm && (
                  <>
                    <div className="lb-cat-row">
                      <select
                        className="lb-inp"
                        style={{ flex: 1 }}
                        value={selectedCategory}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                      >
                        <option value="">— Choose Category —</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedCategory && selectedCategoryInterpretation && (
                      <div className="lb-interp">
                        <FaInfoCircle size={12} className="lb-interp-icon" />
                        <div className="lb-interp-text">
                          {selectedCategoryInterpretation}
                        </div>
                      </div>
                    )}
                    {selectedCategory && testsInCategory.length > 0 && (
                      <>
                        <div className="lb-cb-hd">
                          <span className="lb-cb-count-lbl">
                            {testsAddedInCategory} of {testsInCategory.length}{" "}
                            tests selected
                          </span>
                          <button
                            className="lb-sel-all"
                            onClick={selectAllInCategory}
                          >
                            {allInCatSelected ? (
                              <>
                                <FaTimes size={9} /> Deselect all
                              </>
                            ) : (
                              <>
                                <FaCheck size={9} /> Select all
                              </>
                            )}
                          </button>
                        </div>
                        <div className="lb-cb-grid">
                          {testsInCategory.map((test) => {
                            const checked = !!billItems.find(
                              (b) => b.id === test.id,
                            );
                            return (
                              <div
                                key={test.id}
                                className={`lb-cb${checked ? " on" : ""}`}
                                onClick={() => toggleTest(test)}
                              >
                                <div className="lb-cb-box">
                                  {checked && (
                                    <FaCheck
                                      size={8}
                                      style={{ color: "#04100a" }}
                                    />
                                  )}
                                </div>
                                <span className="lb-cb-lbl">{test.name}</span>
                                <span className="lb-cb-price">
                                  ₹{test.price}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                    {selectedCategory && testsInCategory.length === 0 && (
                      <div className="lb-empty">
                        <div className="lb-empty-ico">
                          <FaFlask size={15} />
                        </div>
                        <p>No tests available in this category</p>
                      </div>
                    )}
                    {!selectedCategory && (
                      <div className="lb-empty">
                        <div className="lb-empty-ico">
                          <FaLayerGroup size={15} />
                        </div>
                        <p>Select a category to browse and pick tests</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Selected Tests */}
            {billItems.length > 0 && (
              <div className="lb-card">
                <div className="lb-sh">
                  <div className="lb-sh-left">
                    <span className="lb-sh-icon">
                      <FaClipboardList size={12} />
                    </span>
                    <span className="lb-sh-title">Selected Tests</span>
                    <span className="lb-cat-pill" style={{ marginLeft: 4 }}>
                      <FaListAlt size={9} /> {billItems.length}
                    </span>
                  </div>
                  {isEditMode && (
                    <span className="lb-edit-badge">
                      <FaReceipt size={9} /> Enter results
                    </span>
                  )}
                </div>
                <div className="lb-tbl-wrap">
                  <table className="lb-tbl">
                    <thead>
                      <tr>
                        <th style={{ width: 36 }}>#</th>
                        <th>Test Name</th>
                        <th>Category</th>
                        <th>Method</th>
                        {isEditMode && (
                          <th style={{ color: "var(--amber)" }}>Result</th>
                        )}
                        <th style={{ textAlign: "right" }}>Price</th>
                        <th style={{ textAlign: "center", width: 44 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {billItems.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="lb-tbl-idx">{idx + 1}</td>
                          <td className="lb-tbl-name">{item.name}</td>
                          <td>
                            <span className="lb-tbl-tag">
                              {item.category_name}
                            </span>
                          </td>
                          <td className="lb-tbl-method">
                            {item.method || "—"}
                          </td>
                          {isEditMode && (
                            <td style={{ minWidth: 150 }}>
                              <input
                                className="lb-result-inp"
                                placeholder="e.g. 120 mg/dL"
                                value={item.result || ""}
                                onChange={(e) =>
                                  updateResult(item.id, e.target.value)
                                }
                              />
                            </td>
                          )}
                          <td
                            className="lb-tbl-price"
                            style={{ textAlign: "right" }}
                          >
                            ₹{item.price.toFixed(2)}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              className="lb-rm"
                              onClick={() => removeTest(item.id)}
                            >
                              <FaTrash size={11} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel */}
          <div className="lb-panel">
            <div className="lb-panel-title">Bill Summary</div>
            {patient.name ? (
              <div className="lb-pt-card">
                <div className="lb-pt-name">{patient.name}</div>
                {(patient.age || patient.gender) && (
                  <div className="lb-pt-row">
                    <FaBirthdayCake size={10} />
                    {patient.age && `${patient.age} Yrs`}
                    {patient.gender && ` · ${patient.gender}`}
                  </div>
                )}
                {patient.mobile && (
                  <div className="lb-pt-row">
                    <FaPhone size={10} />
                    {patient.mobile}
                  </div>
                )}
                <div
                  className="lb-pt-row"
                  style={{ fontSize: 11, fontFamily: "monospace" }}
                >
                  <FaIdCard size={10} />
                  {patient.reg_no}
                </div>
                {(savedTransId || editData?.trans_id) && (
                  <>
                    <div className="lb-divider" />
                    <div className="lb-pt-row">
                      <FaTag size={10} style={{ color: "var(--amber)" }} />
                      <span
                        style={{
                          fontFamily: "monospace",
                          color: "var(--amber)",
                          fontWeight: 700,
                          fontSize: 12,
                        }}
                      >
                        {savedTransId || editData?.trans_id}
                      </span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                style={{
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "13px 14px",
                  fontSize: 12,
                  color: "var(--t2)",
                  textAlign: "center",
                }}
              >
                Patient preview appears here
              </div>
            )}
            <div>
              <div className="lb-sum-row">
                <span className="lb-sum-lbl">Tests</span>
                <span className="lb-sum-val">{billItems.length}</span>
              </div>
              <div className="lb-sum-row" style={{ borderBottom: "none" }}>
                <span className="lb-sum-lbl">Subtotal</span>
                <span className="lb-sum-val">₹{subtotal.toFixed(2)}</span>
              </div>
            </div>
            <div className="lb-field">
              <label className="lb-label">
                <FaPercent size={10} />
                Discount (₹)
              </label>
              <input
                className="lb-inp"
                type="number"
                min="0"
                max={subtotal}
                placeholder="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </div>
            {discountAmount > 0 && (
              <div className="lb-disc-chip">
                <span style={{ color: "var(--t2)", fontSize: 13 }}>
                  Discount
                </span>
                <span style={{ color: "var(--red)", fontWeight: 700 }}>
                  − ₹{discountAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="lb-total">
              <div className="lb-total-lbl">Total Amount</div>
              <div className="lb-total-amt">₹{total.toFixed(2)}</div>
            </div>
            <div className="lb-act">
              <button
                className="lb-btn-primary lb-full"
                onClick={handleSave}
                disabled={saving || billItems.length === 0}
              >
                <FaSave size={12} />
                {saving ? "Saving…" : isEditMode ? "Update Bill" : "Save Bill"}
              </button>
              <button
                className="lb-btn-secondary lb-full"
                onClick={handlePrint}
                disabled={billItems.length === 0}
              >
                <FaPrint size={12} /> Print Invoice
              </button>
              <button className="lb-btn-ghost" onClick={resetForm}>
                Clear Form
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
