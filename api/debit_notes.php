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
            $sql = "SELECT id, invoice_date, invoice_no, supplier, gstin_number, bill_type, place_to_supply, adjustment_amount, invoice_value, taxable_value, tax_value, remark, created_date, updated_date FROM debit_notes ORDER BY id DESC";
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

            $invoice_date = $input['invoice_date'] ?? '';
            $invoice_no = $input['invoice_no'] ?? '';
            $supplier = $input['supplier'] ?? '';
            $gstin_number = $input['gstin_number'] ?? '';
            $bill_type = $input['bill_type'] ?? '';
            $place_to_supply = $input['place_to_supply'] ?? '';
            $adjustment_amount = isset($input['adjustment_amount']) ? floatval($input['adjustment_amount']) : 0;
            $invoice_value = isset($input['invoice_value']) ? floatval($input['invoice_value']) : 0;
            $remark = $input['remark'] ?? '';

            $sql = "INSERT INTO debit_notes (invoice_date, invoice_no, supplier, gstin_number, bill_type, place_to_supply, adjustment_amount, invoice_value, remark, created_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('ssssssdds', $invoice_date, $invoice_no, $supplier, $gstin_number, $bill_type, $place_to_supply, $adjustment_amount, $invoice_value, $remark);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Debit Note created']);
            $stmt->close();
            break;

        case 'update':
            $id = intval($_GET['id'] ?? 0);
            $input = json_decode(file_get_contents('php://input'), true);

            $invoice_date = $input['invoice_date'] ?? '';
            $invoice_no = $input['invoice_no'] ?? '';
            $supplier = $input['supplier'] ?? '';
            $gstin_number = $input['gstin_number'] ?? '';
            $bill_type = $input['bill_type'] ?? '';
            $place_to_supply = $input['place_to_supply'] ?? '';
            $adjustment_amount = isset($input['adjustment_amount']) ? floatval($input['adjustment_amount']) : 0;
            $invoice_value = isset($input['invoice_value']) ? floatval($input['invoice_value']) : 0;
            $remark = $input['remark'] ?? '';

            $sql = "UPDATE debit_notes SET invoice_date=?, invoice_no=?, supplier=?, gstin_number=?, bill_type=?, place_to_supply=?, adjustment_amount=?, invoice_value=?, remark=?, updated_date=NOW() WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('ssssssdds i', $invoice_date, $invoice_no, $supplier, $gstin_number, $bill_type, $place_to_supply, $adjustment_amount, $invoice_value, $remark, $id);
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Debit Note updated']);
            $stmt->close();
            break;

        case 'delete':
            $input = json_decode(file_get_contents('php://input'), true);
            $id = intval($input['id'] ?? 0);

            $sql = "DELETE FROM debit_notes WHERE id=?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('i', $id);

            if (!$stmt->execute()) {
                throw new Exception($stmt->error);
            }

            echo json_encode(['status' => 'success', 'message' => 'Debit Note deleted']);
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
