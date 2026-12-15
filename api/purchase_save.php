<?php
require_once 'db.php';
$data = json_decode(file_get_contents('php://input'), true);

$supplier_id = $data['supplier_id'] ?? null;
$invoice_no = $data['invoice_no'] ?? '';
$bill_date = $data['bill_date'] ?? '';
$account_id = $data['account_id'] ?? null;
$billing_id = $data['billing_id'] ?? null;
$discount = $data['discount'] ?? 0;
$extra = $data['extra'] ?? 0;
$subtotal = $data['subtotal'] ?? 0;
$tax = $data['tax'] ?? 0;
$total = $data['total'] ?? 0;

$stmt = $mysqli->prepare("INSERT INTO purchases (supplier_id, invoice_no, bill_date, account_id, billing_id, discount, extra, subtotal, tax, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
$stmt->bind_param("issiiddddd", $supplier_id, $invoice_no, $bill_date, $account_id, $billing_id, $discount, $extra, $subtotal, $tax, $total);
$stmt->execute();
$id = $mysqli->insert_id;
echo json_encode(['purchase_id' => $id]);
