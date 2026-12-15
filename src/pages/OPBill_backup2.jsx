import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import { FiPlus, FiTrash2, FiX, FiCheck } from "react-icons/fi";
import ReactDOM from "react-dom";
import { useTheme } from "../context/ThemeContext";

const currentUser = JSON.parse(
  localStorage.getItem("user") || '{"id": 0, "name": "System"}',
);

// ✅ DYNAMIC THEME PALETTE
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
  sectionBg: isLight
    ? "linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)"
    : "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
  sectionBorder: isLight ? "1px solid #7dd3fc" : "1px solid #1e3a5f",
  inputBg: isLight
    ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
    : "bg-[#0a0f1e] border-[#1e3a5f] text-white placeholder-slate-500",
  inputFocus: isLight ? "focus:ring-sky-400" : "focus:ring-blue-500",
  textPrimary: isLight ? "text-slate-900" : "text-white",
  textSecondary: isLight ? "text-slate-700" : "text-slate-300",
  textMuted: isLight ? "text-slate-500" : "text-slate-400",
  textWeak: isLight ? "text-slate-400" : "text-slate-500",
  labelClass: isLight
    ? "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5"
    : "block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5",
  sectionHeadColor: isLight ? "#0284c7" : "#60a5fa",
  successAlert: isLight ? "rgba(34,197,94,0.15)" : "rgba(34,197,94,0.10)",
  successBorder: isLight
    ? "1px solid rgba(34,197,94,0.5)"
    : "1px solid rgba(34,197,94,0.3)",
  successText: isLight ? "#16a34a" : "#86efac",
  errorAlert: isLight ? "rgba(239,68,68,0.15)" : "rgba(239,68,68,0.10)",
  errorBorder: isLight
    ? "1px solid rgba(239,68,68,0.5)"
    : "1px solid rgba(239,68,68,0.3)",
  errorText: isLight ? "#dc2626" : "#fca5a5",
  dropdownBg: isLight ? "#ffffff" : "#0f1923",
  dropdownBorder: isLight ? "1px solid #cbd5e1" : "1px solid #1e3148",
  dropdownItemHover: isLight ? "rgba(30,144,255,0.1)" : "#1e3a5f",
  dropdownItemText: isLight ? "#1e293b" : "#cbd5e1",
  dropdownItemActive: isLight ? "#0284c7" : "#1e3a5f",
  tokenColor: "#f59e0b",
  billColor: "#38bdf8",
  medicineTiming: {
    unchecked: isLight ? "1.5px solid #cbd5e1" : "1.5px solid #1e3a5f",
    uncheckedBg: isLight ? "#f8fafc" : "#0a0f1e",
    uncheckedText: isLight ? "#78716c" : "#94a3b8",
    checked: "1.5px solid #a855f7",
    checkedBg: isLight ? "rgba(168,85,247,0.15)" : "rgba(168,85,247,0.15)",
    checkedText: isLight ? "#a855f7" : "#e9d5ff",
    dotBg: isLight ? "#d8b4fe" : "#c084fc",
  },
  medicineListBg: isLight
    ? "bg-slate-50 border-slate-200"
    : "bg-[#0a0f1e] border-[#1e3a5f]",
  feeBreakdownBg: isLight ? "rgba(30,144,255,0.08)" : "rgba(59,130,246,0.08)",
  feeBreakdownText: isLight ? "#0284c7" : "#93c5fd",
  buttonPrimary: isLight
    ? "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)"
    : "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
  buttonPrimaryShadow: isLight
    ? "0 4px 20px rgba(2,132,199,0.35)"
    : "0 4px 20px rgba(37,99,235,0.35)",
  buttonSecondaryBg: isLight ? "#f1f5f9" : "#0a0f1e",
  buttonSecondaryBorder: isLight ? "1px solid #cbd5e1" : "1px solid #1e3a5f",
  buttonSecondaryText: isLight ? "text-slate-700" : "text-slate-300",
  borderDivider: isLight ? "1px solid #e2e8f0" : "1px solid #1e3a5f",
});

