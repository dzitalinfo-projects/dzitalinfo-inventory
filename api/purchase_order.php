<?php
/**
 * Modern Pharmacy Management System
 * Purchase/Supplier Billing Page
 * Features: Auto-complete supplier search, account details auto-fetch
 */
$activeMenu = 'Suppliers';
require_once __DIR__ . '/db.php';
include_once __DIR__ . '/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="mb-8">
        <h1 class="text-4xl font-bold text-white">Supplier Purchase Order</h1>
        <p class="text-slate-400 mt-2">Create and manage supplier purchase invoices</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Invoice Card (Left) -->
        <div class="lg:col-span-2 bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
            <h2 class="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <svg class="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
                </svg>
                Invoice Details
            </h2>

            <form id="purchaseForm" class="space-y-4">
                <!-- Invoice Number -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Invoice Number *</label>
                    <input type="text" id="invoiceNo" required placeholder="e.g., INV-2025-001"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <!-- Invoice Date -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Invoice Date *</label>
                    <input type="date" id="billDate" required value="<?php echo date('Y-m-d'); ?>"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <!-- Supplier Name with Autocomplete -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1 flex items-center gap-2">
                        Supplier Name *
                        <span id="searchStatus" class="hidden text-xs bg-blue-600 text-blue-100 px-2 py-1 rounded">Searching...</span>
                    </label>
                    <div class="relative">
                        <div class="relative">
                            <input type="text" id="supplierSearch" placeholder="Type supplier name here to auto-fetch details..."
                                class="w-full bg-[#0d1218] text-white border-2 border-slate-700 focus:border-blue-500 rounded px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                                autocomplete="off">
                            <!-- Search icon indicator -->
                            <div id="searchIndicator" class="absolute right-3 top-3 hidden">
                                <svg class="w-5 h-5 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            </div>
                        </div>
                        
                        <!-- Autocomplete Suggestions Panel -->
                        <div id="suggestionsPanel" class="hidden absolute top-full left-0 right-0 mt-2 bg-[#0d1218] border-2 border-blue-500 rounded shadow-xl z-50 max-h-72 overflow-y-auto">
                            <div id="suggestionsList" class="divide-y divide-slate-700"></div>
                        </div>

                        <!-- Hidden input for selected supplier ID -->
                        <input type="hidden" id="supplierId">
                    </div>
                    <p class="text-xs text-slate-500 mt-2">💡 As you type, matching suppliers will appear. Click any to auto-load details below.</p>
                </div>

                <!-- Supplier Details Section (Auto-populated) -->
                <div id="supplierDetailsSection" class="hidden bg-gradient-to-br from-emerald-900 to-emerald-800 border-2 border-emerald-600 rounded p-4 space-y-3 relative overflow-hidden">
                    <!-- Auto-fetch indicator -->
                    <div class="absolute top-2 right-2 flex items-center gap-1 bg-emerald-600 px-2 py-1 rounded text-xs text-white">
                        <svg class="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                        </svg>
                        Auto-fetched
                    </div>

                    <h3 class="text-sm font-bold text-white mb-3 flex items-center gap-2">
                        <svg class="w-5 h-5 text-emerald-300" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                        </svg>
                        Account Details
                    </h3>

                    <!-- Loading state -->
                    <div id="detailsLoadingState" class="hidden flex items-center justify-center py-4">
                        <svg class="w-6 h-6 text-emerald-300 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span class="ml-2 text-sm text-emerald-200">Fetching details...</span>
                    </div>

                    <!-- Content state -->
                    <div id="detailsContentState" class="space-y-3">
                        <div class="grid grid-cols-2 gap-3">
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">📞 Contact</p>
                                <p id="supplierMobile" class="text-sm text-white font-medium">—</p>
                            </div>
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">✉️ Email</p>
                                <p id="supplierEmail" class="text-sm text-white font-medium">—</p>
                            </div>
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">🏙️ City</p>
                                <p id="supplierCity" class="text-sm text-white font-medium">—</p>
                            </div>
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">🗺️ State</p>
                                <p id="supplierState" class="text-sm text-white font-medium">—</p>
                            </div>
                        </div>

                        <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                            <p class="text-xs text-emerald-200">📍 Address</p>
                            <p id="supplierAddress" class="text-sm text-white font-medium">—</p>
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">🏛️ GSTIN</p>
                                <p id="supplierGST" class="text-sm text-white font-medium">—</p>
                            </div>
                            <div class="bg-emerald-700 bg-opacity-50 rounded p-2">
                                <p class="text-xs text-emerald-200">🎯 Type</p>
                                <p id="supplierType" class="text-sm text-white font-medium">—</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Place of Supply -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Place of Supply</label>
                    <input type="text" id="placeOfSupply" placeholder="e.g., Delhi"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <!-- Billing Address -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Billing Address</label>
                    <textarea id="billingAddress" placeholder="Enter billing address..." rows="2"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"></textarea>
                </div>

                <!-- Delivery Address -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Delivery Address</label>
                    <textarea id="deliveryAddress" placeholder="Enter delivery address..." rows="2"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"></textarea>
                </div>

                <!-- Remark -->
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Remarks</label>
                    <textarea id="remark" placeholder="Additional notes..." rows="2"
                        class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"></textarea>
                </div>
            </form>
        </div>

        <!-- Summary Card (Right) -->
        <div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700 h-fit sticky top-20">
            <h3 class="text-lg font-bold text-white mb-4">Order Summary</h3>
            
            <div class="space-y-3">
                <div class="flex justify-between text-sm">
                    <span class="text-blue-200">Subtotal:</span>
                    <span id="subtotal" class="text-white font-bold">₹ 0.00</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-blue-200">Tax:</span>
                    <span id="totalTax" class="text-white font-bold">₹ 0.00</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-blue-200">Discount:</span>
                    <span id="discountDisplay" class="text-white font-bold">₹ 0.00</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-blue-200">Extra Charges:</span>
                    <span id="extraDisplay" class="text-white font-bold">₹ 0.00</span>
                </div>
                
                <div class="border-t border-blue-600 pt-3 mt-3">
                    <div class="flex justify-between">
                        <span class="text-white font-bold">Total:</span>
                        <span id="totalAmount" class="text-2xl font-bold text-yellow-300">₹ 0.00</span>
                    </div>
                </div>
            </div>

            <div class="mt-6 space-y-2">
                <input type="number" id="discount" placeholder="Discount Amount" min="0" step="0.01"
                    class="w-full bg-blue-700 text-white border border-blue-600 rounded px-3 py-2 placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-yellow-400">
                <input type="number" id="extraCharges" placeholder="Extra Charges" min="0" step="0.01"
                    class="w-full bg-blue-700 text-white border border-blue-600 rounded px-3 py-2 placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-yellow-400">
            </div>

            <button onclick="submitPurchase()" class="w-full mt-4 bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-4 rounded transition">
                Save Purchase
            </button>
            <button onclick="resetForm()" class="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                Reset Form
            </button>
        </div>
    </div>

    <!-- Items Table -->
    <div class="mt-8 bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
        <h2 class="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <svg class="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 6a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zm11-4a1 1 0 00-1 1v1a1 1 0 001 1h1a1 1 0 001-1v-1a1 1 0 00-1-1h-1zm0 6a1 1 0 00-1 1v3a1 1 0 001 1h1a1 1 0 001-1v-3a1 1 0 00-1-1h-1z"/>
            </svg>
            Purchase Items
        </h2>

        <div class="overflow-x-auto">
            <table class="w-full text-sm text-slate-300">
                <thead class="border-b border-slate-700">
                    <tr>
                        <th class="text-left py-3 px-4">Product</th>
                        <th class="text-left py-3 px-4">Batch No</th>
                        <th class="text-left py-3 px-4">Expiry</th>
                        <th class="text-right py-3 px-4">Qty</th>
                        <th class="text-right py-3 px-4">Price</th>
                        <th class="text-right py-3 px-4">Tax %</th>
                        <th class="text-right py-3 px-4">Total</th>
                        <th class="text-center py-3 px-4">Action</th>
                    </tr>
                </thead>
                <tbody id="itemsTableBody" class="divide-y divide-slate-700">
                    <tr>
                        <td colspan="8" class="py-8 text-center text-slate-500">
                            No items added yet. Add items from the form below.
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Add Item Form -->
        <div class="mt-6 bg-[#0d1218] rounded p-4 border border-slate-700">
            <h3 class="text-lg font-semibold text-white mb-4">Add Item</h3>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label class="block text-sm text-white mb-1">Product *</label>
                    <select id="productId" class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                        <option value="">Select Product</option>
                    </select>
                </div>

                <div>
                    <label class="block text-sm text-white mb-1">Batch No *</label>
                    <input type="text" id="batchNo" placeholder="Batch number"
                        class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <div>
                    <label class="block text-sm text-white mb-1">Expiry Date *</label>
                    <input type="date" id="expiryDate"
                        class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <div>
                    <label class="block text-sm text-white mb-1">Quantity *</label>
                    <input type="number" id="itemQty" placeholder="0" min="1" step="0.01"
                        class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <div>
                    <label class="block text-sm text-white mb-1">Base Price *</label>
                    <input type="number" id="itemPrice" placeholder="0" min="0" step="0.01"
                        class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <div>
                    <label class="block text-sm text-white mb-1">Tax % *</label>
                    <input type="number" id="itemTax" placeholder="0" min="0" max="100" step="0.01"
                        class="w-full bg-[#0a0f14] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                </div>

                <div class="lg:col-span-2 flex gap-2 items-end">
                    <button type="button" onclick="addItem()" class="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition">
                        Add Item
                    </button>
                    <button type="button" onclick="clearItemForm()" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                        Clear
                    </button>
                </div>
            </div>
        </div>
    </div>
