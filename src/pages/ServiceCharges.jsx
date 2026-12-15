import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import { API_BASE } from "../config";

const ServiceCharges = () => {
  const location = useLocation();
  const id = new URLSearchParams(location.search).get("id");

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  const [speciesList, setSpeciesList] = useState([]);
  const [servicesList, setServicesList] = useState([]);



const [form, setForm] = useState({
  id: "",
  //order_no: "",      // backend only
  date: "",
  customer_name: "",
  customer_mobile: "",
  specie_name: "",
  service: "",
  amount: ""
});

  /* 🔹 Load dropdowns */
  useEffect(() => {
    Promise.all([
      axios.get(`${API_BASE}/CaseDetails.php?table=species`),
      axios.get(`${API_BASE}/ServiceCharges.php?action=services`)
    ])
      .then(([sp, sv]) => {
        setSpeciesList(Array.isArray(sp.data) ? sp.data : []);
        setServicesList(Array.isArray(sv.data) ? sv.data : []);
      })
      .catch(() => {
        setSpeciesList([]);
        setServicesList([]);
      });
  }, []);

  /* 🔹 Load edit data */
  useEffect(() => {
    if (!id) return;

    axios.get(`${API_BASE}/ServiceCharges.php?id=${id}`).then(res => {
if (res.data) {
  setForm({
    id: res.data.id,
  //  order_no: res.data.order_no,   // keep original
    date: res.data.date,
    customer_name: res.data.customer_name,
    customer_mobile: res.data.customer_mobile,
    specie_name: res.data.specie_name,
    service: res.data.service,
    amount: res.data.amount
  });
}
    });
  }, [id]);

  /* 🔹 Handle service selection */
  const handleServiceChange = (e) => {
  const selectedServiceName = e.target.value;
  const selectedService = servicesList.find(
    s => s.name === selectedServiceName
  );

  if (selectedService) {
    setForm(prev => ({
      ...prev,
      service: selectedService.name,
      amount: selectedService.amount
    }));
  }
};



  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
     const res = await axios.post(`${API_BASE}/ServiceCharges.php`, {
  id: id || null,
 // order_no: form.order_no,   // unchanged during edit
  date: form.date,
  customer_name: form.customer_name,
  customer_mobile: form.customer_mobile,
  specie_name: form.specie_name,
  service: form.service,
  amount: form.amount
});


      if (res.data.success) {
        const msg = id
          ? "Service charge updated successfully!"
          : "Service charge added successfully!";
        setSuccessMsg(msg);
        alert(msg);
      } else {
        setError(res.data.message || "Failed to save");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white w-full">
      <div className="w-full p-8 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] shadow-2xl">

        <h2 className="text-3xl font-bold text-blue-400 mb-6">
          {id ? "Edit Service Charges" : "Add Service Charges"}
        </h2>

        {successMsg && <div className="mb-4 p-3 bg-green-500/20 border border-green-500 rounded">{successMsg}</div>}
        {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded">{error}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* <input type="hidden" name="order_no" value={form.order_no} /> */}
          


          <div>
            <label>Date</label>
            <input type="date" name="date" value={form.date}
              onChange={handleChange}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded" required />
          </div>

          <div>
            <label>Customer Name</label>
            <input type="text" name="customer_name" value={form.customer_name}
              onChange={handleChange}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded" required />
          </div>

          <div>
            <label>Customer Mobile</label>
            <input type="text" name="customer_mobile" value={form.customer_mobile}
              onChange={handleChange}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded" required />
          </div>

          <div>
            <label>Species</label>
            <select name="specie_name" value={form.specie_name}
              onChange={handleChange}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded" required>
              <option value="">Select</option>
              {speciesList.map(s => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>

       <div>
  <label>Service</label>
  <select
    value={form.service}
    onChange={handleServiceChange}
    className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded"
    required
  >
    <option value="">Select</option>
    {servicesList.map(s => (
      <option key={s.id || s.name} value={s.name}>
        {s.name}
      </option>
    ))}
  </select>
</div>


          <div>
            <label>Amount</label>
            <input type="number" name="amount" value={form.amount}
              onChange={handleChange}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded" required />
          </div>

          <div className="md:col-span-3 pt-4">
            <button disabled={loading}
              className="px-8 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded">
              {loading ? "Saving..." : "Save Service Charge"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default ServiceCharges;