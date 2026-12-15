<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

$payload = json_decode(file_get_contents('php://input'), true);
if (!$payload) {
    echo json_encode(['success'=>false, 'message'=>'Invalid payload']);
    exit;
}

$supplier_id = $conn->real_escape_string($payload['supplier_id'] ?? '');
$invoice_no  = $conn->real_escape_string($payload['invoice_no'] ?? '');
$bill_date   = $conn->real_escape_string($payload['bill_date'] ?? '');
$discount    = floatval($payload['discount'] ?? 0);
$extra       = floatval($payload['extra'] ?? 0);
$remark      = $conn->real_escape_string($payload['remark'] ?? '');
$subtotal    = floatval($payload['subtotal'] ?? 0);
$taxAmount   = floatval($payload['taxAmount'] ?? 0);
$total       = floatval($payload['total'] ?? 0);

// Insert into store_details (header)
$sql = "INSERT INTO store_details (supplier_id, invoice_no, invoice_date, invoice_total, discount, extra, remark)
        VALUES ('$supplier_id', '$invoice_no', '$bill_date', $total, $discount, $extra, '$remark')";
if ($conn->query($sql) === FALSE) {
    echo json_encode(['success'=>false, 'message'=>$conn->error]);
    exit;
}
$header_id = $conn->insert_id;

// Insert items into transactions_list or appropriate table
$items = $payload['items'] ?? [];
foreach ($items as $it) {
    $pid = $conn->real_escape_string($it['product_id'] ?? '');
    $batch = $conn->real_escape_string($it['batch'] ?? '');
    $expiry = $conn->real_escape_string($it['expiry'] ?? '');
    $qty = floatval($it['qty'] ?? 0);
    $base_price = floatval($it['base_price'] ?? 0);
    $tax = floatval($it['tax'] ?? 0);
    $subtotal_item = $qty * $base_price;

    $q = "INSERT INTO transactions_list (store_details_id, product_id, batch, expiry, qty, base_price, tax, subtotal)
          VALUES ($header_id, '$pid', '$batch', '$expiry', $qty, $base_price, $tax, $subtotal_item)";
    $conn->query($q);
}

echo json_encode(['success'=>true, 'id'=>$header_id]);
