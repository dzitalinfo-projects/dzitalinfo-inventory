<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// DELETE PURCHASE (POST)
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = intval($data["id"] ?? 0);

    if (!$id) {
        echo json_encode(["status" => "error", "message" => "No purchase ID provided"]);
        exit;
    }

    try {
        // Get transaction_number for deleting related items
        $result = $conn->query("SELECT transaction_number FROM transactions_list WHERE id = $id LIMIT 1");
        $row = $result ? $result->fetch_assoc() : null;
        $txn = $row ? $row["transaction_number"] : "";

        // Delete from transactions_list
        $conn->query("DELETE FROM transactions_list WHERE id = $id");
        // Optionally, delete related items from store_details
        if ($txn) {
            $conn->query("DELETE FROM store_details WHERE transaction_number = '$txn'");
        }

        echo json_encode(["status" => "success", "message" => "Purchase deleted successfully"]);
    } catch (Exception $e) {
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

// GET PURCHASES (GET)
// GET PURCHASES (GET)
try {
    // Get date parameters from query string
    $from_date = isset($_GET['from_date']) ? $_GET['from_date'] : '';
    $to_date = isset($_GET['to_date']) ? $_GET['to_date'] : '';

    // Build WHERE clause with date filter
    $where_clause = "WHERE t.master_data = 'purchases'";
    
    if ($from_date && $to_date) {
        // Convert dates to proper format for database comparison
        $from_date = $conn->real_escape_string($from_date);
        $to_date = $conn->real_escape_string($to_date);
        $where_clause .= " AND DATE(t.invoice_date) BETWEEN '$from_date' AND '$to_date'";
    }

    $sql = "SELECT 
        t.*, 
        sd.supplier_name, 
        sd.cgst_value 
    FROM transactions_list t
    LEFT JOIN store_details sd ON t.transaction_number = sd.transaction_number
    $where_clause
    GROUP BY t.transaction_number
    ORDER BY t.invoice_date DESC 
    LIMIT 100";
    
    $result = $conn->query($sql);

    if (!$result) {
        echo json_encode([
            "status" => "error",
            "message" => "Database query failed: " . $conn->error
        ]);
        http_response_code(500);
        exit;
    }

    $purchases = [];
    while ($row = $result->fetch_assoc()) {
        $purchases[] = $row;
    }

    echo json_encode([
        "status" => "success",
        "data" => $purchases,
        "message" => "Purchases retrieved successfully"
    ]);
} catch (Exception $e) {
    echo json_encode([
        "status" => "error",
        "message" => "Error fetching purchases: " . $e->getMessage()
    ]);
    http_response_code(500);
}
?>