<?php
/**
 * Modern Pharmacy Management System
 * Reports & Analytics Dashboard
 */
$activeMenu = 'Reports';
require_once __DIR__ . '/db.php';
include_once __DIR__ . '/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="mb-8">
        <h1 class="text-4xl font-bold text-white">Reports & Analytics</h1>
        <p class="text-slate-400 mt-2">Comprehensive pharmacy performance insights</p>
    </div>

    <!-- Date Range Filter -->
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6 mb-8">
        <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
                <label class="block text-sm font-medium text-white mb-1">From Date</label>
                <input type="date" id="from-date" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
            </div>
            <div>
                <label class="block text-sm font-medium text-white mb-1">To Date</label>
                <input type="date" id="to-date" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
            </div>
            <div class="flex items-end gap-2">
                <button onclick="applyDateFilter()" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition">
                    Apply
                </button>
                <button onclick="resetDateFilter()" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                    Reset
                </button>
            </div>
        </div>
    </div>

    <!-- Tabs Navigation -->
    <div class="flex gap-4 mb-6 overflow-x-auto">
        <button onclick="switchTab('sales')" class="report-tab active px-4 py-2 rounded font-semibold bg-blue-600 text-white">Sales</button>
        <button onclick="switchTab('profit')" class="report-tab px-4 py-2 rounded font-semibold bg-slate-700 text-white">Profit & Loss</button>
        <button onclick="switchTab('stock')" class="report-tab px-4 py-2 rounded font-semibold bg-slate-700 text-white">Stock Value</button>
        <button onclick="switchTab('tax')" class="report-tab px-4 py-2 rounded font-semibold bg-slate-700 text-white">Tax Report</button>
        <button onclick="switchTab('expiry')" class="report-tab px-4 py-2 rounded font-semibold bg-slate-700 text-white">Expiry</button>
        <button onclick="switchTab('customers')" class="report-tab px-4 py-2 rounded font-semibold bg-slate-700 text-white">Customers</button>
    </div>

    <!-- Sales Report -->
    <div id="sales-tab" class="report-content">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700">
                <p class="text-blue-200 text-sm font-medium">Total Sales</p>
                <p id="sales-total" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-green-900 to-green-800 rounded-lg p-6 border border-green-700">
                <p class="text-green-200 text-sm font-medium">Transactions</p>
                <p id="sales-transactions" class="text-3xl font-bold text-white mt-2">0</p>
            </div>
            <div class="bg-gradient-to-br from-purple-900 to-purple-800 rounded-lg p-6 border border-purple-700">
                <p class="text-purple-200 text-sm font-medium">Average Sale</p>
                <p id="sales-average" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-pink-900 to-pink-800 rounded-lg p-6 border border-pink-700">
                <p class="text-pink-200 text-sm font-medium">Total Tax</p>
                <p id="sales-tax" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
        </div>
        
        <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Daily Sales Breakdown</h3>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-slate-300">
                    <thead class="border-b border-slate-700">
                        <tr>
                            <th class="text-left py-3 px-4">Date</th>
                            <th class="text-right py-3 px-4">Transactions</th>
                            <th class="text-right py-3 px-4">Sales Amount</th>
                        </tr>
                    </thead>
                    <tbody id="sales-daily-data" class="divide-y divide-slate-700">
                        <tr><td colspan="3" class="py-8 text-center">Loading...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Profit & Loss Report -->
    <div id="profit-tab" class="report-content hidden">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700">
                <p class="text-blue-200 text-sm font-medium">Total Revenue</p>
                <p id="profit-revenue" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-red-900 to-red-800 rounded-lg p-6 border border-red-700">
                <p class="text-red-200 text-sm font-medium">COGS</p>
                <p id="profit-cogs" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-green-900 to-green-800 rounded-lg p-6 border border-green-700">
                <p class="text-green-200 text-sm font-medium">Gross Profit</p>
                <p id="profit-gross" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-purple-900 to-purple-800 rounded-lg p-6 border border-purple-700">
                <p class="text-purple-200 text-sm font-medium">Profit Margin</p>
                <p id="profit-margin" class="text-3xl font-bold text-white mt-2">0 %</p>
            </div>
        </div>
    </div>

    <!-- Stock Value Report -->
    <div id="stock-tab" class="report-content hidden">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700">
                <p class="text-blue-200 text-sm font-medium">Total Medicines</p>
                <p id="stock-medicines" class="text-3xl font-bold text-white mt-2">0</p>
            </div>
            <div class="bg-gradient-to-br from-green-900 to-green-800 rounded-lg p-6 border border-green-700">
                <p class="text-green-200 text-sm font-medium">Total Quantity</p>
                <p id="stock-quantity" class="text-3xl font-bold text-white mt-2">0</p>
            </div>
            <div class="bg-gradient-to-br from-yellow-900 to-yellow-800 rounded-lg p-6 border border-yellow-700">
                <p class="text-yellow-200 text-sm font-medium">Total Stock Value</p>
                <p id="stock-value" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
        </div>
        
        <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Top 20 Medicines by Stock Value</h3>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-slate-300">
                    <thead class="border-b border-slate-700">
                        <tr>
                            <th class="text-left py-3 px-4">Medicine</th>
                            <th class="text-left py-3 px-4">HSN</th>
                            <th class="text-right py-3 px-4">Qty</th>
                            <th class="text-right py-3 px-4">Cost Value</th>
                            <th class="text-right py-3 px-4">MRP Value</th>
                        </tr>
                    </thead>
                    <tbody id="stock-medicines-data" class="divide-y divide-slate-700">
                        <tr><td colspan="5" class="py-8 text-center">Loading...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Tax Report -->
    <div id="tax-tab" class="report-content hidden">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700">
                <p class="text-blue-200 text-sm font-medium">Total Tax Collected</p>
                <p id="tax-total" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
            <div class="bg-gradient-to-br from-green-900 to-green-800 rounded-lg p-6 border border-green-700">
                <p class="text-green-200 text-sm font-medium">Total Transactions</p>
                <p id="tax-transactions" class="text-3xl font-bold text-white mt-2">0</p>
            </div>
            <div class="bg-gradient-to-br from-purple-900 to-purple-800 rounded-lg p-6 border border-purple-700">
                <p class="text-purple-200 text-sm font-medium">Total Sales</p>
                <p id="tax-sales" class="text-3xl font-bold text-white mt-2">₹ 0</p>
            </div>
        </div>
    </div>

    <!-- Expiry Report -->
    <div id="expiry-tab" class="report-content hidden">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Expired Items -->
            <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
                <h3 class="text-lg font-semibold text-white mb-4">Expired Items</h3>
                <div id="expired-items" class="space-y-3 max-h-96 overflow-y-auto">
                    <p class="text-slate-400 text-sm">Loading...</p>
                </div>
            </div>
            
            <!-- Expiring Soon -->
            <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
                <h3 class="text-lg font-semibold text-white mb-4">Expiring Within 30 Days</h3>
                <div id="expiring-items" class="space-y-3 max-h-96 overflow-y-auto">
                    <p class="text-slate-400 text-sm">Loading...</p>
                </div>
            </div>
        </div>
    </div>

    <!-- Customers Report -->
    <div id="customers-tab" class="report-content hidden">
        <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Top 20 Customers by Spending</h3>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-slate-300">
                    <thead class="border-b border-slate-700">
                        <tr>
                            <th class="text-left py-3 px-4">Customer Name</th>
                            <th class="text-left py-3 px-4">Mobile</th>
                            <th class="text-right py-3 px-4">Purchases</th>
                            <th class="text-right py-3 px-4">Total Spent</th>
                            <th class="text-right py-3 px-4">Avg Purchase</th>
                            <th class="text-left py-3 px-4">Last Purchase</th>
                        </tr>
                    </thead>
                    <tbody id="customers-data" class="divide-y divide-slate-700">
                        <tr><td colspan="6" class="py-8 text-center">Loading...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</main>

