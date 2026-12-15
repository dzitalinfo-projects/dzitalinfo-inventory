// ✅ REPLACE YOUR EXISTING LabBill.jsx WITH THIS VERSION
// ONLY CHANGED: handlePrint function (lines ~900-920)

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FaFlask,
  FaTrash,
  FaPrint,
  FaSave,
  FaSearch,
  FaTimes,
  FaCheckCircle,
  FaChevronDown,
  FaCheck,
  FaVial,
  FaLayerGroup,
} from "react-icons/fa";
import { API_BASE } from "../config";
import { useTheme } from "../context/ThemeContext";

const API = API_BASE;

function generateBillNo() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `LB-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function getNow() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function getBrowserDateTime() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function Toast({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div
      className="flex items-center gap-2 p-3 rounded-lg text-sm fixed top-4 right-4 z-50"
      style={{
        background: "rgba(34,197,94,0.15)",
        border: "1px solid rgba(34,197,94,0.3)",
        color: "#86efac",
      }}
    >
      <FaCheckCircle size={14} />
      <span>{message}</span>
      <button onClick={onClose} className="ml-auto">
        <FaTimes size={10} />
      </button>
    </div>
  );
}

const getThemePalette = (isLight) => ({
  pageBg: isLight
    ? "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)"
    : "linear-gradient(135deg, #060d1f 0%, #0a1628 50%, #0d1f3c 100%)",
  headerBg: isLight
    ? "linear-gradient(135deg, #e0f2fe 0%, #cffafe 100%)"
    : "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
  headerBorder: isLight ? "1px solid #7dd3fc" : "1px solid #1e3a5f",
  headerShadow: isLight
    ? "0 4px 32px rgba(30,144,255,0.10)"
    : "0 4px 32px rgba(0,80,200,0.10)",
  inputBg: isLight
    ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
    : "bg-[#0a0f1e] border-[#1e3a5f] text-white placeholder-slate-500",
  inputFocus: isLight ? "focus:ring-sky-400" : "focus:ring-blue-500",
  textPrimary: isLight ? "text-slate-900" : "text-white",
  textSecondary: isLight ? "text-slate-700" : "text-slate-300",
  textMuted: isLight ? "text-slate-500" : "text-slate-400",
  labelClass: isLight
    ? "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5"
    : "block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5",
  cardBg: isLight
    ? "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)"
    : "linear-gradient(135deg, #1a2332 0%, #0f1419)",
  cardBorder: isLight ? "1px solid #e2e8f0" : "1px solid #2d3e5f",
  borderDivider: isLight ? "1px solid #e2e8f0" : "1px solid #1e3a5f",
  buttonPrimary: isLight
    ? "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)"
    : "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
  buttonPrimaryShadow: isLight
    ? "0 4px 20px rgba(2,132,199,0.35)"
    : "0 4px 20px rgba(37,99,235,0.35)",
  buttonSecondaryBg: isLight ? "#f1f5f9" : "#0a0f1e",
  buttonSecondaryBorder: isLight ? "1px solid #cbd5e1" : "1px solid #1e3a5f",
  dropdownBg: isLight ? "#ffffff" : "#0f1923",
  dropdownBorder: isLight ? "1px solid #cbd5e1" : "1px solid #1e3148",
  dropdownItemText: isLight ? "#1e293b" : "#cbd5e1",
  dropdownItemActiveBg: isLight ? "rgba(2,132,199,0.10)" : "#1a3358",
  dropdownItemActiveText: isLight ? "#0369a1" : "#e2e8f0",
  dropdownItemActiveBorder: isLight ? "#0284c7" : "#0ea5e9",
  billColor: "#38bdf8",
});

const CATEGORY_ACCENTS = [
  {
    border: "#0ea5e9",
    bg: "rgba(14,165,233,0.08)",
    icon: "#0ea5e9",
    badge: "rgba(14,165,233,0.15)",
    badgeText: "#0ea5e9",
  },
  {
    border: "#10b981",
    bg: "rgba(16,185,129,0.08)",
    icon: "#10b981",
    badge: "rgba(16,185,129,0.15)",
    badgeText: "#10b981",
  },
  {
    border: "#f59e0b",
    bg: "rgba(245,158,11,0.08)",
    icon: "#f59e0b",
    badge: "rgba(245,158,11,0.15)",
    badgeText: "#f59e0b",
  },
  {
    border: "#8b5cf6",
    bg: "rgba(139,92,246,0.08)",
    icon: "#8b5cf6",
    badge: "rgba(139,92,246,0.15)",
    badgeText: "#8b5cf6",
  },
  {
    border: "#ec4899",
    bg: "rgba(236,72,153,0.08)",
    icon: "#ec4899",
    badge: "rgba(236,72,153,0.15)",
    badgeText: "#ec4899",
  },
  {
    border: "#f97316",
    bg: "rgba(249,115,22,0.08)",
    icon: "#f97316",
    badge: "rgba(249,115,22,0.15)",
    badgeText: "#f97316",
  },
  {
    border: "#06b6d4",
    bg: "rgba(6,182,212,0.08)",
    icon: "#06b6d4",
    badge: "rgba(6,182,212,0.15)",
    badgeText: "#06b6d4",
  },
  {
    border: "#84cc16",
    bg: "rgba(132,204,22,0.08)",
    icon: "#84cc16",
    badge: "rgba(132,204,22,0.15)",
    badgeText: "#84cc16",
  },
];

// ── Color validation helper ──
const getResultColorState = (value, male_range, female_range, gender) => {
  if (!value || value === "")
    return { bg: "", border: "", text: "", status: "empty" };

  const numValue = parseFloat(value);
  if (isNaN(numValue))
    return { bg: "", border: "", text: "", status: "invalid" };

  const range = gender === "Male" ? male_range : female_range;
  if (!range || range === "" || range === "—")
    return { bg: "", border: "", text: "", status: "norange" };

  // Parse range like "45" (single value - upper limit) or "10-45" (min-max)
  const rangeTrimmed = range.trim();
  let min = null,
    max = null;

  if (rangeTrimmed.includes("-")) {
    const parts = rangeTrimmed.split("-").map((p) => parseFloat(p.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      [min, max] = parts;
    }
  } else {
    const singleVal = parseFloat(rangeTrimmed);
    if (!isNaN(singleVal)) {
      max = singleVal; // e.g., ">45" or just "45" means upper limit
    }
  }

  if (min === null && max === null)
    return { bg: "", border: "", text: "", status: "invalid_range" };

  // Check if value is within range
  let isNormal = true;
  if (min !== null && numValue < min) isNormal = false;
  if (max !== null && numValue > max) isNormal = false;

  if (isNormal) {
    return {
      bg: "rgba(16, 185, 129, 0.1)",
      border: "#10b981",
      text: "#10b981",
      status: "normal",
    };
  } else {
    return {
      bg: "rgba(239, 68, 68, 0.12)",
      border: "#ef4444",
      text: "#ef4444",
      status: "abnormal",
    };
  }
};

function PrintInvoice({
  patient,
  billItems,
  subtotal,
  discountAmount,
  total,
  billNo,
  editData,
}) {
  const fmt = (d) =>
    (d ? new Date(d) : new Date()).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  const billNoDisplay = billNo || editData?.bill_no || "—";
  return (
    <div style={{ display: "none" }} className="print-invoice">
      <style>{`@media print { body > * { display: none !important; } .print-invoice { display: block !important; font-family:'Outfit',Arial,sans-serif; font-size:12px; color:#111; background:#fff; padding:28px 36px; line-height:1.55; } }`}</style>
      <div style={{ fontFamily: "Arial, sans-serif", fontSize: "12px" }}>
        <div
          style={{
            textAlign: "center",
            marginBottom: "20px",
            borderBottom: "2px solid #333",
            paddingBottom: "10px",
          }}
        >
          <h2 style={{ margin: 0 }}>DIAGNOSTIC LABORATORY</h2>
          <p style={{ margin: "5px 0" }}>Lab Invoice</p>
        </div>
        <table style={{ width: "100%", marginBottom: "20px" }}>
          <tbody>
            <tr>
              <td>
                <strong>Name:</strong> {patient.name || "—"}
              </td>
              <td style={{ textAlign: "right" }}>
                <strong>Bill No:</strong> {billNoDisplay}
              </td>
            </tr>
            <tr>
              <td>
                <strong>Age:</strong> {patient.age || "—"}
              </td>
              <td style={{ textAlign: "right" }}>
                <strong>Date:</strong> {fmt()}
              </td>
            </tr>
            <tr>
              <td>
                <strong>Gender:</strong> {patient.gender || "—"}
              </td>
              <td style={{ textAlign: "right" }}>
                <strong>Referred By:</strong> {patient.referred_by || "—"}
              </td>
            </tr>
          </tbody>
        </table>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginBottom: "20px",
          }}
        >
          <thead>
            <tr style={{ background: "#f0f0f0" }}>
              <th
                style={{
                  padding: "8px",
                  textAlign: "left",
                  border: "1px solid #ddd",
                }}
              >
                #
              </th>
              <th
                style={{
                  padding: "8px",
                  textAlign: "left",
                  border: "1px solid #ddd",
                }}
              >
                Test Name
              </th>
              <th
                style={{
                  padding: "8px",
                  textAlign: "left",
                  border: "1px solid #ddd",
                }}
              >
                Category
              </th>
              <th
                style={{
                  padding: "8px",
                  textAlign: "right",
                  border: "1px solid #ddd",
                }}
              >
                Price (₹)
              </th>
            </tr>
          </thead>
          <tbody>
            {billItems.map((item, idx) => (
              <tr key={item.test_id}>
                <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                  {idx + 1}
                </td>
                <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                  {item.name}
                </td>
                <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                  {item.category_name}
                </td>
                <td
                  style={{
                    padding: "8px",
                    textAlign: "right",
                    border: "1px solid #ddd",
                  }}
                >
                  ₹{item.price.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ textAlign: "right", width: "300px", marginLeft: "auto" }}>
          <table style={{ width: "100%" }}>
            <tbody>
              <tr>
                <td>
                  <strong>Total Tests:</strong>
                </td>
                <td style={{ textAlign: "right" }}>{billItems.length}</td>
              </tr>
              <tr>
                <td>
                  <strong>Subtotal:</strong>
                </td>
                <td style={{ textAlign: "right" }}>₹{subtotal.toFixed(2)}</td>
              </tr>
              {discountAmount > 0 && (
                <tr>
                  <td>
                    <strong>Discount:</strong>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    − ₹{discountAmount.toFixed(2)}
                  </td>
                </tr>
              )}
              <tr style={{ borderTop: "2px solid #333" }}>
                <td>
                  <strong>TOTAL:</strong>
                </td>
                <td style={{ textAlign: "right", fontSize: "14px" }}>
                  <strong>₹{total.toFixed(2)}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function LabBill() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const p = getThemePalette(isLight);

  const navigate = useNavigate();
  const location = useLocation();
  const editData = location.state?.editData;
  const isEditMode = !!editData;

  const [patient, setPatient] = useState({
    bill_no: generateBillNo(),
    name: "",
    age: "",
    gender: "Male",
    mobile: "",
    referred_by: "",
    collection_date: getNow(),
  });

  const [testMasterMap, setTestMasterMap] = useState({});
  const [categories, setCategories] = useState([]);
  const [referByDoctors, setReferByDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [billItems, setBillItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedBillNo, setSavedBillNo] = useState("");
  const [toast, setToast] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [expandedSubCategories, setExpandedSubCategories] = useState({});

  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByDropdown, setShowReferByDropdown] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);

  useEffect(() => {
    fetchCategories();
    fetchReferByDoctors();
    if (isEditMode && editData) {
      loadEditData(editData);
      if (editData.bill_no || editData.reg_no)
        setSavedBillNo(editData.bill_no || editData.reg_no);
    }
  }, []);

  const loadEditData = (data) => {
    setPatient({
      bill_no: data.reg_no || data.bill_no || "",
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
          test_id: item.test_id || item.id,
          sub_category_id: item.sub_category_id,
          name: item.test_name,
          category_name: item.category_name,
          category_id: item.category_id,
          unit: item.units || "",
          male_range: item.refer_value_male || "",
          female_range: item.refer_value_female || "",
          method: item.method || "",
          interpretation: item.interpretation || "",
          price: parseFloat(item.price) || 0,
          result: item.result || "",
        })),
      );
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API}/test_master.php`);
      const allTests = await res.json();

      const masterMap = {};
      allTests.forEach((test) => {
        masterMap[test.id] = {
          unit: test.unit || "",
          male_range: test.male_range || "",
          female_range: test.female_range || "",
          methodology: test.methodology || "",
          interpretation: test.interpretation || "",
        };
      });
      setTestMasterMap(masterMap);

      const categoryMap = {};
      allTests.forEach((test) => {
        const catId = test.category_id;
        const subId = test.sub_category_id;
        if (!categoryMap[catId]) {
          categoryMap[catId] = {
            id: catId,
            category_name: test.category_name,
            sub_categories: {},
          };
        }
        if (!categoryMap[catId].sub_categories[subId]) {
          categoryMap[catId].sub_categories[subId] = {
            id: subId,
            sub_category_name: test.sub_category_name,
            tests: [],
          };
        }
        categoryMap[catId].sub_categories[subId].tests.push({
          id: test.id,
          name: test.test_name,
          price: parseFloat(test.price) || 0,
          method: test.methodology || "",
        });
      });

      const categoriesArray = Object.values(categoryMap);
      setCategories(categoriesArray);
      const expanded = {};
      categoriesArray.forEach((cat) => {
        expanded[cat.id] = false;
      });
      setExpandedCategories(expanded);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReferByDoctors = async () => {
    try {
      const [referByRes, doctorsRes] = await Promise.all([
        fetch(`${API}/referby.php?action=get`),
        fetch(`${API}/CaseDetails.php?table=doctors&all=1`),
      ]);
      const referByData = await referByRes.json();
      const doctorsData = await doctorsRes.json();
      const referByActive = Array.isArray(referByData)
        ? referByData.filter((r) => r.status === 1 || r.status === "1")
        : [];
      const doctors = Array.isArray(doctorsData)
        ? doctorsData
        : doctorsData?.data || [];
      setReferByDoctors([
        ...referByActive.map((ref) => ({
          id: ref.id,
          name: ref.name,
          type: "referby",
        })),
        ...doctors.map((doc) => ({
          id: doc.id,
          name: doc.name,
          type: "doctor",
        })),
      ]);
    } catch (e) {
      console.error(e);
    }
  };

  const getTestsForCategory = (catId) => {
    const category = categories.find((c) => c.id === catId);
    if (!category) return [];
    return Object.values(category.sub_categories).flatMap((sub) => sub.tests);
  };

  const getVisibleCategories = () => {
    if (!searchTerm.trim()) return categories;

    const searchLower = searchTerm.toLowerCase();
    return categories
      .map((cat) => {
        const filteredSubCategories = {};
        Object.entries(cat.sub_categories).forEach(([subId, sub]) => {
          const filteredTests = sub.tests.filter((test) =>
            test.name.toLowerCase().includes(searchLower),
          );
          if (filteredTests.length > 0) {
            filteredSubCategories[subId] = {
              ...sub,
              tests: filteredTests,
            };
          }
        });
        if (Object.keys(filteredSubCategories).length > 0) {
          return {
            ...cat,
            sub_categories: filteredSubCategories,
          };
        }
        return null;
      })
      .filter((cat) => cat !== null);
  };

  const addTest = (test, categoryId, categoryName, subCategoryId) => {
    if (billItems.find((item) => item.test_id === test.id)) return;
    const master = testMasterMap[test.id] || {};
    setBillItems((prev) => [
      ...prev,
      {
        test_id: test.id,
        sub_category_id: parseInt(subCategoryId),
        name: test.name,
        category_name: categoryName,
        category_id: categoryId,
        unit: master.unit || "",
        male_range: master.male_range || "",
        female_range: master.female_range || "",
        method: master.methodology || test.method || "",
        interpretation: master.interpretation || "",
        price: parseFloat(test.price) || 0,
        result: "",
      },
    ]);
  };

  const removeTest = (test_id) =>
    setBillItems((prev) => prev.filter((item) => item.test_id !== test_id));

  const updateResult = (test_id, value) =>
    setBillItems((prev) =>
      prev.map((item) =>
        item.test_id === test_id ? { ...item, result: value } : item,
      ),
    );

  const subtotal = billItems.reduce((sum, item) => sum + item.price, 0);
  const discountAmount = Math.min(parseFloat(discount) || 0, subtotal);
  const total = subtotal - discountAmount;

  const toggleCategory = (catId) =>
    setExpandedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  const toggleSubCategory = (subId) =>
    setExpandedSubCategories((prev) => ({ ...prev, [subId]: !prev[subId] }));

  // ✅ UPDATED: Navigate to invoice page instead of printing directly
  const handlePrint = () => {
    if (billItems.length === 0) {
      alert("Please add at least one test before printing");
      return;
    }

    // Get the bill number to use in URL
    const billNumberForUrl = savedBillNo || patient.bill_no;

    console.log("🖨️ Navigating to invoice with billNo:", billNumberForUrl);

    // Navigate to the invoice page with the bill number in URL
    navigate(`/lab-bill-invoice/${billNumberForUrl}`, {
      state: {
        billNo: billNumberForUrl,
        patient: patient,
        billItems: billItems,
        subtotal: subtotal,
        discountAmount: discountAmount,
        total: total,
        billData: {
          bill_no: patient.bill_no,
          name: patient.name,
          age: patient.age,
          gender: patient.gender,
          mobile: patient.mobile,
          referred_by: patient.referred_by,
          collection_date: patient.collection_date,
        },
      },
    });
  };
  const handleReferByChange = (e) => {
    const value = e.target.value;
    setPatient({ ...patient, referred_by: value });
    if (!value.trim()) {
      setFilteredReferBy([]);
      setShowReferByDropdown(false);
      return;
    }
    const filtered = referByDoctors.filter((item) =>
      item.name.toLowerCase().includes(value.toLowerCase()),
    );
    setFilteredReferBy(filtered);
    setShowReferByDropdown(filtered.length > 0);
    setReferByHighlight(filtered.length > 0 ? 0 : -1);
  };

  const selectReferBy = (item) => {
    setPatient({ ...patient, referred_by: item.name });
    setShowReferByDropdown(false);
    setFilteredReferBy([]);
    setReferByHighlight(-1);
  };

  const handleReferByKeyDown = (e) => {
    if (!showReferByDropdown || !filteredReferBy.length) {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowReferByDropdown(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setReferByHighlight((h) => Math.min(h + 1, filteredReferBy.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setReferByHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" && referByHighlight >= 0) {
      e.preventDefault();
      selectReferBy(filteredReferBy[referByHighlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowReferByDropdown(false);
    }
  };

  const handleSave = async () => {
    if (!patient.name.trim()) return alert("Patient name is required");
    if (billItems.length === 0) return alert("Please add at least one test");
    setSaving(true);
    try {
      const method = isEditMode ? "PUT" : "POST";

      const testsPayload = billItems.map((item) => ({
        test_id: item.test_id,
        id: item.test_id,
        sub_category_id: item.sub_category_id,
        category_id: item.category_id,
        name: item.name,
        category_name: item.category_name,
        unit: item.unit,
        units: item.unit,
        male_range: item.male_range,
        refer_value_male: item.male_range,
        female_range: item.female_range,
        refer_value_female: item.female_range,
        method: item.method,
        methodology: item.method,
        interpretation: item.interpretation,
        price: item.price,
        result: item.result || "",
      }));

      const payload = {
        bill_no: patient.bill_no,
        name: patient.name,
        age: parseInt(patient.age) || 0,
        gender: patient.gender,
        mobile: patient.mobile,
        referred_by: patient.referred_by,
        collection_date: patient.collection_date,
        subtotal: subtotal,
        discount: discountAmount,
        total: total,
        tests: testsPayload,
      };

      if (isEditMode) {
        payload.id = editData.id;
        payload.updated_at = getBrowserDateTime();
      }

      console.log("💾 Payload being sent:", JSON.stringify(payload, null, 2));

      const res = await fetch(
        `${API}/lab_bill.php${isEditMode ? `?id=${editData.id}` : ""}`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      console.log("✅ Server response:", data);

      if (data.success) {
        const displayBillNo = data.bill_no || patient.bill_no;
        if (displayBillNo) setSavedBillNo(displayBillNo);

        if (isEditMode) {
          setToast("Bill updated successfully!");
          setTimeout(() => navigate(`/lab-bill-invoice/${billNo}`), 1500);
        } else {
          setToast(`Bill saved! Bill No: ${displayBillNo}`);
          setPatient({
            bill_no: generateBillNo(),
            name: "",
            age: "",
            gender: "Male",
            mobile: "",
            referred_by: "",
            collection_date: getNow(),
          });
          setBillItems([]);
          setDiscount(0);
        }
      } else {
        console.error("❌ Server error:", data);
        alert("Error: " + (data.error || "Could not save bill"));
      }
    } catch (e) {
      console.error("💥 Network error:", e);
      alert("Server error: " + e.message);
    }
    setSaving(false);
  };

  const inputClass = `w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${p.inputBg} ${p.inputFocus} transition`;

  const visibleCategories = getVisibleCategories();

  return (
    <>
      <PrintInvoice
        patient={patient}
        billItems={billItems}
        subtotal={subtotal}
        discountAmount={discountAmount}
        total={total}
        billNo={savedBillNo}
        editData={editData}
      />

      <div
        className={`min-h-screen ${p.textPrimary} transition-colors duration-300`}
        style={{ background: p.pageBg, fontFamily: "'Inter', sans-serif" }}
      >
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}

        {/* HEADER */}
        <div
          className="mb-8 rounded-xl p-6"
          style={{
            background: p.headerBg,
            border: p.headerBorder,
            boxShadow: p.headerShadow,
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Lab Bill</h1>
              <p className={`text-sm ${p.textSecondary} mt-1`}>
                {isEditMode
                  ? "Edit lab test bill & enter results"
                  : "Create new lab test billing record"}
              </p>
            </div>
            <div className="text-right">
              {patient.bill_no && (
                <div className="mb-2">
                  <p
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      letterSpacing: "0.5px",
                      color: isLight ? "#64748b" : "#94a3b8",
                      textTransform: "uppercase",
                      marginBottom: "4px",
                    }}
                  >
                    Bill No.
                  </p>
                  <p
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      color: isLight ? "#0284c7" : "#38bdf8",
                    }}
                  >
                    {savedBillNo || patient.bill_no}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 pb-12">
          {/* PATIENT INFO */}
          <div
            className="rounded-xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4"
            style={{ background: p.cardBg, border: p.cardBorder }}
          >
            <div>
              <label className={p.labelClass}>Patient Name *</label>
              <input
                type="text"
                className={inputClass}
                placeholder="Full name"
                value={patient.name}
                onChange={(e) =>
                  setPatient({ ...patient, name: e.target.value })
                }
              />
            </div>
            <div>
              <label className={p.labelClass}>Age</label>
              <input
                type="number"
                className={inputClass}
                placeholder="Years"
                value={patient.age}
                onChange={(e) =>
                  setPatient({ ...patient, age: e.target.value })
                }
                min="0"
              />
            </div>
            <div>
              <label className={p.labelClass}>Gender</label>
              <select
                className={inputClass}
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
            <div>
              <label className={p.labelClass}>Mobile</label>
              <input
                type="tel"
                className={inputClass}
                maxLength={10}
                placeholder="10-digit"
                value={patient.mobile}
                onChange={(e) =>
                  setPatient({ ...patient, mobile: e.target.value })
                }
              />
            </div>
            <div>
              <label className={p.labelClass}>Refer By</label>
              <div className="relative">
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Search or select..."
                  value={patient.referred_by}
                  onChange={handleReferByChange}
                  onKeyDown={handleReferByKeyDown}
                  onBlur={() =>
                    setTimeout(() => setShowReferByDropdown(false), 160)
                  }
                  autoComplete="off"
                />
                {showReferByDropdown && filteredReferBy.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      zIndex: 99999,
                      background: p.dropdownBg,
                      border: p.dropdownBorder,
                      borderTop: "none",
                      borderRadius: "0 0 8px 8px",
                      boxShadow: isLight
                        ? "0 8px 28px rgba(0,0,0,0.13)"
                        : "0 8px 28px rgba(0,0,0,0.7)",
                      maxHeight: 280,
                      overflowY: "auto",
                      marginTop: "-1px",
                    }}
                  >
                    {filteredReferBy.map((item, idx) => {
                      const isActive = idx === referByHighlight;
                      return (
                        <div
                          key={item.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectReferBy(item);
                          }}
                          onMouseEnter={() => setReferByHighlight(idx)}
                          style={{
                            padding: "10px 14px",
                            cursor: "pointer",
                            background: isActive
                              ? p.dropdownItemActiveBg
                              : "transparent",
                            borderBottom: isLight
                              ? "1px solid #e8eef5"
                              : "1px solid #0d1720",
                            borderLeft: `4px solid ${isActive ? p.dropdownItemActiveBorder : "transparent"}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <span
                            style={{
                              color: isActive
                                ? p.dropdownItemActiveText
                                : p.dropdownItemText,
                              fontSize: 13,
                              fontWeight: 600,
                            }}
                          >
                            {item.name}
                          </span>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: isLight ? "#0284c7" : "#93c5fd",
                              background: isLight
                                ? "rgba(2,132,199,0.15)"
                                : "#0f2744",
                              padding: "2px 8px",
                              borderRadius: 4,
                            }}
                          >
                            {item.type === "doctor" ? "Dr." : "Refer"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className={p.labelClass}>Collection Date & Time</label>
              <input
                type="datetime-local"
                className={inputClass}
                value={patient.collection_date}
                onChange={(e) =>
                  setPatient({ ...patient, collection_date: e.target.value })
                }
              />
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="mb-6">
            <div className="relative">
              <div className="absolute left-3 top-3 text-slate-400">
                <FaSearch size={14} />
              </div>
              <input
                type="text"
                className={`${inputClass} pl-9`}
                placeholder="Quick search test (e.g., Glucose, CBC, Thyroid)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className="absolute right-3 top-3"
                  onClick={() => setSearchTerm("")}
                >
                  <FaTimes size={14} className={p.textMuted} />
                </button>
              )}
            </div>
          </div>

          {/* CATEGORIES */}
          <div className="space-y-4 mb-8">
            {visibleCategories.map((cat, catIdx) => {
              const accent = CATEGORY_ACCENTS[catIdx % CATEGORY_ACCENTS.length];
              const isExpanded = expandedCategories[cat.id];
              const allTests = Object.values(cat.sub_categories).flatMap(
                (sub) => sub.tests,
              );
              const allSelected =
                allTests.length > 0 &&
                allTests.every((t) =>
                  billItems.find((item) => item.test_id === t.id),
                );
              const selectedCount = allTests.filter((t) =>
                billItems.find((item) => item.test_id === t.id),
              ).length;

              return (
                <div
                  key={cat.id}
                  className="rounded-2xl overflow-hidden transition-all duration-200"
                  style={{
                    background: isLight ? "#ffffff" : "#0d1728",
                    border: isLight ? "1px solid #e2e8f0" : "1px solid #1a2840",
                    boxShadow: isExpanded
                      ? isLight
                        ? `0 4px 24px rgba(0,0,0,0.07), 0 0 0 2px ${accent.border}22`
                        : `0 4px 24px rgba(0,0,0,0.3), 0 0 0 2px ${accent.border}33`
                      : isLight
                        ? "0 1px 4px rgba(0,0,0,0.04)"
                        : "0 1px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  {/* CATEGORY HEADER */}
                  <div
                    className="flex items-center justify-between cursor-pointer px-5 py-4 transition-all duration-200 hover:opacity-90"
                    style={{
                      background: isExpanded
                        ? isLight
                          ? `linear-gradient(135deg, ${accent.border}12 0%, ${accent.border}06 100%)`
                          : `linear-gradient(135deg, ${accent.border}18 0%, ${accent.border}08 100%)`
                        : isLight
                          ? "#fafbfc"
                          : "#0d1728",
                      borderBottom: isExpanded
                        ? isLight
                          ? `1px solid ${accent.border}30`
                          : `1px solid ${accent.border}25`
                        : "1px solid transparent",
                    }}
                    onClick={() => toggleCategory(cat.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex items-center justify-center rounded-md cursor-pointer transition-all duration-150 shrink-0"
                        style={{
                          width: 22,
                          height: 22,
                          border: allSelected
                            ? `2px solid ${accent.border}`
                            : isLight
                              ? "2px solid #cbd5e1"
                              : "2px solid #2d4060",
                          background: allSelected
                            ? accent.border
                            : "transparent",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (allSelected) {
                            setBillItems((prev) =>
                              prev.filter(
                                (item) => item.category_id !== cat.id,
                              ),
                            );
                          } else {
                            Object.entries(cat.sub_categories).forEach(
                              ([subId, sub]) => {
                                sub.tests.forEach((test) =>
                                  addTest(
                                    test,
                                    cat.id,
                                    cat.category_name,
                                    parseInt(subId),
                                  ),
                                );
                              },
                            );
                          }
                        }}
                      >
                        {allSelected && <FaCheck size={10} color="#fff" />}
                      </div>
                      <div
                        className="flex items-center justify-center rounded-lg shrink-0"
                        style={{ width: 36, height: 36, background: accent.bg }}
                      >
                        <FaFlask size={15} style={{ color: accent.icon }} />
                      </div>
                      <div>
                        <p
                          className="font-bold text-sm leading-tight"
                          style={{ color: isLight ? "#1e293b" : "#e2e8f0" }}
                        >
                          {cat.category_name}
                        </p>
                        <p
                          className="text-xs mt-0.5"
                          style={{ color: isLight ? "#94a3b8" : "#475569" }}
                        >
                          {Object.keys(cat.sub_categories).length} panel
                          {Object.keys(cat.sub_categories).length !== 1
                            ? "s"
                            : ""}{" "}
                          · {allTests.length} test
                          {allTests.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {selectedCount > 0 && (
                        <span
                          className="text-xs font-bold px-2.5 py-1 rounded-full"
                          style={{
                            background: accent.badge,
                            color: accent.badgeText,
                          }}
                        >
                          {selectedCount} selected
                        </span>
                      )}
                      <div
                        className="flex items-center justify-center rounded-lg transition-all duration-200"
                        style={{
                          width: 30,
                          height: 30,
                          background: isLight ? "#f1f5f9" : "#111d2e",
                          border: isLight
                            ? "1px solid #e2e8f0"
                            : "1px solid #1e3a5f",
                          color: isLight ? "#64748b" : "#94a3b8",
                          transform: isExpanded
                            ? "rotate(0deg)"
                            : "rotate(-90deg)",
                        }}
                      >
                        <FaChevronDown size={11} />
                      </div>
                    </div>
                  </div>

                  {/* CATEGORY CONTENT */}
                  {isExpanded && (
                    <div className="p-5 space-y-4">
                      {Object.entries(cat.sub_categories).map(
                        ([subId, sub]) => {
                          const subExpanded = expandedSubCategories[sub.id];
                          const tests = sub.tests || [];
                          const subAllSelected =
                            tests.length > 0 &&
                            tests.every((t) =>
                              billItems.find((item) => item.test_id === t.id),
                            );
                          const subSelectedCount = tests.filter((t) =>
                            billItems.find((item) => item.test_id === t.id),
                          ).length;

                          return (
                            <div
                              key={sub.id}
                              className="rounded-xl overflow-hidden"
                              style={{
                                border: isLight
                                  ? "1px solid #e8edf3"
                                  : "1px solid #1a2840",
                                background: isLight ? "#f8fafc" : "#0a1020",
                              }}
                            >
                              {/* SUB-CATEGORY HEADER */}
                              <div
                                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:opacity-80"
                                style={{
                                  background: isLight ? "#f1f5f9" : "#111d30",
                                  borderBottom: subExpanded
                                    ? isLight
                                      ? "1px solid #e2e8f0"
                                      : "1px solid #1a2840"
                                    : "1px solid transparent",
                                }}
                                onClick={() => toggleSubCategory(sub.id)}
                              >
                                <div className="flex items-center gap-2.5">
                                  <div
                                    className="flex items-center justify-center rounded cursor-pointer transition-all duration-150 shrink-0"
                                    style={{
                                      width: 18,
                                      height: 18,
                                      border: subAllSelected
                                        ? `2px solid ${accent.border}`
                                        : isLight
                                          ? "2px solid #cbd5e1"
                                          : "2px solid #2d4060",
                                      background: subAllSelected
                                        ? accent.border
                                        : "transparent",
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (subAllSelected) {
                                        setBillItems((prev) =>
                                          prev.filter(
                                            (item) =>
                                              !tests.find(
                                                (t) => t.id === item.test_id,
                                              ),
                                          ),
                                        );
                                      } else {
                                        tests.forEach((test) =>
                                          addTest(
                                            test,
                                            cat.id,
                                            cat.category_name,
                                            sub.id,
                                          ),
                                        );
                                      }
                                    }}
                                  >
                                    {subAllSelected && (
                                      <FaCheck size={8} color="#fff" />
                                    )}
                                  </div>
                                  <FaLayerGroup
                                    size={11}
                                    style={{ color: accent.icon, opacity: 0.7 }}
                                  />
                                  <span
                                    className="text-sm font-semibold"
                                    style={{
                                      color: isLight ? "#374151" : "#cbd5e1",
                                    }}
                                  >
                                    {sub.sub_category_name}
                                  </span>
                                  <span
                                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                                    style={{
                                      background: isLight
                                        ? "#e2e8f0"
                                        : "#1a2840",
                                      color: isLight ? "#64748b" : "#64748b",
                                    }}
                                  >
                                    {tests.length}
                                  </span>
                                  {subSelectedCount > 0 && (
                                    <span
                                      className="text-xs px-2 py-0.5 rounded-full font-bold"
                                      style={{
                                        background: accent.badge,
                                        color: accent.badgeText,
                                      }}
                                    >
                                      {subSelectedCount} ✓
                                    </span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    color: isLight ? "#94a3b8" : "#475569",
                                    transform: subExpanded
                                      ? "rotate(0deg)"
                                      : "rotate(-90deg)",
                                    transition: "transform 0.2s",
                                  }}
                                >
                                  <FaChevronDown size={10} />
                                </div>
                              </div>

                              {/* TESTS GRID */}
                              {subExpanded && tests.length > 0 && (
                                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {tests.map((test) => {
                                    const isChecked = !!billItems.find(
                                      (item) => item.test_id === test.id,
                                    );
                                    return (
                                      <div
                                        key={test.id}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150"
                                        style={{
                                          background: isChecked
                                            ? isLight
                                              ? `${accent.border}14`
                                              : `${accent.border}1a`
                                            : isLight
                                              ? "#ffffff"
                                              : "#0d1728",
                                          border: isChecked
                                            ? `1.5px solid ${accent.border}55`
                                            : isLight
                                              ? "1.5px solid #e8edf3"
                                              : "1.5px solid #1a2840",
                                        }}
                                        onClick={() => {
                                          if (isChecked) removeTest(test.id);
                                          else
                                            addTest(
                                              test,
                                              cat.id,
                                              cat.category_name,
                                              sub.id,
                                            );
                                        }}
                                      >
                                        <div
                                          className="flex items-center justify-center rounded shrink-0 transition-all duration-150"
                                          style={{
                                            width: 16,
                                            height: 16,
                                            border: isChecked
                                              ? `2px solid ${accent.border}`
                                              : isLight
                                                ? "2px solid #cbd5e1"
                                                : "2px solid #2d4060",
                                            background: isChecked
                                              ? accent.border
                                              : "transparent",
                                          }}
                                        >
                                          {isChecked && (
                                            <FaCheck size={7} color="#fff" />
                                          )}
                                        </div>
                                        <FaVial
                                          size={9}
                                          style={{
                                            color: isChecked
                                              ? accent.icon
                                              : isLight
                                                ? "#94a3b8"
                                                : "#475569",
                                            flexShrink: 0,
                                          }}
                                        />
                                        <span
                                          className="text-xs flex-1 font-medium leading-tight"
                                          style={{
                                            color: isChecked
                                              ? isLight
                                                ? "#1e293b"
                                                : "#e2e8f0"
                                              : isLight
                                                ? "#374151"
                                                : "#94a3b8",
                                          }}
                                        >
                                          {test.name}
                                        </span>
                                        <span
                                          className="text-xs font-bold shrink-0"
                                          style={{
                                            color: isChecked
                                              ? "#10b981"
                                              : isLight
                                                ? "#94a3b8"
                                                : "#475569",
                                          }}
                                        >
                                          ₹{test.price}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        },
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* SELECTED TESTS TABLE WITH RESULT VALIDATION */}
          {billItems.length > 0 && (
            <div
              className="rounded-xl overflow-hidden mb-8"
              style={{ background: p.cardBg, border: p.cardBorder }}
            >
              <div
                className="px-6 py-4 border-b"
                style={{
                  borderColor: p.borderDivider,
                  background: isLight ? "#f1f5f9" : "#0d1218",
                }}
              >
                <h3 className={`text-sm font-bold ${p.textPrimary}`}>
                  Selected Tests ({billItems.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: isLight ? "#f1f5f9" : "#0d1218" }}>
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Test
                      </th>
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Category
                      </th>
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Unit
                      </th>
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Methodology
                      </th>
                      <th
                        className={`px-4 py-3 text-left text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Reference Range
                      </th>
                      {isEditMode && (
                        <th
                          className="px-4 py-3 text-left text-xs font-semibold uppercase"
                          style={{ color: "#f59e0b" }}
                        >
                          Result
                        </th>
                      )}
                      <th
                        className={`px-4 py-3 text-right text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Price
                      </th>
                      <th
                        className={`px-4 py-3 text-center text-xs font-semibold ${p.textMuted} uppercase`}
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {billItems.map((item) => {
                      const colorState = isEditMode
                        ? getResultColorState(
                            item.result,
                            item.male_range,
                            item.female_range,
                            patient.gender,
                          )
                        : null;

                      return (
                        <tr
                          key={item.test_id}
                          style={{ borderBottom: p.borderDivider }}
                        >
                          <td
                            className={`px-4 py-3 font-medium ${p.textPrimary}`}
                          >
                            {item.name}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-block px-2 py-1 rounded text-xs font-medium"
                              style={{
                                background: isLight
                                  ? "rgba(2,132,199,0.15)"
                                  : "rgba(2,132,199,0.2)",
                                color: isLight ? "#0284c7" : "#93c5fd",
                              }}
                            >
                              {item.category_name}
                            </span>
                          </td>
                          <td className={`px-4 py-3 text-xs ${p.textMuted}`}>
                            {item.unit || "—"}
                          </td>
                          <td className={`px-4 py-3 text-xs ${p.textMuted}`}>
                            {item.method || "—"}
                          </td>
                          <td className={`px-4 py-3 text-xs ${p.textMuted}`}>
                            {patient.gender === "Male"
                              ? item.male_range
                              : item.female_range || item.male_range || "—"}
                          </td>
                          {isEditMode && (
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                className="w-full px-3 py-2 rounded text-sm border transition-all"
                                style={{
                                  borderColor: colorState?.border || "#e5e7eb",
                                  backgroundColor:
                                    colorState?.bg ||
                                    (isLight ? "#ffffff" : "#0a0f1e"),
                                  color:
                                    colorState?.text ||
                                    (isLight ? "#1e293b" : "#e2e8f0"),
                                }}
                                placeholder="Enter result…"
                                value={item.result || ""}
                                onChange={(e) =>
                                  updateResult(item.test_id, e.target.value)
                                }
                              />
                            </td>
                          )}
                          <td
                            className="px-4 py-3 text-right font-semibold"
                            style={{ color: "#10b981" }}
                          >
                            ₹{item.price.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => removeTest(item.test_id)}
                              className="p-2 rounded transition"
                              style={{
                                color: "#ef4444",
                                background: "rgba(239,68,68,0.1)",
                              }}
                            >
                              <FaTrash size={12} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SIMPLIFIED TOTALS & HORIZONTAL BUTTONS */}
          {billItems.length > 0 && (
            <div className="mb-8 space-y-4">
              {/* Summary Line */}
              <div
                className="rounded-lg p-4 flex items-center justify-between flex-wrap gap-4"
                style={{ background: p.cardBg, border: p.cardBorder }}
              >
                <div className="flex items-center gap-8">
                  <div>
                    <span
                      className={`text-xs font-semibold uppercase ${p.textMuted} block mb-1`}
                    >
                      Tests
                    </span>
                    <span className={`text-xl font-bold ${p.textPrimary}`}>
                      {billItems.length}
                    </span>
                  </div>
                  <div>
                    <span
                      className={`text-xs font-semibold uppercase ${p.textMuted} block mb-1`}
                    >
                      Subtotal
                    </span>
                    <span className={`text-xl font-bold ${p.textPrimary}`}>
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span
                      className={`text-xs font-semibold uppercase ${p.textMuted} block mb-1`}
                    >
                      Discount
                    </span>
                    <input
                      type="number"
                      className={`${inputClass} w-32`}
                      min="0"
                      max={subtotal}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      placeholder="₹0"
                      style={{ fontSize: "14px", padding: "8px 12px" }}
                    />
                  </div>
                  <div style={{ paddingTop: "24px" }}>
                    <span
                      className="text-2xl font-bold"
                      style={{ color: "#10b981" }}
                    >
                      ₹{total.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Horizontal Action Buttons */}
                <div className="flex items-center gap-3 flex-wrap">
                  {isEditMode ? (
                    <>
                      <button
                        onClick={handleSave}
                        disabled={saving || billItems.length === 0}
                        className="px-6 py-2.5 rounded-lg font-semibold text-sm transition text-white disabled:opacity-50 whitespace-nowrap"
                        style={{
                          background: p.buttonPrimary,
                          boxShadow: p.buttonPrimaryShadow,
                        }}
                      >
                        <FaSave size={12} className="inline mr-2" />
                        {saving ? "Saving..." : "Update"}
                      </button>
                      <button
                        onClick={() => navigate("/lab-bill-report")}
                        className="px-6 py-2.5 rounded-lg font-semibold text-sm transition whitespace-nowrap"
                        style={{
                          background: p.buttonSecondaryBg,
                          border: p.buttonSecondaryBorder,
                          color: isLight ? "#1e293b" : "#e2e8f0",
                        }}
                      >
                        <FaTimes size={12} className="inline mr-2" />
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={handleSave}
                        disabled={saving || billItems.length === 0}
                        className="px-6 py-2.5 rounded-lg font-semibold text-sm transition text-white disabled:opacity-50 whitespace-nowrap"
                        style={{
                          background: p.buttonPrimary,
                          boxShadow: p.buttonPrimaryShadow,
                        }}
                      >
                        <FaSave size={12} className="inline mr-2" />
                        {saving ? "Saving..." : "Save Bill"}
                      </button>
                      <button
                        onClick={handlePrint}
                        disabled={billItems.length === 0}
                        className="px-6 py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-50 whitespace-nowrap"
                        style={{
                          background: p.buttonSecondaryBg,
                          border: p.buttonSecondaryBorder,
                          color: isLight ? "#1e293b" : "#e2e8f0",
                        }}
                      >
                        <FaPrint size={12} className="inline mr-2" />
                        Print
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
