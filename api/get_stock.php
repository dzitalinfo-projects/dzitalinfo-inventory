<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
require_once __DIR__ . "/db.php";


$product_id = isset($_GET['product_id']) ? intval($_GET['product_id']) : 0;
if (!$product_id) {
    echo json_encode(['status' => 'error', 'message' => 'Missing product_id']);
    exit;
}

// INWARD: master_data_id 2 or 5
$inward = $conn->query("SELECT SUM(total_pieces) as total FROM store_details WHERE product_id=$product_id AND master_data_id IN (2,5)");
$inward_qty = ($inward && $row = $inward->fetch_assoc()) ? intval($row['total']) : 0;

// OUTWARD: master_data_id 3 or 6
$outward = $conn->query("SELECT SUM(total_pieces) as total FROM store_details WHERE product_id=$product_id AND master_data_id IN (3,6)");
$outward_qty = ($outward && $row = $outward->fetch_assoc()) ? intval($row['total']) : 0;

$stock = $inward_qty - $outward_qty;

echo json_encode(['status' => 'success', 'stock' => $stock]);
$conn->close();