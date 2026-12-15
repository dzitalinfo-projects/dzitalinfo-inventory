import React, { useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../config";


  const ServiceBill = () => {
    const navigate = useNavigate(); // ✅ ADD THIS LINE
    const [successMsg, setSuccessMsg] = useState("");
    
const [form, setForm] = useState({
  trans_num: "",
  bill_no: "",
  doctor_name: "",
  specie_name: "",
  patient_name: "",
  gender: "",
  breed_name: "",
  date_of_birth: "",  
  age: "",
  body_weight: "",
  date: new Date().toISOString().split('T')[0],
  amount: "",
  customer_name: "",
  customer_mobile: "",
  customer_address: "",
  observation: "",
  diagnosis: "",
  treatment: "",  
  followup: "",
  followup_date: "",
  send_method: "none", // ✅ ADD THIS LINE
  issue_category: [],
  tests: [],
});


const location = useLocation();
  const trans_num = new URLSearchParams(location.search).get("trans_num");

    const [doctors, setDoctors] = useState([]);
    const [speciesList, setSpeciesList] = useState([]);
    const [breedList, setBreedList] = useState([]);
    const [issueCategories, setIssueCategories] = useState([]);
    const [testCategories, setTestCategories] = useState([]);
    const [tests, setTests] = useState([]);
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
  const [vaccines, setVaccines] = useState([]);
    const [openIssueCategories, setOpenIssueCategories] = useState({});

  const [vaccinationCategoryId, setVaccinationCategoryId] = useState(null);
  const [vaccineList, setVaccineList] = useState([]);
  const [openTestCategories, setOpenTestCategories] = useState({});
const [showVaccinationPopup, setShowVaccinationPopup] = useState(false);

const [vaccinationDetails, setVaccinationDetails] = useState([]);
const [selectedVaccine, setSelectedVaccine] = useState("");
const [vaccinationDate, setVaccinationDate] = useState("");
const [reminderDate, setReminderDate] = useState("");
const [vaccineCategories, setVaccineCategories] = useState([]);
const [selectedVaccineCategory, setSelectedVaccineCategory] = useState("");
const [vaccinesList, setVaccinesList] = useState([]);
const [editIndex, setEditIndex] = useState(null);

const [previewFile, setPreviewFile] = useState(null);

// 🔹 ADD THIS - File upload state
// 🔹 REPLACE OLD FILE STATE WITH THIS
const [uploadedFiles, setUploadedFiles] = useState({
  file1: null,
  file2: null,
  file3: null,
  file4: null,
  file5: null
});
const [fileLoading, setFileLoading] = useState({
  file1: false,
  file2: false,
  file3: false,
  file4: false,
  file5: false
});

const findVaccineCategoryId = (vaccineName) => {
  const found = vaccinesList.find(v => v.name === vaccineName);
  return found ? found.vaccine_category_id : "";
};


const formatDDMMYYYY = (dateStr) => {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}-${m}-${y}`;
};




const toggleVaccination = async (checked, cat) => {
  setOpenIssueCategories(prev => ({
    ...prev,
    [cat.id]: checked
  }));

  if (checked) {
    // add category
    setForm(prev => ({
      ...prev,
      issue_category: prev.issue_category.includes(cat.name)
        ? prev.issue_category
        : [...prev.issue_category, cat.name]
    }));

    // 🔥 FETCH SUB ITEMS (THIS WAS MISSING)
    try {
      const res = await axios.get(
        `${API_BASE}/CaseDetails.php?table=issue_category_detail&issue_category_id=${cat.id}`
      );
      setVaccinationDetails(res.data || []);
    } catch {
      setVaccinationDetails([]);
    }

  } else {
    // remove category
    setForm(prev => ({
      ...prev,
      issue_category: prev.issue_category.filter(i => i !== cat.name)
    }));

    setVaccines([]);
    setVaccinationDetails([]);
  }
};

const fetchVaccineByName = async (vaccineName) => {
  const res = await axios.get(
    `${API_BASE}/CaseDetails.php?table=vaccine&name=${encodeURIComponent(vaccineName)}`
  );
  return res.data && res.data[0] ? res.data[0] : null;
};




  const testsByCategory = React.useMemo(() => {
  const map = {};
  testCategories.forEach(cat => {
    map[cat.id] = {
      category: cat,
      tests: tests.filter(t => t.test_category_id === cat.id)
    };
  });
  return map;
}, [testCategories, tests]);


const toInputDate = (d) => {
  if (!d) return "";
  if (d.includes("-") && d.split("-")[0].length === 4) return d; // already yyyy-mm-dd
  const [day, month, year] = d.split("-");
  return `${year}-${month}-${day}`;
};

const parseDateSafe = (dateStr) => {
  if (!dateStr) return null;

  // yyyy-mm-dd → OK
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(dateStr);
  }

  // dd-mm-yyyy → convert
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split("-");
    return new Date(`${y}-${m}-${d}`);
  }

  return null;
};


    useEffect(() => {
      setLoading(true);
      Promise.all([
        axios.get(`${API_BASE}/CaseDetails.php?table=doctors`),
        axios.get(`${API_BASE}/CaseDetails.php?table=species`),
        axios.get(`${API_BASE}/CaseDetails.php?table=breed`),
        axios.get(`${API_BASE}/CaseDetails.php?table=issue_category`),
        axios.get(`${API_BASE}/CaseDetails.php?table=test_category`),
        axios.get(`${API_BASE}/CaseDetails.php?table=tests`)
      ])
      
      .then(([d, s, b, ic, tc, t]) => {
    setDoctors(d.data);
    setSpeciesList(s.data);
    setBreedList(b.data);
    setIssueCategories(ic.data);
    setTestCategories(tc.data);
    setTests(t.data);

    // 🔹 find Vaccination category id
    const vaccCat = ic.data.find(c => c.name === "Vaccination");
    if (vaccCat) {
      setVaccinationCategoryId(vaccCat.id);
    }

    setError("");
  })
    .catch((err) => setError("Error loading data: " + err.message))
        .finally(() => setLoading(false));
    }, []);

useEffect(() => {
  if (!showVaccinationPopup) return;
  if (!vaccinationCategoryId) return;

  axios
    .get(
      `${API_BASE}/CaseDetails.php?table=issue_category_detail&issue_category_id=${vaccinationCategoryId}`
    )
    .then(res => {
      console.log("Vaccines from DB:", res.data); // DEBUG
      setVaccinationDetails(res.data || []);
    })
    .catch(err => {
      console.error("Vaccine fetch error", err);
      setVaccinationDetails([]);
    });
}, [showVaccinationPopup, vaccinationCategoryId]);



useEffect(() => {
  axios
    .get(`${API_BASE}/CaseDetails.php?table=vaccine_category`)
    .then(res => {
      setVaccineCategories(Array.isArray(res.data) ? res.data : []);
    })
    .catch(() => setVaccineCategories([]));
}, []);


useEffect(() => {
  if (!selectedVaccineCategory) {
    setVaccinesList([]);
    return;
  }

  axios
    .get(
      `${API_BASE}/CaseDetails.php?table=vaccine&vaccine_category_id=${selectedVaccineCategory}`
    )
    .then(res => {
      setVaccinesList(Array.isArray(res.data) ? res.data : []);
    })
    .catch(() => setVaccinesList([]));
}, [selectedVaccineCategory]);

useEffect(() => {
  if (!trans_num) return;

  axios
    .get(`${API_BASE}/ServiceBill.php?trans_num=${trans_num}`)
    .then(res => {
      const data = res.data;

      // ✅ Restore form
      setForm(prev => ({
        ...prev,
        ...data,
        date: toInputDate(data.date),
        date_of_birth: toInputDate(data.date_of_birth),
        tests: data.tests ? data.tests.split(",").map(t => t.trim()) : [],
        issue_category: data.issue_category
          ? data.issue_category.split(",").map(i => i.trim())
          : []
      }));

      // ✅ Restore vaccinations
      if (Array.isArray(data.vaccinations)) {
        setVaccines(data.vaccinations);
      }

      // 🔹 RESTORE PHOTOS - ADD THIS SECTION
    if (Array.isArray(data.photos)) {
  const photoMap = {
    file1: null,
    file2: null,
    file3: null,
    file4: null,
    file5: null
  };

  data.photos.forEach((photo, index) => {
    const key = `file${index + 1}`;
    if (photoMap[key] !== undefined) {
      photoMap[key] = {
        name: photo.file_name,
        path: photo.file_path,
        type: photo.file_type === "pdf" ? "pdf" : "image",
        size: 0
      };
    }
  });

  setUploadedFiles(photoMap);
}

    })
    .catch(err => console.error("Edit fetch error:", err));
}, [trans_num]);


    const handleChange = (e) => {
      const { name, value, type, checked } = e.target;
      if (type === "checkbox") {
        setForm((prev) => ({
          ...prev,
          [name]: checked
            ? [...(prev[name] || []), value]
            : (prev[name] || []).filter((v) => v !== value),
        }));
      } else {
        setForm((prev) => ({ ...prev, [name]: value }));
      }
    };

    // Fetch invoice details by id
    const fetchInvoice = async (id) => {
      try {
        const res = await axios.get(`${API_BASE}/ServiceBill.php?id=${id}`);
        if (Array.isArray(res.data) && res.data.length > 0) {
          setInvoice(res.data[0]);
        } else if (res.data && res.data.id) {
          setInvoice(res.data);
        } else {
          setInvoice(null);
        }
      } catch (err) {
        setInvoice(null);
      }
    };


useEffect(() => {
  if (trans_num) return; // edit mode → do NOT overwrite

  axios
    .get(`${API_BASE}/ServiceBill.php?next_bill=1`)
    .then(res => {
      setForm(prev => ({
        ...prev,
        bill_no: res.data.bill_no || ""
      }));
    });
}, []);



useEffect(() => {
  if (!vaccinesList.length) return;

  const exists = vaccinesList.some(
    v => v.name === selectedVaccine
  );

  if (!exists) {
    setSelectedVaccine("");
  }
}, [vaccinesList]);

useEffect(() => {
  if (!form.tests.length || !tests.length || !testCategories.length) return;

  const openMap = {};

  testCategories.forEach(cat => {
    const hasSelectedTest = tests.some(
      t =>
        t.test_category_id === cat.id &&
        form.tests.includes(t.name)
    );

    if (hasSelectedTest) {
      openMap[cat.id] = true;
    }
  });

  setOpenTestCategories(openMap);
}, [form.tests, tests, testCategories]);


const handleFileUpload = async (e, fileNumber) => {
  const file = e.target.files?.[0];
  
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    setError(`File ${fileNumber} is too large. Max 5MB allowed`);
    return;
  }

  setFileLoading(prev => ({ ...prev, [fileNumber]: true }));
  const formData = new FormData();
  formData.append('file', file);
  formData.append('file_number', fileNumber);

  try {
    const res = await axios.post(`${API_BASE}/upload_service_file.php`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });

    if (res.data.success) {
      setUploadedFiles(prev => ({
        ...prev,
        [fileNumber]: {
          name: file.name,
          size: file.size,
          path: res.data.file_path,
          type: file.type.includes('pdf') ? 'pdf' : 'image'
        }
      }));
      setError("");
    } else {
      setError(res.data.message || `File ${fileNumber} upload failed`);
    }
  } catch (err) {
    setError(`Error uploading file ${fileNumber}: ` + err.message);
  } finally {
    setFileLoading(prev => ({ ...prev, [fileNumber]: false }));
  }
};

const deleteUploadedFile = async (fileNumber) => {
  const file = uploadedFiles[fileNumber];
  if (!file) return;

  if (!window.confirm("Delete this file?")) return;

  await axios.post(`${API_BASE}/delete_service_photo.php`, {
    trans_num,
    file_path: file.path
  });

  setUploadedFiles(prev => ({
    ...prev,
    [fileNumber]: null
  }));
};


{/* Send Method Dropdown - ADD THIS BEFORE SUBMIT BUTTON */}
<div className="md:col-span-3 mb-4">
  <label className="block text-sm font-medium mb-2">Send Method</label>
  <select
    name="send_method"
    value={form.send_method || "none"}
    onChange={handleChange}
    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
  >
    <option value="none">None</option>
    <option value="send_details">Send Details</option>
    <option value="send_pdf">Send PDF</option>
    <option value="send_details_and_pdf">Send Details and PDF</option>
  </select>
</div>

{/* Buttons */}
<div className="md:col-span-2 flex gap-4 pt-4">
  <button
    type="submit"
    disabled={loading}
    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition disabled:opacity-60"
  >
    {loading ? "Submitting..." : "Submit & Create Invoice"}
  </button>
</div>




  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setError("");
  setSuccessMsg("");

  const testsString = (form.tests || []).join(", ");
  const issueString = (form.issue_category || []).join(", ");

  if (!form.date) {
    setError("Date is required");
    setLoading(false);
    return;
  }

  try {
    const dbData = {
      bill_no: form.bill_no ?? "0",
      doctor_name: form.doctor_name ?? "",
      specie_name: form.specie_name ?? "",
      patient_name: form.patient_name ?? "",
      gender: form.gender ?? "",
      breed_name: form.breed_name ?? "",
      date_of_birth: form.date_of_birth ?? "",
      age: form.age ?? "",
      body_weight: form.body_weight ?? "",
      tests: testsString,
      issue_category: issueString,
      vaccinations: vaccines,
      file1: uploadedFiles.file1?.path || null,
      file2: uploadedFiles.file2?.path || null,
      file3: uploadedFiles.file3?.path || null,
      file4: uploadedFiles.file4?.path || null,
      file5: uploadedFiles.file5?.path || null,
      date: form.date ?? "",
      customer_name: form.customer_name ?? "",
      customer_mobile: form.customer_mobile ?? "",
      customer_address: form.customer_address ?? "",
      observation: form.observation ?? "",
      diagnosis: form.diagnosis ?? "",
      treatment: form.treatment ?? "",
      followup: form.followup ?? "",
      followup_date: form.followup_date ?? "",
       amount: Number(form.amount || 0),
  send_method: form.send_method || "none", // ✅ ADD THIS LINE
  trans_num: trans_num

    };

    console.log("=== SUBMITTING DATA ===", dbData);

    const res = await axios.post(`${API_BASE}/ServiceBill.php`, dbData);

    if (res.data.success) {
      const msg = trans_num
        ? "Service updated successfully!"
        : "Service created successfully!";

      setSuccessMsg(msg);
      
      // ✅ REDIRECT TO SERVICE REPORT
      setTimeout(() => {
        navigate("/service-report");
      }, 1000);

    } else {
      setError(res.data.message || "Error");
    }

  } catch (err) {
    setError(err.response?.data?.message || err.message);
  } finally {
    setLoading(false);
  }
};




    return (
      <div className="min-h-screen w-full bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-0 m-0">
        <div className="min-h-screen w-full p-0 m-0 flex flex-col">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2"> </h1>
            <p className="text-slate-400"></p>
          </div>

          {/* Success Message */}
          {successMsg && (
            <div className="mb-4 p-4 bg-green-500/20 border border-green-500 rounded-lg text-green-300">
              {successMsg}
            </div>
          )}
          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
              {error}
            </div>
          )}

          {/* Form Section */}
          <div className="flex-1 w-full">
            <div className="w-full bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-none shadow-2xl min-h-screen p-0 m-0">
              <form onSubmit={handleSubmit} className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 p-8">
              <div>
                <label className="block text-sm font-medium mb-2">Date</label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                 className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
  style={{
    colorScheme: 'dark'
  }}
  required
                />


                <input type="hidden" name="trans_num" value={form.trans_num} />


              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Consulting Vet</label>
                <select
                  name="doctor_name"
                  value={form.doctor_name}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Bill No</label>
                <input
                  type="text"
                  name="bill_no"
                  value={form.bill_no}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            
          
            

              {/* Owner Details */}
              <div className="md:col-span-2 mt-4">
                <h3 className="font-semibold text-lg mb-2 text-blue-400">Owner Details</h3>
              </div>
              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Customer Name</label>
                  <input
                    type="text"
                    name="customer_name"
                    value={form.customer_name}
                    onChange={handleChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Customer Contact</label>
                  <input
                    type="text"
                    name="customer_mobile"
                    value={form.customer_mobile}
                    onChange={handleChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>


                <div>
                  <label className="block text-sm font-medium mb-2">Customer Address</label>
                  <input
                    type="text"
                    name="customer_address"
                    value={form.customer_address}
                    onChange={handleChange}
                    className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                
              </div>

              {/* Patient Details */}
              <div className="md:col-span-2 mt-4">
                <h3 className="font-semibold text-lg mb-2 text-blue-400">Patient Details</h3>
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium mb-2">Patient Name</label>
                <input
                  type="text"
                  name="patient_name"
                  value={form.patient_name}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

               <div>
                <label className="block text-sm font-medium mb-2">Species</label>
                <select
                  name="specie_name"
                  value={form.specie_name}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  {speciesList.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>


              
              <div>
                <label className="block text-sm font-medium mb-2">Breed</label>
                <select
                  name="breed_name"
                  value={form.breed_name}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  {breedList.map((b) => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>
             
              <div>
                <label className="block text-sm font-medium mb-2">Date of Birth</label>
               {/* Date of Birth Input */}
<input
  type="date"
  name="date_of_birth"
  value={form.date_of_birth || ""}
  onChange={handleChange}
  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
  style={{
    colorScheme: 'dark'
  }}
/>



              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Age</label>
              <input
  type="text"
  name="age"
  value={form.age}
  onChange={handleChange}
  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
/>


              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Body Weight</label>
                <input
                  type="text"
                  name="body_weight"
                  value={form.body_weight}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>


<div className="md:col-span-3 mt-4">
  <h3 className="font-semibold text-lg mb-2 text-blue-400">
    Issue Category
  </h3>

  <div className="flex flex-wrap gap-x-6 gap-y-3">
    {issueCategories
      .filter(cat => cat.name !== "Vaccination")
      .map(cat => (
        <label
          key={cat.id}
          className="flex items-center gap-2 cursor-pointer"
        >
          <input
            type="checkbox"
            checked={form.issue_category.includes(cat.name)}
            onChange={(e) =>
              handleChange({
                target: {
                  name: "issue_category",
                  value: cat.name,
                  type: "checkbox",
                  checked: e.target.checked
                }
              })
            }
          />
          <span>{cat.name}</span>
        </label>
      ))}
  </div>
</div>

{/* ================= Vaccination Row ================= */}
{/* ================= Vaccination Section ================= */}
<div className="md:col-span-3 mt-6">
  <h3 className="font-semibold text-lg text-blue-400 mb-2">
    Vaccination
  </h3>

  {/* ➕ Add Vaccine Button (LEFT SIDE, BELOW LABEL) */}
  <button
    type="button"
    onClick={() => setShowVaccinationPopup(true)}
    className="bg-orange-500 hover:bg-orange-600
               text-white text-sm font-semibold
               px-4 py-2 rounded shadow-md"
  >
    + Add Vaccine
  </button>
</div>




  {/* Show selected vaccination summary */}
  {selectedVaccine && (
    <div className="mt-2 text-sm text-slate-300">
      {selectedVaccine} | {vaccinationDate}
    </div>
  )}


{/* ================= Vaccination Popup ================= */}
{showVaccinationPopup && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
    <div className="bg-[#0f1419] border border-[#2d3e5f] rounded-xl w-full max-w-md p-6">

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-blue-400">
          Vaccination Details
        </h3>
        <button
          type="button"
onClick={() => {
  setShowVaccinationPopup(false);
  setSelectedVaccine("");
  setVaccinationDate("");
  setReminderDate("");
  setSelectedVaccineCategory("");
  setEditIndex(null);
}} 
          className="text-xl font-bold text-slate-300"
        >
          ✕
        </button>
      </div>

      {/* Vaccine Category */}
      <label className="block text-sm mb-1">Vaccine Category</label>
      <select
        value={selectedVaccineCategory}
        onChange={(e) => setSelectedVaccineCategory(e.target.value)}
        className="w-full bg-[#0a0f14] border px-3 py-2 rounded"
      >
        <option value="">Select Category</option>
        {vaccineCategories.map(c => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      {/* Vaccine */}
      <label className="block text-sm mt-4 mb-1">Vaccine</label>
      <select
        value={selectedVaccine}
        onChange={(e) => setSelectedVaccine(e.target.value)}
        className="w-full bg-[#0a0f14] border px-3 py-2 rounded"
        disabled={!selectedVaccineCategory}
      >
        <option value="">Select Vaccine</option>
        {vaccinesList.map(v => (
          <option key={v.id} value={v.name}>
            {v.name}
          </option>
        ))}
      </select>

      {/* Vaccination Date */}
<label className="block text-sm mt-4 mb-1">Vaccination Date</label>
<input
  type="date"
  value={vaccinationDate}
  onChange={(e) => setVaccinationDate(e.target.value)}
  className="w-full bg-[#0a0f14] border px-3 py-2 rounded"
  style={{
    colorScheme: 'dark',
    accentColor: '#ffffff'
  }}
/>


      {/* Reminder */}
      <label className="block text-sm mt-4 mb-1">Reminder Date</label>
     <input
  type="date"
  value={reminderDate}
  onChange={(e) => setReminderDate(e.target.value)}
className="w-full bg-[#0a0f14] border px-3 py-2 rounded"
  style={{
    colorScheme: 'dark',
    accentColor: '#ffffff'
  }}/>


      <div className="mt-6 flex justify-end gap-3">
<button
  type="button"
  onClick={() => {
    if (!selectedVaccine || !vaccinationDate) return;

    const payload = {
      vaccine_category_id: selectedVaccineCategory,
      vaccine_name: selectedVaccine,
      vaccination_date: vaccinationDate,
      reminder_dates: reminderDate
    };

    if (editIndex !== null) {
      // ✏️ UPDATE EXISTING
      setVaccines(prev =>
        prev.map((v, i) => (i === editIndex ? payload : v))
      );
    } else {
      // ➕ ADD NEW
      setVaccines(prev => [...prev, payload]);
    }

    // Reset popup state
    setSelectedVaccine("");
    setVaccinationDate("");
    setReminderDate("");
    setSelectedVaccineCategory("");
    setEditIndex(null);
    setShowVaccinationPopup(false);
  }}
  className="px-4 py-2 bg-blue-600 text-white rounded"
>
  Save
</button>

</div>
    </div>
  </div>
)}
{/* ================= Saved Vaccinations ================= */}
{/* ================= Saved Vaccinations ================= */}
{vaccines.length > 0 && (
  <div className="md:col-span-3 mt-4 border border-[#2d3e5f] rounded-lg overflow-hidden">

    {/* Table Header */}
    <div className="grid grid-cols-4 bg-[#0a0f14] px-4 py-2 text-sm font-semibold text-slate-400">
      <div>Vaccine</div>
      <div>Vaccination Date</div>
      <div>Reminder Date</div>
      <div className="text-center">Action</div>
    </div>

    {/* Table Rows */}
    {vaccines.map((v, index) => (
      <div
        key={index}
        className="grid grid-cols-4 items-center px-4 py-2 border-t border-[#2d3e5f]"
      >
        <div className="text-blue-400 font-medium">
          {v.vaccine_name}
        </div>
<div className="text-slate-300">
  {formatDDMMYYYY(v.vaccination_date)}
</div>

<div className="text-green-400">
  {formatDDMMYYYY(v.reminder_dates)}
</div>


      <div className="flex justify-center gap-2">
  {/* ✏️ Edit Button */}
  <button
    type="button"
    onClick={async () => {
      setEditIndex(index);

      setSelectedVaccineCategory(v.vaccine_category_id);

      const res = await axios.get(
        `${API_BASE}/CaseDetails.php?table=vaccine&vaccine_category_id=${v.vaccine_category_id}`
      );
      setVaccinesList(res.data || []);

      setSelectedVaccine(v.vaccine_name);
      setVaccinationDate(v.vaccination_date);
      setReminderDate(v.reminder_dates);

      setShowVaccinationPopup(true);
    }}
    className="
      bg-blue-600 hover:bg-blue-700
      text-white text-xs font-semibold
      px-3 py-1 rounded
      transition
    "
  >
    Edit
  </button>

  {/* 🗑 Delete Button */}
  <button
    type="button"
    onClick={() => {
      if (!window.confirm("Delete this vaccination?")) return;
      setVaccines(prev => prev.filter((_, i) => i !== index));
    }}
    className="
      bg-red-600 hover:bg-red-700
      text-white text-xs font-semibold
      px-3 py-1 rounded
      transition
    "
  >
    Delete
  </button>
</div>
</div>
    ))}
  </div>
)}


{/* Tests */}
<div className="md:col-span-2 mt-4">
  <h3 className="font-semibold text-lg mb-2 text-blue-400">Tests</h3>

  {Object.values(testsByCategory).map(({ category, tests }) => {
    if (tests.length === 0) return null;

    const isOpen = openTestCategories[category.id] || false;

    return (
      <div key={category.id} className="mb-3">
        {/* Category Checkbox */}
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={isOpen}
            onChange={(e) => {
              setOpenTestCategories(prev => ({
                ...prev,
                [category.id]: e.target.checked
              }));

              // remove tests if unchecked
              if (!e.target.checked) {
                setForm(prev => ({
                  ...prev,
                  tests: prev.tests.filter(
                    t => !tests.some(ts => ts.name === t)
                  )
                }));
              }
            }}
          />
          {category.name}
        </label>

        {/* Sub Tests */}
        {isOpen && (
          <div className="ml-6 mt-2 flex flex-wrap gap-4">
            {tests.map(test => (
              <label key={test.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="tests"
                  value={test.name}
                  checked={form.tests.includes(test.name)}
                  onChange={handleChange}
                />
                {test.name}
              </label>
            ))}
          </div>
        )}
      </div>
    );
  })}
</div>

  <div className="md:col-span-2 mt-4">
    <label className="block text-sm font-medium mb-2">Amount</label>
    <input
      type="number"
      name="amount"
      value={form.amount || ""}
      onChange={handleChange}
      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
    />
  </div>


              {/* Symptoms/Observations */}
              <div className="md:col-span-2 mt-4">
                <label className="block text-sm font-medium mb-2">Symptoms/Observations</label>
                <textarea
                  name="observation"
                  value={form.observation}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
              </div>

              {/* Diagnosis */}
              <div className="md:col-span-2 mt-4">
                <label className="block text-sm font-medium mb-2">Diagnosis</label>
                <textarea
                  name="diagnosis"
                  value={form.diagnosis}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
              </div>

              {/* Diagnosis */}
              <div className="md:col-span-2 mt-4">
                <label className="block text-sm font-medium mb-2">Treatment</label>
                <textarea
                  name="treatment"
                  value={form.treatment}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
              </div>

              {/* Diagnosis */}
              <div className="md:col-span-2 mt-4">
                <label className="block text-sm font-medium mb-2">Follow Up</label>
                <textarea
                  name="followup"
                  value={form.followup}
                  onChange={handleChange}
                  className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
				<label className="block text-sm font-medium mb-2">Follow Up Date</label>
  <input
    type="date"
    name="followup_date"
    value={form.followup_date}
    onChange={handleChange}
    className="w-half bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
    style={{ colorScheme: 'dark' }}
  />
              </div>


              {/* File Upload Section */}
{/* File Upload Section - 5 Separate Uploads */}
<div className="md:col-span-3 mt-6 border border-[#2d3e5f] rounded-lg p-6">
  <h3 className="font-semibold text-lg mb-4 text-blue-400">
    📎 Upload Files (5 Separate Uploads)
  </h3>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {/* File 1 */}
    <div className="border border-[#2d3e5f] rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">File 1</label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.gif"
        onChange={(e) => handleFileUpload(e, 'file1')}
        disabled={fileLoading.file1}
        className="w-full bg-[#0a0f14] border-2 border-dashed border-[#2d3e5f] rounded px-3 py-2 text-white cursor-pointer hover:border-blue-500 transition file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white"
      />
      {fileLoading.file1 && <p className="text-xs text-slate-400 mt-2">Uploading...</p>}
      {uploadedFiles.file1 && (
        <div className="mt-2 p-2 bg-[#0a0f14] border border-[#2d3e5f] rounded flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{uploadedFiles.file1.type === 'pdf' ? '📄' : '🖼️'}</span>
            <div>
              <p className="text-xs text-white truncate">{uploadedFiles.file1.name}</p>
              <p className="text-xs text-slate-500">{(uploadedFiles.file1.size / 1024).toFixed(2)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            {/* Preview Eye Icon */}
            <button
              type="button"
              onClick={() => setPreviewFile(uploadedFiles.file1)}
              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"
              title="Preview File"
            >
              👁️
            </button>
            {/* Delete Button */}
            <button
              type="button"
              onClick={() => deleteUploadedFile('file1')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>

    {/* File 2 */}
    <div className="border border-[#2d3e5f] rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">File 2</label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.gif"
        onChange={(e) => handleFileUpload(e, 'file2')}
        disabled={fileLoading.file2}
        className="w-full bg-[#0a0f14] border-2 border-dashed border-[#2d3e5f] rounded px-3 py-2 text-white cursor-pointer hover:border-blue-500 transition file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white"
      />
      {fileLoading.file2 && <p className="text-xs text-slate-400 mt-2">Uploading...</p>}
      {uploadedFiles.file2 && (
        <div className="mt-2 p-2 bg-[#0a0f14] border border-[#2d3e5f] rounded flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{uploadedFiles.file2.type === 'pdf' ? '📄' : '🖼️'}</span>
            <div>
              <p className="text-xs text-white truncate">{uploadedFiles.file2.name}</p>
              <p className="text-xs text-slate-500">{(uploadedFiles.file2.size / 1024).toFixed(2)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewFile(uploadedFiles.file2)}
              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"
              title="Preview File"
            >
              👁️
            </button>
            <button
              type="button"
              onClick={() => deleteUploadedFile('file2')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>

    {/* File 3 */}
    <div className="border border-[#2d3e5f] rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">File 3</label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.gif"
        onChange={(e) => handleFileUpload(e, 'file3')}
        disabled={fileLoading.file3}
        className="w-full bg-[#0a0f14] border-2 border-dashed border-[#2d3e5f] rounded px-3 py-2 text-white cursor-pointer hover:border-blue-500 transition file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white"
      />
      {fileLoading.file3 && <p className="text-xs text-slate-400 mt-2">Uploading...</p>}
      {uploadedFiles.file3 && (
        <div className="mt-2 p-2 bg-[#0a0f14] border border-[#2d3e5f] rounded flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{uploadedFiles.file3.type === 'pdf' ? '📄' : '🖼️'}</span>
            <div>
              <p className="text-xs text-white truncate">{uploadedFiles.file3.name}</p>
              <p className="text-xs text-slate-500">{(uploadedFiles.file3.size / 1024).toFixed(2)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewFile(uploadedFiles.file3)}
              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"
              title="Preview File"
            >
              👁️
            </button>
            <button
              type="button"
              onClick={() => deleteUploadedFile('file3')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>

    {/* File 4 */}
    <div className="border border-[#2d3e5f] rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">File 4</label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.gif"
        onChange={(e) => handleFileUpload(e, 'file4')}
        disabled={fileLoading.file4}
        className="w-full bg-[#0a0f14] border-2 border-dashed border-[#2d3e5f] rounded px-3 py-2 text-white cursor-pointer hover:border-blue-500 transition file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white"
      />
      {fileLoading.file4 && <p className="text-xs text-slate-400 mt-2">Uploading...</p>}
      {uploadedFiles.file4 && (
        <div className="mt-2 p-2 bg-[#0a0f14] border border-[#2d3e5f] rounded flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{uploadedFiles.file4.type === 'pdf' ? '📄' : '🖼️'}</span>
            <div>
              <p className="text-xs text-white truncate">{uploadedFiles.file4.name}</p>
              <p className="text-xs text-slate-500">{(uploadedFiles.file4.size / 1024).toFixed(2)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewFile(uploadedFiles.file4)}
              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"
              title="Preview File"
            >
              👁️
            </button>
            <button
              type="button"
              onClick={() => deleteUploadedFile('file4')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>

    {/* File 5 */}
    <div className="border border-[#2d3e5f] rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">File 5</label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.gif"
        onChange={(e) => handleFileUpload(e, 'file5')}
        disabled={fileLoading.file5}
        className="w-full bg-[#0a0f14] border-2 border-dashed border-[#2d3e5f] rounded px-3 py-2 text-white cursor-pointer hover:border-blue-500 transition file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white"
      />
      {fileLoading.file5 && <p className="text-xs text-slate-400 mt-2">Uploading...</p>}
      {uploadedFiles.file5 && (
        <div className="mt-2 p-2 bg-[#0a0f14] border border-[#2d3e5f] rounded flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{uploadedFiles.file5.type === 'pdf' ? '📄' : '🖼️'}</span>
            <div>
              <p className="text-xs text-white truncate">{uploadedFiles.file5.name}</p>
              <p className="text-xs text-slate-500">{(uploadedFiles.file5.size / 1024).toFixed(2)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewFile(uploadedFiles.file5)}
              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"
              title="Preview File"
            >
              👁️
            </button>
            <button
              type="button"
              onClick={() => deleteUploadedFile('file5')}
              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  </div>

  <p className="text-xs text-slate-400 mt-4">
    Supported: JPG, PNG, GIF, PDF | Max 5MB each
  </p>
</div>

{/* Preview Modal - Add this AFTER the file upload section and BEFORE the submit button */}
{/* Preview Modal */}
{previewFile && (
  <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
    <div className="bg-[#0f1419] border border-[#2d3e5f] rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
      
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-[#2d3e5f]">
        <h3 className="text-lg font-semibold text-blue-400">
          File Preview - {previewFile.name}
        </h3>
        <button
          type="button"
          onClick={() => setPreviewFile(null)}
          className="text-white text-2xl hover:text-red-500 transition"
        >
          ✕
        </button>
      </div>

      {/* Content */}
      <div className="p-4 overflow-auto max-h-[calc(90vh-140px)]">
        {previewFile.type === "pdf" ? (
          <iframe
            src={`${API_BASE}/${previewFile.path}`}
            className="w-full h-[600px] rounded"
            title={previewFile.name}
          />
        ) : (
          <img
            src={`${API_BASE}/${previewFile.path}`}
            alt={previewFile.name}
            className="max-w-full max-h-[600px] mx-auto rounded"
          />
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-between items-center p-4 border-t border-[#2d3e5f]">
        <div className="text-sm text-slate-400">
          <span className="font-medium">Type:</span> {previewFile.type === 'pdf' ? 'PDF Document' : 'Image'} 
          {' • '}
          <span className="font-medium">Size:</span> {(previewFile.size / 1024).toFixed(2)} KB
        </div>
        <a
          href={`${API_BASE}/${previewFile.path}`}
          download={previewFile.name}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition"
        >
          Download
        </a>
      </div>
    </div>
  </div>
)}

{/* Send Method Dropdown - ADDED BEFORE SUBMIT BUTTON */}
 <div>
    <label className="block text-sm font-medium mb-2">Sms Option</label>
    <select
      name="send_method"
      value={form.send_method || "0"}
      onChange={handleChange}
      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-1 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
    >
      <option value="0">None</option>
      <option value="1">Send Details</option>
      <option value="2">Send PDF</option>
      <option value="3">Send Details and PDF</option>
    </select>
  </div>

{/* Buttons */}
<div className="md:col-span-3 flex gap-4 pt-4">
  <button
    type="submit"
    disabled={loading}
    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition disabled:opacity-60"
  >
    {loading ? "Submitting..." : "Submit & Create Invoice"}
  </button>
</div>
</form>
            </div>
          </div>
        </div>
      </div>
    );
  }


  export default ServiceBill;