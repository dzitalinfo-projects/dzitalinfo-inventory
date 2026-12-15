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
import {
  FiPlus,
  FiTrash2,
  FiX,
  FiCheck,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import ReactDOM from "react-dom";
import { useTheme } from "../context/ThemeContext";

const currentUser = {
  id: parseInt(localStorage.getItem("user_id")) || 0,
  name: localStorage.getItem("user_name") || "System",
};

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
  dropdownItemText: isLight ? "#1e293b" : "#cbd5e1",
  dropdownItemActiveBg: isLight ? "rgba(2,132,199,0.10)" : "#1a3358",
  dropdownItemActiveText: isLight ? "#0369a1" : "#e2e8f0",
  dropdownItemActiveBorder: isLight ? "#0284c7" : "#0ea5e9",
  arrowBg: isLight ? "#f1f5f9" : "#0d1e38",
  arrowBorder: isLight ? "#cbd5e1" : "#1e3a5f",
  arrowColor: isLight ? "#64748b" : "#94a3b8",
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

function DropdownList({
  items,
  highlight,
  onSelect,
  onHighlight,
  isLight,
  renderItem,
}) {
  const p = getThemePalette(isLight);
  return (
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
      {items.map((item, idx) => {
        const isActive = idx === highlight;
        return (
          <div
            key={item.id ?? idx}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            onMouseEnter={() => onHighlight(idx)}
            style={{
              padding: "10px 14px",
              cursor: "pointer",
              background: isActive ? p.dropdownItemActiveBg : "transparent",
              borderBottom: isLight ? "1px solid #e8eef5" : "1px solid #0d1720",
              borderLeft: `4px solid ${isActive ? p.dropdownItemActiveBorder : "transparent"}`,
              transition: "background 0.12s ease, border-color 0.12s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            {renderItem(item, isActive, p)}
          </div>
        );
      })}
    </div>
  );
}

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
              background: isActive ? p.dropdownItemActiveBg : "transparent",
              borderBottom: isLight ? "1px solid #e2e8f0" : "1px solid #0d1720",
              borderLeft: `4px solid ${isActive ? p.dropdownItemActiveBorder : "transparent"}`,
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
                  ? p.dropdownItemActiveText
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
  const p = getThemePalette(isLight);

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
  const [paymentModes, setPaymentModes] = useState([]);

  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [deptLoading, setDeptLoading] = useState(true);
  const [sourceLoading, setSourceLoading] = useState(true);
  const [typeLoading, setTypeLoading] = useState(true);
  const [referByLoading, setReferByLoading] = useState(true);
  const [paymentModesLoading, setPaymentModesLoading] = useState(true);

  const [filteredReferBy, setFilteredReferBy] = useState([]);
  const [showReferByDropdown, setShowReferByDropdown] = useState(false);
  const [referByHighlight, setReferByHighlight] = useState(-1);

  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [doctorHighlight, setDoctorHighlight] = useState(-1);

  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [departmentHighlight, setDepartmentHighlight] = useState(-1);

  const [filteredOpSources, setFilteredOpSources] = useState([]);
  const [showOpSourceDropdown, setShowOpSourceDropdown] = useState(false);
  const [opSourceHighlight, setOpSourceHighlight] = useState(-1);

  const [filteredOpTypes, setFilteredOpTypes] = useState([]);
  const [showOpTypeDropdown, setShowOpTypeDropdown] = useState(false);
  const [opTypeHighlight, setOpTypeHighlight] = useState(-1);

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
    height: "",
    temperature: "",
    pulse: "",
    observation: "",
    diagnosis: "",
    treatment: "",
    follow_up_required: false,
    follow_up_date: "",
    consultation_amount: "",
    discount_percent: "",
    payment_mode: "",
    cash: "",
    online_cash: "",
    send_method: "0",
    medicines: [],
    created_by_id: currentUser.id,
    created_by_name: currentUser.name,
    updated_by_id: currentUser.id,
    updated_by_name: currentUser.name,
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

  // ✅ FETCH PAYMENT MODES
  useEffect(() => {
    axios
      .get(`${API_BASE}/payment_modes.php?action=get`, { timeout: 5000 })
      .then((res) => {
        const data = res.data?.data || res.data || [];
        const active = Array.isArray(data)
          ? data.filter((m) => m.status === 1 || m.status === "1")
          : [];
        setPaymentModes(active);
      })
      .catch(() => setPaymentModes([]))
      .finally(() => setPaymentModesLoading(false));
  }, []);

  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=doctors&all=1`, { timeout: 5000 })
      .then((res) =>
        setDoctors(Array.isArray(res.data) ? res.data : res.data?.data || []),
      )
      .catch(() => setDoctors([]))
      .finally(() => setDoctorsLoading(false));
  }, []);

  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=departments&all=1`, {
        timeout: 5000,
      })
      .then((res) =>
        setDepartments(
          Array.isArray(res.data) ? res.data : res.data?.data || [],
        ),
      )
      .catch(() => setDepartments([]))
      .finally(() => setDeptLoading(false));
  }, []);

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

  useEffect(() => {
    Promise.all([
      axios.get(`${API_BASE}/referby.php?action=get`, { timeout: 5000 }),
      axios.get(`${API_BASE}/CaseDetails.php?table=doctors&all=1`, {
        timeout: 5000,
      }),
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

  useEffect(() => {
    axios
      .get(`${API_BASE}/get_purchased_products.php`, { timeout: 5000 })
      .then((res) => {
        const d = res.data?.data || (Array.isArray(res.data) ? res.data : []);
        setAllProducts(Array.isArray(d) ? d : []);
      })
      .catch(() => setAllProducts([]));
  }, []);

  useEffect(() => {
    if (!form.date_of_birth) return;
    const birthDate = new Date(form.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    setForm((prev) => ({ ...prev, age: age > 0 ? age.toString() : "" }));
  }, [form.date_of_birth]);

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
          patient_name: data.patient_name || data.customer_name || "",
          contact: data.contact || data.customer_mobile || "",
          address: data.address || data.customer_address || "",
          op_source: data.op_source || "",
          op_type: data.op_type || "",
          refer_by: data.refer_by || "",
          department: data.department || "",
          age: data.age || "",
          gender: data.gender || "M",
          blood_pressure: data.blood_pressure || "",
          weight: data.weight || "",
          height: data.height || "",
          temperature: data.temperature || "",
          pulse: data.pulse || "",
          observation: data.observation || "",
          diagnosis: data.diagnosis || "",
          treatment: data.treatment || "",
          follow_up_required: data.followup == 1,
          follow_up_date: data.followup_date || "",
          consultation_amount: data.amount || "",
          discount_percent: data.disc_per || "",
          payment_mode: data.payment_mode || "",
          cash: data.cash || "",
          online_cash: data.online_cash || "",
          send_method: (data.send_method || "0").toString(),
          medicines: meds,
          updated_by_id: currentUser.id,
          updated_by_name: currentUser.name,
        }));
      })
      .catch((err) => setError("Failed to load OP bill: " + err.message))
      .finally(() => setLoading(false));
  }, [op_num]);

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

  // DEPARTMENT
  const handleDepartmentChange = (e) => {
    handleChange(e);
    const value = e.target.value;
    if (!value.trim()) {
      setFilteredDepartments([]);
      setShowDepartmentDropdown(false);
      return;
    }
    const filtered = departments.filter((d) =>
      (d.name || "").toLowerCase().includes(value.toLowerCase()),
    );
    setFilteredDepartments(filtered);
    setShowDepartmentDropdown(filtered.length > 0);
    setDepartmentHighlight(filtered.length > 0 ? 0 : -1);
  };
  const toggleDepartmentDropdown = () => {
    if (showDepartmentDropdown) {
      setShowDepartmentDropdown(false);
      return;
    }
    setFilteredDepartments(departments);
    setDepartmentHighlight(-1);
    setShowDepartmentDropdown(departments.length > 0);
  };
  const selectDepartment = (dept) => {
    setForm((prev) => ({ ...prev, department: dept.name }));
    setShowDepartmentDropdown(false);
    setFilteredDepartments([]);
    setDepartmentHighlight(-1);
  };
  const handleDepartmentKeyDown = (e) => {
    if (!showDepartmentDropdown || !filteredDepartments.length) {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowDepartmentDropdown(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDepartmentHighlight((p) =>
        Math.min(p + 1, filteredDepartments.length - 1),
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDepartmentHighlight((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter" && departmentHighlight >= 0) {
      e.preventDefault();
      selectDepartment(filteredDepartments[departmentHighlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowDepartmentDropdown(false);
    }
  };

  // DOCTOR
  const getDoctorPool = useCallback(
    (deptName) => {
      if (!deptName) return doctors;
      const dept = departments.find((d) => d.name === deptName);
      if (!dept) return doctors;
      return doctors.filter((doc) => doc.department_id == dept.id);
    },
    [doctors, departments],
  );
  const handleDoctorChange = (e) => {
    handleChange(e);
    const value = e.target.value;
    if (!value.trim()) {
      setFilteredDoctors([]);
      setShowDoctorDropdown(false);
      return;
    }
    const pool = getDoctorPool(form.department);
    const filtered = pool.filter((doc) =>
      (doc.name || "").toLowerCase().includes(value.toLowerCase()),
    );
    setFilteredDoctors(filtered);
    setShowDoctorDropdown(filtered.length > 0);
    setDoctorHighlight(filtered.length > 0 ? 0 : -1);
  };
  const toggleDoctorDropdown = () => {
    if (showDoctorDropdown) {
      setShowDoctorDropdown(false);
      return;
    }
    const pool = getDoctorPool(form.department);
    setFilteredDoctors(pool);
    setDoctorHighlight(-1);
    setShowDoctorDropdown(pool.length > 0);
  };
  const selectDoctor = (doc) => {
    setForm((prev) => ({ ...prev, doctor_name: doc.name }));
    setShowDoctorDropdown(false);
    setFilteredDoctors([]);
    setDoctorHighlight(-1);
  };
  const handleDoctorKeyDown = (e) => {
    if (!showDoctorDropdown || !filteredDoctors.length) {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowDoctorDropdown(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDoctorHighlight((p) => Math.min(p + 1, filteredDoctors.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDoctorHighlight((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter" && doctorHighlight >= 0) {
      e.preventDefault();
      selectDoctor(filteredDoctors[doctorHighlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowDoctorDropdown(false);
    }
  };

  // OP SOURCE
  const handleOpSourceChange = (e) => {
    handleChange(e);
    const val = e.target.value;
    if (!val.trim()) {
      setFilteredOpSources([]);
      setShowOpSourceDropdown(false);
      return;
    }
    const f = opSources.filter((s) =>
      s.name.toLowerCase().includes(val.toLowerCase()),
    );
    setFilteredOpSources(f);
    setShowOpSourceDropdown(f.length > 0);
    setOpSourceHighlight(f.length > 0 ? 0 : -1);
  };
  const toggleOpSourceDropdown = () => {
    if (showOpSourceDropdown) {
      setShowOpSourceDropdown(false);
      return;
    }
    setFilteredOpSources(opSources);
    setOpSourceHighlight(-1);
    setShowOpSourceDropdown(opSources.length > 0);
  };
  const selectOpSource = (s) => {
    setForm((prev) => ({ ...prev, op_source: s.name }));
    setShowOpSourceDropdown(false);
    setFilteredOpSources([]);
    setOpSourceHighlight(-1);
  };
  const handleOpSourceKeyDown = (e) => {
    if (!showOpSourceDropdown || !filteredOpSources.length) {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowOpSourceDropdown(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpSourceHighlight((p) =>
        Math.min(p + 1, filteredOpSources.length - 1),
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpSourceHighlight((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter" && opSourceHighlight >= 0) {
      e.preventDefault();
      selectOpSource(filteredOpSources[opSourceHighlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowOpSourceDropdown(false);
    }
  };

  // OP TYPE
  const handleOpTypeChange = (e) => {
    handleChange(e);
    const val = e.target.value;
    if (!val.trim()) {
      setFilteredOpTypes([]);
      setShowOpTypeDropdown(false);
      return;
    }
    const f = opTypes.filter((t) =>
      t.name.toLowerCase().includes(val.toLowerCase()),
    );
    setFilteredOpTypes(f);
    setShowOpTypeDropdown(f.length > 0);
    setOpTypeHighlight(f.length > 0 ? 0 : -1);
  };
  const toggleOpTypeDropdown = () => {
    if (showOpTypeDropdown) {
      setShowOpTypeDropdown(false);
      return;
    }
    setFilteredOpTypes(opTypes);
    setOpTypeHighlight(-1);
    setShowOpTypeDropdown(opTypes.length > 0);
  };
  const selectOpType = (t) => {
    setForm((prev) => ({ ...prev, op_type: t.name }));
    setShowOpTypeDropdown(false);
    setFilteredOpTypes([]);
    setOpTypeHighlight(-1);
  };
  const handleOpTypeKeyDown = (e) => {
    if (!showOpTypeDropdown || !filteredOpTypes.length) {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowOpTypeDropdown(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpTypeHighlight((p) => Math.min(p + 1, filteredOpTypes.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpTypeHighlight((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter" && opTypeHighlight >= 0) {
      e.preventDefault();
      selectOpType(filteredOpTypes[opTypeHighlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowOpTypeDropdown(false);
    }
  };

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
  }, [
    medicineSearch,
    medicineDays,
    medicineUnits,
    medicineRemark,
    medicineTiming,
  ]);

  const removeMedicine = useCallback((id) => {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((m) => m.id !== id),
    }));
  }, []);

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
        height: form.height || "",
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
        payment_mode: form.payment_mode || "",
        cash: parseFloat(form.cash) || 0,
        online_cash: parseFloat(form.online_cash) || 0,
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
  const arrowBtnStyle = {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "36px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    background: p.arrowBg,
    borderLeft: `1px solid ${p.arrowBorder}`,
    borderRadius: "0 8px 8px 0",
    color: p.arrowColor,
    transition: "background 0.15s",
    zIndex: 2,
  };

  // ✅ CORRECT PAYMENT MODE LOGIC
  const selectedPaymentMode = paymentModes.find(
    (m) => m.id === parseInt(form.payment_mode),
  );
  const isCashMode =
    selectedPaymentMode &&
    selectedPaymentMode.name.toLowerCase().includes("cash");
  const showOnlineField = form.payment_mode && !isCashMode;

  if (loading && form.op_num === "" && op_num) {
    return (
      <div
        className={`min-h-screen ${p.textPrimary} flex items-center justify-center p-4`}
        style={{ background: p.pageBg }}
      >
        <div className="text-center">
          <div
            className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4"
            style={{ borderColor: isLight ? "#0284c7" : "#3b82f6" }}
          />
          <p className={p.textSecondary}>Loading OP Bill...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${p.textPrimary} p-6 md:p-8 transition-colors duration-300`}
      style={{ background: p.pageBg, fontFamily: "'Inter', sans-serif" }}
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
          className="mb-4 p-3 rounded-lg text-sm flex items-center justify-between"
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
          className="mb-4 p-3 rounded-lg text-sm flex items-center justify-between"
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
        {/* Section 1: Top Row */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #f59e0b",
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {/* Date */}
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

            {/* Department */}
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
                <div className="relative">
                  <input
                    type="text"
                    name="department"
                    value={form.department}
                    onChange={handleDepartmentChange}
                    onKeyDown={handleDepartmentKeyDown}
                    onBlur={() =>
                      setTimeout(() => setShowDepartmentDropdown(false), 160)
                    }
                    className={inputClass}
                    placeholder="Type or select..."
                    autoComplete="off"
                    style={{ paddingRight: "38px" }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleDepartmentDropdown();
                    }}
                    style={arrowBtnStyle}
                  >
                    {showDepartmentDropdown ? (
                      <FiChevronUp size={15} />
                    ) : (
                      <FiChevronDown size={15} />
                    )}
                  </button>
                  {showDepartmentDropdown && filteredDepartments.length > 0 && (
                    <DropdownList
                      items={filteredDepartments}
                      highlight={departmentHighlight}
                      onSelect={selectDepartment}
                      onHighlight={setDepartmentHighlight}
                      isLight={isLight}
                      renderItem={(dept, isActive, pal) => (
                        <span
                          style={{
                            color: isActive
                              ? pal.dropdownItemActiveText
                              : pal.dropdownItemText,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {dept.name}
                        </span>
                      )}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Doctor */}
            <div>
              <label className={p.labelClass}>
                Doctor <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="doctor_name"
                  value={form.doctor_name}
                  onChange={handleDoctorChange}
                  onKeyDown={handleDoctorKeyDown}
                  onBlur={() =>
                    setTimeout(() => setShowDoctorDropdown(false), 160)
                  }
                  className={inputClass}
                  placeholder="Type or select..."
                  autoComplete="off"
                  required
                  style={{ paddingRight: "38px" }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    toggleDoctorDropdown();
                  }}
                  style={arrowBtnStyle}
                >
                  {showDoctorDropdown ? (
                    <FiChevronUp size={15} />
                  ) : (
                    <FiChevronDown size={15} />
                  )}
                </button>
                {showDoctorDropdown && filteredDoctors.length > 0 && (
                  <DropdownList
                    items={filteredDoctors}
                    highlight={doctorHighlight}
                    onSelect={selectDoctor}
                    onHighlight={setDoctorHighlight}
                    isLight={isLight}
                    renderItem={(doc, isActive, pal) => (
                      <div>
                        <div
                          style={{
                            color: isActive
                              ? pal.dropdownItemActiveText
                              : pal.dropdownItemText,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {doc.name}
                        </div>
                        {doc.mobile_number && (
                          <div
                            style={{
                              fontSize: 11,
                              color: pal.dropdownItemText,
                              opacity: 0.55,
                              marginTop: 2,
                            }}
                          >
                            {doc.mobile_number}
                          </div>
                        )}
                      </div>
                    )}
                  />
                )}
              </div>
            </div>

            {/* OP Source */}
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
                <div className="relative">
                  <input
                    type="text"
                    name="op_source"
                    value={form.op_source}
                    onChange={handleOpSourceChange}
                    onKeyDown={handleOpSourceKeyDown}
                    onBlur={() =>
                      setTimeout(() => setShowOpSourceDropdown(false), 160)
                    }
                    className={inputClass}
                    placeholder="Type or select..."
                    autoComplete="off"
                    style={{ paddingRight: "38px" }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleOpSourceDropdown();
                    }}
                    style={arrowBtnStyle}
                  >
                    {showOpSourceDropdown ? (
                      <FiChevronUp size={15} />
                    ) : (
                      <FiChevronDown size={15} />
                    )}
                  </button>
                  {showOpSourceDropdown && filteredOpSources.length > 0 && (
                    <DropdownList
                      items={filteredOpSources}
                      highlight={opSourceHighlight}
                      onSelect={selectOpSource}
                      onHighlight={setOpSourceHighlight}
                      isLight={isLight}
                      renderItem={(s, isActive, pal) => (
                        <span
                          style={{
                            color: isActive
                              ? pal.dropdownItemActiveText
                              : pal.dropdownItemText,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {s.name}
                        </span>
                      )}
                    />
                  )}
                </div>
              )}
            </div>

            {/* OP Type */}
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
                <div className="relative">
                  <input
                    type="text"
                    name="op_type"
                    value={form.op_type}
                    onChange={handleOpTypeChange}
                    onKeyDown={handleOpTypeKeyDown}
                    onBlur={() =>
                      setTimeout(() => setShowOpTypeDropdown(false), 160)
                    }
                    className={inputClass}
                    placeholder="Type or select..."
                    autoComplete="off"
                    style={{ paddingRight: "38px" }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleOpTypeDropdown();
                    }}
                    style={arrowBtnStyle}
                  >
                    {showOpTypeDropdown ? (
                      <FiChevronUp size={15} />
                    ) : (
                      <FiChevronDown size={15} />
                    )}
                  </button>
                  {showOpTypeDropdown && filteredOpTypes.length > 0 && (
                    <DropdownList
                      items={filteredOpTypes}
                      highlight={opTypeHighlight}
                      onSelect={selectOpType}
                      onHighlight={setOpTypeHighlight}
                      isLight={isLight}
                      renderItem={(t, isActive, pal) => (
                        <span
                          style={{
                            color: isActive
                              ? pal.dropdownItemActiveText
                              : pal.dropdownItemText,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {t.name}
                        </span>
                      )}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Refer By */}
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
                      setTimeout(() => setShowReferByDropdown(false), 160)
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
                    <DropdownList
                      items={filteredReferBy}
                      highlight={referByHighlight}
                      onSelect={(item) => {
                        setForm((prev) => ({ ...prev, refer_by: item.name }));
                        setShowReferByDropdown(false);
                      }}
                      onHighlight={setReferByHighlight}
                      isLight={isLight}
                      renderItem={(item, isActive, pal) => (
                        <>
                          <span
                            style={{
                              color: isActive
                                ? pal.dropdownItemActiveText
                                : pal.dropdownItemText,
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
                        </>
                      )}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Patient Info */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #0284c7" : "4px solid #3b82f6",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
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
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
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

        {/* Section 3: Vital Signs */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{ background: p.sectionBg, border: p.sectionBorder }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: p.sectionHeadColor }}
          >
            Vital Signs
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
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
              <label className={p.labelClass}>Height</label>
              <div className="relative">
                <input
                  type="number"
                  name="height"
                  value={form.height}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="0.0"
                  step="0.1"
                  min="0"
                />
                <span
                  className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                >
                  cm
                </span>
              </div>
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

        {/* Section 4: Clinical Assessment */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #16a34a" : "4px solid #22c55e",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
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

        {/* Section 5: Medicines */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #a855f7",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: isLight ? "#a855f7" : "#c084fc" }}
          >
            Prescribed Medicines
          </p>

          <div
            className="space-y-3 mb-4 pb-4"
            style={{ borderBottom: p.borderDivider }}
          >
            {/* ROW 1 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 relative">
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
              <div className="md:col-span-2">
                <label className={p.labelClass}>Units</label>
                <input
                  type="text"
                  value={medicineUnits}
                  onChange={(e) => setMedicineUnits(e.target.value)}
                  className={inputClass}
                  placeholder="Auto-filled"
                />
              </div>
              <div className="md:col-span-2">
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
              <div className="md:col-span-3">
                <label className={p.labelClass}>
                  Remark{" "}
                  <span className={`text-xs ${p.textWeak}`}>(Optional)</span>
                </label>
                <input
                  type="text"
                  value={medicineRemark}
                  onChange={(e) => setMedicineRemark(e.target.value)}
                  className={inputClass}
                  placeholder="e.g., Take after food..."
                />
              </div>
            </div>

            {/* ROW 2 */}
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`text-xs font-semibold uppercase tracking-wide shrink-0 ${p.textMuted}`}
              >
                Timing <span className="text-red-400">*</span>
              </span>
              <div className="flex flex-wrap gap-2 flex-1">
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
              <button
                type="button"
                onClick={addMedicine}
                className="px-5 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 text-white shrink-0"
                style={{
                  background: p.buttonPrimary,
                  boxShadow: p.buttonPrimaryShadow,
                }}
              >
                <FiPlus size={16} /> Add Medicine
              </button>
            </div>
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
                          fontSize: "11px",
                          marginTop: "4px",
                          color: isLight ? "#94a3b8" : "#64748b",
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

        {/* Section 6: Follow-up */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{ background: p.sectionBg, border: p.sectionBorder }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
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

        {/* Section 7: Fee & Payment */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: isLight ? "4px solid #d97706" : "4px solid #f59e0b",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: isLight ? "#d97706" : "#fbbf24" }}
          >
            Fee, Discount & Payment
          </p>

          {/* Consultation Fee, Discount, Final Amount */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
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
              <label className={p.labelClass}>Discount Amount</label>
              <div
                className={`w-full border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between ${p.inputBg}`}
              >
                <span className={p.textMuted}>₹</span>
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: "14px",
                    color: isLight ? "#ea580c" : "#f97316",
                  }}
                >
                  {finalAmountData.discountAmount.toFixed(2)}
                </span>
              </div>
            </div>
            <div>
              <label className={p.labelClass}>Final Amount</label>
              <div
                className={`w-full border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between ${p.inputBg}`}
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

          <div className="pt-3" style={{ borderTop: p.borderDivider }}>
            <p
              className="text-xs font-bold uppercase tracking-widest mb-3"
              style={{ color: isLight ? "#d97706" : "#fbbf24" }}
            >
              Payment Details
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Payment Mode */}
              <div>
                <label className={p.labelClass}>Payment Mode</label>
                {paymentModesLoading ? (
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
                    name="payment_mode"
                    value={form.payment_mode}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select Payment Mode</option>
                    {paymentModes.map((mode) => (
                      <option key={mode.id} value={mode.id}>
                        {mode.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Cash Amount (Always visible) */}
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

              {/* Online Cash (Only if NOT cash mode) */}
              {showOnlineField && (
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

        {/* Section 8: Send Method */}
        <div
          className="rounded-xl p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #8b5cf6",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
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
            <option value="1">YES</option>
            <option value="2">NO</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2" style={{ borderTop: p.borderDivider }}>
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
