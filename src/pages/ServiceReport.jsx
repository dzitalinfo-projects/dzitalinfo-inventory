import React, { useEffect, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FaPrint,
  FaCopy,
  FaFileCsv,
  FaFileExcel,
  FaFilePdf,
  FaSearch
} from "react-icons/fa";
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

  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setFromDate(today);
    setToDate(today);
    loadServices(today, today);
  }, []);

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
      console.error(err);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (message, type = "success") => {
    setPopupMessage(message);
    setPopupType(type);
    setShowPopup(true);
  };

  const closePopup = () => {
    setShowPopup(false);
  };

  const filteredServices = services.filter((service) => {
    const value = search.toLowerCase();

    return (
      (service.trans_num || "").toLowerCase().includes(value) ||
      (service.customer_name || "").toLowerCase().includes(value) ||
      (service.customer_mobile || "").toLowerCase().includes(value) ||
      (service.doctor_name || "").toLowerCase().includes(value) ||
      (service.patient_name || "").toLowerCase().includes(value)
    );
  });

  // ================= SEND SMS =================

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
      showAlert("No mobile number found", "error");
      return;
    }

    const smsRes = await axios.get(`${API_BASE}/SendSMS.php`, {
      params: {
        customer_mobile: serviceData.customer_mobile,
        customer_name: serviceData.customer_name || "",
        bill_no: serviceData.bill_no,
        amount: serviceData.amount || "0",
        msg_from: "vizag-animal-pharmacy",
        to_sms: "just_bill_details",
      },
    });

    if (smsRes.data.success) {
      showAlert(
        `✓ SMS sent successfully to ${serviceData.customer_name}!`,
        "success"
      );
    } else {
      showAlert(smsRes.data.message, "error");
    }
  } catch (err) {
    console.error(err);
    showAlert("Failed to send SMS", "error");
  }
};

// ================= DELETE =================

const deleteService = async (serviceId) => {
  if (!window.confirm("Delete this service bill?")) return;

  try {
    const res = await axios.post(`${API_BASE}/ServiceBill.php`, {
      id: serviceId,
    });

    if (res.data.status === "success") {
      showAlert("Deleted Successfully");
      loadServices();
    } else {
      showAlert("Delete Failed", "error");
    }
  } catch (err) {
    showAlert("Delete Failed", "error");
  }
};

// ================= COPY =================

const copyToClipboard = () => {
  if (filteredServices.length === 0) {
    showAlert("No data available", "error");
    return;
  }

  let txt =
    "Sl.No\tTransaction\tDate\tCustomer\tMobile\tDoctor\tPatient\n";

  filteredServices.forEach((s, i) => {
    txt += `${i + 1}\t${s.trans_num}\t${s.date}\t${s.customer_name}\t${s.customer_mobile}\t${s.doctor_name}\t${s.patient_name}\n`;
  });

  navigator.clipboard.writeText(txt);

  showAlert("Copied Successfully");
};

// ================= CSV =================

const exportCSV = () => {
  if (filteredServices.length === 0) {
    showAlert("No data", "error");
    return;
  }

  let csv =
    "Sl.No,Transaction,Date,Customer,Mobile,Doctor,Patient\n";

  filteredServices.forEach((s, i) => {
    csv += `"${i + 1}","${s.trans_num}","${s.date}","${s.customer_name}","${s.customer_mobile}","${s.doctor_name}","${s.patient_name}"\n`;
  });

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = "Service_Report.csv";

  link.click();
};

// ================= EXCEL =================

const exportExcel = () => {
  if (filteredServices.length === 0) {
    showAlert("No data", "error");
    return;
  }

  const data = filteredServices.map((s, i) => ({
    "Sl.No": i + 1,
    Transaction: s.trans_num,
    Date: s.date,
    Customer: s.customer_name,
    Mobile: s.customer_mobile,
    Doctor: s.doctor_name,
    Patient: s.patient_name,
  }));

  const ws = XLSX.utils.json_to_sheet(data);

  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, ws, "Services");

  XLSX.writeFile(wb, "Service_Report.xlsx");
};

