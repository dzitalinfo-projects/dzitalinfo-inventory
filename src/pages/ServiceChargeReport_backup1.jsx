import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";


export default function ServiceChargeReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const navigate = useNavigate();

  /* 🔹 Fetch report with date filter */
  const fetchData = async () => {
    if (!fromDate || !toDate) {
      setError("Please select From Date and To Date");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.get(
        `/api/ServiceCharges.php?action=report&from_date=${fromDate}&to_date=${toDate}`
      );

      setData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError("Failed to load report");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (id) => {
    navigate(`/service-charges?id=${id}`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    setDeletingId(id);
    try {
      await axios.delete(`/api/ServiceCharges.php?id=${id}`);
      fetchData(); // reload after delete
    } catch {
      alert("Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-8">
      <div className="max-w-6xl mx-auto bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] shadow-2xl p-8">

        <h2 className="text-2xl font-bold text-blue-400 mb-6">
          Service Charges Report
        </h2>

        {/* 🔹 Date Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded"
            />
          </div>

          <div>
            <label className="block mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#0a0f14] border border-[#2d3e5f] p-2 rounded"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchData}
              className="w-full px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded font-semibold"
            >
              Submit
            </button>
          </div>
        </div>

        {loading && <div>Loading...</div>}

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-300 rounded">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-slate-700 rounded-lg">
              <thead>
                <tr className="bg-[#22304a] text-blue-300">
                  <th className="px-4 py-2 border">Date</th>
                  <th className="px-4 py-2 border">Customer Name</th>
                  <th className="px-4 py-2 border">Mobile</th>
                  <th className="px-4 py-2 border">Species</th>
                  <th className="px-4 py-2 border">Service</th>
                  <th className="px-4 py-2 border">Amount</th>
                  <th className="px-4 py-2 border">Actions</th>
                </tr>
              </thead>

              <tbody>
                {data.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-4">
                      No records found
                    </td>
                  </tr>
                )}

                {data.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-slate-700 hover:bg-[#22304a]/30"
                  >
                    <td className="px-4 py-2 border">{row.date}</td>
                    <td className="px-4 py-2 border">{row.customer_name}</td>
                    <td className="px-4 py-2 border">{row.customer_mobile}</td>
                    <td className="px-4 py-2 border">{row.specie_name}</td>
                    <td className="px-4 py-2 border">{row.service}</td>
                    <td className="px-4 py-2 border">{row.amount}</td>
                    <td className="px-4 py-2 border text-center">
                      <button
                        className="text-blue-400 hover:underline mr-3"
                        onClick={() => handleEdit(row.id)}
                        disabled={deletingId === row.id}
                      >
                        Edit
                      </button>
                      <button
                        className="text-red-400 hover:underline"
                        onClick={() => handleDelete(row.id)}
                        disabled={deletingId === row.id}
                      >
                        {deletingId === row.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}