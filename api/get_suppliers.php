<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
require_once "db.php";

// If transaction_number is provided, fetch that supplier
if (isset($_GET['transaction_number'])) {
    $transaction_number = $conn->real_escape_string($_GET['transaction_number']);
    $sql = "SELECT id, account_name AS name FROM accounts WHERE transaction_number = '$transaction_number' LIMIT 1";
    $result = $conn->query($sql);

    if ($row = $result->fetch_assoc()) {
        echo json_encode([
            "status" => "success",
            "data" => $row
        ]);
    } else {
        echo json_encode([
            "status" => "error",
            "message" => "Supplier not found"
        ]);
    }
    exit;
}

// Default: return list of all suppliers
$sql = "SELECT id, account_name AS name FROM accounts ORDER BY account_name ASC";
$result = $conn->query($sql);

$suppliers = [];
while ($row = $result->fetch_assoc()) {
    $suppliers[] = [
        "id" => $row["id"],
        "name" => $row["name"]
    ];
}

echo json_encode($suppliers);
?>