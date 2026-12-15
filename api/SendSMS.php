<?php

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");



if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}


require_once __DIR__ . "/db.php";

// Get parameters from React
$customer_mobile = $_GET['customer_mobile'] ?? '';
$customer_name = $_GET['customer_name'] ?? '';
$bill_no = $_GET['bill_no'] ?? '';
$amount = $_GET['amount'] ?? '0';
$msg_from = $_GET['msg_from'] ?? 'vizag-animal-pharmacy';
$to_sms = $_GET['to_sms'] ?? 'just_bill_details';

// Validate
if (empty($customer_mobile) || empty($bill_no)) {
    echo json_encode(['success' => false, 'message' => 'Missing required parameters']);
    exit();
}

// ✅ Call the SMS API from backend
$smsApiUrl = "https://dzitalinfo.com/whatsapp-sms-api/send-sms?".http_build_query(['customer_mobile' => $customer_mobile,'customer_name' => $customer_name,'bill_no' => $bill_no,'amount' => $amount,'msg_from' => $msg_from,'to_sms' => $to_sms]);

// Use cURL to call the API
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $smsApiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

// Check for errors
if ($error) {
    echo json_encode(['success' => false, 'message' => 'cURL Error: ' . $error]);
    exit();
}

if ($httpCode === 200) {
    echo json_encode(['success' => true, 'message' => 'SMS sent successfully', 'response' => $response]);
} else {
    echo json_encode(['success' => false, 'message' => 'SMS API Error: ' . $httpCode, 'response' => $response]);
}
?>