</main>

<script>
let purchaseItems = [];
let currentSupplier = null;

/**
 * Supplier Search with Autocomplete
 */
document.getElementById('supplierSearch').addEventListener('input', async (e) => {
    const query = e.target.value.trim();
    const panel = document.getElementById('suggestionsPanel');
    const list = document.getElementById('suggestionsList');
    const searchStatus = document.getElementById('searchStatus');
    const searchIndicator = document.getElementById('searchIndicator');

    // Hide panel if query is empty
    if (query.length < 1) {
        panel.classList.add('hidden');
        searchStatus.classList.add('hidden');
        searchIndicator.classList.add('hidden');
        return;
    }

    // Show searching status
    searchStatus.classList.remove('hidden');
    searchIndicator.classList.remove('hidden');

    try {
        const response = await fetch(`/api/api/accounts.php?action=search&q=${encodeURIComponent(query)}`);
        const data = await response.json();

        searchStatus.classList.add('hidden');

        if (data.status === 'success' && data.suggestions) {
            const suggestions = data.suggestions;

            if (suggestions.length === 0) {
                list.innerHTML = '<div class="p-4 text-slate-400 text-sm text-center">No suppliers found matching "' + sanitizeHtml(query) + '"</div>';
            } else {
                list.innerHTML = suggestions.map(supp => `
                    <div class="p-4 hover:bg-blue-900 hover:bg-opacity-30 cursor-pointer transition border-l-4 border-l-transparent hover:border-l-blue-400" onclick="selectSupplier(${supp.id}, '${sanitizeForJS(supp.name)}')">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="text-white font-semibold text-sm">${sanitizeHtml(supp.name)}</p>
                                <p class="text-xs text-slate-400 mt-1">
                                    <span class="inline-block bg-slate-700 px-2 py-0.5 rounded mr-2">${sanitizeHtml(supp.city)}</span>
                                    <span class="inline-block bg-slate-700 px-2 py-0.5 rounded">${sanitizeHtml(supp.type)}</span>
                                </p>
                            </div>
                            <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                            </svg>
                        </div>
                    </div>
                `).join('');
            }

            panel.classList.remove('hidden');
        } else {
            list.innerHTML = '<div class="p-4 text-red-400 text-sm text-center">Error loading suggestions</div>';
            panel.classList.remove('hidden');
        }
    } catch (error) {
        console.error('Search error:', error);
        list.innerHTML = '<div class="p-4 text-red-400 text-sm text-center">Connection error. Please try again.</div>';
        panel.classList.remove('hidden');
        searchStatus.classList.add('hidden');
    }

    searchIndicator.classList.add('hidden');
});

