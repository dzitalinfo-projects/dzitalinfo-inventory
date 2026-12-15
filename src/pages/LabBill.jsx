import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FaTrash,
  FaPrint,
  FaSave,
  FaSearch,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle,
  FaFilter,
  FaFlask,
  FaUser,
  FaPhone,
  FaCalendarAlt,
  FaUserMd,
  FaVenusMars,
  FaBirthdayCake,
  FaReceipt,
  FaChevronRight,
  FaChevronLeft,
  FaCheck,
  FaPercent,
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

function genUid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  const config = {
    success: {
      bg: "rgba(34,197,94,0.15)",
      border: "rgba(34,197,94,0.35)",
      color: "#86efac",
      Icon: FaCheckCircle,
    },
    error: {
      bg: "rgba(239,68,68,0.15)",
      border: "rgba(239,68,68,0.35)",
      color: "#fca5a5",
      Icon: FaExclamationTriangle,
    },
    warning: {
      bg: "rgba(245,158,11,0.15)",
      border: "rgba(245,158,11,0.35)",
      color: "#fcd34d",
      Icon: FaExclamationTriangle,
    },
  }[type];

  return (
    <div
      style={{
        position: "fixed",
        top: "20px",
        right: "20px",
        zIndex: 99999,
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        padding: "14px 18px",
        borderRadius: "12px",
        background: config.bg,
        border: `1px solid ${config.border}`,
        color: config.color,
        boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        backdropFilter: "blur(8px)",
        minWidth: "260px",
        maxWidth: "380px",
        animation: "slideIn 0.25s ease",
      }}
    >
      <style>{`@keyframes slideIn { from{opacity:0;transform:translateX(40px)} to{opacity:1;transform:translateX(0)} }`}</style>
      <config.Icon size={16} style={{ marginTop: "2px", flexShrink: 0 }} />
      <span
        style={{ fontSize: "13px", fontWeight: 600, lineHeight: 1.5, flex: 1 }}
      >
        {message}
      </span>
      <button
        onClick={onClose}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: config.color,
          padding: 0,
          marginTop: "2px",
        }}
      >
        <FaTimes size={11} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AGE CATEGORY LOGIC
// ─────────────────────────────────────────────────────────────────────────────
function getAgeCategory(age, ageLimits) {
  const ageNum = parseFloat(age);
  if (isNaN(ageNum) || age === "" || age === null || age === undefined)
    return null;

  const babyMax = parseFloat(ageLimits?.age_baby_min ?? 0.12);
  const childrenMax = parseFloat(ageLimits?.age_children_min ?? 12.0);

  if (ageNum <= babyMax) return "baby";
  if (ageNum <= childrenMax) return "children";
  return "adult";
}

function isChildAge(age, ageLimits) {
  const cat = getAgeCategory(age, ageLimits);
  return cat === "baby" || cat === "children";
}

function getAgeCategoryLabel(age, ageLimits) {
  const cat = getAgeCategory(age, ageLimits);
  if (!cat || age === "" || age === null) return null;
  const babyMax = parseFloat(ageLimits?.age_baby_min ?? 0.12);
  const childrenMax = parseFloat(ageLimits?.age_children_min ?? 12.0);
  if (cat === "baby") return `🍼 Baby (0 – ${babyMax} yrs)`;
  if (cat === "children")
    return `🧒 Children (${babyMax} – ${childrenMax} yrs)`;
  return null;
}

// ─── Result color logic ───────────────────────────────────────────────────────
const getResultColorState = (
  value,
  male_range,
  female_range,
  child_male_range,
  child_female_range,
  gender,
  age,
  ageLimits,
) => {
  if (!value || value === "")
    return { bg: "", border: "", text: "", status: "empty" };
  const numValue = parseFloat(value);
  if (isNaN(numValue))
    return { bg: "", border: "", text: "", status: "invalid" };

  const isChild = isChildAge(age, ageLimits);
  let range;
  if (isChild) {
    range = gender === "Male" ? child_male_range : child_female_range;
    if (!range || range === "" || range === "—") {
      range = gender === "Male" ? male_range : female_range;
    }
  } else {
    range = gender === "Male" ? male_range : female_range;
  }

  if (!range || range === "" || range === "—")
    return { bg: "", border: "", text: "", status: "norange" };

  const rangeTrimmed = range.trim();
  let min = null,
    max = null;
  if (rangeTrimmed.includes("-")) {
    const parts = rangeTrimmed.split("-").map((p) => parseFloat(p.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]))
      [min, max] = parts;
  } else {
    const singleVal = parseFloat(rangeTrimmed);
    if (!isNaN(singleVal)) max = singleVal;
  }
  if (min === null && max === null)
    return { bg: "", border: "", text: "", status: "invalid_range" };

  let isNormal = true;
  if (min !== null && numValue < min) isNormal = false;
  if (max !== null && numValue > max) isNormal = false;

  return isNormal
    ? {
        bg: "rgba(16,185,129,0.1)",
        border: "#10b981",
        text: "#10b981",
        status: "normal",
      }
    : {
        bg: "rgba(239,68,68,0.12)",
        border: "#ef4444",
        text: "#ef4444",
        status: "abnormal",
      };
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
              <tr key={item._uid}>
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

const CATEGORY_PALETTE = [
  { bg: "rgba(14,165,233,0.13)", text: "#0ea5e9", dot: "#0ea5e9" },
  { bg: "rgba(16,185,129,0.13)", text: "#10b981", dot: "#10b981" },
  { bg: "rgba(245,158,11,0.13)", text: "#f59e0b", dot: "#f59e0b" },
  { bg: "rgba(139,92,246,0.13)", text: "#8b5cf6", dot: "#8b5cf6" },
  { bg: "rgba(236,72,153,0.13)", text: "#ec4899", dot: "#ec4899" },
  { bg: "rgba(249,115,22,0.13)", text: "#f97316", dot: "#f97316" },
  { bg: "rgba(20,184,166,0.13)", text: "#14b8a6", dot: "#14b8a6" },
];

const SUBCAT_PALETTE = [
  { bg: "rgba(14,165,233,0.08)", text: "#0284c7", dot: "#0284c7" },
  { bg: "rgba(16,185,129,0.08)", text: "#059669", dot: "#059669" },
  { bg: "rgba(245,158,11,0.08)", text: "#d97706", dot: "#d97706" },
  { bg: "rgba(139,92,246,0.08)", text: "#7c3aed", dot: "#7c3aed" },
  { bg: "rgba(236,72,153,0.08)", text: "#db2777", dot: "#db2777" },
  { bg: "rgba(249,115,22,0.08)", text: "#ea580c", dot: "#ea580c" },
  { bg: "rgba(20,184,166,0.08)", text: "#0d9488", dot: "#0d9488" },
];