<script>
let currentFromDate = null;
let currentToDate = null;

/**
 * Initialize date inputs
 */
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById('from-date').value = firstDay.toISOString().split('T')[0];
    document.getElementById('to-date').value = today.toISOString().split('T')[0];
    
    currentFromDate = document.getElementById('from-date').value;
    currentToDate = document.getElementById('to-date').value;
    
    loadSalesReport();
});

/**
 * Switch between report tabs
 */
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.report-content').forEach(tab => {
        tab.classList.add('hidden');
    });
    
    // Remove active state from buttons
    document.querySelectorAll('.report-tab').forEach(btn => {
        btn.classList.remove('bg-blue-600');
        btn.classList.add('bg-slate-700');
    });
    
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.remove('hidden');
    
    // Mark button as active
    event.target.classList.remove('bg-slate-700');
    event.target.classList.add('bg-blue-600');
    
    // Load data based on tab
    switch(tabName) {
        case 'sales':
            loadSalesReport();
            break;
        case 'profit':
            loadProfitReport();
            break;
        case 'stock':
            loadStockReport();
            break;
        case 'tax':
            loadTaxReport();
            break;
        case 'expiry':
            loadExpiryReport();
            break;
        case 'customers':
            loadCustomersReport();
            break;
    }
}

/**
 * Apply date filter
 */