/**
 * Hide suggestions panel when clicking outside
 */
document.addEventListener('click', (e) => {
    if (!e.target.closest('#supplierSearch') && !e.target.closest('#suggestionsPanel')) {
        document.getElementById('suggestionsPanel').classList.add('hidden');
    }
});

/**
 * Select supplier from suggestions
 */
async function selectSupplier(supplierId, supplierName) {
    document.getElementById('supplierSearch').value = supplierName;
    document.getElementById('supplierId').value = supplierId;
    document.getElementById('suggestionsPanel').classList.add('hidden');

    // Fetch supplier details
    await fetchSupplierDetails(supplierId);
}

/**
 * Fetch and display supplier details
 */
async function fetchSupplierDetails(supplierId) {
    try {
        // Show loading state
        const section = document.getElementById('supplierDetailsSection');
        const loadingState = document.getElementById('detailsLoadingState');
        const contentState = document.getElementById('detailsContentState');

        section.classList.remove('hidden');
        loadingState.classList.remove('hidden');
        contentState.classList.add('hidden');

        // Fetch from API
        const response = await fetch(`/api/api/accounts.php?action=get&id=${supplierId}`);
        const data = await response.json();

        if (data.status === 'success') {
            currentSupplier = data;

            // Populate supplier info with delay for visual effect
            setTimeout(() => {
                document.getElementById('supplierMobile').textContent = data.mobile || 'N/A';
                document.getElementById('supplierEmail').textContent = data.email || 'N/A';
                document.getElementById('supplierCity').textContent = data.city || 'N/A';
                document.getElementById('supplierState').textContent = data.state || 'N/A';
                document.getElementById('supplierAddress').textContent = data.address || 'N/A';
                document.getElementById('supplierGST').textContent = data.gstin || 'N/A';
                document.getElementById('supplierType').textContent = data.type || 'N/A';

                // Hide loading, show content
                loadingState.classList.add('hidden');
                contentState.classList.remove('hidden');

                // Show success message
                showSuccess(`✓ Supplier details auto-fetched for "${data.name}"`);
            }, 300);
        } else {
            loadingState.classList.add('hidden');
            contentState.classList.remove('hidden');
            showError('Failed to load supplier details');
            section.classList.add('hidden');
        }
    } catch (error) {
        console.error('Error fetching supplier details:', error);
        const section = document.getElementById('supplierDetailsSection');
        const loadingState = document.getElementById('detailsLoadingState');
        const contentState = document.getElementById('detailsContentState');
        
        loadingState.classList.add('hidden');
        contentState.classList.remove('hidden');
        showError('Error fetching supplier details');
        section.classList.add('hidden');
    }
}

