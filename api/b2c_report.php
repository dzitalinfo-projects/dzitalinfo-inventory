<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

$from = $_GET['from'] ?? null;
$to   = $_GET['to'] ?? null;

$sql = "
SELECT
    place_of_supply,
    gstin_number,
    tax,
    master_data_id,
    taxable_value
FROM store_details
WHERE (gstin_number = '' OR gstin_number IS NULL OR gstin_number = '0') AND master_data_id IN (3)";

$params = [];
$types  = "";

/* DATE FILTER */
if ($from && $to) {
    $sql .= " AND DATE(created_date) BETWEEN ? AND ?";
    $params[] = $from;
    $params[] = $to;
    $types .= "ss";
}

// $sql .= "
// GROUP BY place_of_supply, tax
// ORDER BY place_of_supply
// ";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(["error" => $conn->error]);
    exit;
}

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$res = $stmt->get_result();

$data = [];
while ($r = $res->fetch_assoc()) {
    $data[] = [
        'type'           => 'B2C',
        'place_supply'   => $r['place_of_supply'],
        'rate'           => (float)$r['tax'],
        'taxable_value'  => (float)$r['taxable_value'],
        'cess_amount'    => 0,
        'ecom_gstin'     => ''
    ];
}

echo json_encode(['data' => $data]);
