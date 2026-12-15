<?php
/**
 * Modern Pharmacy Management System
 * Customers/Patients Management
 */
$activeMenu = 'Customers';
require_once __DIR__ . '/db.php';
include_once __DIR__ . '/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="flex items-center justify-between mb-8">
        <div>
            <h1 class="text-4xl font-bold text-white">Customers Management</h1>
            <p class="text-slate-400 mt-2">Manage patient profiles & purchase history</p>
        </div>
        <button onclick="openAddCustomerModal()" class="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg flex items-center gap-2 transition">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM15 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/>
                <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0 0 9.95 16H9a1 1 0 100 2h.05a4.5 4.5 0 0 0 8.9 0H18a1 1 0 100-2h-1.05a2.5 2.5 0 0 0-4.9 0V8a1 1 0 00-1-1h-3z"/>
            </svg>
            Register Customer
        </button>
    </div>

    <!-- Filters -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <input type="text" id="search-input" placeholder="Search by name or phone..." class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
        <select id="city-filter" class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
            <option value="">All Cities</option>
        </select>
        <select id="status-filter" class="bg-[#0a0f14] text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
            <option value="">All Status</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
        </select>
        <button onclick="loadCustomers()" class="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-lg transition">
            Filter
        </button>
    </div>

    <!-- Customers Table -->
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-slate-300">
                <thead class="bg-[#0d1218] border-b border-slate-700">
                    <tr>
                        <th class="text-left py-3 px-4">Name</th>
                        <th class="text-left py-3 px-4">Mobile</th>
                        <th class="text-left py-3 px-4">City</th>
                        <th class="text-center py-3 px-4">Total Purchases</th>
                        <th class="text-right py-3 px-4">Total Spent</th>
                        <th class="text-center py-3 px-4">Status</th>
                        <th class="text-center py-3 px-4">Actions</th>
                    </tr>
                </thead>
                <tbody id="customers-table-body" class="divide-y divide-slate-700">
                    <tr>
                        <td colspan="7" class="py-8 text-center text-slate-500">Loading...</td>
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

<!-- Register/Edit Customer Modal -->
<div id="customerModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 max-w-2xl w-full max-h-screen overflow-y-auto">
        <div class="bg-[#0d1218] border-b border-slate-700 px-6 py-4 flex items-center justify-between">
            <h2 id="modal-title" class="text-xl font-bold text-white">Register Customer</h2>
            <button onclick="closeCustomerModal()" class="text-slate-400 hover:text-white">
                <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
                </svg>
            </button>
        </div>
        
        <form id="customerForm" onsubmit="saveCustomer(event)" class="p-6 space-y-4">
            <input type="hidden" id="customer-id">
            
            <div class="grid grid-cols-2 gap-4">
                <div class="col-span-2">
                    <label class="block text-sm font-medium text-white mb-1">Name *</label>
                    <input type="text" id="customer-name" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Mobile *</label>
                    <input type="tel" id="customer-mobile" required pattern="[0-9]{10}" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">State</label>
                    <input type="text" id="customer-state" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
                </div>
                
                <div class="col-span-2">
                    <label class="block text-sm font-medium text-white mb-1">Address</label>
                    <textarea id="customer-address" rows="2" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600"></textarea>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">City *</label>
                    <input type="text" id="customer-city" required class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Status</label>
                    <select id="customer-status" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-600">
                        <option value="1">Active</option>
                        <option value="0">Inactive</option>
                    </select>
                </div>
            </div>
            
            <div class="flex gap-2 pt-4">
                <button type="submit" class="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded transition">
                    Save Customer
                </button>
                <button type="button" onclick="closeCustomerModal()" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                    Cancel
                </button>
            </div>
        </form>
    </div>
</div>

<!-- View Customer Details Modal -->
<div id="detailsModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 max-w-2xl w-full max-h-screen overflow-y-auto">
        <div class="bg-[#0d1218] border-b border-slate-700 px-6 py-4 flex items-center justify-between">
            <h2 class="text-xl font-bold text-white">Customer Details</h2>
            <button onclick="closeDetailsModal()" class="text-slate-400 hover:text-white">
                <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
                </svg>
            </button>
        </div>
        
        <div id="details-content" class="p-6">
            <!-- Loaded via JS -->
        </div>
    </div>
</div>

<script>
let currentPage = 1;
let currentLimit = 20;

/**
 * Load customers list
 */
