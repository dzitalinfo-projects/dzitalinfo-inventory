<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

$from = $_GET['from'] ?? null;
$to   = $_GET['to'] ?? null;
$gstType = $_GET['gstType'] ?? 'ONLY_GSTIN';



$sql = "
SELECT
    hsn_code,
    product_name,
    tax,
    mrp,
    master_data_id,
    SUM(cases * pieces) AS qty,
    SUM(taxable_value) AS taxable,
    SUM(subtotal) AS total_value,
    SUM(tax_value) AS tax_value,
    SUM(igst_value) AS igst,
    SUM(cgst_value) AS cgst,
    SUM(sgst_value) AS sgst
FROM store_details
WHERE hsn_code IS NOT NULL AND master_data_id IN (3, 6)
";

$params = [];
$types  = "";

/* GST TYPE FILTER */
if ($gstType === 'ONLY_GSTIN') {
    // Fetch only if tax is NOT NULL and NOT 0
    $sql .= " AND tax IS NOT NULL AND tax != 0";
} elseif ($gstType === 'WITHOUT_GSTIN') {
    // Fetch only if tax is NULL or 0
    $sql .= " AND (tax IS NULL OR tax = 0)";
}





/* DATE FILTER */
if ($from && $to) {
    $sql .= " AND DATE(created_date) BETWEEN ? AND ?";
    $params[] = $from;
    $params[] = $to;
    $types .= "ss";
}

$sql .= "
GROUP BY hsn_code, product_name, tax
ORDER BY hsn_code
";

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
        'hsn'          => $r['hsn_code'],
        'description'  => $r['product_name'],
        'rate'         => (float)$r['mrp'],   // as per your requirement
        'qty'          => (int)$r['qty'],
        'taxable'      => (float)$r['taxable'],
        'tax_percent'  => (float)$r['tax'],
        'total_value'  => (float)$r['total_value'],
        'tax_value'    => (float)$r['tax_value'],
        'igst'         => (float)$r['igst'],
        'cgst'         => (float)$r['cgst'],
        'sgst'         => (float)$r['sgst'],
        'cess'         => 0
    ];
}

echo json_encode(['data' => $data]);
