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
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Issue Category</h3>
        <p>{data.issue_category || "—"}</p>
      </section>

      {/* 4️⃣ VACCINATIONS */}
      {Array.isArray(data.vaccinations) && data.vaccinations.length > 0 && (
        <section className="mb-3">
          <h3 className="font-semibold border-b mb-1">
            Vaccination Details
          </h3>

          <table className="w-full text-xs border border-black">
            <thead>
              <tr className="border-b border-black">
                <th className="border-r border-black p-1 text-left">
                  Vaccine
                </th>
                <th className="border-r border-black p-1 text-left">
                  Vaccination Date
                </th>
                <th className="p-1 text-left">
                  Reminder Date
                </th>
              </tr>
            </thead>
            <tbody>
              {data.vaccinations.map((v, i) => (
                <tr key={i} className="border-t border-black">
                  <td className="border-r border-black p-1">
                    {v.vaccine_name}
                  </td>
                  <td className="border-r border-black p-1">
                    {v.vaccination_date || "-"}
                  </td>
                  <td className="p-1">
                    {v.reminder_dates || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* 5️⃣ AMOUNT */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Amount</h3>
        <p>₹ {data.amount}</p>
      </section>

      {/* 6️⃣ SYMPTOMS / OBSERVATIONS */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">
          Symptoms / Observations
        </h3>
        <p className="whitespace-pre-line">{data.observation}</p>
      </section>

      {/* DIAGNOSIS */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">Diagnosis</h3>
        <p className="whitespace-pre-line">{data.diagnosis}</p>
      </section>

      {/* TREATMENT PLAN */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">
          Treatment Plan
        </h3>
        <p className="whitespace-pre-line">{data.treatment}</p>
      </section>

      {/* FOLLOW UP */}
      <section className="mb-3">
        <h3 className="font-semibold border-b mb-1">
          Follow Up
        </h3>
        <p className="whitespace-pre-line">{data.followup}</p>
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