function applyDateFilter() {
    currentFromDate = document.getElementById('from-date').value;
    currentToDate = document.getElementById('to-date').value;
    loadSalesReport();
}

/**
 * Reset date filter
 */
function resetDateFilter() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById('from-date').value = firstDay.toISOString().split('T')[0];
    document.getElementById('to-date').value = today.toISOString().split('T')[0];
    
    applyDateFilter();
}

/**
 * Load sales report
 */
async function loadSalesReport() {
    try {
        const url = `api/reports.php?action=sales-summary&from_date=${currentFromDate}&to_date=${currentToDate}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'success') {
            const summary = data.data.summary;
            document.getElementById('sales-total').textContent = '₹ ' + parseFloat(summary.total_sales || 0).toLocaleString('en-IN', {maximumFractionDigits: 2});
            document.getElementById('sales-transactions').textContent = summary.total_transactions || 0;
            document.getElementById('sales-average').textContent = '₹ ' + parseFloat(summary.avg_transaction || 0).toFixed(2);
            document.getElementById('sales-tax').textContent = '₹ ' + parseFloat(summary.total_tax || 0).toFixed(2);
            
            const dailyHtml = (data.data.daily_breakdown || []).map(day => `
                <tr>
                    <td class="py-3 px-4">${day.date}</td>
                    <td class="py-3 px-4 text-right">${day.transactions}</td>
                    <td class="py-3 px-4 text-right">₹ ${parseFloat(day.sales).toFixed(2)}</td>
                </tr>
            `).join('');
            
            document.getElementById('sales-daily-data').innerHTML = dailyHtml || '<tr><td colspan="3" class="py-8 text-center text-slate-500">No data available</td></tr>';
        }
    } catch (error) {
        console.error('Error loading sales report:', error);
    }
}

/**
 * Load profit report
 */
async function loadProfitReport() {
    try {
        const url = `api/reports.php?action=profit-loss&from_date=${currentFromDate}&to_date=${currentToDate}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'success') {
            const p = data.data;
            document.getElementById('profit-revenue').textContent = '₹ ' + parseFloat(p.revenue || 0).toFixed(2);
            document.getElementById('profit-cogs').textContent = '₹ ' + parseFloat(p.cogs || 0).toFixed(2);
            document.getElementById('profit-gross').textContent = '₹ ' + parseFloat(p.gross_profit || 0).toFixed(2);
            document.getElementById('profit-margin').textContent = parseFloat(p.profit_margin || 0).toFixed(2) + ' %';
        }
    } catch (error) {
        console.error('Error loading profit report:', error);
    }
}

/**
 * Load stock report
 */
