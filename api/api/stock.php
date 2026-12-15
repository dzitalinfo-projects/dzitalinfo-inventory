<?php
/**
 * Modern Pharmacy Management System
 * Stock Management API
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
            getStockList();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getStockDetail();
            break;
            
        case 'add':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            addStock();
            break;
            
        case 'update':
            if ($method !== 'PUT') api_error("Method not allowed", 405);
            updateStock();
            break;
            
        case 'reduce':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            reduceStock();
            break;
            
        case 'expiry-alerts':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getExpiryAlerts();
            break;
            
        case 'product-stock':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getProductStock();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Get all stock records with pagination
 */
function getStockList() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $stock = $db->fetchAll(
        "SELECT sd.*, p.name as medicine_name, p.hsn_code
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         ORDER BY sd.exp_date ASC
         LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    $total = $db->fetchOne("SELECT COUNT(*) as count FROM store_details");
    
    api_success([
        "stock" => $stock,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get stock detail
 */
function getStockDetail() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Stock ID required", 422);
    
    $stock = $db->fetchOne(
        "SELECT sd.*, p.name, p.hsn_code, p.manufacturer
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE sd.id = ?",
        [$id],
        "i"
    );
    
    if (!$stock) api_error("Stock not found", 404);
    
    api_success(["stock" => $stock]);
}

/**
 * Add stock (new batch)
 */
function addStock() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['product_id', 'batch_number', 'exp_date', 'total_pieces', 'unit_price']);
    
    $product_id = intval($body['product_id']);
    
    // Verify product exists
    $product = $db->fetchOne("SELECT id FROM products WHERE id = ?", [$product_id], "i");
    if (!$product) api_error("Product not found", 404);
    
    $id = $db->insert(
        "INSERT INTO store_details (
            product_id, transaction_number, batch_number, exp_date,
            total_pieces, unit_price, mrp, place_of_supply, supply_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())",
        [
            $product_id,
            $body['transaction_number'] ?? '',
            $body['batch_number'],
            $body['exp_date'],
            intval($body['total_pieces']),
            floatval($body['unit_price']),
            floatval($body['mrp'] ?? $body['unit_price']),
            $body['place_of_supply'] ?? ''
        ],
        "issiidss"
    );
    
    api_success(["id" => $id], "Stock added successfully", 201);
}

/**
 * Update stock information
 */
function updateStock() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    $id = intval($_GET['id'] ?? 0);
    
    if (!$id) api_error("Stock ID required", 422);
    
    $updateFields = [];
    $params = [];
    $types = "";
    
    if (isset($body['batch_number'])) { $updateFields[] = "batch_number = ?"; $params[] = $body['batch_number']; $types .= "s"; }
    if (isset($body['exp_date'])) { $updateFields[] = "exp_date = ?"; $params[] = $body['exp_date']; $types .= "s"; }
    if (isset($body['unit_price'])) { $updateFields[] = "unit_price = ?"; $params[] = $body['unit_price']; $types .= "d"; }
    if (isset($body['mrp'])) { $updateFields[] = "mrp = ?"; $params[] = $body['mrp']; $types .= "d"; }
    if (isset($body['place_of_supply'])) { $updateFields[] = "place_of_supply = ?"; $params[] = $body['place_of_supply']; $types .= "s"; }
    
    if (empty($updateFields)) api_error("No fields to update", 422);
    
    $params[] = $id;
    $types .= "i";
    
    $db->update(
        "UPDATE store_details SET " . implode(", ", $updateFields) . " WHERE id = ?",
        $params,
        $types
    );
    
    api_success([], "Stock updated successfully");
}

/**
 * Reduce stock (sale transaction)
 */
function reduceStock() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['stock_id', 'quantity']);
    
    $stock_id = intval($body['stock_id']);
    $quantity = intval($body['quantity']);
    
    if ($quantity <= 0) api_error("Invalid quantity", 422);
    
    // Get current stock
    $stock = $db->fetchOne(
        "SELECT total_pieces FROM store_details WHERE id = ?",
        [$stock_id],
        "i"
    );
    
    if (!$stock) api_error("Stock not found", 404);
    if ($stock['total_pieces'] < $quantity) api_error("Insufficient stock", 422);
    
    // Reduce stock
    $newQuantity = $stock['total_pieces'] - $quantity;
    $db->update(
        "UPDATE store_details SET total_pieces = ? WHERE id = ?",
        [$newQuantity, $stock_id],
        "ii"
    );
    
    api_success([
        "stock_id" => $stock_id,
        "quantity_reduced" => $quantity,
        "remaining" => $newQuantity
    ]);
}

/**
 * Get expiry alerts (expiry within 30 days)
 */
function getExpiryAlerts() {
    global $db;
    
    $days = intval($_GET['days'] ?? 30);
    $expiryDate = date('Y-m-d', strtotime("+$days days"));
    
    $alerts = $db->fetchAll(
        "SELECT sd.id, sd.batch_number, sd.exp_date,
                sd.total_pieces, p.name, p.hsn_code,
                DATEDIFF(sd.exp_date, CURDATE()) as days_remaining
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE sd.exp_date <= ? AND sd.exp_date >= CURDATE()
         ORDER BY sd.exp_date ASC",
        [$expiryDate],
        "s"
    );
    
    api_success(["expiry_alerts" => $alerts, "check_days" => $days]);
}

/**
 * Get total stock for a product
 */
function getProductStock() {
    global $db;
    
    $product_id = intval($_GET['product_id'] ?? 0);
    if (!$product_id) api_error("Product ID required", 422);
    
    $productStock = $db->fetchAll(
        "SELECT id, batch_number, exp_date, unit_price, mrp,
                total_pieces, (unit_price * total_pieces) as stock_value
         FROM store_details
         WHERE product_id = ?
         ORDER BY exp_date ASC",
        [$product_id],
        "i"
    );
    
    $totals = $db->fetchOne(
        "SELECT SUM(total_pieces) as total_quantity,
                SUM(unit_price * total_pieces) as total_value,
                COUNT(id) as batch_count
         FROM store_details
         WHERE product_id = ?",
        [$product_id],
        "i"
    );
    
    api_success([
        "product_id" => $product_id,
        "batches" => $productStock,
        "totals" => $totals
    ]);
}
?>
