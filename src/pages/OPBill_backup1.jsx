import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import { FiPlus, FiTrash2, FiX, FiCheck } from "react-icons/fi";
import ReactDOM from "react-dom";

// ✅ FIX: Moved outside component to prevent infinite re-render loop
const currentUser = JSON.parse(
  localStorage.getItem("user") || '{"id": 0, "name": "System"}',
);

// ✅ PRODUCT DROPDOWN COMPONENT - SIMPLIFIED: Shows only Name + Unit
function ProductDropdown({
  items,
  highlight,
  anchorRef,
  onSelect,
  visible,
  onHighlightChange,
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
  }, [visible, items.length]);

  useEffect(() => {
    if (!dropRef.current || highlight < 0) return;
    const el = dropRef.current.querySelector(`[data-hi="${highlight}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  if (!visible || !items.length || !pos) return null;

  return ReactDOM.createPortal(
    <div
      ref={dropRef}
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 99999,
        background: "#0f1923",
        border: "1px solid #1e3148",
        borderRadius: 8,
        boxShadow: "0 8px 24px rgba(0,0,0,0.7)",
        maxHeight: 300,
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {items.map((prod, i) => {
        const isActive = i === highlight;
        const productName = prod.name || prod.product_name || "Unknown";
        const uom = prod.uom || prod.unit || "pcs";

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
              background: isActive ? "#1e3a5f" : "transparent",
              borderBottom: "1px solid #0d1720",
              borderLeft: `4px solid ${isActive ? "#0ea5e9" : "transparent"}`,
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            {/* Product Name only */}
            <span
              style={{
                color: isActive ? "#f1f5f9" : "#cbd5e1",
                fontSize: 13,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
              }}
            >
              {productName}
            </span>

            {/* Unit Badge only */}
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "#93c5fd",
                background: "#0f2744",
                padding: "2px 8px",
                borderRadius: 4,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {uom}
            </span>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

const OPBill = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const op_num = new URLSearchParams(location.search).get("op_num");

  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    op_num: "",
    bill_no: "",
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
    temperature: "",
    pulse: "",
    observation: "",
    diagnosis: "",
    treatment: "",
    follow_up_required: false,
    follow_up_date: "",
    consultation_amount: "",
    send_method: "0",
    medicines: [],
    created_by_id: currentUser?.id || 0,
    created_by_name: currentUser?.name || "System",
    updated_by_id: currentUser?.id || 0,
    updated_by_name: currentUser?.name || "System",
  });

  const [doctors, setDoctors] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicineQty, setMedicineQty] = useState("");
  const [medicineUnits, setMedicineUnits] = useState("");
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

  // ======================== FETCH DOCTORS ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=doctors`)
      .then((res) => {
        setDoctors(res.data || []);
      })
      .catch((err) => console.error("Error loading doctors:", err));
  }, []);

  // ✅ FETCH PURCHASED PRODUCTS
  useEffect(() => {
    axios
      .get(`${API_BASE}/get_purchased_products.php`)
      .then((res) => {
        const prodList =
          res.data?.data || (Array.isArray(res.data) ? res.data : []);
        setAllProducts(prodList);
      })
      .catch((err) => console.error("Error loading products:", err));
  }, []);

  // ✅ AUTO-CALCULATE AGE FROM DOB
  useEffect(() => {
    if (form.date_of_birth) {
      const birthDate = new Date(form.date_of_birth);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        calculatedAge--;
      }
      setForm((prev) => ({
        ...prev,
        age: calculatedAge > 0 ? calculatedAge.toString() : "",
      }));
    }
  }, [form.date_of_birth]);

  const handleAgeChange = (ageValue) => {
    setForm((prev) => ({ ...prev, age: ageValue }));
  };

  // ✅ SEARCH MEDICINE - filter from purchased products
  const searchMedicine = (q) => {
    setMedicineSearch(q);
    if (!q.trim()) {
      setFilteredProducts([]);
      setShowMedicineDropdown(false);
      return;
    }

    const ql = q.toLowerCase();
    const filtered = allProducts
      .filter((p) => {
        const name = (p.name || p.product_name || "").toLowerCase();
        return name.includes(ql);
      })
      .slice(0, 30);

    setFilteredProducts(filtered);
    setShowMedicineDropdown(filtered.length > 0);
    setMedicineHighlight(filtered.length > 0 ? 0 : -1);
  };

  // ✅ SELECT PRODUCT - store only clean name and unit
  const selectMedicineProduct = (product) => {
    const productName = product.name || product.product_name || "";
    const uom = product.uom || product.unit || "";

    setMedicineSearch(productName); // ✅ Only name, no "(unit)" appended
    setMedicineUnits(uom); // ✅ Unit stored separately
    setFilteredProducts([]);
    setShowMedicineDropdown(false);
    setMedicineHighlight(-1);

    setForm((prev) => ({
      ...prev,
      _selectedMedicineProduct: product,
    }));
  };

  // ✅ HANDLE MEDICINE KEYBOARD NAV
  const handleMedicineKeyDown = (e) => {
    if (!showMedicineDropdown || !filteredProducts.length) {
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        addMedicine();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setMedicineHighlight((p) => Math.min(p + 1, filteredProducts.length - 1));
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
  };

  // ======================== AUTO-GENERATE BILL NUMBER ========================
  useEffect(() => {
    if (op_num) return;
    axios
      .get(`${API_BASE}/opbill.php?next_bill=1`)
      .then((res) => {
        if (res.data.bill_no) {
          setForm((prev) => ({ ...prev, bill_no: res.data.bill_no }));
        }
      })
      .catch((err) => console.error("Error generating bill:", err));
  }, [op_num]);

  // ======================== LOAD EXISTING OP BILL ========================
  useEffect(() => {
    if (!op_num) return;

    setLoading(true);
    axios
      .get(`${API_BASE}/opbill.php?op_num=${op_num}`)
      .then((res) => {
        const data = res.data;

        if (!data || data.success === false) {
          setError("Failed to load OP bill");
          setLoading(false);
          return;
        }

        // ✅ Medicines now come from separate table (already parsed array)
        let medicinesList = Array.isArray(data.medicines) ? data.medicines : [];
        medicinesList = medicinesList.map((m, idx) => ({
          ...m,
          id: m.id || Date.now() + idx,
        }));

        setForm((prev) => ({
          ...prev,
          op_num: data.id || "",
          bill_no: data.bill_no || "",
          date: data.date || new Date().toISOString().split("T")[0],
          date_of_birth: data.date_of_birth || "",
          doctor_name: data.doctor_name || "",
          patient_name: data.patient_name || "",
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
          follow_up_required: data.followup == 1 ? true : false,
          follow_up_date: data.followup_date || "",
          consultation_amount: data.amount || "",
          send_method: (data.send_method || "0").toString(),
          medicines: medicinesList,
          updated_by_id: currentUser?.id || 0,
          updated_by_name: currentUser?.name || "System",
        }));

        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading OP bill:", err);
        setError("Failed to load OP bill: " + err.message);
        setLoading(false);
      });
  }, [op_num]);

  // ======================== HANDLE INPUT CHANGE ========================
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // ✅ HANDLE MEDICINE TIMING CHECKBOX
  const handleTimingChange = (timeSlot) => {
    setMedicineTiming((prev) => ({
      ...prev,
      [timeSlot]: !prev[timeSlot],
    }));
  };

  // ======================== ADD MEDICINE ========================
  const addMedicine = () => {
    if (!medicineSearch.trim() || !medicineQty) {
      setError("Medicine name and quantity required");
      return;
    }

    const hasAnyTiming = Object.values(medicineTiming).some((t) => t);
    if (!hasAnyTiming) {
      setError(
        "Please select at least one time slot (Morning, Afternoon, Evening, or Night)",
      );
      return;
    }

    // ✅ Build timing string
    const timingArray = [];
    if (medicineTiming.morning) timingArray.push("Morning");
    if (medicineTiming.afternoon) timingArray.push("Afternoon");
    if (medicineTiming.evening) timingArray.push("Evening");
    if (medicineTiming.night) timingArray.push("Night");
    const timingStr = timingArray.join(", ");

    // ✅ Store medicine_name and units cleanly
    const newMedicine = {
      id: Date.now(),
      medicine_name: medicineSearch.trim(), // ✅ Clean name only
      qty: medicineQty,
      units: medicineUnits, // ✅ Units stored separately
      timing: timingStr,
      product_id: form._selectedMedicineProduct?.product_id || null,
    };

    setForm((prev) => ({
      ...prev,
      medicines: [...prev.medicines, newMedicine],
    }));

    // Reset fields
    setMedicineSearch("");
    setMedicineQty("");
    setMedicineUnits("");
    setMedicineTiming({
      morning: false,
      afternoon: false,
      evening: false,
      night: false,
    });
    setError("");
    setFilteredProducts([]);
    setShowMedicineDropdown(false);
    setForm((prev) => ({ ...prev, _selectedMedicineProduct: null }));
  };

  // ======================== REMOVE MEDICINE ========================
  const removeMedicine = (id) => {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((m) => m.id !== id),
    }));
  };

  // ======================== HANDLE SUBMIT ========================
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
      // ✅ Clean medicines - only medicine_name, qty, units, timing, product_id
      const cleanMedicines = form.medicines.map((m) => ({
        medicine_name: m.medicine_name,
        qty: m.qty,
        units: m.units,
        timing: m.timing || "",
        product_id: m.product_id || null,
      }));

      const dbData = {
        op_num: form.op_num || "",
        bill_no: form.bill_no || "0",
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
        temperature: form.temperature || "",
        pulse: form.pulse || "",
        observation: form.observation || "",
        diagnosis: form.diagnosis || "",
        treatment: form.treatment || "",
        follow_up_required: form.follow_up_required ? 1 : 0,
        follow_up_date: form.follow_up_date || "",
        consultation_amount: Number(form.consultation_amount || 0),
        send_method: form.send_method || "0",
        medicines: cleanMedicines, // ✅ API sends to op_bill_medicines table
        created_by_id: form.created_by_id,
        created_by_name: form.created_by_name,
        updated_by_id: form.updated_by_id,
        updated_by_name: form.updated_by_name,
      };

      const res = await axios.post(`${API_BASE}/opbill.php`, dbData);

      if (res.data.success) {
        const msg = form.op_num
          ? "OP Bill updated successfully!"
          : "OP Bill created successfully!";

        setSuccessMsg(msg);
        const billNumber = res.data.bill_no || form.bill_no;

        setTimeout(() => {
          navigate(`/op-invoice/${billNumber}`);
        }, 1500);
      } else {
        setError(res.data.message || "Error saving OP bill");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Network error");
      console.error("Submit error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ======================== STYLES ========================
  const inputClass =
    "w-full bg-[#0a0f1e] border border-[#1e3a5f] rounded-lg px-3 py-2.5 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition";
  const labelClass =
    "block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5";
  const sectionHeadClass =
    "text-xs font-bold uppercase tracking-widest text-blue-400 mb-3";

  if (loading && form.op_num === "" && op_num) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#060d1f] via-[#0a1628] to-[#0d1f3c] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-300">Loading OP Bill...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen p-6 md:p-8"
      style={{
        background:
          "linear-gradient(135deg, #060d1f 0%, #0a1628 50%, #0d1f3c 100%)",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Header */}
      <div
        className="mb-8 pb-6 rounded-xl p-6"
        style={{
          background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
          border: "1px solid #1e3a5f",
          boxShadow: "0 4px 32px rgba(0,80,200,0.10)",
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              OP Consultation
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {form.op_num
                ? "Edit patient consultation record"
                : "Create new patient consultation record"}
            </p>
          </div>
          {form.bill_no && (
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                Bill No.
              </p>
              <p
                className="text-lg font-bold break-all"
                style={{ color: "#38bdf8" }}
              >
                {form.bill_no}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Success Message */}
      {successMsg && (
        <div
          className="mb-4 p-3 rounded-lg text-sm flex items-center justify-between"
          style={{
            background: "rgba(34,197,94,0.10)",
            border: "1px solid rgba(34,197,94,0.3)",
            color: "#86efac",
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

      {/* Error Message */}
      {error && (
        <div
          className="mb-4 p-3 rounded-lg text-sm flex items-center justify-between"
          style={{
            background: "rgba(239,68,68,0.10)",
            border: "1px solid rgba(239,68,68,0.3)",
            color: "#fca5a5",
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
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>
                Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                style={{ colorScheme: "dark" }}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Doctor <span className="text-red-400">*</span>
              </label>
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
            </div>

            <div>
              <label className={labelClass}>Bill No.</label>
              <div className="relative">
                <input
                  type="text"
                  name="bill_no"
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
                  style={{ color: "#38bdf8" }}
                >
                  AUTO
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Patient Details */}
        <div
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
            borderLeft: "4px solid #3b82f6",
          }}
        >
          <p className={sectionHeadClass}>Patient Information</p>

          <div className="space-y-3">
            <div>
              <label className={labelClass}>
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
                <label className={labelClass}>
                  Date of Birth
                  <span className="text-slate-500 text-xs"> (or Age)</span>
                </label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  style={{ colorScheme: "dark" }}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Age
                  <span className="text-slate-500 text-xs"> (or DOB)</span>
                </label>
                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={(e) => handleAgeChange(e.target.value)}
                  className={inputClass}
                  placeholder="Auto from DOB"
                  min="0"
                />
              </div>

              <div>
                <label className={labelClass}>Gender</label>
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
                <label className={labelClass}>Weight</label>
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
                  <span className="absolute right-3 top-2.5 text-xs text-slate-500">
                    kg
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Contact</label>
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
                <label className={labelClass}>Address</label>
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
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
          }}
        >
          <p className={sectionHeadClass}>Vital Signs</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className={labelClass}>B.P.</label>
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
              <label className={labelClass}>Temp.</label>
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
                <span className="absolute right-3 top-2.5 text-xs text-slate-500">
                  °F
                </span>
              </div>
            </div>

            <div>
              <label className={labelClass}>Pulse</label>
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
                <span className="absolute right-3 top-2.5 text-xs text-slate-500">
                  bpm
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Clinical Assessment */}
        <div
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
            borderLeft: "4px solid #22c55e",
          }}
        >
          <p className={sectionHeadClass} style={{ color: "#4ade80" }}>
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

        {/* Section 5: Prescribed Medicines */}
        <div
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
            borderLeft: "4px solid #a855f7",
          }}
        >
          <p className={sectionHeadClass} style={{ color: "#c084fc" }}>
            Prescribed Medicines
          </p>

          <div
            className="space-y-3 mb-4 pb-4"
            style={{ borderBottom: "1px solid #1e3a5f" }}
          >
            {/* MEDICINE SEARCH FIELD */}
            <div className="relative">
              <label className={labelClass}>Medicine Name</label>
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
                placeholder="Search medicine by name..."
              />
              <ProductDropdown
                items={filteredProducts}
                highlight={medicineHighlight}
                anchorRef={medicineAnchorRef}
                onSelect={selectMedicineProduct}
                onHighlightChange={setMedicineHighlight}
                visible={showMedicineDropdown && filteredProducts.length > 0}
              />
            </div>

            {/* QTY + UNITS ROW */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className={labelClass}>Quantity</label>
                <input
                  type="number"
                  value={medicineQty}
                  onChange={(e) => setMedicineQty(e.target.value)}
                  className={inputClass}
                  placeholder="Qty"
                  min="1"
                />
              </div>

              <div>
                <label className={labelClass}>Units</label>
                <input
                  type="text"
                  value={medicineUnits}
                  onChange={(e) => setMedicineUnits(e.target.value)}
                  className={inputClass}
                  placeholder="Auto-filled"
                  style={{ opacity: 0.7 }}
                />
              </div>
            </div>

            {/* MEDICINE TIMING CHECKLIST */}
            <div>
              <label className={labelClass}>
                Timing <span className="text-red-400">*</span>
              </label>
              <div className="flex flex-wrap gap-4">
                {["morning", "afternoon", "evening", "night"].map((slot) => (
                  <label
                    key={slot}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={medicineTiming[slot]}
                      onChange={() => handleTimingChange(slot)}
                      className="w-4 h-4 rounded accent-blue-500"
                    />
                    <span className="text-sm text-slate-300 capitalize">
                      {slot}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* ADD BUTTON */}
            <button
              type="button"
              onClick={addMedicine}
              className="w-full px-4 py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-2 text-white"
              style={{
                background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
              }}
            >
              <FiPlus size={16} /> Add Medicine
            </button>
          </div>

          {/* Medicines List */}
          <div className="space-y-2">
            {form.medicines.length > 0 ? (
              form.medicines.map((med, idx) => (
                <div
                  key={med.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4 rounded-lg"
                  style={{
                    background: "#0a0f1e",
                    border: "1px solid #1e3a5f",
                  }}
                >
                  <div className="md:col-span-1 text-xs font-semibold text-slate-500">
                    {idx + 1}.
                  </div>
                  <div className="md:col-span-4 text-sm text-white font-medium">
                    {med.medicine_name}
                  </div>
                  <div className="md:col-span-2 text-sm text-slate-400">
                    {med.qty} {med.units}
                  </div>
                  <div className="md:col-span-4 text-sm text-slate-300">
                    <span style={{ color: "#c084fc", fontWeight: 500 }}>
                      {med.timing}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMedicine(med.id)}
                    className="md:col-span-1 px-2 py-1.5 rounded-lg transition text-center text-red-400 hover:text-red-300"
                    style={{ background: "rgba(239,68,68,0.08)" }}
                  >
                    <FiTrash2 size={16} className="mx-auto" />
                  </button>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-sm text-slate-500">
                No medicines added
              </div>
            )}
          </div>
        </div>

        {/* Section 6: Follow-up */}
        <div
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
          }}
        >
          <p className={sectionHeadClass}>Follow-up</p>
          <div className="flex items-center gap-6 flex-wrap">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="follow_up_required"
                checked={form.follow_up_required}
                onChange={handleChange}
                className="w-4 h-4 rounded accent-blue-500"
              />
              <span className="text-sm font-medium text-slate-300">
                Schedule follow-up appointment
              </span>
            </label>

            {form.follow_up_required && (
              <div>
                <label className={labelClass}>Follow-up Date</label>
                <input
                  type="date"
                  name="follow_up_date"
                  value={form.follow_up_date}
                  onChange={handleChange}
                  style={{ colorScheme: "dark" }}
                  className={inputClass}
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 7: SMS / Consultation Fee */}
        <div
          className="rounded-xl p-5"
          style={{
            background: "linear-gradient(135deg, #0f1e3a 0%, #132040 100%)",
            border: "1px solid #1e3a5f",
            borderLeft: "4px solid #f59e0b",
          }}
        >
          <p className={sectionHeadClass} style={{ color: "#fbbf24" }}>
            SMS / Referral Option
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Send Method</label>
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

            <div>
              <label className={labelClass}>Consultation Fee</label>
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
                <span className="absolute left-3 top-2.5 text-sm text-slate-400 font-medium">
                  ₹
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div
          className="flex gap-3 pt-2"
          style={{ borderTop: "1px solid #1e3a5f" }}
        >
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 font-semibold rounded-lg transition text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: loading
                ? "#1e3a5f"
                : "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
              boxShadow: loading ? "none" : "0 4px 20px rgba(37,99,235,0.35)",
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
            className="flex-1 px-6 py-3 font-semibold rounded-lg transition text-slate-300"
            style={{
              background: "#0a0f1e",
              border: "1px solid #1e3a5f",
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
