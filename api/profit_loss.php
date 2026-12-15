<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

$from = $_GET['from'] ?? date('Y-m-d');
$to   = $_GET['to'] ?? date('Y-m-d');

$sql = "
SELECT
    p.id AS product_id,
    p.product_name,
    
    SUM(CASE WHEN t.route='opening' THEN sd.qty ELSE 0 END) AS opening_stock,
    SUM(CASE WHEN t.route='opening' THEN sd.qty * sd.rate ELSE 0 END) AS opening_value,

    SUM(CASE WHEN t.route='purchases' THEN sd.qty ELSE 0 END) AS received_stock,
    SUM(CASE WHEN t.route='purchases' THEN sd.qty * sd.rate ELSE 0 END) AS received_value,

    SUM(CASE WHEN t.route='sales' THEN sd.qty ELSE 0 END) AS sales_stock,
    SUM(CASE WHEN t.route='sales' THEN sd.qty * sd.rate ELSE 0 END) AS sales_value

FROM store_details sd
JOIN transactions_list t ON t.transaction_number = sd.transaction_number
JOIN products p ON p.id = sd.product_id

WHERE DATE(t.invoice_date) BETWEEN ? AND ?
GROUP BY p.id, p.product_name
ORDER BY p.product_name
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $from, $to);
$stmt->execute();
$res = $stmt->get_result();

$data = [];

while ($r = $res->fetch_assoc()) {
    $closing_stock =
        ($r['opening_stock'] + $r['received_stock']) - $r['sales_stock'];

    $closing_value =
        ($r['opening_value'] + $r['received_value']) - $r['sales_value'];

    $data[] = [
        'product' => $r['product_name'],
        'openingStock' => (int)$r['opening_stock'],
        'openingValue' => (float)$r['opening_value'],
        'receivedStock' => (int)$r['received_stock'],
        'receivedValue' => (float)$r['received_value'],
        'salesStock' => (int)$r['sales_stock'],
        'purchaseValue' => (float)$r['received_value'],
        'saleValue' => (float)$r['sales_value'],
        'profitLoss' => (float)$r['sales_value'] - (float)$r['received_value'],
        'closingStock' => (int)$closing_stock,
        'closingValue' => (float)$closing_value
    ];
}

echo json_encode(['data' => $data]);
