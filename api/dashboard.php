<?php
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

$sql = "
    SELECT
        customer_name AS supplier,
        SUM(invoice_taxable) AS valueEx,
        SUM(invoice_taxable + invoice_tax_amt) AS valueInc
    FROM transactions_list
    WHERE master_data_id IN (2,5)
    GROUP BY customer_name
    ORDER BY supplier
";

$result = $conn->query($sql);

$data = [];
$totalEx = 0;
$totalInc = 0;

while ($row = $result->fetch_assoc()) {
    $valueEx  = (float)$row['valueEx'];
    $valueInc = (float)$row['valueInc'];

    $data[] = [
        'supplier' => $row['supplier'],
        'valueEx'  => $valueEx,
        'valueInc' => $valueInc
    ];

    $totalEx  += $valueEx;
    $totalInc += $valueInc;
}

$data[] = [
    'supplier' => 'TOTAL',
    'valueEx'  => $totalEx,
    'valueInc' => $totalInc,
    'isTotal'  => true
];

// Get total supplier count
$countSql = "SELECT COUNT(DISTINCT customer_name) AS totalSuppliers FROM transactions_list WHERE master_data_id IN (2,5)";
$countResult = $conn->query($countSql);
$countRow = $countResult->fetch_assoc();
$totalSuppliers = (int)$countRow['totalSuppliers'];

// Get total products count from store_details table
// Get total products count from products table
$productSql = "SELECT COUNT(*) AS totalProducts FROM products ";
$productResult = $conn->query($productSql);
$productRow = $productResult->fetch_assoc();
$totalProducts = (int)$productRow['totalProducts'];

// Get total quantity from store_details table
$quantitySql = "SELECT SUM(total_pieces) AS totalQuantity FROM store_details WHERE master_data_id IN (2,5)";
$quantityResult = $conn->query($quantitySql);
$quantityRow = $quantityResult->fetch_assoc();
$totalQuantity = (int)($quantityRow['totalQuantity'] ?? 0);

// Get total purchase value from transactions_list table
$purchaseValueSql = "SELECT SUM(paid_amount) AS totalPurchaseValue FROM transactions_list WHERE master_data_id IN (2,5)";
$purchaseValueResult = $conn->query($purchaseValueSql);
$purchaseValueRow = $purchaseValueResult->fetch_assoc();
$totalPurchaseValue = (float)($purchaseValueRow['totalPurchaseValue'] ?? 0);

echo json_encode([
    'stats' => [
        'totalSuppliers' => $totalSuppliers,
        'totalProducts' => $totalProducts,
        'totalPurchaseValue' => $totalPurchaseValue,
        'totalQuantity' => $totalQuantity
    ],
    'stockPosition' => $data
]);
?>