<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

$from     = $_GET['from'] ?? null;
$to       = $_GET['to'] ?? null;
$supplier = $_GET['supplier'] ?? '';

/* ===========================
   SUPPLIER LIST (DROPDOWN)
=========================== */
$suppliers = [];
$resSup = $conn->query("
    SELECT id, account_name
    FROM accounts
    WHERE account_name != ''
    ORDER BY account_name
");


while ($r = $resSup->fetch_assoc()) {
   $suppliers[] = [
    'id'   => $r['id'],
    'name' => $r['account_name']
];

}

/* ===========================
   EXPIRY STOCK DATA
=========================== */
$sql = "
SELECT
    sd.batch_no AS batch,
    p.product_name AS name,
    sd.mrp,
    SUM(sd.qty) AS stock,
    sd.expiry_date AS expiry
FROM store_details sd
JOIN products p ON p.id = sd.product_id
JOIN transactions_list t ON t.transaction_number = sd.transaction_number
WHERE sd.expiry_date IS NOT NULL
";

$params = [];
$types  = "";

/* Date filter */
if ($from && $to) {
    $sql .= " AND sd.expiry_date BETWEEN ? AND ?";
    $params[] = $from;
    $params[] = $to;
    $types .= "ss";
}

/* Supplier filter */
if ($supplier !== '') {
    $sql .= " AND t.customer_id = ?";
    $params[] = (int)$supplier;
    $types .= "i";
}


$sql .= "
GROUP BY sd.batch_no, p.product_name, sd.mrp, sd.expiry_date
ORDER BY sd.expiry_date ASC
";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$res = $stmt->get_result();

$rows = [];
while ($row = $res->fetch_assoc()) {
    $rows[] = [
        'batch'  => $row['batch'],
        'name'   => $row['name'],
        'mrp'    => (float)$row['mrp'],
        'stock'  => (int)$row['stock'],
        'expiry' => $row['expiry']
    ];
}

/* ===========================
   FINAL RESPONSE
=========================== */
echo json_encode([
    'suppliers' => $suppliers,
    'data'      => $rows
]);