async function loadCustomers(page = 1) {
    try {
        const response = await fetch(`api/customers.php?action=list&page=${page}&limit=${currentLimit}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            currentPage = data.data.pagination?.current_page || 1;
            renderCustomersTable(data.data.customers);
            
            if (data.data.pagination) {
                document.getElementById('page-info').textContent = 
                    `Page ${data.data.pagination.current_page} of ${data.data.pagination.total_pages}`;
            }
        }
    } catch (error) {
        console.error('Error loading customers:', error);
        alert('Failed to load customers');
    }
}

/**
 * Render customers table
 */
function renderCustomersTable(customers) {
    const tbody = document.getElementById('customers-table-body');
    
    if (!customers || customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-slate-500">No customers found</td></tr>';
        return;
    }
    
    tbody.innerHTML = customers.map(cust => `
        <tr>
            <td class="py-3 px-4 font-medium">${cust.account_name}</td>
            <td class="py-3 px-4">${cust.mobile_number}</td>
            <td class="py-3 px-4">${cust.city}</td>
            <td class="py-3 px-4 text-center">${cust.purchase_count || 0}</td>
            <td class="py-3 px-4 text-right">₹ ${parseFloat(cust.total_spent || 0).toFixed(2)}</td>
            <td class="py-3 px-4 text-center">
                <span class="inline-block px-3 py-1 rounded text-xs font-semibold ${cust.status ? 'bg-green-900 text-green-200' : 'bg-slate-900 text-slate-200'}">
                    ${cust.status ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td class="py-3 px-4 text-center">
                <button onclick="viewCustomerDetails(${cust.id})" class="text-blue-400 hover:text-blue-300 px-2">View</button>
                <button onclick="editCustomer(${cust.id})" class="text-green-400 hover:text-green-300 px-2">Edit</button>
            </td>
        </tr>
    `).join('');
}

/**
 * Open add customer modal
 */
function openAddCustomerModal() {
    document.getElementById('customer-id').value = '';
    document.getElementById('customerForm').reset();
    document.getElementById('modal-title').textContent = 'Register Customer';
    document.getElementById('customerModal').classList.remove('hidden');
}

/**
 * Close customer modal
 */
function closeCustomerModal() {
    document.getElementById('customerModal').classList.add('hidden');
}

/**
 * Close details modal
 */
function closeDetailsModal() {
    document.getElementById('detailsModal').classList.add('hidden');
}

/**
 * Save customer
 */
async function saveCustomer(event) {
    event.preventDefault();
    
    const customerData = {
        account_name: document.getElementById('customer-name').value,
        mobile_number: document.getElementById('customer-mobile').value,
        address: document.getElementById('customer-address').value,
        city: document.getElementById('customer-city').value,
        state: document.getElementById('customer-state').value,
        status: parseInt(document.getElementById('customer-status').value)
    };
    
    try {
        const customerId = document.getElementById('customer-id').value;
        const method = customerId ? 'PUT' : 'POST';
        const url = customerId 
            ? `api/customers.php?action=update&id=${customerId}`
            : 'api/customers.php?action=register';
        
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(customerData)
        });
        
        const result = await response.json();
        
        if (result.status === 'success') {
            closeCustomerModal();
            loadCustomers(currentPage);
            alert(result.message);
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving customer:', error);
        alert('Failed to save customer');
    }
}

/**
 * Edit customer
 */
async function editCustomer(id) {
    try {
        const response = await fetch(`api/customers.php?action=get&id=${id}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            const cust = data.data.customer;
            document.getElementById('customer-id').value = cust.id;
            document.getElementById('customer-name').value = cust.account_name;
            document.getElementById('customer-mobile').value = cust.mobile_number;
            document.getElementById('customer-address').value = cust.address || '';
            document.getElementById('customer-city').value = cust.city;
            document.getElementById('customer-state').value = cust.state || '';
            document.getElementById('customer-status').value = cust.status || 1;
            document.getElementById('modal-title').textContent = 'Edit Customer';
            document.getElementById('customerModal').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error loading customer:', error);
        alert('Failed to load customer');
    }
}

/**
 * View customer details and purchase history
 */
async function viewCustomerDetails(id) {
    try {
        const response = await fetch(`api/customers.php?action=get&id=${id}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            const cust = data.data.customer;
            const html = `
                <div class="space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div class="bg-[#0d1218] p-4 rounded border border-slate-700">
                            <p class="text-slate-400 text-sm">Name</p>
                            <p class="text-white font-semibold mt-1">${cust.account_name}</p>
                        </div>
                        <div class="bg-[#0d1218] p-4 rounded border border-slate-700">
                            <p class="text-slate-400 text-sm">Mobile</p>
                            <p class="text-white font-semibold mt-1">${cust.mobile_number}</p>
                        </div>
                        <div class="bg-[#0d1218] p-4 rounded border border-slate-700">
                            <p class="text-slate-400 text-sm">Total Purchases</p>
                            <p class="text-white font-semibold mt-1">${cust.purchase_count}</p>
                        </div>
                        <div class="bg-[#0d1218] p-4 rounded border border-slate-700">
                            <p class="text-slate-400 text-sm">Total Spent</p>
                            <p class="text-green-400 font-semibold mt-1">₹ ${parseFloat(cust.total_spent || 0).toFixed(2)}</p>
                        </div>
                    </div>
                    
                    <div class="bg-[#0d1218] p-4 rounded border border-slate-700">
                        <p class="text-slate-400 text-sm">Address</p>
                        <p class="text-white mt-1">${cust.address || 'N/A'}</p>
                    </div>
                    
                    <div class="flex gap-2 pt-4">
                        <button onclick="editCustomer(${cust.id})" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                            Edit
                        </button>
                        <button onclick="closeDetailsModal()" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded">
                            Close
                        </button>
                    </div>
                </div>
            `;
            
            document.getElementById('details-content').innerHTML = html;
            document.getElementById('detailsModal').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error loading customer details:', error);
        alert('Failed to load customer details');
    }
}

/**
 * Pagination
 */
function nextPage() {
    loadCustomers(currentPage + 1);
}

function previousPage() {
    if (currentPage > 1) {
        loadCustomers(currentPage - 1);
    }
}

// Load on page load
document.addEventListener('DOMContentLoaded', () => {
    loadCustomers(1);
    
    // Add search functionality
    document.getElementById('search-input').addEventListener('keyup', () => {
        loadCustomers(1);
    });
});
</script>
