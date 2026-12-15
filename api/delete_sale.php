<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") exit;

$body = json_decode(file_get_contents("php://input"), true);

if (!$body || !isset($body["id"])) {
    api_error("Missing purchase ID", 400);
}

$id = intval($body["id"]);

try {
    $conn->begin_transaction();
    
    // Fetch transaction_number using id
    $txn_result = $conn->query("SELECT transaction_number FROM transactions_list WHERE id = $id LIMIT 1");
    if (!$txn_result || $txn_result->num_rows === 0) {
        throw new Exception("Transaction not found for id: $id");
    }
    $txn_row = $txn_result->fetch_assoc();
    $transaction_number = $conn->real_escape_string($txn_row["transaction_number"]);

    // Delete items in store_details with this transaction_number
    $delete_items = "DELETE FROM store_details WHERE transaction_number = '$transaction_number'";
    if (!$conn->query($delete_items)) {
        throw new Exception("Error deleting items: " . $conn->error);
    }
    
    // Delete purchase header
    $delete_header = "DELETE FROM transactions_list WHERE id = $id";
    if (!$conn->query($delete_header)) {
        throw new Exception("Error deleting purchase: " . $conn->error);
    }
    
    $conn->commit();
    
    api_success(["deleted_id" => $id], "Purchase deleted successfully");
    
} catch (Exception $e) {
    $conn->rollback();
    api_error("Error deleting purchase: " . $e->getMessage(), 500);
}
?>
