<?php
/**
 * Modern Pharmacy Management System
 * Medicines/Products API Endpoints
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
            getMedicines();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getMedicineById();
            break;
            
        case 'create':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            createMedicine();
            break;
            
        case 'update':
            if ($method !== 'PUT') api_error("Method not allowed", 405);
            updateMedicine();
            break;
            
        case 'delete':
            if ($method !== 'DELETE') api_error("Method not allowed", 405);
            deleteMedicine();
            break;
            
        case 'low-stock':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getLowStock();
            break;
            
        case 'search':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            searchMedicines();
            break;
            
        case 'by-hsn':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getMedicineByHSN();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Get all medicines with pagination
 */
function getMedicines() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $medicines = $db->fetchAll(
        "SELECT p.*, 
                COUNT(sd.id) as stock_count,
                SUM(sd.total_pieces) as total_quantity,
                SUM(sd.sale_price * sd.total_pieces) as stock_value
         FROM products p
         LEFT JOIN store_details sd ON p.id = sd.product_id
         GROUP BY p.id
         ORDER BY p.updated_date DESC
         LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    $total = $db->fetchOne("SELECT COUNT(*) as count FROM products");
    
    api_success([
        "medicines" => $medicines,
        "pagination" => [
            "current_page" => $page,
            "total_items" => $total['count'],
            "total_pages" => ceil($total['count'] / $limit),
            "per_page" => $limit
        ]
    ]);
}

/**
 * Get medicine by ID
 */
function getMedicineById() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Medicine ID required", 422);
    
    $medicine = $db->fetchOne(
        "SELECT p.*, 
                COUNT(sd.id) as stock_locations,
                SUM(sd.total_pieces) as total_quantity
         FROM products p
         LEFT JOIN store_details sd ON p.id = sd.product_id
         WHERE p.id = ?
         GROUP BY p.id",
        [$id],
        "i"
    );
    
    if (!$medicine) {
        api_error("Medicine not found", 404);
    }
    
    // Get stock details
    $stock = $db->fetchAll(
        "SELECT id, batch_number, exp_date, unit_price, total_pieces, mrp, sale_price
         FROM store_details
         WHERE product_id = ?
         ORDER BY exp_date ASC",
        [$id],
        "i"
    );
    
    api_success([
        "medicine" => $medicine,
        "stock" => $stock
    ]);
}

/**
 * Create new medicine
 */
function createMedicine() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    validate_required($body, ['name', 'shorten_name', 'manufacturer', 'hsn_code', 'base_price', 'tax']);
    
    $id = $db->insert(
        "INSERT INTO products (name, shorten_name, manufacturer, group, hsn_code, shorten_remainder, tax, status, created_date, updated_date, med_combination)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?)",
        [
            $body['name'],
            $body['shorten_name'],
            $body['manufacturer'],
            $body['group'] ?? '',
            $body['hsn_code'],
            $body['shorten_remainder'] ?? 0,
            $body['tax'],
            $body['status'] ?? 1,
            $body['med_combination'] ?? ''
        ],
        "sssssddis"
    );
    
    api_success(["id" => $id], "Medicine created successfully", 201);
}

/**
 * Update medicine
 */
function updateMedicine() {
    global $db;
    
    $body = json_decode(file_get_contents("php://input"), true);
    $id = intval($_GET['id'] ?? 0);
    
    if (!$id) api_error("Medicine ID required", 422);
    
    $updateFields = [];
    $params = [];
    $types = "";
    
    if (isset($body['name'])) { $updateFields[] = "name = ?"; $params[] = $body['name']; $types .= "s"; }
    if (isset($body['manufacturer'])) { $updateFields[] = "manufacturer = ?"; $params[] = $body['manufacturer']; $types .= "s"; }
    if (isset($body['hsn_code'])) { $updateFields[] = "hsn_code = ?"; $params[] = $body['hsn_code']; $types .= "s"; }
    if (isset($body['base_price'])) { $updateFields[] = "base_price = ?"; $params[] = $body['base_price']; $types .= "d"; }
    if (isset($body['tax'])) { $updateFields[] = "tax = ?"; $params[] = $body['tax']; $types .= "d"; }
    if (isset($body['status'])) { $updateFields[] = "status = ?"; $params[] = $body['status']; $types .= "i"; }
    
    $updateFields[] = "updated_date = NOW()";
    
    if (empty($updateFields)) api_error("No fields to update", 422);
    
    $params[] = $id;
    $types .= "i";
    
    $db->update(
        "UPDATE products SET " . implode(", ", $updateFields) . " WHERE id = ?",
        $params,
        $types
    );
    
    api_success([], "Medicine updated successfully");
}

/**
 * Delete medicine
 */
function deleteMedicine() {
    global $db;
    
    $id = intval($_GET['id'] ?? 0);
    if (!$id) api_error("Medicine ID required", 422);
    
    // Check if medicine exists
    $med = $db->fetchOne("SELECT id FROM products WHERE id = ?", [$id], "i");
    if (!$med) api_error("Medicine not found", 404);
    
    // Delete associated stock
    $db->delete("DELETE FROM store_details WHERE product_id = ?", [$id], "i");
    
    // Delete medicine
    $db->delete("DELETE FROM products WHERE id = ?", [$id], "i");
    
    api_success([], "Medicine deleted successfully");
}

/**
 * Get low stock medicines
 */
function getLowStock() {
    global $db;
    
    $threshold = intval($_GET['threshold'] ?? 10);
    
    $lowStock = $db->fetchAll(
        "SELECT p.id, p.name, p.shorten_name, p.hsn_code,
                SUM(sd.total_pieces) as total_quantity,
                p.base_price
         FROM products p
         LEFT JOIN store_details sd ON p.id = sd.product_id
         GROUP BY p.id
         HAVING total_quantity <= ? OR total_quantity IS NULL
         ORDER BY total_quantity ASC",
        [$threshold],
        "i"
    );
    
    api_success(["low_stock" => $lowStock, "threshold" => $threshold]);
}

/**
 * Search medicines
 */
function searchMedicines() {
    global $db;
    
    $query = trim($_GET['q'] ?? '');
    if (strlen($query) < 2) api_error("Search query too short", 422);
    
    $searchTerm = "%$query%";
    
    $results = $db->fetchAll(
        "SELECT id, name, shorten_name, manufacturer, hsn_code, base_price, tax
         FROM products
         WHERE name LIKE ? OR shorten_name LIKE ? OR hsn_code LIKE ? OR manufacturer LIKE ?
         LIMIT 20",
        [$searchTerm, $searchTerm, $searchTerm, $searchTerm],
        "ssss"
    );
    
    api_success(["results" => $results]);
}

/**
 * Get medicine by HSN code
 */
function getMedicineByHSN() {
    global $db;
    
    $hsn = trim($_GET['hsn'] ?? '');
    if (!$hsn) api_error("HSN code required", 422);
    
    $medicine = $db->fetchOne(
        "SELECT * FROM products WHERE hsn_code = ?",
        [$hsn],
        "s"
    );
    
    if (!$medicine) api_error("Medicine not found", 404);
    
    api_success(["medicine" => $medicine]);
}
?>
