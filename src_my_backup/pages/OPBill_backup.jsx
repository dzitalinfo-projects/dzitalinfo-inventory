import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import { FiPlus, FiTrash2, FiX, FiCheck } from "react-icons/fi";


const OPBill = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const op_num = new URLSearchParams(location.search).get("op_num");

  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Get current user from localStorage or auth context
  const currentUser = JSON.parse(
    localStorage.getItem("user") || '{"id": 0, "name": "System"}',
  );

  const [form, setForm] = useState({
    op_num: "",
    bill_no: "",
    date: new Date().toISOString().split("T")[0],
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
  const [medicineName, setMedicineName] = useState("");
  const [medicineQty, setMedicineQty] = useState("");
  const [medicineDosage, setMedicineDosage] = useState("");

  // ======================== FETCH DOCTORS ========================
  useEffect(() => {
    axios
      .get(`${API_BASE}/CaseDetails.php?table=doctors`)
      .then((res) => {
        setDoctors(res.data || []);
      })
      .catch((err) => console.error("Error loading doctors:", err));
  }, []);

  // ======================== AUTO-GENERATE BILL NUMBER ========================
  useEffect(() => {
    if (op_num) return;
    axios
      .get(`${API_BASE}/opbill.php?next_bill=1`)
      .then((res) => {
        setForm((prev) => ({
          ...prev,
          bill_no: res.data.bill_no || "",
        }));
      })
      .catch((err) => console.error("Error generating bill:", err));
  }, []);

  // ======================== LOAD EXISTING OP BILL ========================
  useEffect(() => {
    if (!op_num) return;

    axios
      .get(`${API_BASE}/opbill.php?op_num=${op_num}`)
      .then((res) => {
        const data = res.data;

        // Parse medicines from JSON if stored as string
        let medicinesList = [];
        if (data.tests) {
          try {
            medicinesList = JSON.parse(data.tests);
          } catch (e) {
            medicinesList = data.medicines || [];
          }
        }

        setForm((prev) => ({
          ...prev,
          op_num: data.id,
          bill_no: data.bill_no,
          date: data.date,
          doctor_name: data.doctor_name,
          patient_name: data.patient_name,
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
      })
      .catch((err) => console.error("Error loading OP bill:", err));
  }, [op_num, currentUser]);

  // ======================== HANDLE INPUT CHANGE ========================
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // ======================== ADD MEDICINE ========================
  const addMedicine = () => {
    if (!medicineName || !medicineQty) {
      setError("Medicine name and quantity required");
      return;
    }

    const newMedicine = {
      id: Date.now(),
      medicine_name: medicineName,
      qty: medicineQty,
      instructions: medicineDosage,
    };

    setForm((prev) => ({
      ...prev,
      medicines: [...prev.medicines, newMedicine],
    }));

    setMedicineName("");
    setMedicineQty("");
    setMedicineDosage("");
    setError("");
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

    // Validation
    if (!form.patient_name || !form.doctor_name || !form.date) {
      setError("Patient name, doctor, and date are required");
      setLoading(false);
      return;
    }

    try {
      // Prepare data for backend
      const dbData = {
        op_num: form.op_num || "",
        bill_no: form.bill_no || "0",
        date: form.date,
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
        medicines: form.medicines,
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
        // ✅ RESET FORM
        setForm({
          op_num: "",
          bill_no: "",
          date: new Date().toISOString().split("T")[0],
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

        // ✅ CLEAR MEDICINE INPUTS ALSO
        setMedicineName("");
        setMedicineQty("");
        setMedicineDosage("");

        // ✅ GET NEW BILL NUMBER AGAIN
        const resBill = await axios.get(`${API_BASE}/opbill.php?next_bill=1`);

        setForm((prev) => ({
          ...prev,
          bill_no: resBill.data.bill_no || "",
        }));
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

  // ======================== DELETE HANDLER ========================
  const handleDelete = async () => {
    if (!form.op_num) return;

    if (!window.confirm("Are you sure you want to delete this OP bill?")) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.delete(`${API_BASE}/opbill.php`, {
        data: { op_num: form.op_num },
      });

      if (res.data.success) {
        setSuccessMsg("OP Bill deleted successfully!");
      } else {
        setError(res.data.message || "Error deleting OP bill");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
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
              Patient consultation record
            </p>
          </div>
          {form.bill_no && (
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                Bill No.
              </p>
              <p className="text-2xl font-bold" style={{ color: "#38bdf8" }}>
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
                <label className={labelClass}>Age</label>
                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Yrs"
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

          {/* Add Medicine Row */}
          <div
            className="grid grid-cols-1 md:grid-cols-12 gap-2 mb-4 pb-4"
            style={{ borderBottom: "1px solid #1e3a5f" }}
          >
            <input
              type="text"
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              className={`md:col-span-6 ${inputClass}`}
              placeholder="Medicine name & strength"
            />
            <input
              type="number"
              value={medicineQty}
              onChange={(e) => setMedicineQty(e.target.value)}
              className={`md:col-span-2 ${inputClass}`}
              placeholder="Qty"
              min="1"
            />
            <input
              type="text"
              value={medicineDosage}
              onChange={(e) => setMedicineDosage(e.target.value)}
              className={`md:col-span-3 ${inputClass}`}
              placeholder="Dosage (e.g., 1-1-1)"
            />
            <button
              type="button"
              onClick={addMedicine}
              className="md:col-span-1 px-3 py-2.5 rounded-lg font-medium text-sm transition flex items-center justify-center gap-1 text-white"
              style={{
                background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
              }}
            >
              <FiPlus size={16} /> Add
            </button>
          </div>

          {/* Medicines List */}
          <div className="space-y-2">
            {form.medicines.length > 0 ? (
              form.medicines.map((med, idx) => (
                <div
                  key={med.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-3 rounded-lg"
                  style={{ background: "#0a0f1e", border: "1px solid #1e3a5f" }}
                >
                  <div className="md:col-span-1 text-xs font-semibold text-slate-500">
                    {idx + 1}.
                  </div>
                  <div className="md:col-span-6 text-sm text-white font-medium">
                    {med.medicine_name}
                  </div>
                  <div className="md:col-span-2 text-sm text-slate-400">
                    Qty: {med.qty}
                  </div>
                  <div className="md:col-span-2 text-sm text-slate-400">
                    {med.instructions}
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

        {/* Section 7: SMS / Send Method + Consultation Fee */}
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

          {form.op_num && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 px-6 py-3 font-semibold rounded-lg transition text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "#0a0f1e",
                border: "1px solid #dc2626",
              }}
            >
              {loading ? "Deleting..." : "Delete"}
            </button>
          )}

          <button
            type="button"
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
