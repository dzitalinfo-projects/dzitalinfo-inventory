<?php
/**
 * Modern Pharmacy Management System
 * Stock Management
 */
$activeMenu = 'Stock';
require_once __DIR__ . '/db.php';
include_once __DIR__ . '/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="flex items-center justify-between mb-8">
        <div>
            <h1 class="text-4xl font-bold text-white">Stock Management</h1>
            <p class="text-slate-400 mt-2">Add & manage medicine stock batches</p>
        </div>
        <button onclick="openAddStockModal()" class="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg flex items-center gap-2 transition">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
            Add Stock
        </button>
    </div>

    <!-- Filters -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <input type="text" id="search-medicine" placeholder="Search medicine..." class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
        <select id="expiry-filter" class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
            <option value="">All Batches</option>
            <option value="expired">Expired</option>
            <option value="expiring30">Expiring in 30 days</option>
            <option value="expiring60">Expiring in 60 days</option>
        </select>
        <select id="stock-filter" class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
            <option value="">All Stock</option>
            <option value="low">Low Stock (&lt;10)</option>
            <option value="zero">Zero Stock</option>
        </select>
        <button onclick="loadStockList()" class="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition">
            Filter
        </button>
    </div>

    <!-- Stock Table -->
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-slate-300">
                <thead class="bg-[#0d1218] border-b border-slate-700">
                    <tr>
                        <th class="text-left py-3 px-4">Medicine Name</th>
                        <th class="text-left py-3 px-4">HSN Code</th>
                        <th class="text-left py-3 px-4">Batch</th>
                        <th class="text-center py-3 px-4">Expiry Date</th>
                        <th class="text-right py-3 px-4">Quantity</th>
                        <th class="text-right py-3 px-4">Unit Price</th>
                        <th class="text-right py-3 px-4">Stock Value</th>
                        <th class="text-center py-3 px-4">Status</th>
                        <th class="text-center py-3 px-4">Actions</th>
                    </tr>
                </thead>
                <tbody id="stock-table-body" class="divide-y divide-slate-700">
                    <tr>
                        <td colspan="9" class="py-8 text-center text-slate-500">Loading...</td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <!-- Pagination -->
        <div id="pagination" class="flex items-center justify-between bg-[#0d1218] border-t border-slate-700 px-4 py-3">
            <span id="page-info" class="text-sm text-slate-400">Page 1</span>
            <div class="space-x-2">
                <button onclick="previousPage()" class="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded text-sm">Previous</button>
                <button onclick="nextPage()" class="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded text-sm">Next</button>
            </div>
        </div>
    </div>
</main>

<!-- Add Stock Modal -->
<div id="stockModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 max-w-2xl w-full max-h-screen overflow-y-auto">
        <div class="bg-[#0d1218] border-b border-slate-700 px-6 py-4 flex items-center justify-between sticky top-0">
            <h2 id="modal-title" class="text-xl font-bold text-white">Add Stock</h2>
            <button onclick="closeStockModal()" class="text-slate-400 hover:text-white">
                <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
                </svg>
            </button>
        </div>
        
        <form id="stockForm" onsubmit="saveStock(event)" class="p-6 space-y-4">
            <input type="hidden" id="stock-id">
            
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Medicine *</label>
                    <select id="product-select" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                        <option value="">Select Medicine...</option>
                    </select>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Batch Number *</label>
                    <input type="text" id="batch-number" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Expiry Date *</label>
                    <input type="date" id="expiry-date" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Quantity *</label>
                    <input type="number" id="quantity" min="1" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Unit Price *</label>
                    <input type="number" id="unit-price" min="0" step="0.01" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">MRP</label>
                    <input type="number" id="mrp" min="0" step="0.01" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div class="col-span-2">
                    <label class="block text-sm font-medium text-white mb-1">Transaction/Invoice Number</label>
                    <input type="text" id="transaction-number" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
                
                <div class="col-span-2">
                    <label class="block text-sm font-medium text-white mb-1">Place of Supply</label>
                    <input type="text" id="place-of-supply" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600">
                </div>
            </div>
            
            <div class="flex gap-2 pt-4">
                <button type="submit" class="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition">
                    Save Stock
                </button>
                <button type="button" onclick="closeStockModal()" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                    Cancel
                </button>
            </div>
        </form>
    </div>
</div>

<script>
let currentPage = 1;
let currentLimit = 20;

/**
 * Load stock list
 */