async function loadStockReport() {
    try {
        const response = await fetch('api/reports.php?action=stock-value');
        const data = await response.json();
        
        if (data.status === 'success') {
            const summary = data.data.summary;
            document.getElementById('stock-medicines').textContent = summary.total_medicines || 0;
            document.getElementById('stock-quantity').textContent = summary.total_quantity || 0;
            document.getElementById('stock-value').textContent = '₹ ' + parseFloat(summary.total_cost_value || 0).toFixed(2);
            
            const medicinesHtml = (data.data.top_medicines || []).map(med => `
                <tr>
                    <td class="py-3 px-4">${med.name}</td>
                    <td class="py-3 px-4">${med.hsn_code}</td>
                    <td class="py-3 px-4 text-right">${med.quantity}</td>
                    <td class="py-3 px-4 text-right">₹ ${parseFloat(med.cost_value).toFixed(2)}</td>
                    <td class="py-3 px-4 text-right">₹ ${parseFloat(med.mrp_value).toFixed(2)}</td>
                </tr>
            `).join('');
            
            document.getElementById('stock-medicines-data').innerHTML = medicinesHtml;
        }
    } catch (error) {
        console.error('Error loading stock report:', error);
    }
}

/**
 * Load tax report
 */
async function loadTaxReport() {
    try {
        const url = `api/reports.php?action=tax-report&from_date=${currentFromDate}&to_date=${currentToDate}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'success') {
            const summary = data.data.summary;
            document.getElementById('tax-total').textContent = '₹ ' + parseFloat(summary.total_tax || 0).toFixed(2);
            document.getElementById('tax-transactions').textContent = summary.transactions || 0;
            document.getElementById('tax-sales').textContent = '₹ ' + parseFloat(summary.total_value || 0).toFixed(2);
        }
    } catch (error) {
        console.error('Error loading tax report:', error);
    }
}

/**
 * Load expiry report
 */
async function loadExpiryReport() {
    try {
        const response = await fetch('api/reports.php?action=expiry-report');
        const data = await response.json();
        
        if (data.status === 'success') {
            const expiredHtml = (data.data.expired_items || []).map(item => `
                <div class="bg-[#0d1218] border border-red-600 rounded p-3">
                    <p class="text-white font-semibold text-sm">${item.name}</p>
                    <p class="text-xs text-slate-400">Batch: ${item.batch_number}</p>
                    <p class="text-xs text-red-400">Expired: ${item.exp_date} | Qty: ${item.total_pieces}</p>
                </div>
            `).join('');
            
            const expiringHtml = (data.data.expiring_items || []).map(item => `
                <div class="bg-[#0d1218] border border-yellow-600 rounded p-3">
                    <p class="text-white font-semibold text-sm">${item.name}</p>
                    <p class="text-xs text-slate-400">Batch: ${item.batch_number}</p>
                    <p class="text-xs text-yellow-400">Expires: ${item.exp_date} (${item.days_remaining} days) | Qty: ${item.total_pieces}</p>
                </div>
            `).join('');
            
            document.getElementById('expired-items').innerHTML = expiredHtml || '<p class="text-slate-400 text-sm">No expired items</p>';
            document.getElementById('expiring-items').innerHTML = expiringHtml || '<p class="text-slate-400 text-sm">No items expiring soon</p>';
        }
    } catch (error) {
        console.error('Error loading expiry report:', error);
    }
}

/**
 * Load customers report
 */
async function loadCustomersReport() {
    try {
        const response = await fetch('api/reports.php?action=customer-report');
        const data = await response.json();
        
        if (data.status === 'success') {
            const customersHtml = (data.data.top_customers || []).map(cust => `
                <tr>
                    <td class="py-3 px-4">${cust.account_name}</td>
                    <td class="py-3 px-4">${cust.mobile_number}</td>
                    <td class="py-3 px-4 text-right">${cust.transactions || 0}</td>
                    <td class="py-3 px-4 text-right">₹ ${parseFloat(cust.total_spent || 0).toFixed(2)}</td>
                    <td class="py-3 px-4 text-right">₹ ${parseFloat(cust.avg_purchase || 0).toFixed(2)}</td>
                    <td class="py-3 px-4">${cust.last_purchase ? new Date(cust.last_purchase).toLocaleDateString() : 'N/A'}</td>
                </tr>
            `).join('');
            
            document.getElementById('customers-data').innerHTML = customersHtml || '<tr><td colspan="6" class="py-8 text-center">No customer data</td></tr>';
        }
    } catch (error) {
        console.error('Error loading customers report:', error);
    }
}
</script>