// ================= PDF =================

const exportPDF = () => {
  if (filteredServices.length === 0) {
    showAlert("No data", "error");
    return;
  }

  const doc = new jsPDF("landscape");

  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, 300, 25, "F");

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("SERVICE REPORT", 148, 15, {
    align: "center",
  });

  doc.setFontSize(10);
  doc.setTextColor(60);

  doc.text(
    `Period : ${fromDate} to ${toDate}`,
    14,
    35
  );

  autoTable(doc, {
    startY: 42,

    head: [[
      "Sl.No",
      "Transaction",
      "Date",
      "Customer",
      "Mobile",
      "Doctor",
      "Patient",
    ]],

    body: filteredServices.map((s, i) => [
      i + 1,
      s.trans_num,
      s.date,
      s.customer_name,
      s.customer_mobile,
      s.doctor_name,
      s.patient_name,
    ]),

    headStyles: {
      fillColor: [30, 64, 175],
      textColor: 255,
      halign: "center",
      fontStyle: "bold",
    },

    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },

    styles: {
      fontSize: 9,
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.2,
    },

    didDrawPage: function () {
      doc.setFontSize(9);

      doc.text(
        `Page ${doc.internal.getNumberOfPages()}`,
        280,
        200
      );
    },
  });

  doc.save("Service_Report.pdf");
};

// ================= PRINT =================