/**
 * Load medicines list
 */
async function loadMedicines() {
    try {
        const response = await fetch('/api/api/medicines.php?action=list&limit=100');
        const data = await response.json();

        if (data.status === 'success') {
            const medicines = data.data.medicines || [];
            const select = document.getElementById('productId');
            select.innerHTML = '<option value="">Select Product</option>' + 
                medicines.map(med => `
                    <option value="${med.id}" data-tax="${med.tax || 0}">
                        ${sanitizeHtml(med.name)} (${med.hsn_code || 'N/A'})
                    </option>
                `).join('');
        }
    } catch (error) {
        console.error('Error loading medicines:', error);
    }
}

/**
 * Add item to table
 */
function addItem() {
    const productId = document.getElementById('productId').value;
    const productName = document.getElementById('productId').options[document.getElementById('productId').selectedIndex].text;
    const batchNo = document.getElementById('batchNo').value.trim();
    const expiryDate = document.getElementById('expiryDate').value;
    const qty = parseFloat(document.getElementById('itemQty').value) || 0;
    const price = parseFloat(document.getElementById('itemPrice').value) || 0;
    const tax = parseFloat(document.getElementById('itemTax').value) || 0;

    // Validation
    if (!productId || !batchNo || !expiryDate || qty <= 0 || price <= 0) {
        showError('Please fill all required fields');
        return;
    }

    // Add to items array
    const item = {
        id: Date.now(),
        product_id: productId,
        product_name: productName,
        batch_no: batchNo,
        expiry: expiryDate,
        qty: qty,
        base_price: price,
        tax_percent: tax
    };

    purchaseItems.push(item);
    clearItemForm();
    renderItemsTable();
    updateTotals();
    showSuccess('Item added successfully');
}

/**
 * Remove item from table
 */
function removeItem(itemId) {
    purchaseItems = purchaseItems.filter(item => item.id !== itemId);
    renderItemsTable();
    updateTotals();
}

/**
 * Render items table
 */
