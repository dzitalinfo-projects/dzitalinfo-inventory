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
    gstin_number,
    customer_name,
    invoice_no,
    created_date,
    place_of_supply,
    tax,
    invoice_date,
    invoice_taxable,
    invoice_tax_amt,
    (invoice_taxable + invoice_tax_amt) AS invoice_value
FROM store_details
WHERE gstin_number IS NOT NULL
AND gstin_number != ''
";

$params = [];
$types  = "";

/* DATE FILTER */
if ($from && $to) {
    $sql .= " AND DATE(created_date) BETWEEN ? AND ?";
    $params[] = $from;
    $params[] = $to;
    $types .= "ss";
}

$sql .= " ORDER BY created_date ASC";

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
        'gstin'          => $r['gstin_number'],
        'receiver'       => $r['customer_name'],
        'invoice_no'     => $r['invoice_no'],
        'invoice_date'   => $r['invoice_date'],
        'invoice_value'  => (float)$r['invoice_value'],
        'place_supply'   => $r['place_of_supply'],
        'reverse_charge' => 'No',
        'invoice_type'   => 'Regular',
        'ecom_gstin'     => '',
        'rate'           => (float)$r['tax'],
        'taxable_value'  => (float)$r['invoice_taxable'],
        'tax_value'      => (float)$r['invoice_tax_amt']
    ];
}

echo json_encode(['data' => $data]);