const printReport = () => {
  if (filteredServices.length === 0) {
    showAlert("No data", "error");
    return;
  }

  const rows = filteredServices
    .map(
      (s, i) => `
<tr>
<td>${i + 1}</td>
<td>${s.trans_num}</td>
<td>${s.date}</td>
<td>${s.customer_name}</td>
<td>${s.customer_mobile}</td>
<td>${s.doctor_name}</td>
<td>${s.patient_name}</td>
</tr>`
    )
    .join("");

  const html = `
<html>

<head>

<title>Service Report</title>

<style>

body{
font-family:Arial;
padding:20px;
}

h2{
text-align:center;
}

table{
width:100%;
border-collapse:collapse;
margin-top:20px;
}

th{
background:#1e40af;
color:white;
}

th,td{
border:1px solid #999;
padding:8px;
font-size:13px;
}

tr:nth-child(even){
background:#f5f5f5;
}

</style>

</head>

<body>

<h2>Service Report</h2>

<p><b>Period :</b> ${fromDate} to ${toDate}</p>

<table>

<thead>

<tr>

<th>Sl.No</th>
<th>Transaction</th>
<th>Date</th>
<th>Customer</th>
<th>Mobile</th>
<th>Doctor</th>
<th>Patient</th>

</tr>

</thead>

<tbody>

${rows}

</tbody>

</table>

</body>

</html>
`;

  const win = window.open("");

  win.document.write(html);

  win.document.close();

  win.print();
};

  return (
    <div className="p-6 bg-[#0b1116] min-h-screen text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Service Bill History</h2>
          <p className="text-slate-400 text-sm">
            View, Search, Export and Manage Service Bills
          </p>
        </div>

        <div className="text-right text-sm text-slate-400">
          <div>
            Total Bills :{" "}
            <span className="text-blue-400 font-semibold">
              {filteredServices.length}
            </span>
          </div>

          <div>
            {fromDate} → {toDate}
          </div>
        </div>
      </div>

      {/* Popup */}
      {showPopup && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="bg-white rounded-xl p-8 w-[380px] shadow-2xl">
            <h2
              className={`text-2xl font-bold mb-3 ${
                popupType === "success"
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {popupType === "success"
                ? "Success"
                : "Error"}
            </h2>

            <p className="text-gray-700 mb-6">
              {popupMessage}
            </p>

            <button
              onClick={closePopup}
              className={`w-full py-3 rounded-lg text-white ${
                popupType === "success"
                  ? "bg-green-600"
                  : "bg-red-600"
              }`}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-[#141c26] rounded-xl p-5 border border-slate-700 mb-5">
        <div className="grid md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm mb-1 block">
              From Date
            </label>

            <input
              type="date"
              value={fromDate}
              onChange={(e) =>
                setFromDate(e.target.value)
              }
              className="w-full rounded-lg bg-[#0b1116] border border-slate-600 px-3 py-2"
            />
          </div>

          <div>
            <label className="text-sm mb-1 block">
              To Date
            </label>

            <input
              type="date"
              value={toDate}
              onChange={(e) =>
                setToDate(e.target.value)
              }
              className="w-full rounded-lg bg-[#0b1116] border border-slate-600 px-3 py-2"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => loadServices()}
              className="w-full bg-blue-600 hover:bg-blue-700 rounded-lg py-2"
            >
              Submit
            </button>
          </div>

          <div className="flex items-end">
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="w-full rounded-lg bg-[#0b1116] border border-slate-600 px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[#141c26] rounded-xl border border-slate-700 p-4 flex flex-wrap gap-3 mb-5">

        <button
          onClick={copyToClipboard}
          className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg"
        >
          Copy
        </button>

        <button
          onClick={exportCSV}
          className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg"
        >
          CSV
        </button>

        <button
          onClick={exportExcel}
          className="bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg"
        >
          Excel
        </button>

        <button
          onClick={exportPDF}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
        >
          PDF
        </button>

        <button
          onClick={printReport}
          className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <FaPrint />
          Print
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="mb-4 text-blue-400">
          Loading...
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full text-sm">

          <thead className="bg-[#182230] text-white">

            <tr>

              <th className="p-3 text-left">Transaction</th>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Mobile</th>
              <th className="p-3 text-left">Doctor</th>
              <th className="p-3 text-left">Patient</th>
              <th className="p-3 text-center">Actions</th>

            </tr>

          </thead>

          <tbody>

            {filteredServices.length === 0 ? (

              <tr>

                <td
                  colSpan="7"
                  className="text-center py-10 text-slate-400"
                >
                  No Service Bills Found
                </td>

              </tr>

            ) : (

              filteredServices.map((service, index) => (

                <tr
                  key={service.id}
                  className={`${
                    index % 2 === 0
                      ? "bg-[#0f1419]"
                      : "bg-[#151d29]"
                  } hover:bg-[#233247]`}
                >

                  <td className="p-3">
                    {service.trans_num}
                  </td>

                  <td className="p-3">
                    {service.date}
                  </td>

                  <td className="p-3">
                    {service.customer_name}
                  </td>

                  <td className="p-3">
                    {service.customer_mobile}
                  </td>

                  <td className="p-3">
                    {service.doctor_name}
                  </td>

                  <td className="p-3">
                    {service.patient_name}
                  </td>

                  <td className="p-3">

                    <div className="flex justify-center gap-2">

                      <button
                        onClick={() =>
                          sendSMS(service)
                        }
                        className="bg-purple-600 px-3 py-1 rounded"
                      >
                        SMS
                      </button>

                      <button
                        onClick={() =>
                          navigate(
                            `/service-bill-invoice/${service.trans_num}`
                          )
                        }
                        className="bg-green-600 px-3 py-1 rounded"
                      >
                        Print
                      </button>

                      <button
                        onClick={() =>
                          navigate(
                            `/service-bill?trans_num=${service.trans_num}`
                          )
                        }
                        className="bg-blue-600 px-3 py-1 rounded"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() =>
                          deleteService(service.id)
                        }
                        className="bg-red-600 px-3 py-1 rounded"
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

      {/* Footer */}
      <div className="flex justify-between items-center mt-4 text-sm text-slate-400">

        <span>
          Showing {filteredServices.length} of {services.length} entries
        </span>

        <span>
          Report Period : {fromDate} → {toDate}
        </span>

      </div>

    </div>
  );
}