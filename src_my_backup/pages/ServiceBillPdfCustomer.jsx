import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import { API_BASE } from "../config";

export default function ServiceBillInvoice() {
  const { trans_num } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchCaseSummary();
  }, []);

  const fetchCaseSummary = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/ServiceBill.php?trans_num=${trans_num}`
      );
      setData(res.data || null);
    } catch (err) {
      console.error("Invoice load error", err);
    }
  };

  if (!data) {
    return <div className="p-6 text-center">Loading Case Summary…</div>;
  }

  return (
    <div className="bg-white text-black max-w-4xl mx-auto p-8 text-sm print:p-0">

      {/* HEADER */}
      <div className="flex justify-between items-start border-b pb-3 mb-4">
        <div>
          <h1 className="text-lg font-bold uppercase">
            VIZAG ANIMAL PHARMACY
          </h1>
          <p className="text-xs">
            Madhuruvada, Andhra Pradesh, India
          </p>
        </div>

        <div className="text-right text-xs">
          <p><b>Case No:</b> {data.trans_num}</p>
          <p><b>Consultation Date:</b> {data.date}</p>
        </div>
      </div>

      {/* OWNER DETAILS */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Owner Details</h3>
        <div className="grid grid-cols-2 gap-y-1">
          <p><b>Name:</b> {data.customer_name}</p>
          <p><b>Contact:</b> {data.customer_mobile}</p>
          <p className="col-span-2">
            <b>Address:</b> {data.customer_address}
          </p>
        </div>
      </section>

      {/* 1️⃣ CONSULTATION */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Consultation</h3>
        <p><b>Consulting Vet:</b> {data.doctor_name}</p>
      </section>

      {/* 2️⃣ PATIENT DETAILS */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Patient Details</h3>
        <div className="grid grid-cols-3 gap-y-1">
          <p><b>Name:</b> {data.patient_name}</p>
          <p><b>Species:</b> {data.specie_name}</p>
          <p><b>Breed:</b> {data.breed_name}</p>
          <p><b>Gender:</b> {data.gender}</p>
          <p><b>DOB:</b> {data.date_of_birth}</p>
          <p><b>Age:</b> {data.age}</p>
          <p><b>Body Weight:</b> {data.body_weight}</p>
        </div>
      </section>

      {/* 3️⃣ ISSUE CATEGORY */}
      {/* 3️⃣ UPLOADED FILES */}
<section className="mb-3">
  <h3 className="font-semibold border-b mb-2">Uploaded PDF's</h3>

  {Array.isArray(data.photos) && data.photos.length > 0 ? (
    <ul className="space-y-1">
      {data.photos
        .filter(file => file.file_type === "pdf")
        .map((file, index) => (
          <li key={index} className="flex items-center gap-2">
            <span>📄</span>
            <a
              href={`${API_BASE}/${file.file_path}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline hover:text-blue-800"
            >
              {file.file_name}
            </a>
          </li>
        ))}
    </ul>
  ) : (
    <p className="text-xs text-gray-500">No PDF files uploaded</p>
  )}
</section>


      
      {/* FOOTER */}
      <div className="border-t mt-6 pt-3 text-xs flex justify-between">
      </div>

      {/* PRINT BUTTON */}
      <div className="text-center mt-6 print:hidden">
        <button
          onClick={() => window.print()}
          className="bg-blue-600 text-white px-6 py-2 rounded"
        >
          Print Case Summary
        </button>
      </div>
    </div>
  );
}