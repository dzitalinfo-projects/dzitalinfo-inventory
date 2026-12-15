<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

ob_start();

// Database connection
require_once __DIR__ . "/db.php";


// Get request method
$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

try {
    if ($method == 'GET') {
        if ($action == 'get') {
            $query = "SELECT id, name, status FROM routes ORDER BY name ASC";
            $result = $conn->query($query);
            $routes = [];
            
            if ($result) {
                while ($row = $result->fetch_assoc()) {
                    $routes[] = $row;
                }
            }
            
            echo json_encode(['status' => 'success', 'data' => $routes]);
        }
    } 
    else if ($method == 'POST') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if ($action == 'add') {
            $name = $conn->real_escape_string($data['name'] ?? '');
            $status = intval($data['status'] ?? 0);
            
            if (empty($name)) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Route name is required']);
                exit();
            }
            
            $query = "INSERT INTO routes (name, status) VALUES ('$name', $status)";
            
            if ($conn->query($query)) {
                echo json_encode(['status' => 'success', 'message' => 'Route added successfully', 'id' => $conn->insert_id]);
            } else {
                http_response_code(500);
                echo json_encode(['status' => 'error', 'message' => 'Error adding route: ' . $conn->error]);
            }
        }
        else if ($action == 'update') {
            $id = intval($data['id'] ?? 0);
            $name = $conn->real_escape_string($data['name'] ?? '');
            $status = intval($data['status'] ?? 0);
            
            if ($id <= 0) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Invalid route ID']);
                exit();
            }
            
            $query = "UPDATE routes SET name='$name', status=$status WHERE id=$id";
            
            if ($conn->query($query)) {
                echo json_encode(['status' => 'success', 'message' => 'Route updated successfully']);
            } else {
                http_response_code(500);
                echo json_encode(['status' => 'error', 'message' => 'Error updating route: ' . $conn->error]);
            }
        }
    }
    else if ($method == 'DELETE') {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        $id = intval($data['id'] ?? 0);
        
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Invalid route ID']);
            exit();
        }
        
        $query = "DELETE FROM routes WHERE id=$id";
        
        if ($conn->query($query)) {
            echo json_encode(['status' => 'success', 'message' => 'Route deleted successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Error deleting route: ' . $conn->error]);
        }
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Server error: ' . $e->getMessage()]);
}

$conn->close();
ob_end_flush();
?>
