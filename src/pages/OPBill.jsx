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
import { FiX, FiCheck, FiChevronDown, FiChevronUp } from "react-icons/fi";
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
            }}
          >
            {renderItem(item, isActive, p)}
          </div>
        );
      })}
    </div>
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
  const [doctorsLoading, setDoctorsLoading] = useState(true);

  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [doctorHighlight, setDoctorHighlight] = useState(-1);

  const [form, setForm] = useState({
    op_num: "",
    bill_no: "",
    token_number: "",
    date: new Date().toISOString().split("T")[0],
    date_of_birth: "",
    doctor_name: "",
    patient_name: "",
    age: "",
    gender: "M",
    contact: "",
    address: "",
    blood_pressure: "",
    weight: "",
    height: "",
    temperature: "",
    pulse: "",
    spo2: "",
    br: "",
    observation: "",
    diagnosis: "",
    treatment: "",
    follow_up_required: false,
    follow_up_date: "",
    created_by_id: currentUser.id,
    created_by_name: currentUser.name,
    updated_by_id: currentUser.id,
    updated_by_name: currentUser.name,
  });

  // FETCH DOCTORS
  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=doctors&all=1`, { timeout: 5000 })
      .then((res) =>
        setDoctors(Array.isArray(res.data) ? res.data : res.data?.data || []),
      )
      .catch(() => setDoctors([]))
      .finally(() => setDoctorsLoading(false));
  }, []);

  // AUTO-CALCULATE AGE
  useEffect(() => {
    if (!form.date_of_birth) return;
    const birthDate = new Date(form.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    setForm((prev) => ({ ...prev, age: age > 0 ? age.toString() : "" }));
  }, [form.date_of_birth]);

  // GENERATE NEXT BILL NUMBER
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

  // LOAD EXISTING OP BILL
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
          age: data.age || "",
          gender: data.gender || "M",
          blood_pressure: data.blood_pressure || "",
          weight: data.weight || "",
          height: data.height || "",
          temperature: data.temperature || "",
          pulse: data.pulse || "",
          spo2: data.spo2 || "",
          br: data.br || "",
          observation: data.observation || "",
          diagnosis: data.diagnosis || "",
          treatment: data.treatment || "",
          follow_up_required: data.followup == 1,
          follow_up_date: data.followup_date || "",
          updated_by_id: currentUser.id,
          updated_by_name: currentUser.name,
        }));
      })
      .catch((err) => setError("Failed to load OP bill: " + err.message))
      .finally(() => setLoading(false));
  }, [op_num]);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }, []);

  // DOCTOR DROPDOWN
  const handleDoctorChange = (e) => {
    handleChange(e);
    const value = e.target.value;
    if (!value.trim()) {
      setFilteredDoctors([]);
      setShowDoctorDropdown(false);
      return;
    }
    const filtered = doctors.filter((doc) =>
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
    setFilteredDoctors(doctors);
    setDoctorHighlight(-1);
    setShowDoctorDropdown(doctors.length > 0);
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
      const res = await axios.post(`${API_BASE}/opbill.php`, {
        op_num: form.op_num || "",
        bill_no: form.bill_no || "0",
        token_number: form.token_number || "",
        date: form.date,
        date_of_birth: form.date_of_birth || "",
        doctor_name: form.doctor_name,
        patient_name: form.patient_name,
        age: form.age || "",
        gender: form.gender || "M",
        contact: form.contact || "",
        address: form.address || "",
        blood_pressure: form.blood_pressure || "",
        weight: form.weight || "",
        height: form.height || "",
        temperature: form.temperature || "",
        pulse: form.pulse || "",
        spo2: form.spo2 || "",
        br: form.br || "",
        observation: form.observation || "",
        diagnosis: form.diagnosis || "",
        treatment: form.treatment || "",
        follow_up_required: form.follow_up_required ? 1 : 0,
        follow_up_date: form.follow_up_date || "",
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
      className={`min-h-screen ${p.textPrimary} p-4 sm:p-6 md:p-8 transition-colors duration-300`}
      style={{ background: p.pageBg, fontFamily: "'Inter', sans-serif" }}
    >
      {/* HEADER */}
      <div
        className="mb-6 md:mb-8 rounded-xl p-4 sm:p-6"
        style={{
          background: p.headerBg,
          border: p.headerBorder,
          boxShadow: p.headerShadow,
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              OP Consultation
            </h1>
            <p className={`text-xs sm:text-sm ${p.textSecondary} mt-1`}>
              {form.op_num
                ? "Edit patient consultation record"
                : "Create new patient consultation record"}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8">
            {form.token_number &&
              form.token_number !== undefined &&
              form.token_number !== null && (
                <div className="text-left sm:text-right">
                  <p
                    className={`text-xs font-semibold uppercase tracking-widest ${p.textMuted}`}
                  >
                    Token
                  </p>
                  <p
                    className="text-3xl sm:text-4xl font-black"
                    style={{ color: p.tokenColor, lineHeight: 1 }}
                  >
                    #{form.token_number}
                  </p>
                </div>
              )}
            {form.bill_no && (
              <div className="text-left sm:text-right">
                <p
                  className={`text-xs font-semibold uppercase tracking-widest ${p.textMuted}`}
                >
                  Bill No.
                </p>
                <p
                  className="text-base sm:text-lg font-bold break-all"
                  style={{ color: p.billColor }}
                >
                  {form.bill_no}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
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

      {/* ERROR MESSAGE */}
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

      <form onSubmit={handleSubmit} className="space-y-4 md:space-y-5">
        {/* SECTION 1: APPOINTMENT DETAILS */}
        <div
          className="rounded-xl p-4 sm:p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #f59e0b",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: p.sectionHeadColor }}
          >
            Appointment Details
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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

            {/* Doctor */}
            <div className="sm:col-span-2 md:col-span-1">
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
          </div>
        </div>

        {/* SECTION 2: PATIENT INFORMATION */}
        <div
          className="rounded-xl p-4 sm:p-5 transition-colors duration-300"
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label className={p.labelClass}>
                  DOB{" "}
                  <span className={`text-xs ${p.textWeak}`}>(optional)</span>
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
                  placeholder="Enter age"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={p.labelClass}>Contact</label>
                <input
                  type="text"
                  name="contact"
                  value={form.contact}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Phone number"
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

        {/* SECTION 3: VITAL SIGNS */}
        <div
          className="rounded-xl p-4 sm:p-5 transition-colors duration-300"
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
            Vital Signs
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-3">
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
              <label className={p.labelClass}>SpO2</label>
              <div className="relative">
                <input
                  type="number"
                  name="spo2"
                  value={form.spo2}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="98"
                  min="0"
                  max="100"
                />
                <span
                  className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                >
                  %
                </span>
              </div>
            </div>

            <div>
              <label className={p.labelClass}>B.R.</label>
              <div className="relative">
                <input
                  type="number"
                  name="br"
                  value={form.br}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="16"
                  min="0"
                />
                <span
                  className={`absolute right-3 top-2.5 text-xs ${p.textMuted}`}
                >
                  /min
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

        {/* SECTION 4: CLINICAL NOTES */}
        <div
          className="rounded-xl p-4 sm:p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
            borderLeft: "4px solid #8b5cf6",
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: isLight ? "#8b5cf6" : "#d8b4fe" }}
          >
            Clinical Notes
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

        {/* SECTION 5: FOLLOW-UP */}
        <div
          className="rounded-xl p-4 sm:p-5 transition-colors duration-300"
          style={{
            background: p.sectionBg,
            border: p.sectionBorder,
          }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: p.sectionHeadColor }}
          >
            Follow-up
          </p>
          <div className="flex flex-col sm:flex-row sm:items-end sm:gap-6 gap-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="follow_up_required"
                checked={form.follow_up_required}
                onChange={handleChange}
                className="w-4 h-4 rounded accent-blue-500"
              />
              <span className={`text-sm font-medium ${p.textSecondary}`}>
                Schedule follow-up
              </span>
            </label>
            {form.follow_up_required && (
              <div className="sm:min-w-max">
                <label className={p.labelClass}>Date</label>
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

        {/* ACTION BUTTONS */}
        <div
          className="flex flex-col sm:flex-row gap-3 pt-2"
          style={{ borderTop: p.borderDivider }}
        >
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 sm:px-6 py-3 font-semibold rounded-lg transition text-white disabled:opacity-50 disabled:cursor-not-allowed"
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
                ? "Update Consultation"
                : "Save Consultation"}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`flex-1 px-4 sm:px-6 py-3 font-semibold rounded-lg transition ${p.buttonSecondaryText}`}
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
