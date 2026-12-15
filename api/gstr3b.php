<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

require_once __DIR__ . "/db.php";

/* -------- FILTERS -------- */
$from    = $_GET['from'] ?? null;
$to      = $_GET['to'] ?? null;
$taxType = $_GET['tax_type'] ?? 'ALL';

if (!$from || !$to) {
    echo json_encode(["data" => []]);
    exit;
}

/* -------- GSTIN CONDITION -------- */
$gstCondition = "";
if ($taxType === "ONLY_GSTIN") {
    $gstCondition = "AND sd.gstin_number IS NOT NULL AND sd.gstin_number <> ''";
} elseif ($taxType === "WITHOUT_GSTIN") {
    $gstCondition = "AND (sd.gstin_number IS NULL OR sd.gstin_number = '')";
}

/* -------- MAIN QUERY -------- */
$sql = "
    SELECT
        sd.tax AS tax_percent,
        SUM(sd.taxable_value) AS taxable,
        SUM(sd.tax_value) AS tax_amount,
        SUM(sd.cgst_value) AS cgst,
        SUM(sd.sgst_value) AS sgst,
        SUM(sd.subtotal) AS total_amount
    FROM store_details sd
    WHERE DATE(sd.created_date) BETWEEN ? AND ?
      AND sd.master_data_id = 3
      $gstCondition
    GROUP BY sd.tax
    ORDER BY sd.tax
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $from, $to);
$stmt->execute();
$result = $stmt->get_result();

/* -------- RESPONSE -------- */
$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = [
        "tax_percent"  => (float)$row['tax_percent'],
        "taxable"      => (float)$row['taxable'],
        "tax_amount"   => (float)$row['tax_amount'],
        "cgst"         => (float)$row['cgst'],
        "sgst"         => (float)$row['sgst'],
        "total_amount" => (float)$row['total_amount']
    ];
}

echo json_encode(["data" => $data]);

$stmt->close();
$conn->close();
