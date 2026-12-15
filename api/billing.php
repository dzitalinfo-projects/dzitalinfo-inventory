<?php
/**
 * Modern Pharmacy Management System
 * Billing/POS System
 */
$activeMenu = 'Billing';
require_once __DIR__ . '/db.php';
include_once __DIR__ . '/header.php';
?>

<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <!-- Left: Shopping Cart -->
        <div class="lg:col-span-1 bg-[#0a0f14] rounded-lg border border-slate-700 p-6 h-fit sticky top-24">
            <h2 class="text-xl font-bold text-white mb-4">Bill Summary</h2>
            
            <div id="cart-items" class="space-y-3 mb-4 max-h-64 overflow-y-auto">
                <p class="text-slate-400 text-sm">Add items to cart</p>
            </div>
            
            <div class="border-t border-slate-700 pt-4 space-y-2">
                <div class="flex justify-between text-sm">
                    <span class="text-slate-400">Subtotal:</span>
                    <span class="text-white font-semibold">₹ <span id="subtotal">0.00</span></span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-slate-400">Tax:</span>
                    <span class="text-white font-semibold">₹ <span id="tax-total">0.00</span></span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-slate-400">Discount:</span>
                    <input type="number" id="discount-input" min="0" step="0.01" value="0" class="w-20 bg-[#0d1218] text-white border border-slate-700 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-600 text-right" onchange="calculateTotal()">
                </div>
                <div class="flex justify-between text-lg font-bold border-t border-slate-700 pt-2 mt-2">
                    <span class="text-white">Total:</span>
                    <span class="text-green-400">₹ <span id="total-amount">0.00</span></span>
                </div>
            </div>
            
            <div class="mt-4 space-y-2">
                <button onclick="finalizeBill()" class="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition">
                    Process Payment
                </button>
                <button onclick="clearCart()" class="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                    Clear Cart
                </button>
            </div>
        </div>

        <!-- Right: Medicine Search & Selection -->
        <div class="lg:col-span-3">
            <!-- Medicine Search -->
            <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6 mb-6">
                <h2 class="text-xl font-bold text-white mb-4">Add Medicines</h2>
                
                <div class="flex gap-3 mb-4">
                    <input type="text" id="medicine-search" placeholder="Search by name or HSN code..." class="flex-1 bg-[#0d1218] text-white border border-slate-700 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                    <button onclick="searchMedicines()" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition">
                        Search
                    </button>
                </div>
                
                <!-- Search Results -->
                <div id="search-results" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <p class="text-slate-400 col-span-2 text-sm">Search for medicines...</p>
                </div>
            </div>

            <!-- Quick Categories -->
            <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6 mb-6">
                <h3 class="text-lg font-semibold text-white mb-4">Quick Selection</h3>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4" id="quick-medicines">
                    <p class="text-slate-400 col-span-3 text-sm">Loading medicines...</p>
                </div>
            </div>

            <!-- Customer & Payment Info -->
            <div class="bg-[#0a0f14] rounded-lg border border-slate-700 p-6">
                <h3 class="text-lg font-semibold text-white mb-4">Customer & Payment</h3>
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label class="block text-sm font-medium text-white mb-1">Customer *</label>
                        <select id="customer-select" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                            <option value="">Walk-in Customer</option>
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-white mb-1">Invoice No *</label>
                        <input type="text" id="invoice-no" placeholder="INV-001" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-white mb-1">Payment Method</label>
                        <select id="payment-method" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
                            <option value="cash">Cash</option>
                            <option value="card">Card</option>
                            <option value="upi">UPI</option>
                            <option value="cheque">Cheque</option>
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-white mb-1">Amount Paid</label>
                        <input type="number" id="amount-paid" min="0" step="0.01" value="0" class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600" onchange="calculateBalance()">
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-white mb-1">Remarks</label>
                    <textarea id="remarks" rows="2" placeholder="Any special notes..." class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"></textarea>
                </div>
                
                <div class="mt-4 p-3 bg-blue-900 text-blue-200 rounded">
                    <p class="text-sm"><strong>Balance:</strong> <span id="balance-amount">₹ 0.00</span></p>
                </div>
            </div>
        </div>
    </div>
</main>

