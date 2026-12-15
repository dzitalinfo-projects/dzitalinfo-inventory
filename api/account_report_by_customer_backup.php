<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

/* ---------------- CUSTOMERS (FROM accounts TABLE) ---------------- */
$customers = [];

$customersSql = "SELECT id, account_name AS name FROM accounts ORDER BY account_name";
$customersResult = $conn->query($customersSql);

if (!$customersResult) {
    http_response_code(500);
    echo json_encode(["error" => $conn->error]);
    exit;
}

while ($row = $customersResult->fetch_assoc()) {
    $customers[] = [
        'id'   => $row['id'],     // used in dropdown value
        'name' => $row['name']    // shown in dropdown
    ];
}

$data = null;

/* ---------------- FILTERS ---------------- */
$from     = $_GET['from'] ?? null;
$to       = $_GET['to'] ?? null;
$customer = $_GET['customer'] ?? null;

/* If filters not selected, return only customers */
if (!$from || !$to || !$customer) {
    echo json_encode([
        "customers" => $customers,
        "data" => null
    ]);
    exit;
}

/* ---------------- ACCOUNT TOTALS ---------------- */
/*
 CREDIT  -> master_data_id = 2
 DEBIT   -> master_data_id = 3
 DATE    -> created_date
 CUSTOMER-> customer_id (linked with accounts.id)
*/

$sql = "
    SELECT
        SUM(CASE WHEN master_data_id = 2 THEN paid_amount ELSE 0 END) AS credit,
        SUM(CASE WHEN master_data_id = 3 THEN paid_amount ELSE 0 END) AS debit
    FROM transactions_list
    WHERE customer_id = ?
      AND DATE(created_date) BETWEEN ? AND ?
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("iss", $customer, $from, $to);
$stmt->execute();
$res = $stmt->get_result();
$row = $res->fetch_assoc();

$credit  = (float)($row['credit'] ?? 0);
$debit   = (float)($row['debit'] ?? 0);
$closing = $credit - $debit;

/* ---------------- FINAL RESPONSE ---------------- */
echo json_encode([
    "customers" => $customers,
    "data" => [
        "opening_credit"   => $credit,
        "opening_debit"    => $debit,
        "opening_balance"  => $closing,
        "credit"           => $credit,
        "debit"            => $debit,
        "closing"          => $closing
    ]
]);
