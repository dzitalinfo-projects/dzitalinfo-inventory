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
            $sql = "SELECT id, order_number, order_date, sales_man, customer, order_remarks, created_date, updated_date FROM orders ORDER BY id DESC";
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

            $order_number = $input['order_number'] ?? '';
            $order_date = $input['order_date'] ?? '';
            $sales_man = $input['sales_man'] ?? '';
            $customer = $input['customer'] ?? '';
            $order_remarks = $input['order_remarks'] ?? '';

            $sql = "INSERT INTO orders (order_number, order_date, sales_man, customer, order_remarks, created_date) VALUES (?, ?, ?, ?, ?, NOW())";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('sssss', $order_number, $order_date, $sales_man, $customer, $order_remarks);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Order created']);
            $stmt->close();
            break;

        case 'update':
            $id = intval($_GET['id'] ?? 0);
            $input = json_decode(file_get_contents('php://input'), true);

            $order_number = $input['order_number'] ?? '';
            $order_date = $input['order_date'] ?? '';
            $sales_man = $input['sales_man'] ?? '';
            $customer = $input['customer'] ?? '';
            $order_remarks = $input['order_remarks'] ?? '';

            $sql = "UPDATE orders SET order_number=?, order_date=?, sales_man=?, customer=?, order_remarks=?, updated_date=NOW() WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('sssssi', $order_number, $order_date, $sales_man, $customer, $order_remarks, $id);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Order updated']);
            $stmt->close();
            break;

        case 'delete':
            $input = json_decode(file_get_contents('php://input'), true);
            $id = intval($input['id'] ?? 0);

            $sql = "DELETE FROM orders WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('i', $id);

            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Order deleted']);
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