<!-- Stock Selection Modal -->
<div id="stockModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div class="bg-[#0a0f14] rounded-lg border border-slate-700 max-w-2xl w-full">
        <div class="bg-[#0d1218] border-b border-slate-700 px-6 py-4 flex items-center justify-between">
            <h2 class="text-xl font-bold text-white">Select Stock</h2>
            <button onclick="closeStockModal()" class="text-slate-400 hover:text-white">
                <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
                </svg>
            </button>
        </div>
        
        <div class="p-6">
            <div id="stock-list" class="space-y-3 max-h-64 overflow-y-auto">
                <p class="text-slate-400 text-sm">Loading stock...</p>
            </div>
        </div>
    </div>
</div>

<script>
let currentMedicineId = null;
let cartItems = [];

/**
 * Load quick medicines
 */
async function loadQuickMedicines() {
    try {
        const response = await fetch('api/medicines.php?action=list&limit=6');
        const data = await response.json();
        
        if (data.status === 'success') {
            const html = data.data.medicines.map(med => `
                <button onclick="selectMedicine(${med.id})" class="bg-[#0d1218] border border-slate-700 rounded p-4 hover:border-blue-500 transition text-left">
                    <p class="text-white font-semibold">${med.name}</p>
                    <p class="text-xs text-slate-400 mt-1">₹ ${parseFloat(med.base_price).toFixed(2)}</p>
                    <p class="text-xs text-green-400 mt-1">Stock: ${med.total_quantity || 0}</p>
                </button>
            `).join('');
            
            document.getElementById('quick-medicines').innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading quick medicines:', error);
    }
}

/**
 * Search medicines
 */
async function searchMedicines() {
    const query = document.getElementById('medicine-search').value;
    if (query.length < 2) return;
    
    try {
        const response = await fetch(`api/medicines.php?action=search&q=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            const html = data.data.results.map(med => `
                <button onclick="selectMedicine(${med.id})" class="bg-[#0d1218] border border-slate-700 rounded p-4 hover:border-blue-500 transition text-left">
                    <p class="text-white font-semibold">${med.name}</p>
                    <p class="text-xs text-slate-400">HSN: ${med.hsn_code}</p>
                    <p class="text-xs text-green-400 mt-1">₹ ${parseFloat(med.base_price).toFixed(2)}</p>
                </button>
            `).join('');
            
            document.getElementById('search-results').innerHTML = html || '<p class="text-slate-400 col-span-2 text-sm">No medicines found</p>';
        }
    } catch (error) {
        console.error('Error searching medicines:', error);
    }
}

/**
 * Select medicine to add to bill
 */
async function selectMedicine(medicineId) {
    currentMedicineId = medicineId;
    
    try {
        const response = await fetch(`api/medicines.php?action=get&id=${medicineId}`);
        const data = await response.json();
        
        if (data.status === 'success') {
            // Show stock selection modal
            const stock = data.data.stock;
            const html = stock.map(s => `
                <button onclick="addToCart(${medicineId}, ${s.id}, '${data.data.medicine.name}', ${s.sale_price || s.mrp || s.unit_price}, ${data.data.medicine.tax})" class="w-full bg-[#0d1218] border border-slate-700 rounded p-3 hover:border-blue-500 transition text-left">
                    <p class="text-white font-semibold">${s.batch_number}</p>
                    <p class="text-sm text-slate-400">Exp: ${s.exp_date}</p>
                    <p class="text-sm text-green-400">₹ ${parseFloat(s.sale_price || s.mrp || s.unit_price).toFixed(2)} | Stock: ${s.total_pieces}</p>
                </button>
            `).join('');
            
            document.getElementById('stock-list').innerHTML = html;
            document.getElementById('stockModal').classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error selecting medicine:', error);
    }
}

/**
 * Add item to cart
 */
function addToCart(medicineId, stockId, medicineName, price, taxRate) {
    const qty = prompt('Enter quantity:');
    if (!qty || isNaN(qty) || qty <= 0) return;
    
    const cartItem = {
        medicine_id: medicineId,
        stock_id: stockId,
        medicine_name: medicineName,
        quantity: parseInt(qty),
        sale_price: parseFloat(price),
        tax: parseFloat(taxRate)
    };
    
    cartItems.push(cartItem);
    closeStockModal();
    renderCart();
    calculateTotal();
}

/**
 * Render cart items
 */
function renderCart() {
    const cartDiv = document.getElementById('cart-items');
    
    if (cartItems.length === 0) {
        cartDiv.innerHTML = '<p class="text-slate-400 text-sm">Add items to cart</p>';
        return;
    }
    
    cartDiv.innerHTML = cartItems.map((item, index) => {
        const lineTotal = item.quantity * item.sale_price;
        const lineTax = (lineTotal * item.tax) / 100;
        
        return `
            <div class="bg-[#0d1218] border border-slate-700 rounded p-3 text-sm">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <p class="text-white font-semibold">${item.medicine_name}</p>
                        <p class="text-xs text-slate-400">₹${item.sale_price.toFixed(2)} x ${item.quantity}</p>
                    </div>
                    <button onclick="removeFromCart(${index})" class="text-red-400 hover:text-red-300 text-xs font-bold">Remove</button>
                </div>
                <div class="text-right mt-1">
                    <p class="text-green-400">₹${(lineTotal + lineTax).toFixed(2)}</p>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Remove from cart
 */
function removeFromCart(index) {
    cartItems.splice(index, 1);
    renderCart();
    calculateTotal();
}

/**
 * Calculate totals
 */
function calculateTotal() {
    let subtotal = 0;
    let totalTax = 0;
    
    cartItems.forEach(item => {
        const lineTotal = item.quantity * item.sale_price;
        const lineTax = (lineTotal * item.tax) / 100;
        subtotal += lineTotal;
        totalTax += lineTax;
    });
    
    const discount = parseFloat(document.getElementById('discount-input').value) || 0;
    const total = subtotal + totalTax - discount;
    
    document.getElementById('subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('tax-total').textContent = totalTax.toFixed(2);
    document.getElementById('total-amount').textContent = total.toFixed(2);
    
    calculateBalance();
}

/**
 * Calculate balance
 */
function calculateBalance() {
    const total = parseFloat(document.getElementById('total-amount').textContent) || 0;
    const paid = parseFloat(document.getElementById('amount-paid').value) || 0;
    const balance = paid - total;
    
    document.getElementById('balance-amount').textContent = '₹ ' + balance.toFixed(2);
}

/**
 * Finalize bill
 */
async function finalizeBill() {
    if (cartItems.length === 0) {
        alert('Cart is empty');
        return;
    }
    
    const invoiceNo = document.getElementById('invoice-no').value;
    if (!invoiceNo) {
        alert('Please enter invoice number');
        return;
    }
    
    const billData = {
        invoice_no: invoiceNo,
        customer_id: parseInt(document.getElementById('customer-select').value) || null,
        items: cartItems,
        discount: parseFloat(document.getElementById('discount-input').value) || 0,
        payment_method: document.getElementById('payment-method').value,
        paid_amount: parseFloat(document.getElementById('amount-paid').value) || 0,
        remark: document.getElementById('remarks').value
    };
    
    try {
        const response = await fetch('api/transactions.php?action=create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(billData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            alert(`Bill created successfully! Invoice: ${data.data.invoice_no}\nTotal: ₹${data.data.invoice_value.toFixed(2)}`);
            clearCart();
            // Optionally print invoice or redirect
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error finalizing bill:', error);
        alert('Failed to process bill');
    }
}

/**
 * Clear cart
 */
function clearCart() {
    cartItems = [];
    document.getElementById('invoice-no').value = '';
    document.getElementById('amount-paid').value = '0';
    document.getElementById('remarks').value = '';
    renderCart();
    calculateTotal();
}

/**
 * Close stock modal
 */
function closeStockModal() {
    document.getElementById('stockModal').classList.add('hidden');
}

// Load data on page load
document.addEventListener('DOMContentLoaded', () => {
    loadQuickMedicines();
    
    // Set next invoice number
    const nextInvoiceNo = 'INV-' + Date.now().toString().slice(-6);
    document.getElementById('invoice-no').value = nextInvoiceNo;
    
    // Add search on Enter
    document.getElementById('medicine-search').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchMedicines();
    });
});
</script>
