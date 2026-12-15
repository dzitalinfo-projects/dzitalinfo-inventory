import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash, FiPrinter } from "react-icons/fi";

export default function MyPurchases() {
  const [purchases, setPurchases] = useState([]);
  const navigate = useNavigate();

  // Load all purchases (credit records)
  const loadPurchases = async () => {
    try {
      const res = await axios.get(`${API_BASE}/get_purchases.php`);
      if (res.data.status === "success") {
        setPurchases(res.data.data);
      }
    } catch (err) {
      console.error("Error loading purchases:", err);
    }
  };

  useEffect(() => {
    loadPurchases();
  }, []);

  // Delete purchase
  const deletePurchase = async (purchaseId) => {
    if (!window.confirm("Are you sure you want to delete this purchase?")) return;

    try {
      const res = await axios.post(`${API_BASE}/delete_purchase.php`, { id: purchaseId });
      if (res.data.status === "success") {
        alert("Purchase deleted successfully!");
        loadPurchases();
      } else {
        alert("Failed to delete purchase");
      }
    } catch (err) {
      console.error("Error deleting purchase:", err);
    }
  };

  return (
    <div className="p-6 border border-slate-800 bg-[#0b1116] rounded-lg">
      <h2 className="text-lg font-semibold mb-4">Purchase History</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-700">
            <tr className="text-slate-400 text-xs uppercase">
              <th className="text-left py-3 px-3">Invoice No</th>
              <th className="text-left py-3 px-3">Date</th>
              <th className="text-left py-3 px-3">Supplier Name</th>
              <th className="text-left py-3 px-3">Place of Supply</th>
              <th className="text-left py-3 px-3">Cgst</th>
              <th className="text-left py-3 px-3">Sgst</th>
              <th className="text-left py-3 px-3">Igst</th>
              <th className="text-right py-3 px-3">Taxable</th>
              <th className="text-right py-3 px-3">Tax</th>
              <th className="text-right py-3 px-3">Total</th>
              <th className="text-center py-3 px-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {purchases.length === 0 ? (
              <tr>
                <td colSpan="11" className="text-center py-6 text-slate-500">
                  No purchases found
                </td>
              </tr>
            ) : (
              purchases.map((purchase) => (
                <tr key={purchase.id} className="border-b border-slate-800 hover:bg-[#0a0f14] transition">
                  <td className="py-3 px-3 text-white">{purchase.invoice_no}</td>
                  <td className="py-3 px-3 text-slate-300">{purchase.invoice_date}</td>
                  <td className="py-3 px-3 text-slate-300">{purchase.customer_name}</td>
                  <td className="py-3 px-3 text-slate-300">{purchase.place_of_supply}</td>
                  <td className="py-3 px-3 text-slate-300">{parseFloat(purchase.invoice_cgst_amt || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-slate-300">{parseFloat(purchase.invoice_sgst_amt || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-slate-300">{parseFloat(purchase.invoice_igst_amt || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-right text-slate-300">₹ {parseFloat(purchase.invoice_taxable || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-right text-emerald-400">₹ {parseFloat(purchase.invoice_tax_amt || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-right text-white font-semibold">₹ {parseFloat(purchase.paid_amount || 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-center">
                    <div className="flex gap-2 justify-center">
                      {/* EDIT BUTTON */}
                      <button
                        onClick={() => navigate(`/purchase?id=${purchase.id}`)}
                        className="bg-blue-600 hover:bg-blue-700 px-2 py-1 rounded text-white text-xs flex items-center gap-1"
                        title="Edit"
                      >
                        <FiEdit />
                      </button>
                      {/* PRINT BUTTON */}
                      <button
                        onClick={() =>
                          window.open(
                            `${API_BASE}/get_purchase_invoice.php?transaction_number=${purchase.transaction_number}`,
                            "_blank"
                          )
                        }
                        className="bg-green-600 hover:bg-green-700 px-2 py-1 rounded text-white text-xs flex items-center gap-1"
                        title="Print"
                      >
                        <FiPrinter />
                      </button>
                      {/* DELETE BUTTON */}
                      <button
                        onClick={() => deletePurchase(purchase.id)}
                        className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-white text-xs flex items-center gap-1"
                        title="Delete"
                      >
                        <FiTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}