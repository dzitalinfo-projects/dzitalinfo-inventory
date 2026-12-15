<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
require_once "db.php";

// Check for transaction_number first, then id
if (isset($_GET['transaction_number'])) {
    $transaction_number = $conn->real_escape_string($_GET['transaction_number']);
    $sql = "SELECT 
                id,
                account_name,
                mobile_number,
                gstin,
                adress AS address,
                city,
                state
            FROM accounts 
            WHERE transaction_number = '$transaction_number'
            LIMIT 1";
} else {
    $id = $_GET['id'] ?? 0;
    if (!$id) {
        echo json_encode(["status" => "error", "message" => "Missing supplier id or transaction_number"]);
        exit;
    }
    $sql = "SELECT 
                id,
                account_name,
                mobile_number,
                gstin,
                adress AS address,
                city,
                state
            FROM accounts 
            WHERE id = $id";
}

$result = $conn->query($sql);

if ($row = $result->fetch_assoc()) {
    echo json_encode([
        "status" => "success",
        "data" => [
            "id" => $row['id'],
            "account_name" => $row['account_name'],
            "place_of_supply" => $row['state'],
            "mobile" => $row['mobile_number'],
            "gstin_number" => $row['gstin'],
            "billing_address" => $row['address'],
            "city" => $row['city']
        ]
    ]);
} else {
    echo json_encode(["status" => "error", "message" => "Supplier not found"]);
}
?>