<?php
/**
 * Modern Pharmacy Management System
 * Transactions/Billing API
 */

header("Content-Type: application/json");
enable_cors();

require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'create':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            createTransaction();
            break;
            
        case 'list':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getTransactions();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getTransactionById();
            break;
            
        case 'recent':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getRecentTransactions();
            break;
            
        case 'update-payment':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            updatePayment();
            break;
            
        case 'print':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            printInvoice();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Create new transaction/billing
 */
function createTransaction() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['invoice_no', 'customer_id', 'items']);
    
    $db->beginTransaction();
    try {
        $invoice_no = $body['invoice_no'];
        $customer_id = intval($body['customer_id']);
        $items = $body['items'];
        
        // Calculate totals
        $subtotal = 0;
        $total_tax = 0;
        
        foreach ($items as $item) {
            $qty = floatval($item['quantity']);
            $price = floatval($item['sale_price']);
            $tax_rate = floatval($item['tax'] ?? 0);
            
            $line_total = $qty * $price;
            $line_tax = ($line_total * $tax_rate) / 100;
            
            $subtotal += $line_total;
            $total_tax += $line_tax;
        }
        
        $discount_amt = floatval($body['discount'] ?? 0);
        $extra_charges = floatval($body['extra_charges'] ?? 0);
        $invoice_value = $subtotal + $total_tax - $discount_amt + $extra_charges;
        $paid_amount = floatval($body['paid_amount'] ?? $invoice_value);
        
        // Insert transaction
        $tx_id = $db->insert(
            "INSERT INTO transactions_list (
                transaction_number, invoice_no, invoice_date, customer_id,
                invoice_taxable, invoice_tax_amt, invoice_disc_amt,
                invoice_additional_charges, invoice_value, paid_amount,
                remark, created_date
            ) VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, NOW())",
            [
                'TXN-' . date('YmdHis'),
                $invoice_no,
                $customer_id,
                $subtotal,
                $total_tax,
                $discount_amt,
                $extra_charges,
                $invoice_value,
                $paid_amount,
                $body['remark'] ?? ''
            ],
            "ssiddddds"
        );
        
        // Update stock for each item
        foreach ($items as $item) {
            $stock_id = intval($item['stock_id']);
            $qty = intval($item['quantity']);
            
            // Get current stock
            $stock = $db->fetchOne(
                "SELECT total_pieces FROM store_details WHERE id = ?",
                [$stock_id],
                "i"
            );
            
            if ($stock && $stock['total_pieces'] >= $qty) {
                $new_qty = $stock['total_pieces'] - $qty;
                $db->update(
                    "UPDATE store_details SET total_pieces = ? WHERE id = ?",
                    [$new_qty, $stock_id],
                    "ii"
                );
            }
        }
        
        $db->commit();
        
        api_success([
            "transaction_id" => $tx_id,
            "invoice_no" => $invoice_no,
            "invoice_value" => $invoice_value,
            "paid_amount" => $paid_amount
        ], "Transaction created successfully", 201);
        
    } catch (Exception $e) {
        $db->rollback();
        throw $e;
    }
}

/**
 * Get transactions with pagination
 */
function getTransactions() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $transactions = $db->fetchAll(
        "SELECT t.*, a.account_name as customer_name
         FROM transactions_list t
         LEFT JOIN accounts a ON t.customer_id = a.id
         ORDER BY t.invoice_date DESC
         LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    $total = $db->fetchOne("SELECT COUNT(*) as count FROM transactions_list");
    
    api_success([
        "transactions" => $transactions,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get transaction by ID
 */
function getTransactionById() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Transaction ID required", 422);
    
    $transaction = $db->fetchOne(
        "SELECT t.*, a.account_name as customer_name, a.mobile_number
         FROM transactions_list t
         LEFT JOIN accounts a ON t.customer_id = a.id
         WHERE t.id = ?",
        [$id],
        "i"
    );
    
    if (!$transaction) api_error("Transaction not found", 404);
    
    api_success(["transaction" => $transaction]);
}

/**
 * Get recent transactions
 */
function getRecentTransactions() {
    global $db;
    
    $limit = intval($_GET['limit'] ?? 10);
    
    $transactions = $db->fetchAll(
        "SELECT t.id, t.invoice_no, t.invoice_date, t.invoice_value, t.paid_amount,
                a.account_name as customer_name
         FROM transactions_list t
         LEFT JOIN accounts a ON t.customer_id = a.id
         ORDER BY t.invoice_date DESC
         LIMIT ?",
        [$limit],
        "i"
    );
    
    api_success(["transactions" => $transactions]);
}

/**
 * Update payment status
 */
function updatePayment() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['transaction_id', 'paid_amount']);
    
    $tx_id = intval($body['transaction_id']);
    $paid_amount = floatval($body['paid_amount']);
    
    $db->update(
        "UPDATE transactions_list SET paid_amount = ?, updated_by_id = ?, updated_by_name = ? WHERE id = ?",
        [$paid_amount, $body['updated_by_id'] ?? 0, $body['updated_by_name'] ?? 'Admin', $tx_id],
        "disi"
    );
    
    api_success([], "Payment updated successfully");
}

/**
 * Get invoice for printing
 */
function printInvoice() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Transaction ID required", 422);
    
    $transaction = $db->fetchOne(
        "SELECT t.*, a.account_name, a.mobile_number, a.address
         FROM transactions_list t
         LEFT JOIN accounts a ON t.customer_id = a.id
         WHERE t.id = ?",
        [$id],
        "i"
    );
    
    if (!$transaction) api_error("Transaction not found", 404);
    
    api_success(["invoice" => $transaction]);
}
?>
