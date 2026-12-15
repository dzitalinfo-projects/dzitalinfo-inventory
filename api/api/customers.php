<?php
/**
 * Modern Pharmacy Management System
 * Customer/Patient Management API
 */

header("Content-Type: application/json");
enable_cors();

require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'list':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getCustomers();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getCustomerById();
            break;
            
        case 'register':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            registerCustomer();
            break;
            
        case 'update':
            if ($method !== 'PUT') api_error("Method not allowed", 405);
            updateCustomer();
            break;
            
        case 'search':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            searchCustomers();
            break;
            
        case 'purchase-history':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getCustomerPurchaseHistory();
            break;
            
        case 'loyalty':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getCustomerLoyalty();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Get all customers with pagination
 */
function getCustomers() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $customers = $db->fetchAll(
        "SELECT id, account_name, mobile_number, city, state, ifsc_code, status, created_date, updated_date
         FROM accounts
         ORDER BY updated_date DESC
         LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    $total = $db->fetchOne("SELECT COUNT(*) as count FROM accounts");
    
    api_success([
        "customers" => $customers,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get customer by ID
 */
function getCustomerById() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Customer ID required", 422);
    
    $customer = $db->fetchOne(
        "SELECT * FROM accounts WHERE id = ?",
        [$id],
        "i"
    );
    
    if (!$customer) {
        api_error("Customer not found", 404);
    }
    
    // Get purchase count
    $purchases = $db->fetchOne(
        "SELECT COUNT(*) as count, SUM(invoice_value) as total_spent
         FROM transactions_list
         WHERE customer_id = ?",
        [$id],
        "i"
    );
    
    $customer['purchase_count'] = $purchases['count'] ?? 0;
    $customer['total_spent'] = $purchases['total_spent'] ?? 0;
    
    api_success(["customer" => $customer]);
}

/**
 * Register new customer
 */
function registerCustomer() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['account_name', 'mobile_number', 'city']);
    
    $id = $db->insert(
        "INSERT INTO accounts (
            account_name, mobile_number, address, city, state,
            bank_name, acc_number, ifsc_code, status, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
        [
            $body['account_name'],
            $body['mobile_number'],
            $body['address'] ?? '',
            $body['city'],
            $body['state'] ?? '',
            $body['bank_name'] ?? '',
            $body['acc_number'] ?? '',
            $body['ifsc_code'] ?? '',
            $body['status'] ?? 1
        ],
        "ssssssssi"
    );
    
    api_success(["id" => $id], "Customer registered successfully", 201);
}

/**
 * Update customer information
 */
function updateCustomer() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    $id = intval($_GET['id'] ?? 0);
    
    if (!$id) api_error("Customer ID required", 422);
    
    $updateFields = [];
    $params = [];
    $types = "";
    
    if (isset($body['account_name'])) { $updateFields[] = "account_name = ?"; $params[] = $body['account_name']; $types .= "s"; }
    if (isset($body['mobile_number'])) { $updateFields[] = "mobile_number = ?"; $params[] = $body['mobile_number']; $types .= "s"; }
    if (isset($body['address'])) { $updateFields[] = "address = ?"; $params[] = $body['address']; $types .= "s"; }
    if (isset($body['city'])) { $updateFields[] = "city = ?"; $params[] = $body['city']; $types .= "s"; }
    if (isset($body['state'])) { $updateFields[] = "state = ?"; $params[] = $body['state']; $types .= "s"; }
    if (isset($body['status'])) { $updateFields[] = "status = ?"; $params[] = $body['status']; $types .= "i"; }
    
    $updateFields[] = "updated_date = NOW()";
    
    if (count($updateFields) <= 1) api_error("No fields to update", 422);
    
    $params[] = $id;
    $types .= "i";
    
    $db->update(
        "UPDATE accounts SET " . implode(", ", $updateFields) . " WHERE id = ?",
        $params,
        $types
    );
    
    api_success([], "Customer updated successfully");
}

/**
 * Search customers
 */
function searchCustomers() {
    global $db;
    
    $query = trim($_GET['q'] ?? '');
    if (strlen($query) < 2) api_error("Search query too short", 422);
    
    $searchTerm = "%$query%";
    
    $results = $db->fetchAll(
        "SELECT id, account_name, mobile_number, city, state, status
         FROM accounts
         WHERE account_name LIKE ? OR mobile_number LIKE ? OR city LIKE ?
         LIMIT 20",
        [$searchTerm, $searchTerm, $searchTerm],
        "sss"
    );
    
    api_success(["results" => $results]);
}

/**
 * Get customer purchase history
 */
function getCustomerPurchaseHistory() {
    global $db;
    
    $customer_id = intval($_GET['customer_id'] ?? 0);
    if (!$customer_id) api_error("Customer ID required", 422);
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $history = $db->fetchAll(
        "SELECT id, invoice_no, invoice_date, invoice_value, paid_amount, remark
         FROM transactions_list
         WHERE customer_id = ?
         ORDER BY invoice_date DESC
         LIMIT ? OFFSET ?",
        [$customer_id, $limit, $offset],
        "iii"
    );
    
    $total = $db->fetchOne(
        "SELECT COUNT(*) as count FROM transactions_list WHERE customer_id = ?",
        [$customer_id],
        "i"
    );
    
    api_success([
        "purchase_history" => $history,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get customer loyalty information
 */
function getCustomerLoyalty() {
    global $db;
    
    $customer_id = intval($_GET['customer_id'] ?? 0);
    if (!$customer_id) api_error("Customer ID required", 422);
    
    $stats = $db->fetchOne(
        "SELECT COUNT(*) as total_purchases,
                SUM(invoice_value) as total_spent,
                AVG(invoice_value) as avg_purchase,
                MAX(invoice_date) as last_purchase
         FROM transactions_list
         WHERE customer_id = ?",
        [$customer_id],
        "i"
    );
    
    api_success(["loyalty_stats" => $stats]);
}
?>
