<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

// Database connection
require_once __DIR__ . "/db.php";


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'get':
            $sql = "SELECT id, name, shorten_name as shortten_name, manufacturer, `group`, hsn_code, shorten_remainder, tax, status, created_date, updated_date FROM products ORDER BY id DESC";
            $result = $conn->query($sql);
            $data = [];
            if ($result) {
                while ($row = $result->fetch_assoc()) {
                    $data[] = $row;
                }
            }
            echo json_encode(['status' => 'success', 'data' => $data]);
            break;

        case 'create':
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input) {
                throw new Exception("Invalid JSON");
            }
            
            $name = $input['name'] ?? '';
            $shortten_name = $input['shortten_name'] ?? '';
            $manufacturer = $input['manufacturer'] ?? '';
            $group = $input['group'] ?? '';
            $hsn_code = $input['hsn_code'] ?? '';
            $shorten_remainder = isset($input['shorten_remainder']) ? floatval($input['shorten_remainder']) : 0;
            $tax = isset($input['tax']) ? floatval($input['tax']) : 0;
            $status = isset($input['status']) ? intval($input['status']) : 1;
            
            $sql = "INSERT INTO products (name, shorten_name, manufacturer, `group`, hsn_code, shorten_remainder, tax, status, created_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('sssssddi', $name, $shortten_name, $manufacturer, $group, $hsn_code, $shorten_remainder, $tax, $status);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }
            
            echo json_encode(['status' => 'success', 'message' => 'Product created']);
            $stmt->close();
            break;

        case 'update':
            $id = intval($_GET['id'] ?? 0);
            $input = json_decode(file_get_contents('php://input'), true);
            
            $name = $input['name'] ?? '';
            $shortten_name = $input['shortten_name'] ?? '';
            $manufacturer = $input['manufacturer'] ?? '';
            $group = $input['group'] ?? '';
            $hsn_code = $input['hsn_code'] ?? '';
            $shorten_remainder = isset($input['shorten_remainder']) ? floatval($input['shorten_remainder']) : 0;
            $tax = isset($input['tax']) ? floatval($input['tax']) : 0;
            $status = isset($input['status']) ? intval($input['status']) : 1;
            
            $sql = "UPDATE products SET name=?, shorten_name=?, manufacturer=?, `group`=?, hsn_code=?, shorten_remainder=?, tax=?, status=?, updated_date=NOW() WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('sssssddii', $name, $shortten_name, $manufacturer, $group, $hsn_code, $shorten_remainder, $tax, $status, $id);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }
            
            echo json_encode(['status' => 'success', 'message' => 'Product updated']);
            $stmt->close();
            break;

        case 'delete':
            $input = json_decode(file_get_contents('php://input'), true);
            $id = intval($input['id'] ?? 0);
            
            $sql = "DELETE FROM products WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('i', $id);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }
            
            echo json_encode(['status' => 'success', 'message' => 'Product deleted']);
            $stmt->close();
            break;

        default:
            echo json_encode(['status' => 'error', 'message' => 'Invalid action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>