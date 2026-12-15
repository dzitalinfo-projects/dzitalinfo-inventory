<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");
require_once __DIR__ . "/db.php";

/* ---------- SUPPLIERS (ONLY FROM store_details) ---------- */
$suppliers = [];

$res = $conn->query("
    SELECT DISTINCT customer_name
    FROM store_details
    WHERE master_data_id = 2
      AND customer_name IS NOT NULL
      AND customer_name <> ''
    ORDER BY customer_name
");

if (!$res) {
    http_response_code(500);
    echo json_encode(["error" => $conn->error]);
    exit;
}

while ($r = $res->fetch_assoc()) {
    $suppliers[] = [
        'id'   => $r['customer_name'],
        'name' => $r['customer_name']
    ];
}


/* ---------- FILTERS ---------- */
/* ---------- FILTERS ---------- */
$from_date = $_GET['from'] ?? date('Y-m-d');
$to_date = $_GET['to'] ?? date('Y-m-d');
$supplier = $_GET['supplier'] ?? null;
$prev_date = date('Y-m-d', strtotime($from_date . ' -1 day'));

$data = [];

/* ---------- GET ALL PRODUCTS (ONLY PURCHASED, UP TO TO_DATE) ---------- */
$products_sql = "
    SELECT DISTINCT product_name
    FROM store_details
    WHERE product_name IS NOT NULL
      AND master_data_id = 2
      AND DATE(created_date) <= ?
";

if ($supplier) {
    $products_sql .= " AND customer_name = ?";
}

$products_stmt = $conn->prepare($products_sql);

if ($supplier) {
    $products_stmt->bind_param("ss", $to_date, $supplier);
} else {
    $products_stmt->bind_param("s", $to_date);
}

$products_stmt->execute();
$products = $products_stmt->get_result();



while ($p = $products->fetch_assoc()) {

    $product = $p['product_name'];

    /* ---------- OPENING (PREVIOUS DATE) ---------- */
     /* ---------- OPENING (PREVIOUS DAY CLOSING) ---------- */
    $open = $conn->prepare("
        SELECT
            SUM(
                CASE 
                    WHEN master_data_id = 2 THEN total_pieces
                    WHEN master_data_id = 3 THEN -total_pieces
                    ELSE 0
                END
            ) AS stock,
            SUM(
                CASE 
                    WHEN master_data_id = 2 THEN subtotal
                    WHEN master_data_id = 3 THEN -subtotal
                    ELSE 0
                END
            ) AS value
        FROM store_details
        WHERE product_name = ?
          AND DATE(created_date) < ?
    ");
    $open->bind_param("ss", $product, $from_date);
    $open->execute();
    $open_res = $open->get_result()->fetch_assoc();

    $opening_stock = (int)($open_res['stock'] ?? 0);
    $opening_value = (float)($open_res['value'] ?? 0);
    /* ---------- RECEIVED ---------- */
    /* ---------- RECEIVED (from_date TO to_date) ---------- */
    $recv = $conn->prepare("
        SELECT
            SUM(total_pieces) AS stock,
            SUM(subtotal) AS value
        FROM store_details
        WHERE product_name = ?
          AND master_data_id = 2
          AND DATE(created_date) BETWEEN ? AND ?
    ");
    $recv->bind_param("sss", $product, $from_date, $to_date);
    $recv->execute();
    $recv_res = $recv->get_result()->fetch_assoc();

    $received_stock = (int)($recv_res['stock'] ?? 0);
    $received_value = (float)($recv_res['value'] ?? 0);

    /* ---------- ISSUED ---------- */
/* ---------- ISSUED (from_date TO to_date) ---------- */
    $iss = $conn->prepare("
        SELECT
            SUM(total_pieces) AS stock,
            SUM(subtotal) AS value
        FROM store_details
        WHERE product_name = ?
          AND master_data_id = 3
          AND DATE(created_date) BETWEEN ? AND ?
    ");
    $iss->bind_param("sss", $product, $from_date, $to_date);
    $iss->execute();
    $iss_res = $iss->get_result()->fetch_assoc();

    $issued_stock = (int)($iss_res['stock'] ?? 0);
    $issued_value = (float)($iss_res['value'] ?? 0);

    /* ---------- CLOSING ---------- */
    $closing_stock = $opening_stock + $received_stock - $issued_stock;
    $closing_value = $opening_value + $received_value - $issued_value;

    $data[] = [
        'product' => $product,
        'open_stock' => $opening_stock,
        'open_value' => $opening_value,
        'received_stock' => $received_stock,
        'received_value' => $received_value,
        'issued_stock' => $issued_stock,
        'issued_value' => $issued_value,
        'close_stock' => $closing_stock,
        'close_value' => $closing_value
    ];
}

echo json_encode([
    'suppliers' => $suppliers,
    'data' => $data
]);
