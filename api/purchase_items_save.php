<?php
require_once 'db.php';
$data = json_decode(file_get_contents('php://input'), true);
$purchase_id = $data['purchase_id'] ?? null;
$items = $data['items'] ?? [];

if (!$purchase_id) {
    echo json_encode(['error' => 'purchase_id required']);
    exit;
}

$stmt = $mysqli->prepare("INSERT INTO purchase_items (purchase_id, product_id, batch, expiry, qty, base_price, tax_percent, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
foreach ($items as $it) {
    $product_id = $it['product_id'] ?? null;
    $batch = $mysqli->real_escape_string($it['batch'] ?? '');
    $expiry = $it['expiry'] ?? null;
    $qty = $it['qty'] ?? 0;
    $base_price = $it['base_price'] ?? 0;
    $tax_percent = $it['tax_percent'] ?? 0;
    $subtotal = $qty * $base_price;
    $stmt->bind_param("iissiddd", $purchase_id, $product_id, $batch, $expiry, $qty, $base_price, $tax_percent, $subtotal);
    $stmt->execute();
}

echo json_encode(['ok' => true]);