async function loadStockList(page = 1) {
    try {
        const response = await fetch(`api/stock.php?action=list&page=${page}&limit=${currentLimit}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            currentPage = data.data.pagination?.current_page || 1;
            renderStockTable(data.data.stock);
            
            if (data.data.pagination) {
                document.getElementById('page-info').textContent = 
                    `Page ${data.data.pagination.current_page} of ${data.data.pagination.total_pages}`;
            }
        }
    } catch (error) {
        console.error('Error loading stock:', error);
        alert('Failed to load stock');
    }
}

/**
 * Render stock table
 */
function renderStockTable(stock) {
    const tbody = document.getElementById('stock-table-body');
    
    if (!stock || stock.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-8 text-center text-slate-500">No stock found</td></tr>';
        return;
    }
    
    tbody.innerHTML = stock.map(item => {
        const expDate = new Date(item.exp_date);
        const today = new Date();
        const daysLeft = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
        
        let statusClass = 'bg-green-900 text-green-200';
        let statusText = 'Good';
        
        if (daysLeft < 0) {
            statusClass = 'bg-red-900 text-red-200';
            statusText = 'Expired';
        } else if (daysLeft < 30) {
            statusClass = 'bg-yellow-900 text-yellow-200';
            statusText = 'Warning';
        } else if (item.total_pieces <= 10) {
            statusClass = 'bg-orange-900 text-orange-200';
            statusText = 'Low Stock';
        }
        
        const stockValue = (item.unit_price * item.total_pieces).toFixed(2);
        
        return `
            <tr>
                <td class="py-3 px-4 font-medium">${item.medicine_name}</td>
                <td class="py-3 px-4">${item.hsn_code}</td>
                <td class="py-3 px-4">${item.batch_number}</td>
                <td class="py-3 px-4 text-center">${item.exp_date}</td>
                <td class="py-3 px-4 text-right">${item.total_pieces}</td>
                <td class="py-3 px-4 text-right">₹ ${parseFloat(item.unit_price).toFixed(2)}</td>
                <td class="py-3 px-4 text-right">₹ ${stockValue}</td>
                <td class="py-3 px-4 text-center">
                    <span class="inline-block px-3 py-1 rounded text-xs font-semibold ${statusClass}">
                        ${statusText}
                    </span>
                </td>
                <td class="py-3 px-4 text-center">
                    <button onclick="editStock(${item.id})" class="text-blue-400 hover:text-blue-300 px-2">Edit</button>
                    <button onclick="deleteStock(${item.id})" class="text-red-400 hover:text-red-300 px-2">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Load medicines for dropdown
 */
async function loadMedicinesDropdown() {
    try {
        const response = await fetch('api/medicines.php?action=list&limit=1000');
        const data = await response.json();
        
        if (data.status === 'success') {
            const select = document.getElementById('product-select');
            const options = data.data.medicines.map(med => 
                `<option value="${med.id}">${med.name} (${med.hsn_code})</option>`
            ).join('');
            select.innerHTML = '<option value="">Select Medicine...</option>' + options;
        }
    } catch (error) {
        console.error('Error loading medicines:', error);
    }
}

/**
 * Open add stock modal
 */
function openAddStockModal() {
    document.getElementById('stock-id').value = '';
    document.getElementById('stockForm').reset();
    document.getElementById('modal-title').textContent = 'Add Stock';
    document.getElementById('stockModal').classList.remove('hidden');
    loadMedicinesDropdown();
}

/**
 * Close stock modal
 */
function closeStockModal() {
    document.getElementById('stockModal').classList.add('hidden');
}

/**
 * Save stock
 */
async function saveStock(event) {
    event.preventDefault();
    
    const stockData = {
        product_id: parseInt(document.getElementById('product-select').value),
        batch_number: document.getElementById('batch-number').value,
        exp_date: document.getElementById('expiry-date').value,
        total_pieces: parseInt(document.getElementById('quantity').value),
        unit_price: parseFloat(document.getElementById('unit-price').value),
        mrp: parseFloat(document.getElementById('mrp').value) || parseFloat(document.getElementById('unit-price').value),
        transaction_number: document.getElementById('transaction-number').value,
        place_of_supply: document.getElementById('place-of-supply').value
    };
    
    try {
        const response = await fetch('api/stock.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(stockData)
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
            closeStockModal();
            loadStockList(currentPage);
            alert(result.message);
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving stock:', error);
        alert('Failed to save stock');
    }
}

/**
 * Edit stock
 */
async function editStock(id) {
    try {
        const response = await fetch(`api/stock.php?action=get&id=${id}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            const stock = data.data.stock;
            document.getElementById('stock-id').value = stock.id;
            document.getElementById('product-select').value = stock.product_id;
            document.getElementById('batch-number').value = stock.batch_number;
            document.getElementById('expiry-date').value = stock.exp_date;
            document.getElementById('quantity').value = stock.total_pieces;
            document.getElementById('unit-price').value = stock.unit_price;
            document.getElementById('mrp').value = stock.mrp || stock.unit_price;
            document.getElementById('transaction-number').value = stock.transaction_number || '';
            document.getElementById('place-of-supply').value = stock.place_of_supply || '';
            document.getElementById('modal-title').textContent = 'Edit Stock';
            document.getElementById('stockModal').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error loading stock:', error);
        alert('Failed to load stock');
    }
}

/**
 * Delete stock
 */
async function deleteStock(id) {
    if (!confirm('Are you sure you want to delete this stock batch?')) return;
    
    try {
        const response = await fetch(`api/stock.php?action=delete&id=${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            loadStockList(currentPage);
            alert('Stock deleted successfully');
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error deleting stock:', error);
        alert('Failed to delete stock');
    }
}

/**
 * Pagination
 */
function nextPage() {
    loadStockList(currentPage + 1);
}

function previousPage() {
    if (currentPage > 1) {
        loadStockList(currentPage - 1);
    }
}

// Load on page load
document.addEventListener('DOMContentLoaded', () => {
    loadStockList(1);
});
</script>
