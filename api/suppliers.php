<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

error_reporting(E_ALL);
ini_set('display_errors', 1);

// CORRECT PATH
require_once __DIR__ . '/db.php';

// Handle preflight
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") exit;

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode(["status" => "error", "message" => "Only POST allowed"]);
    exit;
}

// Read JSON body
$body = json_decode(file_get_contents("php://input"), true);

if (!$body) {
    echo json_encode(["status" => "error", "message" => "Invalid JSON"]);
    exit;
}

// Required fields
$required = ["name", "mobile", "gstin", "address", "city"];
foreach ($required as $r) {
    if (!isset($body[$r]) || trim($body[$r]) === "") {
        echo json_encode(["status" => "error", "message" => "Missing $r"]);
        exit;
    }
}

// Clean inputs
$name    = $conn->real_escape_string($body["name"]);
$mobile  = $conn->real_escape_string($body["mobile"]);
$gstin   = $conn->real_escape_string($body["gstin"]);
$address = $conn->real_escape_string($body["address"]);
$city    = $conn->real_escape_string($body["city"]);

// Generate new IDs
$res = $conn->query("SELECT MAX(store_details_id) AS maxid FROM store_details");
$row = $res->fetch_assoc();
$new_store_details_id = ($row["maxid"] ?? 0) + 1;

$res2 = $conn->query("SELECT MAX(supplier_id) AS maxsid FROM store_details");
$row2 = $res2->fetch_assoc();
$new_supplier_id = ($row2["maxsid"] ?? 0) + 1;

// SQL Insert
$sql = sprintf(
    "INSERT INTO store_details (
        store_details_id,
        supplier_id,
        supplier_name,
      
        gstin_number,
        
        place_of_supply,
        created_date_time
    ) VALUES (
        %d, %d, '%s', '%s', '%s', NOW()
    )",
    $new_store_details_id,
    $new_supplier_id,
    $name,
   
    $gstin,
    $address,
    $city
);

if ($conn->query($sql)) {
    echo json_encode([
        "status" => "success",
        "message" => "Supplier saved successfully",
        "supplier_id" => $new_supplier_id
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => $conn->error
    ]);
}
?>
