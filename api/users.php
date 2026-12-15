<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

ob_start();

require_once __DIR__ . "/db.php";


// Get request method
$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

try {
    if ($method == 'GET') {
        if ($action == 'get') {
            $query = "SELECT l.id, l.login_name, l.login_password, l.login_type, l.login_status, lt.name as login_type_name 
                      FROM logins l 
                      LEFT JOIN login_types lt ON l.login_type = lt.id 
                      ORDER BY l.login_name ASC";
            $result = $conn->query($query);
            $users = [];
            
            if ($result) {
                while ($row = $result->fetch_assoc()) {
                    $users[] = $row;
                }
            }
            
            echo json_encode(['status' => 'success', 'data' => $users]);
        }
    } 
    else if ($method == 'POST') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if ($action == 'add') {
            $login_name = $conn->real_escape_string($data['login_name'] ?? '');
            $login_password = $conn->real_escape_string($data['login_password'] ?? '');
            $login_type = $conn->real_escape_string($data['login_type'] ?? '');
            $login_status = intval($data['login_status'] ?? 0);
            
            if (empty($login_name) || empty($login_password)) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Name and password are required']);
                exit();
            }
            
            $query = "INSERT INTO logins (login_name, login_password, login_type, login_status) 
                      VALUES ('$login_name', '$login_password', '$login_type', $login_status)";
            
            if ($conn->query($query)) {
                echo json_encode(['status' => 'success', 'message' => 'User added successfully', 'id' => $conn->insert_id]);
            } else {
                http_response_code(500);
                echo json_encode(['status' => 'error', 'message' => 'Error adding user: ' . $conn->error]);
            }
        }
        else if ($action == 'update') {
            $id = intval($data['id'] ?? 0);
            $login_name = $conn->real_escape_string($data['login_name'] ?? '');
            $login_password = $conn->real_escape_string($data['login_password'] ?? '');
            $login_type = $conn->real_escape_string($data['login_type'] ?? '');
            $login_status = intval($data['login_status'] ?? 0);
            
            if ($id <= 0) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Invalid user ID']);
                exit();
            }
            
            $query = "UPDATE logins SET login_name='$login_name', login_password='$login_password', 
                      login_type='$login_type', login_status=$login_status WHERE id=$id";
            
            if ($conn->query($query)) {
                echo json_encode(['status' => 'success', 'message' => 'User updated successfully']);
            } else {
                http_response_code(500);
                echo json_encode(['status' => 'error', 'message' => 'Error updating user: ' . $conn->error]);
            }
        }
    }
    else if ($method == 'DELETE') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        $id = intval($data['id'] ?? 0);
        
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Invalid user ID']);
            exit();
        }
        
        $query = "DELETE FROM logins WHERE id=$id";
        
        if ($conn->query($query)) {
            echo json_encode(['status' => 'success', 'message' => 'User deleted successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Error deleting user: ' . $conn->error]);
        }
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Server error: ' . $e->getMessage()]);
}

$conn->close();
ob_end_flush();
?>
