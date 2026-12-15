<?php
require_once 'db.php';
$data = json_decode(file_get_contents('php://input'), true);

$state = $data['state'] ?? '';
$billing_type = $data['billing_type'] ?? '';
$billing_address = $data['billing_address'] ?? '';
$delivery_address = $data['delivery_address'] ?? '';

$stmt = $mysqli->prepare("INSERT INTO billing (state, billing_type, billing_address, delivery_address) VALUES (?, ?, ?, ?)");
$stmt->bind_param("ssss", $state, $billing_type, $billing_address, $delivery_address);
$stmt->execute();
$id = $mysqli->insert_id;
echo json_encode(['billing_id' => $id]);
