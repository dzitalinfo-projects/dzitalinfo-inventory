import React, { useEffect, useState } from "react";
import axios from "axios";

import { API_BASE } from "../config";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [taxCategories, setTaxCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [formData, setFormData] = useState({
    name: "",
    shortten_name: "",
    manufacturer: "",
    group: "",
    hsn_code: "",
    shorten_remainder: "",
    tax: "",
    status: "",
  });

  // Fetch all data
  useEffect(() => {
    fetchProducts();
    fetchGroups();
    fetchManufacturers();
    fetchTaxCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/products.php?action=get`);
      if (response.data.status === "success") {
        setProducts(response.data.data || []);
        setError("");
      } else {
        setError(response.data.message || "Failed to fetch products");
      }
    } catch (err) {
      setError("Error fetching data: " + err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroups = async () => {
    try {
      const response = await axios.get(`${API_BASE}/groups.php?action=get`);
      if (response.data.status === "success") {
        setGroups(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching groups: " + err.message);
    }
  };

  const fetchManufacturers = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/manufacturers.php?action=get`,
      );
      if (response.data.status === "success") {
        setManufacturers(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching manufacturers: " + err.message);
    }
  };

  const fetchTaxCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE}/tax.php`);
      if (response.data.status === "success") {
        setTaxCategories(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching tax categories: " + err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.group) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const action = editingId ? "update" : "create";
      const url = editingId
        ? `${API_BASE}/products.php?action=${action}&id=${editingId}`
        : `${API_BASE}/products.php?action=${action}`;
      await axios.post(url, formData);

      fetchProducts();
      resetForm();
      setError("");
      alert(`Product ${editingId ? "updated" : "added"} successfully!`);
    } catch (err) {
      setError("Error saving product: " + err.message);
    }
  };

  const handleEdit = (product) => {
    setFormData(product);
    setEditingId(product.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?"))
      return;

    try {
      await axios.delete(`${API_BASE}/products.php?action=delete`, {
        data: { id },
      });
      fetchProducts();
      setError("");
    } catch (err) {
      setError("Error deleting product: " + err.message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      shortten_name: "",
      manufacturer: "",
      group: "",
      hsn_code: "",
      shorten_remainder: "",
      tax: "",
      status: "",
    });
    setEditingId(null);
    setShowModal(false);
  };

  // EXPORT FUNCTIONS
  const exportToCSV = () => {
    if (products.length === 0) {
      alert("No data to export");
      return;
    }

    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    const rows = products.map((product) => [
      product.name,
      product.shortten_name,
      product.manufacturer || "",
      product.group || "",
      product.hsn_code || "",
      product.tax || "",
      product.status === 1 ? "Active" : "Inactive",
    ]);

    let csv = columns.join(",") + "\n";
    rows.forEach((row) => {
      csv += row.map((cell) => `"${cell || ""}"`).join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
  };

  const copyToClipboard = () => {
    if (products.length === 0) {
      alert("No data to copy");
      return;
    }

    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    let text = columns.join("\t") + "\n";
    products.forEach((product) => {
      text += `${product.name}\t${product.shortten_name}\t${product.manufacturer || ""}\t${product.group || ""}\t${product.hsn_code || ""}\t${product.tax || ""}\t${product.status === 1 ? "Active" : "Inactive"}\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      alert("Data copied to clipboard!");
    });
  };

  const printTable = () => {
    if (products.length === 0) {
      alert("No data to print");
      return;
    }

    const columns = [
      "Name",
      "Shortened Name",
      "Manufacturer",
      "Group",
      "HSN Code",
      "Tax",
      "Status",
    ];
    let html =
      "<h2>Products Report</h2><table border='1' style='width:100%; border-collapse: collapse;'><tr>";
    columns.forEach(
      (col) =>
        (html += `<th style='padding: 8px; border: 1px solid #000;'>${col}</th>`),
    );
    html += "</tr>";

    products.forEach((product) => {
      html += "<tr>";
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.shortten_name}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.manufacturer || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.group || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.hsn_code || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.tax || ""}</td>`;
      html += `<td style='padding: 8px; border: 1px solid #000;'>${product.status === 1 ? "Active" : "Inactive"}</td>`;
      html += "</tr>";
    });
    html += "</table>";

    const printWindow = window.open("", "", "height=800,width=1200");
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredProducts = products.filter(
    (product) =>
      (product.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (product.shortten_name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (product.manufacturer || "").toLowerCase().includes(search.toLowerCase()),
  );

  // PAGINATION LOGIC
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Products Management</h1>
          <p className="text-slate-400">Manage all products and inventory</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
            {error}
          </div>
        )}

        {/* Add Button */}
        <div className="mb-6">
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
          >
            + Add Product
          </button>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg w-full max-w-4xl max-h-screen overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 p-6 border-b border-[#2d3e5f] flex justify-between items-center bg-gradient-to-b from-[#1a2332] to-[#0f1419]">
                <h2 className="text-2xl font-bold">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <button
                  onClick={resetForm}
                  className="text-slate-400 hover:text-white transition text-2xl"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  {/* Product Name */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Product name"
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  {/* Shortened Name */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Shortened Name
                    </label>
                    <input
                      type="text"
                      name="shortten_name"
                      value={formData.shortten_name}
                      onChange={handleInputChange}
                      placeholder="Shortened name"
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Manufacturer */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Manufacturer
                    </label>
                    <select
                      name="manufacturer"
                      value={formData.manufacturer}
                      onChange={handleInputChange}
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">--Manufacturer--</option>
                      {manufacturers.map((mfg) => (
                        <option key={mfg.id} value={mfg.id}>
                          {mfg.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Group */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Group *
                    </label>
                    <select
                      name="group"
                      value={formData.group}
                      onChange={handleInputChange}
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    >
                      <option value="">--Group--</option>
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name || group.id}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* HSN Code */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      HSN Code
                    </label>
                    <input
                      type="text"
                      name="hsn_code"
                      value={formData.hsn_code}
                      onChange={handleInputChange}
                      placeholder="HSN code"
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Shorten Remainder */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Shorten Remainder
                    </label>
                    <input
                      type="text"
                      name="shorten_remainder"
                      value={formData.shorten_remainder}
                      onChange={handleInputChange}
                      placeholder="Shorten remainder"
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Tax */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Tax
                    </label>
                    <select
                      name="tax"
                      value={formData.tax}
                      onChange={handleInputChange}
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">--Tax--</option>
                      {taxCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Status
                    </label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full bg-[#0a0f14] border border-[#2d3e5f] rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">--Status--</option>
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </div>

                  {/* Buttons */}
                  <div className="lg:col-span-4 flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-blue-500/50 transition"
                    >
                      {editingId ? "Update Product" : "Submit"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-6 py-2 bg-slate-700 rounded-lg text-white font-medium hover:bg-slate-600 transition"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Products List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <div className="h-12 w-12 border-4 border-blue-500 border-t-cyan-400 rounded-full"></div>
            </div>
            <p className="mt-4 text-slate-400">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg">
            <p className="text-slate-400 text-lg">No products found</p>
          </div>
        ) : (
          <div className="bg-gradient-to-b from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-lg overflow-hidden">
            {/* Export Buttons */}
            <div className="p-4 border-b border-[#2d3e5f] flex flex-wrap gap-3">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                Copy
              </button>
              <button
                onClick={exportToCSV}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                CSV
              </button>
              <button
                onClick={printTable}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded text-white text-sm font-medium transition"
              >
                Print
              </button>
              <div className="ml-auto">
                <input
                  type="text"
                  placeholder="Search:"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="px-4 py-2 bg-[#0a0f14] border border-[#2d3e5f] rounded text-white text-sm"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-300">
                <thead className="bg-[#0a0f14] border-b border-[#2d3e5f]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Product Name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Shortened Name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Manufacturer
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Group
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-white">
                      Status
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentProducts.map((product, index) => (
                    <tr
                      key={product.id}
                      className={`border-b border-[#2d3e5f] hover:bg-[#0a0f14] transition ${
                        index % 2 === 0 ? "bg-[#0f1419]" : "bg-[#1a2332]"
                      }`}
                    >
                      <td className="px-4 py-3 text-white font-medium">
                        {product.name}
                      </td>
                      <td className="px-4 py-3">
                        {product.shortten_name || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {product.manufacturer || "-"}
                      </td>
                      <td className="px-4 py-3">{product.group || "-"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded text-xs font-medium ${
                            product.status === 1 ||
                            product.status === "1" ||
                            product.status === "Active"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {product.status === 1 ||
                          product.status === "1" ||
                          product.status === "Active"
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleEdit(product)}
                          className="text-blue-400 hover:text-blue-300 font-medium transition mr-3"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-red-400 hover:text-red-300 font-medium transition"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-[#2d3e5f] bg-[#0a0f14] flex items-center justify-between gap-4 flex-wrap">
              <div className="text-xs text-slate-400">
                Showing{" "}
                <span className="text-slate-300 font-medium">
                  {currentProducts.length > 0 ? startIndex + 1 : 0}-
                  {Math.min(endIndex, filteredProducts.length)}
                </span>{" "}
                of{" "}
                <span className="text-slate-300 font-medium">
                  {filteredProducts.length}
                </span>{" "}
                products
              </div>

              <div className="flex items-center gap-1">
                {/* First Page */}
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-2 py-1 text-slate-400 hover:text-white disabled:opacity-40 transition text-xs font-medium"
                  title="First page"
                >
                  ≪
                </button>

                {/* Prev */}
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className="px-2 py-1 text-slate-400 hover:text-white disabled:opacity-40 transition text-xs font-medium"
                  title="Previous"
                >
                  ‹
                </button>

                {/* Page Numbers - Smart rendering */}
                <div className="flex items-center gap-0.5 ml-2">
                  {totalPages <= 10 ? (
                    // Show all pages if 10 or less
                    Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`w-7 h-7 rounded text-xs font-medium transition ${
                            currentPage === page
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:text-white hover:bg-slate-700"
                          }`}
                        >
                          {page}
                        </button>
                      ),
                    )
                  ) : (
                    // Smart pagination for many pages
                    <>
                      {/* First page */}
                      <button
                        onClick={() => setCurrentPage(1)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${
                          currentPage === 1
                            ? "bg-blue-600 text-white"
                            : "text-slate-400 hover:text-white hover:bg-slate-700"
                        }`}
                      >
                        1
                      </button>

                      {/* Left dots */}
                      {currentPage > 3 && (
                        <span className="text-slate-500 px-1">...</span>
                      )}

                      {/* Pages around current */}
                      {Array.from(
                        { length: Math.min(3, totalPages - 1) },
                        (_, i) => {
                          const offset = Math.max(2, currentPage - 1);
                          return offset + i;
                        },
                      )
                        .filter((p) => p > 1 && p < totalPages)
                        .map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-7 h-7 rounded text-xs font-medium transition ${
                              currentPage === page
                                ? "bg-blue-600 text-white"
                                : "text-slate-400 hover:text-white hover:bg-slate-700"
                            }`}
                          >
                            {page}
                          </button>
                        ))}

                      {/* Right dots */}
                      {currentPage < totalPages - 2 && (
                        <span className="text-slate-500 px-1">...</span>
                      )}

                      {/* Last page */}
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className={`w-7 h-7 rounded text-xs font-medium transition ${
                          currentPage === totalPages
                            ? "bg-blue-600 text-white"
                            : "text-slate-400 hover:text-white hover:bg-slate-700"
                        }`}
                      >
                        {totalPages}
                      </button>
                    </>
                  )}
                </div>

                {/* Next */}
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 text-slate-400 hover:text-white disabled:opacity-40 transition text-xs font-medium ml-2"
                  title="Next"
                >
                  ›
                </button>

                {/* Last Page */}
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 text-slate-400 hover:text-white disabled:opacity-40 transition text-xs font-medium"
                  title="Last page"
                >
                  ≫
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