function renderItemsTable() {
    const tbody = document.getElementById('itemsTableBody');

    if (purchaseItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="py-8 text-center text-slate-500">No items added yet</td></tr>';
        return;
    }

    tbody.innerHTML = purchaseItems.map(item => {
        const lineTotal = item.qty * item.base_price;
        const lineTax = lineTotal * (item.tax_percent / 100);
        const grandTotal = lineTotal + lineTax;

        return `
            <tr>
                <td class="py-3 px-4">${sanitizeHtml(item.product_name.split('(')[0].trim())}</td>
                <td class="py-3 px-4">${sanitizeHtml(item.batch_no)}</td>
                <td class="py-3 px-4">${item.expiry}</td>
                <td class="py-3 px-4 text-right">${item.qty}</td>
                <td class="py-3 px-4 text-right">₹ ${item.base_price.toFixed(2)}</td>
                <td class="py-3 px-4 text-right">${item.tax_percent.toFixed(2)}%</td>
                <td class="py-3 px-4 text-right font-semibold">₹ ${grandTotal.toFixed(2)}</td>
                <td class="py-3 px-4 text-center">
                    <button onclick="removeItem(${item.id})" class="text-red-400 hover:text-red-300 text-sm font-semibold">
                        Remove
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Update totals
 */
function updateTotals() {
    let subtotal = 0;
    let totalTax = 0;

    purchaseItems.forEach(item => {
        const lineTotal = item.qty * item.base_price;
        const lineTax = lineTotal * (item.tax_percent / 100);
        subtotal += lineTotal;
        totalTax += lineTax;
    });

    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const extra = parseFloat(document.getElementById('extraCharges').value) || 0;
    const total = subtotal + totalTax - discount + extra;

    document.getElementById('subtotal').textContent = '₹ ' + subtotal.toLocaleString('en-IN', {minimumFractionDigits: 2});
    document.getElementById('totalTax').textContent = '₹ ' + totalTax.toLocaleString('en-IN', {minimumFractionDigits: 2});
    document.getElementById('discountDisplay').textContent = '₹ ' + discount.toLocaleString('en-IN', {minimumFractionDigits: 2});
    document.getElementById('extraDisplay').textContent = '₹ ' + extra.toLocaleString('en-IN', {minimumFractionDigits: 2});
    document.getElementById('totalAmount').textContent = '₹ ' + total.toLocaleString('en-IN', {minimumFractionDigits: 2});
}

/**
 * Clear item form
 */
function clearItemForm() {
    document.getElementById('productId').value = '';
    document.getElementById('batchNo').value = '';
    document.getElementById('expiryDate').value = '';
    document.getElementById('itemQty').value = '';
    document.getElementById('itemPrice').value = '';
    document.getElementById('itemTax').value = '0';
}

/**
 * Submit purchase
 */
async function submitPurchase() {
    const invoiceNo = document.getElementById('invoiceNo').value.trim();
    const billDate = document.getElementById('billDate').value;
    const supplierId = document.getElementById('supplierId').value;

    // Validation
    if (!invoiceNo || !billDate || !supplierId) {
        showError('Please fill in invoice number, date, and select a supplier');
        return;
    }

    if (purchaseItems.length === 0) {
        showError('Please add at least one item');
        return;
    }

    const payload = {
        invoice_no: invoiceNo,
        bill_date: billDate,
        supplier_id: parseInt(supplierId),
        place_of_supply: document.getElementById('placeOfSupply').value.trim(),
        billing_address: document.getElementById('billingAddress').value.trim(),
        delivery_address: document.getElementById('deliveryAddress').value.trim(),
        discount: parseFloat(document.getElementById('discount').value) || 0,
        extra_charges: parseFloat(document.getElementById('extraCharges').value) || 0,
        remark: document.getElementById('remark').value.trim(),
        items: purchaseItems
    };

    try {
        const response = await fetch('/purchase.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (data.status === 'success') {
            showSuccess(`Purchase order ${invoiceNo} saved successfully!`);
            resetForm();
        } else {
            showError(data.message || 'Failed to save purchase');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred while saving purchase');
    }
}

/**
 * Reset form
 */
function resetForm() {
    document.getElementById('purchaseForm').reset();
    document.getElementById('supplierId').value = '';
    document.getElementById('supplierDetailsSection').classList.add('hidden');
    purchaseItems = [];
    renderItemsTable();
    updateTotals();
    clearItemForm();
}

/**
 * Utility functions
 */
function sanitizeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}

function sanitizeForJS(text) {
    return text.replace(/'/g, "\\'").replace(/"/g, '\\"');
}

function showSuccess(message) {
    const div = document.createElement('div');
    div.className = 'fixed top-4 right-4 bg-green-900 text-green-200 px-6 py-3 rounded-lg shadow-lg border border-green-700';
    div.textContent = message;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 4000);
}

function showError(message) {
    const div = document.createElement('div');
    div.className = 'fixed top-4 right-4 bg-red-900 text-red-200 px-6 py-3 rounded-lg shadow-lg border border-red-700';
    div.textContent = message;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 4000);
}

// Update totals on discount/extra changes
document.getElementById('discount').addEventListener('change', updateTotals);
document.getElementById('extraCharges').addEventListener('change', updateTotals);

// Load medicines on page load
document.addEventListener('DOMContentLoaded', loadMedicines);
</script>
