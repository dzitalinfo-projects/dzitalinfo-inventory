<?php
/**
 * Login API - Authentication Endpoint
 * Path: /api/login.php
 * Uses: Centralized db.php for database connections
 */

// Include database class from same directory
require_once __DIR__ . '/db.php';

// Set headers FIRST before any output
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Only process POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['status' => 'error', 'message' => 'Method not allowed']));
}

try {
    // Get input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    // Validate input
    if (empty($data['login_name']) || empty($data['login_password'])) {
        http_response_code(400);
        die(json_encode(['status' => 'error', 'message' => 'Username and password required']));
    }

    $login_name = sanitize_input($data['login_name']);
    $login_password = sanitize_input($data['login_password']);

    // Get database instance
    $db = Database::getInstance();
    $conn = $db->getConnection();

    // Prepare statement using centralized connection
    $query = $conn->prepare('SELECT id, login_name, login_type, login_status FROM logins WHERE login_name = ? AND login_password = ?');
    
    if (!$query) {
        throw new Exception("Query prepare failed: " . $conn->error);
    }

    $query->bind_param('ss', $login_name, $login_password);
    
    if (!$query->execute()) {
        throw new Exception("Query execution failed: " . $query->error);
    }

    $result = $query->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        http_response_code(200);
        echo json_encode([
            'status' => 'success',
            'message' => 'Login successful',
            'user' => [
                'id' => (int)$user['id'],
                'login_name' => $user['login_name'],
                'login_type' => $user['login_type'],
                'login_status' => $user['login_status']
            ]
        ]);
    } else {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials']);
    }

    $query->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Server error: ' . $e->getMessage()
    ]);
    error_log("Login error: " . $e->getMessage());
}
?>