// ✅ PRODUCT DROPDOWN COMPONENT (FOR MEDICINES)
function ProductDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
  onHighlightChange,
  isLight,
}) {
  const dropRef = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    if (!visible || !anchorRef?.current) {
      setPos(null);
      return;
    }
    const el = anchorRef.current;
    const r = el.getBoundingClientRect();
    const w = Math.max(r.width, 300);
    const maxL = window.innerWidth - w - 8;
    setPos({
      top: r.bottom + window.scrollY + 4,
      left: Math.min(r.left + window.scrollX, maxL),
      width: w,
    });
  }, [visible, items.length, anchorRef]);

  useEffect(() => {
    if (!dropRef.current || highlight < 0) return;
    dropRef.current
      .querySelector(`[data-hi="${highlight}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !items.length || !pos) return null;

  const p = getThemePalette(isLight);

  return ReactDOM.createPortal(
    <div
      ref={dropRef}
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: p.dropdownBg,
        border: p.dropdownBorder,
        borderRadius: 8,
        boxShadow: isLight
          ? "0 8px 24px rgba(0,0,0,0.12)"
          : "0 8px 24px rgba(0,0,0,0.7)",
        maxHeight: 280,
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {items.map((prod, i) => {
        const isActive = i === highlight;
        return (
          <div
            key={prod.store_details_id || prod.product_id || i}
            data-hi={i}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(prod);
            }}
            onMouseEnter={() => onHighlightChange(i)}
            style={{
              padding: "10px 14px",
              cursor: "pointer",
              background: isActive
                ? isLight
                  ? "rgba(2,132,199,0.1)"
                  : "#1e3a5f"
                : "transparent",
              borderBottom: isLight ? "1px solid #e2e8f0" : "1px solid #0d1720",
              borderLeft: `4px solid ${
                isActive ? (isLight ? "#0284c7" : "#0ea5e9") : "transparent"
              }`,
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span
              style={{
                color: isActive
                  ? isLight
                    ? "#0284c7"
                    : "#f1f5f9"
                  : isLight
                    ? "#1e293b"
                    : "#cbd5e1",
                fontSize: 13,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
              }}
            >
              {prod.name || prod.product_name || "Unknown"}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: isLight ? "#0284c7" : "#93c5fd",
                background: isLight ? "rgba(2,132,199,0.15)" : "#0f2744",
                padding: "2px 8px",
                borderRadius: 4,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {prod.uom || prod.unit || "pcs"}
            </span>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

const OPBill = () => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const p = getThemePalette(isLight); // ✅ Get fresh palette on theme change

  const navigate = useNavigate();
  const location = useLocation();
  const op_num = useMemo(
    () => new URLSearchParams(location.search).get("op_num"),
    [location.search],
  );

  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [opSources, setOpSources] = useState([]);
  const [opTypes, setOpTypes] = useState([]);
  const [referByDoctors, setReferByDoctors] = useState([]);
  const [allProducts, setAllProducts] = useState([]);

  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [deptLoading, setDeptLoading] = useState(true);
  const [sourceLoading, setSourceLoading] = useState(true);
  const [typeLoading, setTypeLoading] = useState(true);
  const [referByLoading, setReferByLoading] = useState(true);

  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByDropdown, setShowReferByDropdown] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);

  const [form, setForm] = useState({
    op_num: "",
    bill_no: "",
    token_number: "",
    date: new Date().toISOString().split("T")[0],
    date_of_birth: "",
    doctor_name: "",
    patient_name: "",
    op_source: "",
    op_type: "",
    refer_by: "",
    department: "",
    age: "",
    gender: "M",
    contact: "",
    address: "",
    blood_pressure: "",
    weight: "",
    temperature: "",
    pulse: "",
    observation: "",
    diagnosis: "",
    treatment: "",
    follow_up_required: false,
    follow_up_date: "",
    consultation_amount: "",
    discount_percent: "",
    online_type: "",
    online_cash: "",
    cash: "",
    send_method: "0",
    medicines: [],
    created_by_id: currentUser?.id || 0,
    created_by_name: currentUser?.name || "System",
    updated_by_id: currentUser?.id || 0,
    updated_by_name: currentUser?.name || "System",
  });

  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicineDays, setMedicineDays] = useState("");
  const [medicineUnits, setMedicineUnits] = useState("");
  const [medicineRemark, setMedicineRemark] = useState("");
  const [medicineTiming, setMedicineTiming] = useState({
    morning: false,
    afternoon: false,
    evening: false,
    night: false,
  });
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [showMedicineDropdown, setShowMedicineDropdown] = useState(false);
  const [medicineHighlight, setMedicineHighlight] = useState(-1);
  const medicineAnchorRef = useRef(null);

  // ======================== CALCULATE ========================
  const calculateFinalAmount = useCallback(() => {
    const consultationAmount = parseFloat(form.consultation_amount) || 0;
    const discountPercent = parseFloat(form.discount_percent) || 0;
    const discountAmount = (consultationAmount * discountPercent) / 100;
    const finalAmount = consultationAmount - discountAmount;
    return {
      consultationAmount,
      discountPercent,
      discountAmount: parseFloat(discountAmount.toFixed(2)),
      finalAmount: parseFloat(finalAmount.toFixed(2)),
    };
  }, [form.consultation_amount, form.discount_percent]);

  // ======================== FETCH DOCTORS ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=doctors`, { timeout: 5000 })
      .then((res) =>
        setDoctors(Array.isArray(res.data) ? res.data : res.data?.data || []),
      )
      .catch(() => setDoctors([]))
      .finally(() => setDoctorsLoading(false));
  }, []);

  // ======================== FETCH DEPARTMENTS ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/departments.php?action=get`, { timeout: 5000 })
      .then((res) => {
        const d = res.data?.data || res.data || [];
        setDepartments(
          Array.isArray(d)
            ? d.filter((x) => x.status === 1 || x.status === "1")
            : [],
        );
      })
      .catch(() => setDepartments([]))
      .finally(() => setDeptLoading(false));
  }, []);

  // ======================== FETCH OP SOURCES ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/op_sources.php?action=get`, { timeout: 5000 })
      .then((res) => {
        const d = res.data?.data || res.data || [];
        setOpSources(
          Array.isArray(d)
            ? d.filter((x) => x.status === 1 || x.status === "1")
            : [],
        );
      })
      .catch(() => setOpSources([]))
      .finally(() => setSourceLoading(false));
  }, []);

  // ======================== FETCH OP TYPES ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/op_type.php?action=get`, { timeout: 5000 })
      .then((res) => {
        const d = res.data?.data || res.data || [];
        setOpTypes(
          Array.isArray(d)
            ? d.filter((x) => x.status === 1 || x.status === "1")
            : [],
        );
      })
      .catch(() => setOpTypes([]))
      .finally(() => setTypeLoading(false));
  }, []);

  // ======================== FETCH REFER BY + DOCTORS ========================
  useEffect(() => {
    Promise.all([
      axios.get(`${API_BASE}/referby.php?action=get`, { timeout: 5000 }),
      axios.get(`${API_BASE}/CaseDetails.php?table=doctors`, { timeout: 5000 }),
    ])
      .then(([referByRes, doctorsRes]) => {
        const referByData = referByRes.data?.data || referByRes.data || [];
        const referByActive = Array.isArray(referByData)
          ? referByData.filter((r) => r.status === 1 || r.status === "1")
          : [];
        const doctorsData = Array.isArray(doctorsRes.data)
          ? doctorsRes.data
          : doctorsRes.data?.data || [];
        setReferByDoctors([
          ...referByActive.map((ref) => ({
            id: ref.id,
            name: ref.name,
            type: "referby",
          })),
          ...doctorsData.map((doc) => ({
            id: doc.id,
            name: doc.name,
            type: "doctor",
          })),
        ]);
      })
      .catch(() => setReferByDoctors([]))
      .finally(() => setReferByLoading(false));
  }, []);

  // ======================== FETCH PRODUCTS ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/get_purchased_products.php`, { timeout: 5000 })
      .then((res) => {
        const d = res.data?.data || (Array.isArray(res.data) ? res.data : []);
        setAllProducts(Array.isArray(d) ? d : []);
      })
      .catch(() => setAllProducts([]));
  }, []);

  // ======================== AUTO AGE FROM DOB ========================
  useEffect(() => {
    if (!form.date_of_birth) return;
    const birthDate = new Date(form.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    setForm((prev) => ({ ...prev, age: age > 0 ? age.toString() : "" }));
  }, [form.date_of_birth]);

  // ======================== FETCH BILL NO + TOKEN ========================
  useEffect(() => {
    if (op_num) return;
    axios
      .get(`${API_BASE}/opbill.php?next_bill=1`, { timeout: 5000 })
      .then((res) => {
        if (res.data?.bill_no)
          setForm((prev) => ({
            ...prev,
            bill_no: res.data.bill_no,
            token_number: res.data.token_number ?? "",
          }));
      })
      .catch((err) => console.error("Error generating bill:", err.message));
  }, [op_num]);

  // ======================== LOAD EXISTING BILL ========================
  useEffect(() => {
    if (!op_num) return;
    setLoading(true);
    axios
      .get(`${API_BASE}/opbill.php?op_num=${op_num}`, { timeout: 5000 })
      .then((res) => {
        const data = res.data;
        if (!data || data.success === false) {
          setError("Failed to load OP bill");
          return;
        }
        let meds = Array.isArray(data.medicines) ? data.medicines : [];
        meds = meds.map((m, idx) => ({ ...m, id: m.id || Date.now() + idx }));
        setForm((prev) => ({
          ...prev,
          op_num: data.id || "",
          bill_no: data.bill_no || "",
          token_number: data.op_token || data.token_number || "",
          date: data.date || new Date().toISOString().split("T")[0],
          date_of_birth: data.date_of_birth || "",
          doctor_name: data.doctor_name || "",
          patient_name: data.patient_name || "",
          op_source: data.op_source || "",
          op_type: data.op_type || "",
          refer_by: data.refer_by || "",
          department: data.department || "",
          age: data.age || "",
          gender: data.gender || "M",
          contact: data.contact || "",
          address: data.customer_address || "",
          blood_pressure: data.blood_pressure || "",
          weight: data.weight || "",
          temperature: data.temperature || "",
          pulse: data.pulse || "",
          observation: data.observation || "",
          diagnosis: data.diagnosis || "",
          treatment: data.treatment || "",
          follow_up_required: data.followup == 1,
          follow_up_date: data.followup_date || "",
          consultation_amount: data.amount || "",
          discount_percent: data.disc_per || "",
          online_type: data.online_type || "",
          online_cash: data.online_cash || "",
          cash: data.cash || "",
          send_method: (data.send_method || "0").toString(),
          medicines: meds,
          updated_by_id: currentUser?.id || 0,
          updated_by_name: currentUser?.name || "System",
        }));
      })
      .catch((err) => setError("Failed to load OP bill: " + err.message))
      .finally(() => setLoading(false));
  }, [op_num]);

  // ======================== MEDICINE SEARCH ========================
  const searchMedicine = useCallback(
    (q) => {
      setMedicineSearch(q);
      if (!q.trim()) {
        setFilteredProducts([]);
        setShowMedicineDropdown(false);
        return;
      }
      const filtered = allProducts
        .filter((p) =>
          (p.name || p.product_name || "")
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
        .slice(0, 50);
      setFilteredProducts(filtered);
      setShowMedicineDropdown(filtered.length > 0);
      setMedicineHighlight(filtered.length > 0 ? 0 : -1);
    },
    [allProducts],
  );

  const selectMedicineProduct = useCallback((product) => {
    setMedicineSearch(product.name || product.product_name || "");
    setMedicineUnits(product.uom || product.unit || "");
    setFilteredProducts([]);
    setShowMedicineDropdown(false);
    setMedicineHighlight(-1);
    setForm((prev) => ({ ...prev, _selectedMedicineProduct: product }));
  }, []);

  const handleMedicineKeyDown = useCallback(
    (e) => {
      if (!showMedicineDropdown || !filteredProducts.length) {
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          addMedicine();
        }
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMedicineHighlight((p) =>
          Math.min(p + 1, filteredProducts.length - 1),
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setMedicineHighlight((p) => Math.max(p - 1, 0));
      } else if (
        (e.key === "Enter" || e.key === "Tab") &&
        medicineHighlight >= 0
      ) {
        e.preventDefault();
        selectMedicineProduct(filteredProducts[medicineHighlight]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setShowMedicineDropdown(false);
      }
    },
    [
      showMedicineDropdown,
      filteredProducts,
      medicineHighlight,
      selectMedicineProduct,
    ],
  );

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }, []);

  const handleTimingChange = useCallback((slot) => {
    setMedicineTiming((prev) => ({ ...prev, [slot]: !prev[slot] }));
  }, []);

  const addMedicine = useCallback(() => {
    if (!medicineSearch.trim() || !medicineDays) {
      setError("Medicine name and days are required");
      return;
    }
    if (!Object.values(medicineTiming).some((t) => t)) {
      setError("Please select at least one timing slot");
      return;
    }
    const timingArray = [];
    if (medicineTiming.morning) timingArray.push("Morning");
    if (medicineTiming.afternoon) timingArray.push("Afternoon");
    if (medicineTiming.evening) timingArray.push("Evening");
    if (medicineTiming.night) timingArray.push("Night");
    setForm((prev) => ({
      ...prev,
      medicines: [
        ...prev.medicines,
        {
          id: Date.now(),
          medicine_name: medicineSearch.trim(),
          days: medicineDays,
          units: medicineUnits,
          timing: timingArray.join(", "),
          remark: medicineRemark.trim(),
          product_id: prev._selectedMedicineProduct?.product_id || null,
        },
      ],
      _selectedMedicineProduct: null,
    }));
    setMedicineSearch("");
    setMedicineDays("");
    setMedicineUnits("");
    setMedicineRemark("");
    setMedicineTiming({
      morning: false,
      afternoon: false,
      evening: false,
      night: false,
    });
    setError("");
    setFilteredProducts([]);
    setShowMedicineDropdown(false);
  }, [medicineSearch, medicineDays, medicineRemark, medicineTiming]);

  const removeMedicine = useCallback((id) => {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((m) => m.id !== id),
    }));
  }, []);

  // ======================== SUBMIT ========================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");
    if (!form.patient_name || !form.doctor_name || !form.date) {
      setError("Patient name, doctor, and date are required");
      setLoading(false);
      return;
    }
    if (!form.age && !form.date_of_birth) {
      setError("Either Age or Date of Birth is required");
      setLoading(false);
      return;
    }
    try {
      const calc = calculateFinalAmount();
      const res = await axios.post(`${API_BASE}/opbill.php`, {
        op_num: form.op_num || "",
        bill_no: form.bill_no || "0",
        token_number: form.token_number || "",
        date: form.date,
        date_of_birth: form.date_of_birth || "",
        doctor_name: form.doctor_name,
        patient_name: form.patient_name,
        op_source: form.op_source || "",
        op_type: form.op_type || "",
        refer_by: form.refer_by || "",
        department: form.department || "",
        age: form.age || "",
        gender: form.gender || "M",
        contact: form.contact || "",
        address: form.address || "",
        blood_pressure: form.blood_pressure || "",
        weight: form.weight || "",
        temperature: form.temperature || "",
        pulse: form.pulse || "",
        observation: form.observation || "",
        diagnosis: form.diagnosis || "",
        treatment: form.treatment || "",
        follow_up_required: form.follow_up_required ? 1 : 0,
        follow_up_date: form.follow_up_date || "",
        consultation_amount: calc.consultationAmount,
        discount_percent: calc.discountPercent,
        discount_amount: calc.discountAmount,
        final_amount: calc.finalAmount,
        online_type: form.online_type || "",
        online_cash: parseFloat(form.online_cash) || 0,
        cash: parseFloat(form.cash) || 0,
        send_method: form.send_method || "0",
        medicines: form.medicines.map((m) => ({
          medicine_name: m.medicine_name,
          days: m.days,
          units: m.units,
          timing: m.timing || "",
          remark: m.remark || "",
          product_id: m.product_id || null,
        })),
        created_by_id: form.created_by_id,
        created_by_name: form.created_by_name,
        updated_by_id: form.updated_by_id,
        updated_by_name: form.updated_by_name,
      });
      if (res.data.success) {
        setSuccessMsg(
          form.op_num
            ? "OP Bill updated successfully!"
            : "OP Bill created successfully!",
        );
        setTimeout(
          () => navigate(`/op-invoice/${res.data.bill_no || form.bill_no}`),
          1500,
        );
      } else {
        setError(res.data.message || "Error saving OP bill");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${p.inputBg} ${p.inputFocus} transition`;
  const finalAmountData = calculateFinalAmount();

  if (loading && form.op_num === "" && op_num) {
    return (
      <div
        className={`min-h-screen ${p.textPrimary} flex items-center justify-center p-4 transition-colors duration-300`}
        style={{ background: p.pageBg }}
      >
        <div className="text-center">
          <div
            className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4"
            style={{
              borderColor: isLight ? "#0284c7" : "#3b82f6",
            }}
          ></div>
          <p className={p.textSecondary}>Loading OP Bill...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${p.textPrimary} p-6 md:p-8 transition-colors duration-300`}
      style={{
        background: p.pageBg,
        fontFamily: "'Inter', sans-serif",
      }}
    >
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
            <h1 className="text-2xl font-bold tracking-tight">
              OP Consultation
            </h1>
            <p className={`text-sm ${p.textSecondary} mt-1`}>
              {form.op_num
                ? "Edit patient consultation record"
                : "Create new patient consultation record"}
            </p>
          </div>
          <div className="flex items-center gap-8">
            {form.token_number !== "" &&
              form.token_number !== undefined &&
              form.token_number !== null && (
                <div className="text-right">
                  <p
                    className={`text-xs font-semibold uppercase tracking-widest ${p.textMuted}`}
                  >
                    Token
                  </p>
                  <p
                    className="text-4xl font-black"
                    style={{ color: p.tokenColor, lineHeight: 1 }}
                  >
                    #{form.token_number}
                  </p>
                </div>
              )}
            {form.bill_no && (
              <div className="text-right">
                <p
                  className={`text-xs font-semibold uppercase tracking-widest ${p.textMuted}`}
                >
                  Bill No.
                </p>
                <p
                  className="text-lg font-bold break-all"
                  style={{ color: p.billColor }}
                >
                  {form.bill_no}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm flex items-center justify-between transition-colors duration-300`}
          style={{
            background: p.successAlert,
            border: p.successBorder,
            color: p.successText,
          }}
        >
          <div className="flex items-center gap-2">
            <FiCheck size={18} />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg("")}>
            <FiX size={18} />
          </button>
        </div>
      )}
      {error && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm flex items-center justify-between transition-colors duration-300`}
          style={{
            background: p.errorAlert,
            border: p.errorBorder,
            color: p.errorText,
          }}
        >
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <FiX size={18} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: Date / Doctor / Bill No */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={p.labelClass}>
                Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                style={{ colorScheme: isLight ? "light" : "dark" }}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={p.labelClass}>
                Doctor <span className="text-red-400">*</span>
              </label>
              {doctorsLoading ? (
                <div
                  className={inputClass}
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <span style={{ fontSize: "12px", color: p.textMuted }}>
                    Loading...
                  </span>
                </div>
              ) : (
                <select
                  name="doctor_name"
                  value={form.doctor_name}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select Doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className={p.labelClass}>Bill No.</label>
              <div className="relative">
                <input
                  type="text"
                  value={form.bill_no}
                  readOnly
                  className={inputClass}
                  placeholder="Auto-generated"
                  style={{
                    paddingRight: "4rem",
                    cursor: "default",
                    opacity: form.bill_no ? 1 : 0.5,
                  }}
                />
                <span
                  className="absolute right-3 top-2.5 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: p.billColor }}
                >
                  AUTO
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: OP Configuration */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #f59e0b" : "4px solid #f59e0b",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: isLight ? "#d97706" : "#fbbf24" }}
          >
            OP Configuration
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className={p.labelClass}>OP Source</label>
              {sourceLoading ? (
                <div
                  className={inputClass}
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <span style={{ fontSize: "12px", color: p.textMuted }}>
                    Loading...
                  </span>
                </div>
              ) : (
                <select
                  name="op_source"
                  value={form.op_source}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Source</option>
                  {opSources.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className={p.labelClass}>OP Type</label>
              {typeLoading ? (
                <div
                  className={inputClass}
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <span style={{ fontSize: "12px", color: p.textMuted }}>
                    Loading...
                  </span>
                </div>
              ) : (
                <select
                  name="op_type"
                  value={form.op_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Type</option>
                  {opTypes.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className={p.labelClass}>Refer By</label>
              {referByLoading ? (
                <div
                  className={inputClass}
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <span style={{ fontSize: "12px", color: p.textMuted }}>
                    Loading...
                  </span>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="text"
                    name="refer_by"
                    value={form.refer_by}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value.trim()) {
                        const f = referByDoctors.filter((item) =>
                          item.name
                            .toLowerCase()
                            .includes(e.target.value.toLowerCase()),
                        );
                        setFilteredReferBy(f);
                        setShowReferByDropdown(f.length > 0);
                        setReferByHighlight(f.length > 0 ? 0 : -1);
                      } else {
                        setFilteredReferBy([]);
                        setShowReferByDropdown(false);
                      }
                    }}
                    onFocus={(e) => {
                      if (e.target.value.trim() && filteredReferBy.length > 0)
                        setShowReferByDropdown(true);
                    }}
                    onBlur={() =>
                      setTimeout(() => setShowReferByDropdown(false), 150)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setReferByHighlight((p) =>
                          Math.min(p + 1, filteredReferBy.length - 1),
                        );
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setReferByHighlight((p) => Math.max(p - 1, 0));
                      } else if (e.key === "Enter" && referByHighlight >= 0) {
                        e.preventDefault();
                        setForm((prev) => ({
                          ...prev,
                          refer_by: filteredReferBy[referByHighlight].name,
                        }));
                        setShowReferByDropdown(false);
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        setShowReferByDropdown(false);
                      }
                    }}
                    className={inputClass}
                    placeholder="Type to search..."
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
                          ? "0 8px 24px rgba(0,0,0,0.12)"
                          : "0 8px 24px rgba(0,0,0,0.7)",
                        maxHeight: 280,
                        overflowY: "auto",
                        marginTop: "-1px",
                      }}
                    >
                      {filteredReferBy.map((item, idx) => {
                        const isActive = idx === referByHighlight;
                        return (
                          <div
                            key={`${item.type}-${item.id}`}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setForm((prev) => ({
                                ...prev,
                                refer_by: item.name,
                              }));
                              setShowReferByDropdown(false);
                            }}
                            onMouseEnter={() => setReferByHighlight(idx)}
                            style={{
                              padding: "10px 14px",
                              cursor: "pointer",
                              background: isActive
                                ? p.dropdownItemActive
                                : "transparent",
                              borderBottom: isLight
                                ? "1px solid #e2e8f0"
                                : "1px solid #0d1720",
                              borderLeft: `4px solid ${
                                isActive
                                  ? isLight
                                    ? "#0284c7"
                                    : "#0ea5e9"
                                  : "transparent"
                              }`,
                              transition: "all 0.15s ease",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <span
                              style={{
                                color: isActive
                                  ? isLight
                                    ? "#0284c7"
                                    : "#f1f5f9"
                                  : p.dropdownItemText,
                                fontSize: 13,
                                fontWeight: 600,
                                flex: 1,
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
                                whiteSpace: "nowrap",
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
              )}
            </div>
            <div>
              <label className={p.labelClass}>Department</label>
              {deptLoading ? (
                <div
                  className={inputClass}
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <span style={{ fontSize: "12px", color: p.textMuted }}>
                    Loading...
                  </span>
                </div>
              ) : (
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Patient Info */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #0284c7" : "4px solid #3b82f6",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: p.sectionHeadColor }}
          >
            Patient Information
          </p>
          <div className="space-y-3">
            <div>
              <label className={p.labelClass}>
                Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="patient_name"
                value={form.patient_name}
                onChange={handleChange}
                className={inputClass}
                placeholder="Patient name"
                required
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className={p.labelClass}>
                  Date of Birth{" "}
                  <span className={`text-xs ${p.textWeak}`}>(or Age)</span>
                </label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={p.labelClass}>
                  Age <span className={`text-xs ${p.textWeak}`}>(or DOB)</span>
                </label>
                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Auto from DOB"
                  min="0"
                />
              </div>
              <div>
                <label className={p.labelClass}>Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Others</option>
                </select>
              </div>
              <div>
                <label className={p.labelClass}>Weight</label>
                <div className="relative">
                  <input
                    type="number"
                    name="weight"
                    value={form.weight}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="0.0"
                    step="0.1"
                    min="0"
                  />
                  <span
                    className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                  >
                    kg
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className={p.labelClass}>Contact</label>
                <input
                  type="text"
                  name="contact"
                  value={form.contact}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Phone"
                />
              </div>
              <div>
                <label className={p.labelClass}>Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows="2"
                  className={inputClass}
                  placeholder="Patient address"
                  style={{ resize: "none" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Vital Signs */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: p.sectionHeadColor }}
          >
            Vital Signs
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className={p.labelClass}>B.P.</label>
              <input
                type="text"
                name="blood_pressure"
                value={form.blood_pressure}
                onChange={handleChange}
                className={inputClass}
                placeholder="120/80"
              />
            </div>
            <div>
              <label className={p.labelClass}>Temp.</label>
              <div className="relative">
                <input
                  type="number"
                  name="temperature"
                  value={form.temperature}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="98.6"
                  step="0.1"
                  min="0"
                />
                <span
                  className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                >
                  °F
                </span>
              </div>
            </div>
            <div>
              <label className={p.labelClass}>Pulse</label>
              <div className="relative">
                <input
                  type="number"
                  name="pulse"
                  value={form.pulse}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="72"
                  min="0"
                />
                <span
                  className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                >
                  bpm
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Clinical Assessment */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #16a34a" : "4px solid #22c55e",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: isLight ? "#16a34a" : "#4ade80" }}
          >
            Clinical Assessment
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <textarea
              name="observation"
              value={form.observation}
              onChange={handleChange}
              rows="3"
              className={inputClass}
              placeholder="Chief Complaints / Observation"
              style={{ resize: "none" }}
            />
            <textarea
              name="diagnosis"
              value={form.diagnosis}
              onChange={handleChange}
              rows="3"
              className={inputClass}
              placeholder="Diagnosis"
              style={{ resize: "none" }}
            />
            <textarea
              name="treatment"
              value={form.treatment}
              onChange={handleChange}
              rows="3"
              className={inputClass}
              placeholder="Treatment Plan"
              style={{ resize: "none" }}
            />
          </div>
        </div>

        {/* Section 6: Medicines */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #a855f7",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: isLight ? "#a855f7" : "#c084fc" }}
          >
            Prescribed Medicines
          </p>
          <div
            className="space-y-3 mb-4 pb-4"
            style={{ borderBottom: p.borderDivider }}
          >
            <div className="relative">
              <label className={p.labelClass}>Medicine Name</label>
              <input
                ref={medicineAnchorRef}
                type="text"
                value={medicineSearch}
                onChange={(e) => searchMedicine(e.target.value)}
                onKeyDown={handleMedicineKeyDown}
                onFocus={() =>
                  medicineSearch &&
                  filteredProducts.length > 0 &&
                  setShowMedicineDropdown(true)
                }
                onBlur={() =>
                  setTimeout(() => setShowMedicineDropdown(false), 150)
                }
                className={inputClass}
                placeholder="Type medicine name..."
                autoComplete="off"
              />
              <ProductDropdown
                items={filteredProducts}
                highlight={medicineHighlight}
                anchorRef={medicineAnchorRef}
                onSelect={selectMedicineProduct}
                onHighlightChange={setMedicineHighlight}
                visible={showMedicineDropdown && filteredProducts.length > 0}
                isLight={isLight}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className={p.labelClass}>Days</label>
                <input
                  type="number"
                  value={medicineDays}
                  onChange={(e) => setMedicineDays(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. 5"
                  min="1"
                />
              </div>
              <div>
                <label className={p.labelClass}>Units</label>
                <input
                  type="text"
                  value={medicineUnits}
                  onChange={(e) => setMedicineUnits(e.target.value)}
                  className={inputClass}
                  placeholder="Auto-filled"
                />
              </div>
              <div>
                <label className={p.labelClass}>Remark (Optional)</label>
                <input
                  type="text"
                  value={medicineRemark}
                  onChange={(e) => setMedicineRemark(e.target.value)}
                  className={inputClass}
                  placeholder="e.g., Take after food..."
                />
              </div>
            </div>
            <div>
              <label className={p.labelClass}>
                Timing <span className="text-red-400">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {["morning", "afternoon", "evening", "night"].map((slot) => (
                  <label
                    key={slot}
                    className="flex items-center gap-2 cursor-pointer select-none capitalize text-xs font-semibold transition-all"
                    style={{
                      padding: "7px 16px",
                      borderRadius: "999px",
                      border: medicineTiming[slot]
                        ? p.medicineTiming.checked
                        : p.medicineTiming.unchecked,
                      background: medicineTiming[slot]
                        ? p.medicineTiming.checkedBg
                        : p.medicineTiming.uncheckedBg,
                      color: medicineTiming[slot]
                        ? p.medicineTiming.checkedText
                        : p.medicineTiming.uncheckedText,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={medicineTiming[slot]}
                      onChange={() => handleTimingChange(slot)}
                      style={{ display: "none" }}
                    />
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        display: "inline-block",
                        flexShrink: 0,
                        background: medicineTiming[slot]
                          ? p.medicineTiming.dotBg
                          : isLight
                            ? "#cbd5e1"
                            : "#334155",
                        transition: "background 0.18s",
                      }}
                    />
                    {slot}
                  </label>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={addMedicine}
              className="w-full px-4 py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-2 text-white"
              style={{
                background: p.buttonPrimary,
              }}
            >
              <FiPlus size={16} /> Add Medicine
            </button>
          </div>
          <div className="space-y-2">
            {form.medicines.length > 0 ? (
              form.medicines.map((med, idx) => (
                <div
                  key={med.id}
                  className={`grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-4 rounded-lg transition-colors duration-300 ${p.medicineListBg}`}
                >
                  <div
                    className={`md:col-span-1 text-xs font-semibold ${p.textMuted}`}
                  >
                    {idx + 1}.
                  </div>
                  <div
                    className={`md:col-span-3 text-sm font-medium ${p.textPrimary}`}
                  >
                    {med.medicine_name}
                  </div>
                  <div className={`md:col-span-2 text-sm ${p.textSecondary}`}>
                    {med.days} days · {med.units}
                  </div>
                  <div className={`md:col-span-4 text-sm ${p.textSecondary}`}>
                    <div
                      style={{
                        color: isLight ? "#a855f7" : "#c084fc",
                        fontWeight: 500,
                      }}
                    >
                      {med.timing}
                    </div>
                    {med.remark && (
                      <div
                        style={{
                          color: p.textMuted,
                          fontSize: "11px",
                          marginTop: "4px",
                        }}
                      >
                        {med.remark}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMedicine(med.id)}
                    className="md:col-span-1 px-2 py-1.5 rounded-lg transition text-center text-red-400 hover:text-red-300"
                    style={{
                      background: isLight
                        ? "rgba(239,68,68,0.1)"
                        : "rgba(239,68,68,0.08)",
                    }}
                  >
                    <FiTrash2 size={16} className="mx-auto" />
                  </button>
                </div>
              ))
            ) : (
              <div className={`p-4 text-center text-sm ${p.textMuted}`}>
                No medicines added
              </div>
            )}
          </div>
        </div>

        {/* Section 7: Follow-up */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: p.sectionHeadColor }}
          >
            Follow-up
          </p>
          <div className="flex items-center gap-6 flex-wrap">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="follow_up_required"
                checked={form.follow_up_required}
                onChange={handleChange}
                className="w-4 h-4 rounded accent-blue-500"
              />
              <span className={`text-sm font-medium ${p.textSecondary}`}>
                Schedule follow-up appointment
              </span>
            </label>
            {form.follow_up_required && (
              <div>
                <label className={p.labelClass}>Follow-up Date</label>
                <input
                  type="date"
                  name="follow_up_date"
                  value={form.follow_up_date}
                  onChange={handleChange}
                  style={{ colorScheme: isLight ? "light" : "dark" }}
                  className={inputClass}
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 8: Fee, Discount & Payment */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #d97706" : "4px solid #f59e0b",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: isLight ? "#d97706" : "#fbbf24" }}
          >
            Fee, Discount & Payment
          </p>

          {/* Fee + Discount + Final */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className={p.labelClass}>Consultation Fee</label>
              <div className="relative">
                <input
                  type="number"
                  name="consultation_amount"
                  value={form.consultation_amount}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  style={{ paddingLeft: "2rem" }}
                />
                <span
                  className={`absolute left-3 top-2.5 text-sm font-medium ${p.textMuted}`}
                >
                  ₹
                </span>
              </div>
            </div>
            <div>
              <label className={p.labelClass}>Discount %</label>
              <div className="relative">
                <input
                  type="number"
                  name="discount_percent"
                  value={form.discount_percent}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="0"
                  step="0.01"
                  min="0"
                  max="100"
                  style={{ paddingRight: "2rem" }}
                />
                <span
                  className={`absolute right-3 top-2.5 text-sm font-medium ${p.textMuted}`}
                >
                  %
                </span>
              </div>
            </div>
            <div>
              <label className={p.labelClass}>Final Amount</label>
              <div
                className={`w-full border rounded-lg px-3 py-2.5 text-white text-sm flex items-center justify-between transition-colors duration-300 ${p.inputBg}`}
              >
                <span className={p.textMuted}>₹</span>
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: "16px",
                    color: isLight ? "#16a34a" : "#10b981",
                  }}
                >
                  {finalAmountData.finalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown */}
          {(form.consultation_amount || form.discount_percent) && (
            <div
              className="mb-4 p-3 rounded-lg text-xs space-y-1 transition-colors duration-300"
              style={{ background: p.feeBreakdownBg }}
            >
              <div className={`flex justify-between ${p.textSecondary}`}>
                <span>Consultation Amount:</span>
                <span style={{ color: p.feeBreakdownText }}>
                  ₹{finalAmountData.consultationAmount.toFixed(2)}
                </span>
              </div>
              {finalAmountData.discountPercent > 0 && (
                <>
                  <div className={`flex justify-between ${p.textSecondary}`}>
                    <span>Discount ({finalAmountData.discountPercent}%):</span>
                    <span style={{ color: isLight ? "#ea580c" : "#f97316" }}>
                      -₹{finalAmountData.discountAmount.toFixed(2)}
                    </span>
                  </div>
                  <div
                    className={`flex justify-between font-semibold pt-2 ${p.textSecondary}`}
                    style={{
                      borderTop: `1px solid ${isLight ? "rgba(148,163,184,0.3)" : "rgba(148,163,184,0.2)"}`,
                    }}
                  >
                    <span>Final Amount:</span>
                    <span
                      style={{
                        color: isLight ? "#16a34a" : "#10b981",
                        fontSize: "14px",
                      }}
                    >
                      ₹{finalAmountData.finalAmount.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ✅ Payment Mode */}
          <div className={`pt-3`} style={{ borderTop: p.borderDivider }}>
            <p
              className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
              style={{ color: isLight ? "#d97706" : "#fbbf24" }}
            >
              Payment Mode
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={p.labelClass}>Payment Type</label>
                <select
                  name="online_type"
                  value={form.online_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Type</option>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                  <option value="Both">Both (Cash + Online)</option>
                </select>
              </div>

              {/* Cash — show when Cash or Both */}
              {(form.online_type === "Cash" || form.online_type === "Both") && (
                <div>
                  <label className={p.labelClass}>Cash Amount</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="cash"
                      value={form.cash}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      style={{ paddingLeft: "2rem" }}
                    />
                    <span
                      className={`absolute left-3 top-2.5 text-sm font-medium ${p.textMuted}`}
                    >
                      ₹
                    </span>
                  </div>
                </div>
              )}

              {/* Online — show when Online or Both */}
              {(form.online_type === "Online" ||
                form.online_type === "Both") && (
                <div>
                  <label className={p.labelClass}>Online Amount</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="online_cash"
                      value={form.online_cash}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      style={{ paddingLeft: "2rem" }}
                    />
                    <span
                      className={`absolute left-3 top-2.5 text-sm font-medium ${p.textMuted}`}
                    >
                      ₹
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 9: Send Method */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #8b5cf6",
          }}
        >
          <p
            className={`text-xs font-bold uppercase tracking-widest mb-3 transition-colors duration-300`}
            style={{ color: isLight ? "#8b5cf6" : "#c084fc" }}
          >
            Send Method
          </p>
          <select
            name="send_method"
            value={form.send_method || "0"}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="0">None</option>
            <option value="1">Send Details</option>
            <option value="2">Send PDF</option>
            <option value="3">Send Details and PDF</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div
          className="flex gap-3 pt-2 transition-colors duration-300"
          style={{ borderTop: p.borderDivider }}
        >
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 font-semibold rounded-lg transition text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: loading
                ? isLight
                  ? "#cbd5e1"
                  : "#1e3a5f"
                : p.buttonPrimary,
              boxShadow: loading ? "none" : p.buttonPrimaryShadow,
            }}
          >
            {loading
              ? "Saving..."
              : form.op_num
                ? "Update"
                : "Save Consultation"}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`flex-1 px-6 py-3 font-semibold rounded-lg transition ${p.buttonSecondaryText}`}
            style={{
              background: p.buttonSecondaryBg,
              border: p.buttonSecondaryBorder,
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default OPBill;
