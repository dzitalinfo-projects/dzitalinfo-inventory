import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";

export default function ServiceReport() {
  const [services, setServices] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [popupType, setPopupType] = useState("success");
  const navigate = useNavigate();

  // ✅ Auto-fetch today's data on page load
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setFromDate(today);
    setToDate(today);
    loadServices(today, today);
  }, []);

  // ✅ Load services based on date filter
  const loadServices = async (from = fromDate, to = toDate) => {
    if (!from || !to) {
      showAlert("Please select From Date and To Date", "error");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.get(
        `${API_BASE}/vizag_animal_pharmacy_api.php?transac=get_service_bills_by_dates&from_date=${from}&to_date=${to}`
      );

      if (res.data.status && Array.isArray(res.data.data)) {
  setServices(res.data.data);
} else {
  setServices([]);
}

    } catch (err) {
      console.error("Error loading service bills:", err);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Custom Alert Function with Beautiful Popup
  const showAlert = (message, type = "success") => {
    setPopupMessage(message);
    setPopupType(type);
    setShowPopup(true);
  };

  // ✅ Close popup
  const closePopup = () => {
    setShowPopup(false);
  };

  // ✅ Send SMS directly (no confirmation)
  const sendSMS = async (service) => {
    if (!service.trans_num) {
      showAlert("Transaction number not found", "error");
      return;
    }

    try {
      const fetchRes = await axios.get(
        `${API_BASE}/ServiceBill.php?trans_num=${service.trans_num}`
      );

      if (!fetchRes.data) {
        showAlert("Service details not found", "error");
        return;
      }

      const serviceData = fetchRes.data;

      if (!serviceData.customer_mobile) {
        showAlert("No mobile number found for this customer", "error");
        return;
      }

      if (!serviceData.bill_no) {
        showAlert("Bill number not found", "error");
        return;
      }

      const smsRes = await axios.get(`${API_BASE}/SendSMS.php`, {
        params: {
          customer_mobile: serviceData.customer_mobile,
          customer_name: serviceData.customer_name || '',
          bill_no: serviceData.bill_no,
          amount: serviceData.amount || '0',
          msg_from: 'vizag-animal-pharmacy',
          to_sms: 'just_bill_details'
        }
      });

      console.log("SMS Response:", smsRes.data);

      if (smsRes.data.success) {
        showAlert(`✓ SMS sent successfully to ${serviceData.customer_name}!`, "success");
      } else {
        showAlert(smsRes.data.message || "Failed to send SMS", "error");
      }
    } catch (err) {
      console.error("Error sending SMS:", err);
      showAlert("Error sending SMS: " + (err.response?.data?.message || err.message), "error");
    }
  };

  // ✅ Delete service bill
  const deleteService = async (serviceId) => {
    if (!window.confirm("Are you sure you want to delete this service bill?")) return;

    try {
      const res = await axios.post(`${API_BASE}/ServiceBill.php`, { id: serviceId });
      if (res.data.status === "success") {
        showAlert("Service bill deleted successfully!", "success");
        loadServices();
      } else {
        showAlert("Failed to delete service bill", "error");
      }
    } catch (err) {
      console.error("Error deleting service bill:", err);
      showAlert("Error deleting service bill", "error");
    }
  };

  return (
    <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-lg">
      <h2 className="text-lg font-semibold mb-4">Service Bill History</h2>

      {/* ✅ Beautiful Alert Popup with OK Button */}
      {showPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4 animate-scale-in">
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className={`rounded-full p-4 ${
                popupType === 'success' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {popupType === 'success' ? (
                  <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                ) : (
                  <svg className="w-16 h-16 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                )}
              </div>
            </div>

            {/* Message */}
            <h3 className={`text-2xl font-bold text-center mb-2 ${
              popupType === 'success' ? 'text-green-600' : 'text-red-600'
            }`}>
              {popupType === 'success' ? 'Success!' : 'Error!'}
            </h3>
            <p className="text-gray-700 text-center text-lg mb-6">
              {popupMessage}
            </p>

            {/* OK Button */}
            <button
              onClick={closePopup}
              className={`w-full font-semibold py-3 px-6 rounded-lg text-white transition transform hover:scale-105 ${
                popupType === 'success' 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Date Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm mb-1 text-white">From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white"
            style={{ colorScheme: 'dark' }}
          />
        </div>

        <div>
          <label className="block text-sm mb-1 text-white">To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full bg-[#0a0f14] border border-slate-700 px-3 py-2 rounded text-white"
            style={{ colorScheme: 'dark' }}
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={() => loadServices()}
            className="w-full bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-white"
          >
            Submit
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-slate-400 mb-4">Loading...</div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-700">
            <tr className="text-slate-400 text-xs uppercase">
              <th className="text-left py-3 px-3">Transaction No</th>
              <th className="text-left py-3 px-3">Date</th>
              <th className="text-left py-3 px-3">Customer</th>
              <th className="text-left py-3 px-3">Mobile</th>
              <th className="text-left py-3 px-3">Doctor</th>
              <th className="text-left py-3 px-3">Patient</th>
              <th className="text-right py-3 px-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-6 text-slate-500">
                  No service bills found
                </td>
              </tr>
            ) : (
              services.map((service) => (
                <tr
                  key={service.id}
                  className="border-b border-slate-800 hover:bg-[#0a0f14] transition"
                >
                  <td className="py-3 px-3 text-white">{service.trans_num}</td>
                  <td className="py-3 px-3 text-slate-300">{service.date}</td>
                  <td className="py-3 px-3 text-slate-300">{service.customer_name}</td>
                  <td className="py-3 px-3 text-slate-300">{service.customer_mobile}</td>
                  <td className="py-3 px-3 text-slate-300">{service.doctor_name}</td>
                  <td className="py-3 px-3 text-slate-300">{service.patient_name}</td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => sendSMS(service)}
                        className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded text-white text-xs"
                        title="Send SMS"
                      >
                        Send SMS
                      </button>
                      
                      <button
                        onClick={() => navigate(`/service-bill-invoice/${service.trans_num}`)}
                        className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-white text-xs"
                      >
                        Print
                      </button>
                      <button
                        onClick={() => navigate(`/service-bill?trans_num=${service.trans_num}`)}
                        className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-white text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteService(service.id)}
                        className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-white text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes scale-in {
          from {
            transform: scale(0.8);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