export default function LabBill() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const navigate = useNavigate();
  const location = useLocation();
  const editData = location.state?.editData;
  const editMode = location.state?.editMode;
  const isEditMode = !!editData;
  const isResultMode = isEditMode && editMode === "result";
  const isBillMode = isEditMode && editMode === "bill";

  const subCatCarouselRef = useRef(null);

  const [ageLimits, setAgeLimits] = useState({
    age_baby_min: 0.12,
    age_children_min: 12.0,
    age_adult_min: 99.99,
  });

  const scrollCarousel = (ref, dir) => {
    if (ref.current)
      ref.current.scrollBy({ left: dir * 400, behavior: "smooth" });
  };

  const V = {
    bg: isLight ? "#f0f4f8" : "#060d1a",
    panel: isLight ? "#ffffff" : "#0b1323",
    panelBorder: isLight ? "#e2e8f0" : "#162035",
    panelAlt: isLight ? "#f8fafc" : "#0d1828",
    accent: isLight ? "#0284c7" : "#3b9eff",
    accentDim: isLight ? "rgba(2,132,199,0.1)" : "rgba(59,158,255,0.1)",
    accentBorder: isLight ? "rgba(2,132,199,0.35)" : "rgba(59,158,255,0.3)",
    green: isLight ? "#059669" : "#10b981",
    greenDim: isLight ? "rgba(5,150,105,0.1)" : "rgba(16,185,129,0.12)",
    red: "#ef4444",
    redDim: "rgba(239,68,68,0.1)",
    amber: isLight ? "#d97706" : "#f59e0b",
    pink: "#ec4899",
    pinkDim: "rgba(236,72,153,0.1)",
    pinkBorder: "rgba(236,72,153,0.35)",
    t0: isLight ? "#0f172a" : "#f0f6ff",
    t1: isLight ? "#475569" : "#8aa3c8",
    t2: isLight ? "#94a3b8" : "#3d5475",
    inputBg: isLight ? "#f8fafc" : "#070e1c",
    inputBorder: isLight ? "#cbd5e1" : "#162035",
    hdr: isLight
      ? "linear-gradient(135deg,#e0f2fe,#f0f9ff)"
      : "linear-gradient(135deg,#0a1628,#0e2040)",
    hdrBorder: isLight ? "#bae6fd" : "#1a3558",
    rowEven: isLight ? "#ffffff" : "#0b1323",
    rowOdd: isLight ? "#f8fafc" : "#0d1828",
    subCatBg: isLight ? "#f1f5f9" : "#0a1220",
    subCatBorder: isLight ? "#e2e8f0" : "#1a2d45",
    childRangeBg: isLight ? "rgba(139,92,246,0.05)" : "rgba(139,92,246,0.08)",
    childRangeBorder: isLight ? "rgba(139,92,246,0.3)" : "rgba(139,92,246,0.4)",
    childRangeText: isLight ? "#7c3aed" : "#a78bfa",
    babyRangeBg: isLight ? "rgba(236,72,153,0.05)" : "rgba(236,72,153,0.08)",
    babyRangeBorder: isLight ? "rgba(236,72,153,0.3)" : "rgba(236,72,153,0.4)",
    babyRangeText: isLight ? "#db2777" : "#f472b6",
    disabledBg: isLight ? "#f1f5f9" : "#0a1220",
    disabledBorder: isLight ? "#e2e8f0" : "#1a2d45",
    disabledText: isLight ? "#94a3b8" : "#3d5475",
  };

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
  const [allTests, setAllTests] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryColorMap, setCategoryColorMap] = useState({});
  const [subCategoryMap, setSubCategoryMap] = useState({});
  const [subCatColorMap, setSubCatColorMap] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSubCategory, setSelectedSubCategory] = useState("All");
  const [referByDoctors, setReferByDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [billItems, setBillItems] = useState([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedBillNo, setSavedBillNo] = useState("");
  const [toast, setToast] = useState(null);
  const showToast = (message, type = "success") => setToast({ message, type });
  const hideToast = () => setToast(null);

  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByDropdown, setShowReferByDropdown] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const subtotal = billItems.reduce((sum, item) => sum + item.price, 0);
  const clampedPct = Math.min(Math.max(parseFloat(discountPct) || 0, 0), 100);
  const discountAmount = parseFloat(((clampedPct / 100) * subtotal).toFixed(2));
  const total = subtotal - discountAmount;

  const ageCategory = getAgeCategory(patient.age, ageLimits);
  const patientIsChild = ageCategory === "baby" || ageCategory === "children";
  const patientIsBaby = ageCategory === "baby";

  const rangeBg = patientIsBaby ? V.babyRangeBg : V.childRangeBg;
  const rangeBorder = patientIsBaby ? V.babyRangeBorder : V.childRangeBorder;
  const rangeText = patientIsBaby ? V.babyRangeText : V.childRangeText;

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setSelectedSubCategory("All");
  };

  useEffect(() => {
    fetchCompanyAgeLimits();
    fetchCategories();
    fetchReferByDoctors();
    if (isEditMode && editData) {
      loadEditData(editData);
      if (editData.bill_no || editData.reg_no)
        setSavedBillNo(editData.bill_no || editData.reg_no);
    }
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const fetchCompanyAgeLimits = async () => {
    try {
      const res = await fetch(`${API}/company.php`);
      const data = await res.json();
      const row = data?.data?.[0] ?? null;
      if (row) {
        setAgeLimits({
          age_baby_min: parseFloat(row.age_baby_min ?? 0.12),
          age_children_min: parseFloat(row.age_children_min ?? 12.0),
          age_adult_min: parseFloat(row.age_adult_min ?? 99.99),
        });
      }
    } catch (e) {
      console.warn("Could not fetch company age limits, using defaults:", e);
    }
  };

  const loadEditData = (data) => {
    let collectionDate = getNow();

    const rawDate = data.collection_date || "";
    const isValidDate =
      rawDate &&
      rawDate.trim() !== "" &&
      rawDate !== "0000-00-00 00:00:00" &&
      rawDate !== "0000-00-00" &&
      !rawDate.startsWith("0000");

    if (isValidDate) {
      const parts = rawDate.trim().split(" ");
      if (parts.length >= 2 && parts[0] && parts[1]) {
        const datePart = parts[0];
        const timePart = parts[1].slice(0, 5);
        collectionDate = `${datePart}T${timePart}`;
      } else if (parts.length === 1 && parts[0].includes("T")) {
        // Already in ISO format
        collectionDate = parts[0].slice(0, 16);
      }
    }

    setPatient({
      bill_no: data.reg_no || data.bill_no || "",
      name: data.patient_name || "",
      age:
        data.age !== undefined && data.age !== null && data.age !== ""
          ? (() => {
              const n = parseFloat(data.age);
              if (isNaN(n)) return "";
              const rounded = Math.round(n * 100) / 100; // fix float noise
              return String(rounded);
            })()
          : "",
      gender: data.gender || "Male",
      mobile: data.mobile || "",
      referred_by: data.referred_by || "",
      collection_date: collectionDate,
    });

    const rawDiscount = parseFloat(data.discount) || 0;
    const rawSubtotal = parseFloat(data.subtotal) || 0;
    if (rawSubtotal > 0 && rawDiscount > 0) {
      setDiscountPct(
        parseFloat(((rawDiscount / rawSubtotal) * 100).toFixed(2)),
      );
    } else {
      setDiscountPct(0);
    }

    if (data.items && Array.isArray(data.items)) {
      setBillItems(
        data.items.map((item) => ({
          _uid: genUid(),
          test_id: item.test_id || item.id,
          sub_category_id: item.sub_category_id,
          sub_category_name: item.sub_category_name || item.sub_category || "",
          name: item.test_name,
          category_name: item.category_name,
          category_id: item.category_id,
          unit: item.units || "",
          male_range: item.refer_value_male || item.male_range || "",
          female_range: item.refer_value_female || item.female_range || "",
          child_male_range: item.child_male_range || "",
          child_female_range: item.child_female_range || "",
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
      const data = await res.json();
      const tests = Array.isArray(data) ? data : [];
      setAllTests(tests);

      const masterMap = {};
      tests.forEach((test) => {
        masterMap[test.id] = {
          unit: test.unit || "",
          male_range: test.male_range || "",
          female_range: test.female_range || "",
          child_male_range: test.child_male_range || "",
          child_female_range: test.child_female_range || "",
          methodology: test.methodology || "",
          interpretation: test.interpretation || "",
        };
      });
      setTestMasterMap(masterMap);

      const uniqueCategories = [...new Set(tests.map((t) => t.category_name))]
        .filter(Boolean)
        .sort();
      setCategories(uniqueCategories);

      const colorMap = {};
      uniqueCategories.forEach((cat, i) => {
        colorMap[cat] = CATEGORY_PALETTE[i % CATEGORY_PALETTE.length];
      });
      setCategoryColorMap(colorMap);

      const subMap = {};
      const subColorMap = {};
      tests.forEach((test) => {
        const cat = test.category_name;
        const subName = test.sub_category_name || "";
        const subId = test.sub_category_id || "";
        if (!cat || !subName) return;
        if (!subMap[cat]) subMap[cat] = [];
        const already = subMap[cat].find((s) => s.name === subName);
        if (!already) subMap[cat].push({ name: subName, id: subId });
      });
      Object.keys(subMap).forEach((cat) => {
        subMap[cat].sort((a, b) => a.name.localeCompare(b.name));
        subMap[cat].forEach((sub, i) => {
          subColorMap[`${cat}__${sub.name}`] =
            SUBCAT_PALETTE[i % SUBCAT_PALETTE.length];
        });
      });

      setSubCategoryMap(subMap);
      setSubCatColorMap(subColorMap);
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

  // ── FIX 1: getFilteredTests — now also searches short_name ────────────────
  const getFilteredTests = () => {
    let filtered = allTests;
    if (selectedCategory !== "All")
      filtered = filtered.filter((t) => t.category_name === selectedCategory);
    if (selectedSubCategory !== "All")
      filtered = filtered.filter(
        (t) => (t.sub_category_name || "") === selectedSubCategory,
      );
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.test_name.toLowerCase().includes(s) ||
          // ✅ NEW: search by short_name too
          (t.short_name || "").toLowerCase().includes(s) ||
          (t.sub_category_name || "").toLowerCase().includes(s),
      );
    }
    return filtered;
  };

  // ── FIX 2: visibleSubCategories — filtered by search term ─────────────────
  // When a search term is active, only show subcategories that have at least
  // one matching test (matched by test_name, short_name, or sub_category_name)
  const visibleSubCategories = (() => {
    // Get all subcategories for the selected category (same logic as before)
    const allSubcats =
      selectedCategory === "All"
        ? Object.values(subCategoryMap)
            .flat()
            .filter(
              (sub, idx, arr) =>
                arr.findIndex((s) => s.name === sub.name) === idx,
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        : subCategoryMap[selectedCategory] || [];

    // If no search term, show all subcategories (original behaviour)
    if (!searchTerm.trim()) return allSubcats;

    // ✅ NEW: filter subcategories to only those with matching tests
    const s = searchTerm.toLowerCase();
    return allSubcats.filter((sub) =>
      allTests.some((t) => {
        // Must belong to this subcat
        if ((t.sub_category_name || "") !== sub.name) return false;
        // Must also respect the selected category filter
        if (selectedCategory !== "All" && t.category_name !== selectedCategory)
          return false;
        // Must match the search term
        return (
          t.test_name.toLowerCase().includes(s) ||
          (t.short_name || "").toLowerCase().includes(s) ||
          (t.sub_category_name || "").toLowerCase().includes(s)
        );
      }),
    );
  })();

  const addTest = (test) => {
    const alreadyAdded = billItems.some(
      (item) => Number(item.test_id) === Number(test.id),
    );
    if (alreadyAdded) return;
    const master = testMasterMap[test.id] || {};
    setBillItems((prev) => [
      ...prev,
      {
        _uid: genUid(),
        test_id: test.id,
        sub_category_id: parseInt(test.sub_category_id),
        sub_category_name: test.sub_category_name || "",
        name: test.test_name,
        category_name: test.category_name,
        category_id: test.category_id,
        unit: master.unit || "",
        male_range: master.male_range || "",
        female_range: master.female_range || "",
        child_male_range: master.child_male_range || "",
        child_female_range: master.child_female_range || "",
        method: master.methodology || test.methodology || "",
        interpretation: master.interpretation || "",
        price: parseFloat(test.price) || 0,
        result: "",
      },
    ]);
  };

  const removeTest = (uid) =>
    setBillItems((prev) => prev.filter((item) => item._uid !== uid));
  const updateResult = (uid, value) =>
    setBillItems((prev) =>
      prev.map((item) =>
        item._uid === uid ? { ...item, result: value } : item,
      ),
    );
  const updateRangeField = (uid, field, value) =>
    setBillItems((prev) =>
      prev.map((item) =>
        item._uid === uid ? { ...item, [field]: value } : item,
      ),
    );

  const handlePrint = () => {
    if (billItems.length === 0) {
      showToast("Please add at least one test before printing", "warning");
      return;
    }
    const billNumberForUrl = savedBillNo || patient.bill_no;
    navigate(`/lab-bill-invoice/${billNumberForUrl}`, {
      state: {
        billNo: billNumberForUrl,
        patient,
        billItems,
        subtotal,
        discountAmount,
        total,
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
    if (!patient.name.trim()) {
      showToast("Patient name is required", "warning");
      return;
    }
    if (billItems.length === 0) {
      showToast("Please add at least one test", "warning");
      return;
    }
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
        child_male_range: item.child_male_range || "",
        child_female_range: item.child_female_range || "",
        method: item.method,
        methodology: item.method,
        interpretation: item.interpretation,
        price: item.price,
        result: item.result || "",
      }));
      const payload = {
        bill_no: patient.bill_no,
        name: patient.name,
        age: parseFloat(patient.age) || 0,
        gender: patient.gender,
        mobile: patient.mobile,
        referred_by: patient.referred_by,
        collection_date: (() => {
          const cd = patient.collection_date || "";
          return cd && !cd.startsWith("0000") && cd.length >= 10
            ? cd
            : getNow();
        })(),
        subtotal,
        discount: discountAmount,
        total,
        tests: testsPayload,
      };
      if (isEditMode) {
        payload.id = editData.id;
        if (isResultMode) payload.updated_at = getBrowserDateTime();
      }

      const res = await fetch(
        `${API}/lab_bill.php${isEditMode ? `?id=${editData.id}` : ""}`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();

      if (data.success) {
        const displayBillNo = data.bill_no || patient.bill_no;
        if (displayBillNo) setSavedBillNo(displayBillNo);
        if (isResultMode) {
          showToast("Results updated successfully!", "success");
          setTimeout(() => navigate("/lab-bill-report"), 1500);
        } else if (isBillMode) {
          showToast("Bill updated successfully!", "success");
          setTimeout(() => {
            navigate(`/lab-bill-invoice/${displayBillNo}`, {
              state: {
                billNo: displayBillNo,
                patient,
                billItems,
                subtotal,
                discountAmount,
                total,
                isFromUpdate: true,
              },
            });
          }, 800);
        } else {
          showToast(`Bill saved! Bill No: ${displayBillNo}`, "success");
          setTimeout(() => {
            navigate(`/lab-bill-invoice/${displayBillNo}`, {
              state: {
                billNo: displayBillNo,
                patient,
                billItems,
                subtotal,
                discountAmount,
                total,
              },
            });
          }, 800);
        }
      } else {
        showToast("Error: " + (data.error || "Could not save bill"), "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Server error: " + e.message, "error");
    }
    setSaving(false);
  };

  const filteredTests = getFilteredTests();

  const headerTitle = isResultMode
    ? "Edit Result Report"
    : isBillMode
      ? "Edit Lab Bill"
      : isEditMode
        ? "Edit Lab Bill"
        : "New Lab Bill";
  const headerSub = isResultMode
    ? "Update test results for patient"
    : isBillMode
      ? "Update billing tests & patient info"
      : isEditMode
        ? "Update test results & patient info"
        : "Create billing record for lab tests";

  const CarouselRow = ({
    carouselRef,
    onScrollLeft,
    onScrollRight,
    children,
    style,
  }) => (
    <div
      style={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        overflow: "hidden",
        flexShrink: 0,
        background: V.panel,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          width: "100%",
          height: 48,
          overflow: "hidden",
        }}
      >
        <button
          type="button"
          onClick={onScrollLeft}
          style={{
            width: 36,
            minWidth: 36,
            height: "100%",
            border: "none",
            borderRight: `1px solid ${V.panelBorder}`,
            background: V.panel,
            color: V.t2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaChevronLeft size={11} />
        </button>
        <div
          ref={carouselRef}
          style={{
            flex: 1,
            minWidth: 0,
            overflowX: "auto",
            overflowY: "hidden",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "0 10px",
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
          }}
          className="carousel-strip"
        >
          {children}
        </div>
        <button
          type="button"
          onClick={onScrollRight}
          style={{
            width: 36,
            minWidth: 36,
            height: "100%",
            border: "none",
            borderLeft: `1px solid ${V.panelBorder}`,
            background: V.panel,
            color: V.t2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaChevronRight size={11} />
        </button>
      </div>
    </div>
  );

  const ageBadge = () => {
    if (patient.age === "" || patient.age === null) return null;
    if (ageCategory === "baby") {
      return (
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: V.babyRangeText,
            background: V.babyRangeBg,
            border: `1px solid ${V.babyRangeBorder}`,
            borderRadius: 6,
            padding: "2px 8px",
            marginLeft: 8,
          }}
        >
          🍼 Baby — using child ranges (age ≤ {ageLimits.age_baby_min}y)
        </span>
      );
    }
    if (ageCategory === "children") {
      return (
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: V.childRangeText,
            background: V.childRangeBg,
            border: `1px solid ${V.childRangeBorder}`,
            borderRadius: 6,
            padding: "2px 8px",
            marginLeft: 8,
          }}
        >
          🧒 Children — using child ranges ({ageLimits.age_baby_min}y –{" "}
          {ageLimits.age_children_min}y)
        </span>
      );
    }
    return null;
  };

  const rangeColHeader = () => {
    const gLabel = patient.gender === "Female" ? "F" : "M";
    if (ageCategory === "baby") return `🍼 Baby Range (${gLabel})`;
    if (ageCategory === "children") return `🧒 Child Range (${gLabel})`;
    return `Ref. Range (${gLabel})`;
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Outfit:wght@300;400;500;600;700&display=swap');
        .lb-root { font-family:'Outfit',sans-serif; background:${V.bg}; color:${V.t0}; min-height:100vh; }
        .lb-root * { box-sizing:border-box; }
        .lb-inp { background:${V.inputBg}; border:1px solid ${V.inputBorder}; border-radius:8px; padding:9px 12px; color:${V.t0}; font-family:'Outfit',sans-serif; font-size:13px; outline:none; transition:border-color .15s, box-shadow .15s; width:100%; }
        .lb-inp:focus:not(:disabled) { border-color:${V.accent}; box-shadow:0 0 0 3px ${V.accentDim}; }
        .lb-inp::placeholder { color:${V.t2}; }
        .lb-inp:disabled { opacity:0.55; cursor:not-allowed; background:${V.disabledBg}; border-color:${V.disabledBorder}; }
        .lb-select { background:${V.inputBg}; border:1px solid ${V.inputBorder}; border-radius:8px; padding:9px 12px; color:${V.t0}; font-family:'Outfit',sans-serif; font-size:13px; outline:none; width:100%; cursor:pointer; }
        .lb-select:disabled { opacity:0.55; cursor:not-allowed; background:${V.disabledBg}; border-color:${V.disabledBorder}; }
        .lb-label { font-size:11px; font-weight:600; color:${V.t2}; text-transform:uppercase; letter-spacing:.06em; margin-bottom:5px; display:flex; align-items:center; gap:5px; }
        .lb-card { background:${V.panel}; border:1px solid ${V.panelBorder}; border-radius:14px; }
        .test-card { border:1.5px solid ${V.panelBorder}; border-radius:10px; padding:10px 12px; transition:all .15s; background:${V.panel}; display:flex; align-items:center; gap:10px; }
        .test-card.available { cursor:pointer; }
        .test-card.available:hover { border-color:${V.accent}; background:${V.accentDim}; }
        .test-card.selected { border-color:${V.accent}; background:${V.accentDim}; opacity:0.55; cursor:not-allowed; }
        .sel-item { border-radius:9px; padding:10px 12px; transition:background .12s; }
        .sel-item:hover { background:${V.panelAlt}; }
        .lb-scroll::-webkit-scrollbar { width:4px; height:4px; }
        .lb-scroll::-webkit-scrollbar-thumb { background:${V.panelBorder}; border-radius:4px; }
        .act-btn { border:none; border-radius:8px; font-family:'Outfit',sans-serif; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:7px; transition:all .15s; }
        .act-btn:disabled { opacity:.45; cursor:not-allowed; }
        .act-btn:hover:not(:disabled) { transform:translateY(-1px); }
        input[type=number]::-webkit-inner-spin-button { opacity:.4; }
        .result-full-table { width:100%; border-collapse:collapse; font-size:13px; }
        .result-full-table th { text-align:left; font-size:10px; font-weight:700; color:${V.t2}; padding:11px 14px; border-bottom:1px solid ${V.panelBorder}; background:${V.panelAlt}; text-transform:uppercase; letter-spacing:.06em; white-space:nowrap; position:sticky; top:0; z-index:2; }
        .result-full-table th.child-col { color:${V.childRangeText}; background:${V.childRangeBg}; }
        .result-full-table th.baby-col  { color:${V.babyRangeText};  background:${V.babyRangeBg};  }
        .result-full-table td { padding:10px 14px; border-bottom:1px solid ${V.panelBorder}; vertical-align:middle; }
        .result-full-table tbody tr:last-child td { border-bottom:none; }
        .result-full-table tbody tr:hover td { background:${V.panelAlt}; }
        .disc-group { display:flex; align-items:center; border:1px solid ${V.inputBorder}; border-radius:8px; overflow:hidden; background:${V.inputBg}; transition:border-color .15s, box-shadow .15s; }
        .disc-group:focus-within { border-color:${V.accent}; box-shadow:0 0 0 3px ${V.accentDim}; }
        .disc-inp { background:transparent; border:none; outline:none; padding:5px 8px; font-family:'Outfit',sans-serif; font-size:12px; color:${V.t0}; width:60px; text-align:right; }
        .disc-pct-badge { padding:5px 9px; background:${V.accentDim}; color:${V.accent}; font-size:11px; font-weight:700; display:flex; align-items:center; gap:3px; border-left:1px solid ${V.inputBorder}; flex-shrink:0; }
        .carousel-strip { scrollbar-width:none; scroll-behavior:smooth; }
        .carousel-strip::-webkit-scrollbar { display:none; }
        .child-range-inp { border-color:${V.childRangeBorder} !important; background:${V.childRangeBg} !important; }
        .child-range-inp::placeholder { color:${V.childRangeText}; opacity:0.6; }
        .baby-range-inp  { border-color:${V.babyRangeBorder}  !important; background:${V.babyRangeBg}  !important; }
        .baby-range-inp::placeholder  { color:${V.babyRangeText};  opacity:0.6; }
      `}</style>

      <PrintInvoice
        patient={patient}
        billItems={billItems}
        subtotal={subtotal}
        discountAmount={discountAmount}
        total={total}
        billNo={savedBillNo}
        editData={editData}
      />

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={hideToast} />
      )}

      <div className="lb-root">
        {/* ── TOP HEADER ── */}
        <div
          style={{
            background: V.hdr,
            borderBottom: `1px solid ${V.hdrBorder}`,
            padding: "18px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: V.accentDim,
                border: `1px solid ${V.accentBorder}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.accent,
              }}
            >
              <FaFlask size={16} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "'Syne',sans-serif",
                  fontSize: 19,
                  fontWeight: 700,
                  color: V.t0,
                }}
              >
                {headerTitle}
              </div>
              <div style={{ fontSize: 12, color: V.t1, marginTop: 1 }}>
                {headerSub}
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                background: V.accentDim,
                border: `1px solid ${V.accentBorder}`,
                borderRadius: 8,
                padding: "6px 14px",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: V.t2,
                  textTransform: "uppercase",
                  letterSpacing: ".06em",
                }}
              >
                Bill No.
              </span>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: V.accent,
                  fontFamily: "monospace",
                }}
              >
                {savedBillNo || patient.bill_no}
              </span>
            </div>
            {billItems.length > 0 && (
              <>
                <button
                  className="act-btn"
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    background: V.accent,
                    color: "#fff",
                    padding: "9px 20px",
                    fontSize: 13,
                    boxShadow: `0 4px 14px ${V.accentDim}`,
                  }}
                >
                  <FaSave size={12} />{" "}
                  {saving
                    ? "Saving…"
                    : isEditMode
                      ? "Update Bill"
                      : "Save Bill"}
                </button>
                {isEditMode ? (
                  <button
                    className="act-btn"
                    onClick={() => navigate("/lab-bill-report")}
                    style={{
                      background: V.panelBorder,
                      color: V.t1,
                      padding: "9px 16px",
                      fontSize: 13,
                    }}
                  >
                    <FaTimes size={12} /> Cancel
                  </button>
                ) : (
                  <button
                    className="act-btn"
                    onClick={handlePrint}
                    style={{
                      background: V.panelBorder,
                      color: V.t1,
                      padding: "9px 16px",
                      fontSize: 13,
                    }}
                  >
                    <FaPrint size={12} /> Print
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ padding: "20px 24px", maxWidth: 1600, margin: "0 auto" }}>
          {/* ── PATIENT INFO ── */}
          <div
            className="lb-card"
            style={{ padding: "18px 20px", marginBottom: 18 }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: V.t2,
                textTransform: "uppercase",
                letterSpacing: ".07em",
                marginBottom: 14,
                display: "flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              <FaUser size={10} /> Patient Information
              {isResultMode && (
                <span
                  style={{
                    marginLeft: 8,
                    fontSize: 10,
                    fontWeight: 700,
                    color: V.amber,
                    background: "rgba(245,158,11,0.12)",
                    border: "1px solid rgba(245,158,11,0.3)",
                    borderRadius: 6,
                    padding: "2px 8px",
                    letterSpacing: ".04em",
                  }}
                >
                  🔒 Locked — editing results only
                </span>
              )}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: 14,
              }}
            >
              <div style={{ gridColumn: "span 2" }}>
                <div className="lb-label">
                  <FaUser size={9} /> Patient Name{" "}
                  <span style={{ color: V.red }}>*</span>
                </div>
                <input
                  className="lb-inp"
                  placeholder="Full name"
                  value={patient.name}
                  disabled={isResultMode}
                  onChange={(e) =>
                    setPatient({ ...patient, name: e.target.value })
                  }
                />
              </div>
              <div>
                <div className="lb-label">
                  <FaBirthdayCake size={9} /> Age
                </div>
                <input
                  type="number"
                  className="lb-inp"
                  placeholder="Age"
                  value={patient.age}
                  min="0"
                  step="any"
                  disabled={isResultMode}
                  onChange={(e) =>
                    setPatient({ ...patient, age: e.target.value })
                  }
                />
                {patient.age !== "" &&
                  patient.age !== null &&
                  ageCategory &&
                  ageCategory !== "adult" && (
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        color: patientIsBaby
                          ? V.babyRangeText
                          : V.childRangeText,
                        background: patientIsBaby
                          ? V.babyRangeBg
                          : V.childRangeBg,
                        border: `1px solid ${patientIsBaby ? V.babyRangeBorder : V.childRangeBorder}`,
                        borderRadius: 5,
                        padding: "2px 7px",
                        display: "inline-block",
                      }}
                    >
                      {patientIsBaby
                        ? `🍼 Baby (≤ ${ageLimits.age_baby_min}y)`
                        : `🧒 Children (${ageLimits.age_baby_min}–${ageLimits.age_children_min}y)`}
                    </div>
                  )}
              </div>
              <div>
                <div className="lb-label">
                  <FaVenusMars size={9} /> Gender
                </div>
                <select
                  className="lb-select"
                  value={patient.gender}
                  disabled={isResultMode}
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
                <div className="lb-label">
                  <FaPhone size={9} /> Mobile
                </div>
                <input
                  type="tel"
                  className="lb-inp"
                  maxLength={10}
                  placeholder="10-digit"
                  value={patient.mobile}
                  disabled={isResultMode}
                  onChange={(e) =>
                    setPatient({ ...patient, mobile: e.target.value })
                  }
                />
              </div>
              <div style={{ position: "relative" }}>
                <div className="lb-label">
                  <FaUserMd size={9} /> Refer By
                </div>
                <input
                  className="lb-inp"
                  placeholder="Search doctor…"
                  value={patient.referred_by}
                  disabled={isResultMode}
                  onChange={handleReferByChange}
                  onKeyDown={handleReferByKeyDown}
                  onBlur={() =>
                    setTimeout(() => setShowReferByDropdown(false), 160)
                  }
                  autoComplete="off"
                />
                {!isResultMode &&
                  showReferByDropdown &&
                  filteredReferBy.length > 0 && (
                    <div
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        zIndex: 9999,
                        background: V.panel,
                        border: `1px solid ${V.panelBorder}`,
                        borderTop: "none",
                        borderRadius: "0 0 10px 10px",
                        boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
                        maxHeight: 240,
                        overflowY: "auto",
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
                              padding: "9px 14px",
                              cursor: "pointer",
                              background: isActive
                                ? V.accentDim
                                : "transparent",
                              borderLeft: `3px solid ${isActive ? V.accent : "transparent"}`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              borderBottom: `1px solid ${V.panelBorder}`,
                            }}
                          >
                            <span
                              style={{
                                color: V.t0,
                                fontSize: 13,
                                fontWeight: 500,
                              }}
                            >
                              {item.name}
                            </span>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: V.accent,
                                background: V.accentDim,
                                padding: "2px 7px",
                                borderRadius: 4,
                              }}
                            >
                              {item.type === "doctor" ? "Dr." : "Ref"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>
              <div>
                <div className="lb-label">
                  <FaCalendarAlt size={9} /> Collection Date & Time
                </div>
                <input
                  type="datetime-local"
                  className="lb-inp"
                  value={patient.collection_date}
                  disabled={isResultMode}
                  onChange={(e) =>
                    setPatient({ ...patient, collection_date: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* ══ RESULT MODE ══ */}
          {isResultMode && (
            <div
              className="lb-card"
              style={{
                display: "flex",
                flexDirection: "column",
                minHeight: 400,
              }}
            >
              <div
                style={{
                  padding: "14px 18px",
                  borderBottom: `1px solid ${V.panelBorder}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FaReceipt size={13} color={V.green} />
                  <span
                    style={{
                      fontFamily: "'Syne',sans-serif",
                      fontWeight: 700,
                      fontSize: 15,
                      color: V.t0,
                    }}
                  >
                    Test Results
                  </span>
                  {billItems.length > 0 && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        background: V.greenDim,
                        color: V.green,
                        borderRadius: 20,
                        padding: "2px 8px",
                      }}
                    >
                      {billItems.length} tests
                    </span>
                  )}
                  {ageBadge()}
                </div>
                <div style={{ fontSize: 12, color: V.t2 }}>
                  Range column auto-switches by gender &amp; age · editable
                  inline
                </div>
              </div>

              <div className="lb-scroll" style={{ overflowX: "auto" }}>
                {billItems.length === 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "60px 20px",
                      gap: 12,
                      color: V.t2,
                    }}
                  >
                    <FaReceipt size={28} style={{ opacity: 0.3 }} />
                    <div style={{ fontSize: 15, fontWeight: 600, color: V.t1 }}>
                      No tests found
                    </div>
                  </div>
                ) : (
                  <table className="result-full-table">
                    <thead>
                      <tr>
                        <th style={{ width: 44 }}>#</th>
                        <th>Test Name</th>
                        <th>Category</th>
                        <th>Sub Category</th>
                        <th style={{ width: 70 }}>Unit</th>
                        <th
                          className={
                            ageCategory === "baby"
                              ? "baby-col"
                              : ageCategory === "children"
                                ? "child-col"
                                : ""
                          }
                          style={{ width: 160 }}
                        >
                          {rangeColHeader()}
                        </th>
                        <th style={{ width: 160, color: V.amber }}>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billItems.map((item, idx) => {
                        const color =
                          categoryColorMap[item.category_name] ||
                          CATEGORY_PALETTE[0];
                        const subColor =
                          subCatColorMap[
                            `${item.category_name}__${item.sub_category_name}`
                          ] || SUBCAT_PALETTE[0];
                        const colorState = getResultColorState(
                          item.result,
                          item.male_range,
                          item.female_range,
                          item.child_male_range,
                          item.child_female_range,
                          patient.gender,
                          patient.age,
                          ageLimits,
                        );

                        const isFemale = patient.gender === "Female";
                        const rangeField = patientIsChild
                          ? isFemale
                            ? "child_female_range"
                            : "child_male_range"
                          : isFemale
                            ? "female_range"
                            : "male_range";
                        const rangePlaceholder = patientIsBaby
                          ? isFemale
                            ? "Baby F range"
                            : "Baby M range"
                          : patientIsChild
                            ? isFemale
                              ? "Child F range"
                              : "Child M range"
                            : isFemale
                              ? "e.g. 12.0-15.5"
                              : "e.g. 13.5-17.5";

                        const rangeInputClass = patientIsBaby
                          ? "lb-inp baby-range-inp"
                          : patientIsChild
                            ? "lb-inp child-range-inp"
                            : "lb-inp";

                        return (
                          <tr
                            key={item._uid}
                            style={{
                              background: idx % 2 === 0 ? V.rowEven : V.rowOdd,
                            }}
                          >
                            <td>
                              <div
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 6,
                                  background: color.bg,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: color.text,
                                }}
                              >
                                {idx + 1}
                              </div>
                            </td>
                            <td>
                              <div
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: V.t0,
                                }}
                              >
                                {item.name}
                              </div>
                              {item.method && (
                                <div
                                  style={{
                                    fontSize: 10,
                                    color: V.t2,
                                    marginTop: 2,
                                    fontStyle: "italic",
                                  }}
                                >
                                  {item.method}
                                </div>
                              )}
                            </td>
                            <td>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: color.text,
                                  background: color.bg,
                                  borderRadius: 5,
                                  padding: "2px 8px",
                                }}
                              >
                                {item.category_name}
                              </span>
                            </td>
                            <td>
                              {item.sub_category_name ? (
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: subColor.text,
                                    background: subColor.bg,
                                    borderRadius: 5,
                                    padding: "2px 8px",
                                  }}
                                >
                                  {item.sub_category_name}
                                </span>
                              ) : (
                                <span style={{ color: V.t2, fontSize: 12 }}>
                                  —
                                </span>
                              )}
                            </td>
                            <td style={{ fontSize: 12, color: V.t1 }}>
                              {item.unit || "—"}
                            </td>

                            <td
                              style={{
                                background: patientIsChild
                                  ? rangeBg
                                  : "transparent",
                              }}
                            >
                              <input
                                className={rangeInputClass}
                                value={item[rangeField] || ""}
                                onChange={(e) =>
                                  updateRangeField(
                                    item._uid,
                                    rangeField,
                                    e.target.value,
                                  )
                                }
                                placeholder={rangePlaceholder}
                                style={{
                                  padding: "5px 8px",
                                  fontSize: 12,
                                  width: 140,
                                }}
                              />
                            </td>

                            <td>
                              <input
                                className="lb-inp"
                                placeholder="Enter value…"
                                value={item.result || ""}
                                onChange={(e) =>
                                  updateResult(item._uid, e.target.value)
                                }
                                style={{
                                  padding: "7px 10px",
                                  fontSize: 13,
                                  borderColor:
                                    colorState?.border || V.inputBorder,
                                  background: colorState?.bg || V.inputBg,
                                  color: colorState?.text || V.t0,
                                  fontWeight: colorState?.border ? 700 : 400,
                                }}
                              />
                              {colorState?.status === "normal" && (
                                <div
                                  style={{
                                    fontSize: 9,
                                    color: V.green,
                                    marginTop: 3,
                                    fontWeight: 700,
                                  }}
                                >
                                  ✓ Normal
                                </div>
                              )}
                              {colorState?.status === "abnormal" && (
                                <div
                                  style={{
                                    fontSize: 9,
                                    color: V.red,
                                    marginTop: 3,
                                    fontWeight: 700,
                                  }}
                                >
                                  ⚠ Abnormal
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {billItems.length > 0 && (
                <div
                  style={{
                    padding: "16px 20px",
                    borderTop: `1px solid ${V.panelBorder}`,
                    background: V.panelAlt,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 24,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ fontSize: 13, color: V.t1 }}>
                      <span style={{ fontWeight: 600, color: V.t0 }}>
                        {billItems.length}
                      </span>{" "}
                      test{billItems.length !== 1 ? "s" : ""}
                    </div>
                    <div style={{ fontSize: 13, color: V.t1 }}>
                      Subtotal:{" "}
                      <span style={{ fontWeight: 700, color: V.t0 }}>
                        ₹{subtotal.toFixed(2)}
                      </span>
                    </div>
                    {discountAmount > 0 && (
                      <div style={{ fontSize: 13, color: V.amber }}>
                        Discount ({clampedPct}%): − ₹{discountAmount.toFixed(2)}
                      </div>
                    )}
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 800,
                        color: V.green,
                        fontFamily: "'Syne',sans-serif",
                      }}
                    >
                      Total: ₹{total.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      className="act-btn"
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        background: V.accent,
                        color: "#fff",
                        padding: "10px 24px",
                        fontSize: 13,
                      }}
                    >
                      <FaSave size={12} />{" "}
                      {saving ? "Saving…" : "Update Results"}
                    </button>
                    <button
                      className="act-btn"
                      onClick={() => navigate("/lab-bill-report")}
                      style={{
                        background: V.panelBorder,
                        color: V.t1,
                        padding: "10px 16px",
                        fontSize: 13,
                      }}
                    >
                      <FaTimes size={12} /> Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ BILL MODE / NEW BILL ══ */}
          {!isResultMode && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "60% 40%",
                gap: 16,
                alignItems: "start",
              }}
            >
              {/* ════ LEFT — Test Library ════ */}
              <div
                className="lb-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  height: "calc(100vh - 340px)",
                  minHeight: 500,
                }}
              >
                <div
                  style={{
                    padding: "14px 16px",
                    borderBottom: `1px solid ${V.panelBorder}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <FaFlask size={13} color={V.accent} />
                    <span
                      style={{
                        fontFamily: "'Syne',sans-serif",
                        fontWeight: 700,
                        fontSize: 14,
                        color: V.t0,
                      }}
                    >
                      Test Library
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        background: V.accentDim,
                        color: V.accent,
                        borderRadius: 20,
                        padding: "2px 8px",
                      }}
                    >
                      {allTests.length}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: V.t2 }}>
                    {filteredTests.length} shown
                  </div>
                </div>

                <div
                  style={{
                    padding: "12px 14px",
                    borderBottom: `1px solid ${V.panelBorder}`,
                    flexShrink: 0,
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <select
                    className="lb-select"
                    value={selectedCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    style={{
                      flex: "0 0 160px",
                      padding: "9px 12px",
                      fontSize: 13,
                    }}
                  >
                    <option value="All">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div style={{ position: "relative", flex: 1 }}>
                    <FaSearch
                      size={11}
                      style={{
                        position: "absolute",
                        left: 11,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: V.t2,
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      className="lb-inp"
                      style={{
                        paddingLeft: 32,
                        paddingRight: searchTerm ? 32 : 12,
                      }}
                      // ✅ Updated placeholder to mention short name
                      placeholder="Search by name, short name or subcategory…"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm("")}
                        style={{
                          position: "absolute",
                          right: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          color: V.t2,
                          cursor: "pointer",
                          display: "flex",
                        }}
                      >
                        <FaTimes size={11} />
                      </button>
                    )}
                  </div>
                </div>

                {/* ✅ Carousel now shows only subcats with matching tests when searching */}
                {visibleSubCategories.length > 0 && (
                  <CarouselRow
                    carouselRef={subCatCarouselRef}
                    onScrollLeft={() => scrollCarousel(subCatCarouselRef, -1)}
                    onScrollRight={() => scrollCarousel(subCatCarouselRef, 1)}
                    style={{
                      borderBottom: `1px solid ${V.panelBorder}`,
                      background: V.subCatBg,
                      borderTop: `1px dashed ${V.panelBorder}`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSubCategory("All")}
                      style={{
                        minWidth: "fit-content",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        padding: "5px 11px",
                        borderRadius: 999,
                        border: `1.5px solid ${selectedSubCategory === "All" ? V.accent : V.subCatBorder}`,
                        background:
                          selectedSubCategory === "All"
                            ? V.accentDim
                            : "transparent",
                        color: selectedSubCategory === "All" ? V.accent : V.t2,
                        fontSize: 11,
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        cursor: "pointer",
                        fontFamily: "'Outfit',sans-serif",
                      }}
                    >
                      <span style={{ fontSize: 9, opacity: 0.5 }}>↳</span> All
                      sub
                    </button>
                    {visibleSubCategories.map((sub) => {
                      const colorKey = `${selectedCategory}__${sub.name}`;
                      const subColor =
                        subCatColorMap[colorKey] || SUBCAT_PALETTE[0];
                      const isActive = selectedSubCategory === sub.name;
                      const testsInSub = allTests.filter(
                        (t) =>
                          (selectedCategory === "All" ||
                            t.category_name === selectedCategory) &&
                          (t.sub_category_name || "") === sub.name,
                      );
                      const allSel = testsInSub.every((t) =>
                        billItems.find(
                          (item) => Number(item.test_id) === Number(t.id),
                        ),
                      );
                      const someSel = testsInSub.some((t) =>
                        billItems.find(
                          (item) => Number(item.test_id) === Number(t.id),
                        ),
                      );
                      return (
                        <button
                          key={sub.name}
                          type="button"
                          onClick={() => setSelectedSubCategory(sub.name)}
                          style={{
                            minWidth: "fit-content",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                            padding: "5px 11px",
                            borderRadius: 999,
                            border: `1.5px solid ${isActive ? subColor.text : subColor.bg}`,
                            background: isActive
                              ? subColor.text
                              : "transparent",
                            color: isActive ? "#fff" : subColor.text,
                            fontSize: 11,
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            cursor: "pointer",
                            fontFamily: "'Outfit',sans-serif",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={allSel}
                            ref={(el) => {
                              if (el && someSel && !allSel)
                                el.indeterminate = true;
                            }}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation();
                              if (allSel) {
                                setBillItems((prev) =>
                                  prev.filter(
                                    (item) =>
                                      !testsInSub.find(
                                        (t) =>
                                          Number(t.id) === Number(item.test_id),
                                      ),
                                  ),
                                );
                              } else {
                                testsInSub.forEach((t) => {
                                  if (
                                    !billItems.find(
                                      (item) =>
                                        Number(item.test_id) === Number(t.id),
                                    )
                                  )
                                    addTest(t);
                                });
                              }
                            }}
                          />
                          {sub.name}
                        </button>
                      );
                    })}
                  </CarouselRow>
                )}

                <div
                  className="lb-scroll"
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "10px 12px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 6,
                    alignContent: "start",
                  }}
                >
                  {filteredTests.length > 0 ? (
                    filteredTests.map((test) => {
                      const isSelected = !!billItems.find(
                        (item) => Number(item.test_id) === Number(test.id),
                      );
                      const color =
                        categoryColorMap[test.category_name] ||
                        CATEGORY_PALETTE[0];
                      const subColorKey = `${test.category_name}__${test.sub_category_name}`;
                      const subColor = subCatColorMap[subColorKey] || null;
                      return (
                        <div
                          key={test.id}
                          className={`test-card${isSelected ? " selected" : " available"}`}
                          onClick={() => {
                            if (!isSelected) addTest(test);
                          }}
                        >
                          <div
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 6,
                              border: `2px solid ${isSelected ? V.accent : V.panelBorder}`,
                              background: isSelected ? V.accent : "transparent",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                              transition: "all .15s",
                            }}
                          >
                            {isSelected && <FaCheck size={9} color="#fff" />}
                          </div>
                          <div
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: color.dot,
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: isSelected ? V.accent : V.t0,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {test.test_name}
                              {/* ✅ Show short name as a hint when it exists */}
                              {test.short_name && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    color: V.t2,
                                    fontWeight: 500,
                                    marginLeft: 5,
                                  }}
                                >
                                  ({test.short_name})
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                marginTop: 2,
                                flexWrap: "wrap",
                              }}
                            >
                              <div style={{ fontSize: 10, color: color.text }}>
                                {test.category_name}
                              </div>
                              {test.sub_category_name && (
                                <>
                                  <span style={{ fontSize: 9, color: V.t2 }}>
                                    ›
                                  </span>
                                  <div
                                    style={{
                                      fontSize: 10,
                                      color: subColor ? subColor.text : V.t2,
                                      fontWeight: 600,
                                    }}
                                  >
                                    {test.sub_category_name}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: V.green,
                              flexShrink: 0,
                            }}
                          >
                            ₹{parseFloat(test.price).toFixed(0)}
                          </div>
                          <FaChevronRight
                            size={9}
                            color={V.t2}
                            style={{ flexShrink: 0 }}
                          />
                        </div>
                      );
                    })
                  ) : (
                    <div
                      style={{
                        gridColumn: "span 2",
                        textAlign: "center",
                        padding: "40px 20px",
                        color: V.t2,
                      }}
                    >
                      <FaSearch
                        size={24}
                        style={{ marginBottom: 10, opacity: 0.4 }}
                      />
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          marginBottom: 5,
                        }}
                      >
                        No tests found
                      </div>
                      <div style={{ fontSize: 12 }}>
                        {searchTerm
                          ? "Try a different search term"
                          : "No tests in this category"}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ════ RIGHT — Selected Tests ════ */}
              <div
                className="lb-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  height: "calc(100vh - 340px)",
                  minHeight: 500,
                }}
              >
                <div
                  style={{
                    padding: "14px 16px",
                    borderBottom: `1px solid ${V.panelBorder}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <FaReceipt size={13} color={V.green} />
                    <span
                      style={{
                        fontFamily: "'Syne',sans-serif",
                        fontWeight: 700,
                        fontSize: 14,
                        color: V.t0,
                      }}
                    >
                      Selected Tests
                    </span>
                    {billItems.length > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          background: V.greenDim,
                          color: V.green,
                          borderRadius: 20,
                          padding: "2px 8px",
                        }}
                      >
                        {billItems.length}
                      </span>
                    )}
                  </div>
                  {billItems.length > 0 && (
                    <button
                      onClick={() => setBillItems([])}
                      style={{
                        background: V.redDim,
                        border: "none",
                        color: V.red,
                        borderRadius: 6,
                        padding: "4px 10px",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        fontFamily: "'Outfit',sans-serif",
                      }}
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div
                  className="lb-scroll"
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: billItems.length > 0 ? "8px 10px" : 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  {billItems.length === 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        height: "100%",
                        gap: 12,
                        color: V.t2,
                      }}
                    >
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: V.panelAlt,
                          border: `1.5px dashed ${V.panelBorder}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <FaReceipt size={22} style={{ opacity: 0.35 }} />
                      </div>
                      <div style={{ textAlign: "center" }}>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            marginBottom: 5,
                            color: V.t1,
                          }}
                        >
                          No tests selected
                        </div>
                        <div style={{ fontSize: 12 }}>
                          Click tests on the left to add them
                        </div>
                      </div>
                    </div>
                  ) : (
                    billItems.map((item, idx) => {
                      const color =
                        categoryColorMap[item.category_name] ||
                        CATEGORY_PALETTE[0];
                      const subColorKey = `${item.category_name}__${item.sub_category_name}`;
                      const subColor = subCatColorMap[subColorKey] || null;
                      return (
                        <div
                          key={item._uid}
                          className="sel-item"
                          style={{
                            background: idx % 2 === 0 ? V.rowEven : V.rowOdd,
                            border: `1px solid ${V.panelBorder}`,
                            borderRadius: 9,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 9,
                            }}
                          >
                            <div
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 6,
                                background: color.bg,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 10,
                                fontWeight: 700,
                                color: color.text,
                                flexShrink: 0,
                              }}
                            >
                              {idx + 1}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: V.t0,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {item.name}
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 3,
                                  marginTop: 2,
                                  flexWrap: "wrap",
                                }}
                              >
                                <span
                                  style={{ fontSize: 10, color: color.text }}
                                >
                                  {item.category_name}
                                </span>
                                {item.sub_category_name && (
                                  <>
                                    <span style={{ fontSize: 9, color: V.t2 }}>
                                      ›
                                    </span>
                                    <span
                                      style={{
                                        fontSize: 10,
                                        color: subColor ? subColor.text : V.t2,
                                        fontWeight: 600,
                                      }}
                                    >
                                      {item.sub_category_name}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: V.green,
                                flexShrink: 0,
                                marginRight: 4,
                              }}
                            >
                              ₹{item.price.toFixed(0)}
                            </div>
                            <button
                              onClick={() => removeTest(item._uid)}
                              style={{
                                background: V.redDim,
                                border: "none",
                                color: V.red,
                                borderRadius: 6,
                                width: 26,
                                height: 26,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                flexShrink: 0,
                              }}
                            >
                              <FaTrash size={10} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {billItems.length > 0 && (
                  <div
                    style={{
                      padding: "14px 16px",
                      borderTop: `1px solid ${V.panelBorder}`,
                      background: V.panelAlt,
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 12,
                          color: V.t1,
                        }}
                      >
                        <span>
                          {billItems.length} test
                          {billItems.length !== 1 ? "s" : ""}
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          ₹{subtotal.toFixed(2)}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: 12,
                        }}
                      >
                        <span style={{ color: V.t1 }}>Discount</span>
                        <div className="disc-group">
                          <input
                            type="number"
                            className="disc-inp"
                            min="0"
                            max="100"
                            step="0.1"
                            value={discountPct}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              setDiscountPct(
                                isNaN(v) ? 0 : Math.min(Math.max(v, 0), 100),
                              );
                            }}
                            placeholder="0"
                          />
                          <div className="disc-pct-badge">
                            <FaPercent size={9} /> %
                          </div>
                        </div>
                      </div>
                      {discountAmount > 0 && (
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12,
                            color: V.amber,
                          }}
                        >
                          <span>
                            Discount ({clampedPct}% of ₹{subtotal.toFixed(0)})
                          </span>
                          <span style={{ fontWeight: 600 }}>
                            − ₹{discountAmount.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          paddingTop: 8,
                          borderTop: `1px solid ${V.panelBorder}`,
                        }}
                      >
                        <span
                          style={{ fontSize: 14, fontWeight: 700, color: V.t0 }}
                        >
                          Total
                        </span>
                        <span
                          style={{
                            fontSize: 18,
                            fontWeight: 800,
                            color: V.green,
                            fontFamily: "'Syne',sans-serif",
                          }}
                        >
                          ₹{total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button
                        className="act-btn"
                        onClick={handleSave}
                        disabled={saving}
                        style={{
                          flex: 1,
                          background: V.accent,
                          color: "#fff",
                          padding: "10px 16px",
                          fontSize: 13,
                          justifyContent: "center",
                        }}
                      >
                        <FaSave size={12} />{" "}
                        {saving
                          ? "Saving…"
                          : isBillMode
                            ? "Update Bill"
                            : "Save Bill"}
                      </button>
                      {isBillMode ? (
                        <button
                          className="act-btn"
                          onClick={() => navigate("/lab-bill-report")}
                          style={{
                            background: V.panelBorder,
                            color: V.t1,
                            padding: "10px 14px",
                            fontSize: 13,
                          }}
                        >
                          <FaTimes size={12} />
                        </button>
                      ) : (
                        <button
                          className="act-btn"
                          onClick={handlePrint}
                          style={{
                            background: V.panelBorder,
                            color: V.t1,
                            padding: "10px 14px",
                            fontSize: 13,
                          }}
                        >
                          <FaPrint size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
