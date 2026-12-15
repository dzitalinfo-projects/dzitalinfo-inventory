<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

// $sql = "SELECT 
//   product_id AS id, 
//   product_name AS name, 
//   MAX(hsn_code) AS hsn_code, 
//   MAX(tax) AS tax, 
//   MAX(mrp) AS mrp,
//   batch_number AS batch,
//   exp_date AS expiry,
//   supplier_name,
//   unit_price,
//   MAX(purchase_price) AS purchase_price
// FROM store_details
// GROUP BY product_id, product_name, batch_number, exp_date, unit_price";


$sql = "SELECT 
  product_id AS id, 
  product_name AS name, 
  hsn_code, 
  tax, 
  mrp,
  batch_number AS batch,
  total_pieces,
  exp_date AS expiry,
  supplier_name,
  customer_id,
  customer_name,
  (sale_price / (1 + (tax/100))) AS unit_price,
  sale_price,
  purchase_price
FROM store_details where master_data = 'purchases' OR master_data = 'credit_note'";

$res = $conn->query($sql);
$data = [];
if ($res) {
    while ($row = $res->fetch_assoc()) {
        $data[] = $row;
    }
}
echo json_encode($data);
?>



















