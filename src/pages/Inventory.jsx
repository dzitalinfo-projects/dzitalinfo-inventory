import React, { useState } from "react";
import { FaBox, FaExclamationTriangle, FaCheckCircle, FaSearch } from "react-icons/fa";

export default function Inventory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");

  const inventoryData = [
    { id: 1, name: "Aspirin 500mg", sku: "ASP-001", stock: 450, minLevel: 100, status: "safe", category: "Pain Relief" },
    { id: 2, name: "Amoxicillin 250mg", sku: "AMX-002", stock: 45, minLevel: 100, status: "low", category: "Antibiotics" },
    { id: 3, name: "Paracetamol 650mg", sku: "PAR-003", stock: 0, minLevel: 50, status: "critical", category: "Pain Relief" },
    { id: 4, name: "Ibuprofen 200mg", sku: "IBU-004", stock: 220, minLevel: 100, status: "safe", category: "Pain Relief" },
    { id: 5, name: "Vitamin C 500mg", sku: "VIT-005", stock: 80, minLevel: 100, status: "low", category: "Vitamins" },
    { id: 6, name: "Metformin 500mg", sku: "MET-006", stock: 340, minLevel: 100, status: "safe", category: "Diabetes" },
  ];

  const filteredData = inventoryData.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === "all" || item.status === filter;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status) => {
    switch(status) {
      case "critical": return "bg-red-900/20 border-red-700 text-red-300";
      case "low": return "bg-yellow-900/20 border-yellow-700 text-yellow-300";
      case "safe": return "bg-green-900/20 border-green-700 text-green-300";
      default: return "bg-slate-800 border-slate-700 text-slate-300";
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case "critical": return <FaExclamationTriangle className="text-red-500" />;
      case "low": return <FaExclamationTriangle className="text-yellow-500" />;
      case "safe": return <FaCheckCircle className="text-green-500" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Inventory Management</h1>
        <p className="text-slate-400">Monitor and manage pharmaceutical stock levels</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 p-4 rounded-lg">
          <p className="text-slate-400 text-sm mb-1">Total Items</p>
          <p className="text-2xl font-bold">{inventoryData.length}</p>
        </div>
        <div className="bg-green-900/20 border border-green-700 p-4 rounded-lg">
          <p className="text-green-400 text-sm mb-1">Optimal Stock</p>
          <p className="text-2xl font-bold">{inventoryData.filter(i => i.status === "safe").length}</p>
        </div>
        <div className="bg-yellow-900/20 border border-yellow-700 p-4 rounded-lg">
          <p className="text-yellow-400 text-sm mb-1">Low Stock</p>
          <p className="text-2xl font-bold">{inventoryData.filter(i => i.status === "low").length}</p>
        </div>
        <div className="bg-red-900/20 border border-red-700 p-4 rounded-lg">
          <p className="text-red-400 text-sm mb-1">Out of Stock</p>
          <p className="text-2xl font-bold">{inventoryData.filter(i => i.status === "critical").length}</p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex-1 min-w-[250px] relative">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded px-10 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded px-4 py-2 text-white focus:outline-none"
        >
          <option value="all">All Items</option>
          <option value="safe">Optimal Stock</option>
          <option value="low">Low Stock</option>
          <option value="critical">Out of Stock</option>
        </select>
      </div>

      {/* Inventory Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-700">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold">Product</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">SKU</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Category</th>
              <th className="px-6 py-3 text-right text-sm font-semibold">Current Stock</th>
              <th className="px-6 py-3 text-right text-sm font-semibold">Min Level</th>
              <th className="px-6 py-3 text-center text-sm font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item) => (
              <tr key={item.id} className="border-t border-slate-700 hover:bg-slate-700/50 transition">
                <td className="px-6 py-3 flex items-center gap-2">
                  <FaBox className="text-slate-500" />
                  {item.name}
                </td>
                <td className="px-6 py-3 text-slate-400">{item.sku}</td>
                <td className="px-6 py-3 text-slate-400">{item.category}</td>
                <td className="px-6 py-3 text-right font-semibold">{item.stock}</td>
                <td className="px-6 py-3 text-right text-slate-400">{item.minLevel}</td>
                <td className="px-6 py-3">
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded border ${getStatusColor(item.status)}`}>
                    {getStatusIcon(item.status)}
                    <span className="capitalize text-xs font-semibold">{item.status}</span>
                  </div>
                </td>
                
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
