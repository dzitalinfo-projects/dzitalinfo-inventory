<?php
/**
 * Modern Pharmacy Management System
 * Supplier/Vendor Management API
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
            getSuppliers();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getSupplierById();
            break;
            
        case 'create':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            createSupplier();
            break;
            
        case 'update':
            if ($method !== 'PUT') api_error("Method not allowed", 405);
            updateSupplier();
            break;
            
        case 'delete':
            if ($method !== 'DELETE') api_error("Method not allowed", 405);
            deleteSupplier();
            break;
            
        case 'search':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            searchSuppliers();
            break;
            
        case 'purchase-orders':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getSupplierPurchaseOrders();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Get all suppliers
 */
function getSuppliers() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $suppliers = $db->fetchAll(
        "SELECT DISTINCT a.id, a.account_name, a.mobile_number, a.city, 
                a.state, a.address, a.created_date,
                COUNT(DISTINCT sd.id) as total_supplies
         FROM accounts a
         LEFT JOIN store_details sd ON FIND_IN_SET(a.id, sd.supplier_id)
         WHERE a.status = 1
         GROUP BY a.id
         ORDER BY a.created_date DESC
         LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    $total = $db->fetchOne("SELECT COUNT(*) as count FROM accounts WHERE status = 1");
    
    api_success([
        "suppliers" => $suppliers,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get supplier by ID
 */
function getSupplierById() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Supplier ID required", 422);
    
    $supplier = $db->fetchOne(
        "SELECT * FROM accounts WHERE id = ? AND status = 1",
        [$id],
        "i"
    );
    
    if (!$supplier) api_error("Supplier not found", 404);
    
    // Get supply history
    $supplies = $db->fetchAll(
        "SELECT sd.id, p.name as medicine_name, p.hsn_code, 
                sd.batch_number, sd.exp_date, sd.total_pieces, 
                sd.unit_price, sd.supply_date
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE FIND_IN_SET(?, sd.supplier_id)
         ORDER BY sd.supply_date DESC
         LIMIT 10",
        [$id],
        "i"
    );
    
    api_success([
        "supplier" => $supplier,
        "recent_supplies" => $supplies
    ]);
}

/**
 * Create supplier
 */
function createSupplier() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['account_name', 'mobile_number', 'city']);
    
    $id = $db->insert(
        "INSERT INTO accounts (
            account_name, mobile_number, address, city, state,
            bank_name, acc_number, ifsc_code, drug_license,
            status, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
        [
            $body['account_name'],
            $body['mobile_number'],
            $body['address'] ?? '',
            $body['city'],
            $body['state'] ?? '',
            $body['bank_name'] ?? '',
            $body['acc_number'] ?? '',
            $body['ifsc_code'] ?? '',
            $body['drug_license'] ?? '',
            1
        ],
        "sssssssssi"
    );
    
    api_success(["id" => $id], "Supplier created successfully", 201);
}

/**
 * Update supplier
 */
function updateSupplier() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    $id = intval($_GET['id'] ?? 0);
    
    if (!$id) api_error("Supplier ID required", 422);
    
    $updateFields = [];
    $params = [];
    $types = "";
    
    if (isset($body['account_name'])) { $updateFields[] = "account_name = ?"; $params[] = $body['account_name']; $types .= "s"; }
    if (isset($body['mobile_number'])) { $updateFields[] = "mobile_number = ?"; $params[] = $body['mobile_number']; $types .= "s"; }
    if (isset($body['address'])) { $updateFields[] = "address = ?"; $params[] = $body['address']; $types .= "s"; }
    if (isset($body['city'])) { $updateFields[] = "city = ?"; $params[] = $body['city']; $types .= "s"; }
    if (isset($body['state'])) { $updateFields[] = "state = ?"; $params[] = $body['state']; $types .= "s"; }
    if (isset($body['bank_name'])) { $updateFields[] = "bank_name = ?"; $params[] = $body['bank_name']; $types .= "s"; }
    
    $updateFields[] = "updated_date = NOW()";
    
    if (count($updateFields) <= 1) api_error("No fields to update", 422);
    
    $params[] = $id;
    $types .= "i";
    
    $db->update(
        "UPDATE accounts SET " . implode(", ", $updateFields) . " WHERE id = ?",
        $params,
        $types
    );
    
    api_success([], "Supplier updated successfully");
}

/**
 * Delete supplier
 */
function deleteSupplier() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Supplier ID required", 422);
    
    // Soft delete - just set status to 0
    $db->update(
        "UPDATE accounts SET status = 0 WHERE id = ?",
        [$id],
        "i"
    );
    
    api_success([], "Supplier deleted successfully");
}

/**
 * Search suppliers
 */
function searchSuppliers() {
    global $db;
    
    $query = trim($_GET['q'] ?? '');
    if (strlen($query) < 2) api_error("Search query too short", 422);
    
    $searchTerm = "%$query%";
    
    $results = $db->fetchAll(
        "SELECT id, account_name, mobile_number, city, state
         FROM accounts
         WHERE status = 1 AND (account_name LIKE ? OR mobile_number LIKE ? OR city LIKE ?)
         LIMIT 20",
        [$searchTerm, $searchTerm, $searchTerm],
        "sss"
    );
    
    api_success(["results" => $results]);
}

/**
 * Get supplier purchase orders
 */
function getSupplierPurchaseOrders() {
    global $db;
    
    $supplier_id = intval($_GET['supplier_id'] ?? 0);
    if (!$supplier_id) api_error("Supplier ID required", 422);
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $orders = $db->fetchAll(
        "SELECT sd.id, sd.transaction_number, p.name as medicine_name,
                sd.batch_number, sd.exp_date, sd.total_pieces,
                sd.unit_price, (sd.unit_price * sd.total_pieces) as total_value,
                sd.supply_date
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE FIND_IN_SET(?, sd.supplier_id)
         ORDER BY sd.supply_date DESC
         LIMIT ? OFFSET ?",
        [$supplier_id, $limit, $offset],
        "iii"
    );
    
    $total = $db->fetchOne(
        "SELECT COUNT(*) as count FROM store_details WHERE FIND_IN_SET(?, supplier_id)",
        [$supplier_id],
        "i"
    );
    
    api_success([
        "orders" => $orders,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}
?>
