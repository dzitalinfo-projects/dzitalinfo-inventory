<?php
// Clean auth endpoint - No dependencies
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

// CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: *');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    ob_end_clean();
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    ob_end_clean();
    exit(json_encode(['status' => 'error', 'message' => 'Method not allowed']));
}

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || empty($data['login_name']) || empty($data['login_password'])) {
    http_response_code(400);
    ob_end_clean();
    exit(json_encode(['status' => 'error', 'message' => 'Invalid credentials']));
}

// Direct DB connection
require_once __DIR__ . "/db.php";


$stmt = $conn->prepare('SELECT id, login_name, login_type, login_status FROM logins WHERE login_name = ? AND login_password = ?');
$stmt->bind_param('ss', $data['login_name'], $data['login_password']);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    http_response_code(200);
    ob_end_clean();
    echo json_encode(['status' => 'success', 'user' => $result->fetch_assoc()]);
} else {
    http_response_code(401);
    ob_end_clean();
    exit(json_encode(['status' => 'error', 'message' => 'Invalid credentials']));
}

$stmt->close();
$conn->close();
?>
