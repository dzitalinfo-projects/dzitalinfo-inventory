<?php
require_once 'db.php';
$data = json_decode(file_get_contents('php://input'), true);

// Basic validation
$account_name = $data['account_name'] ?? '';
$mobile = $data['mobile'] ?? '';
$gstin = $data['gstin'] ?? '';
$address = $data['address'] ?? '';

// Insert (or you can attempt update if id provided)
$stmt = $mysqli->prepare("INSERT INTO accounts (account_name, account_contact, account_gstin, address) VALUES (?, ?, ?, ?)");
$stmt->bind_param("ssss", $account_name, $mobile, $gstin, $address);
$stmt->execute();
$id = $mysqli->insert_id;
echo json_encode(['account_id' => $id]);
