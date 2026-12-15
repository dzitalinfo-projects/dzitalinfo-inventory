<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

// Database connection
require_once __DIR__ . "/db.php";


function getPaymentsReceiptsMaster($conn) {
    $sql = "
        SELECT id, masterdata_id 
        FROM masterdata 
        WHERE masterdata_id = 'payments and receipts'
        LIMIT 1
    ";
    $result = $conn->query($sql);

    if ($result && $row = $result->fetch_assoc()) {
        return [
            'id'   => (int)$row['id'],
            'name' => $row['masterdata_id']
        ];
    }
    return null;
}


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$action = $_GET['action'] ?? '';

try {
    switch ($action) {
      case 'get':
    $sql = "
        SELECT 
            id,
            invoice_no AS rec_no,
            customer_name AS account_name,
            payment_mode_type AS payment_type,
            payment_mode,
            paid_amount AS amount,
            remark
        FROM transactions_list
        WHERE master_data_id = (
            SELECT id FROM masterdata 
            WHERE masterdata_id = 'payments and receipts'
        )
        ORDER BY id DESC
    ";

    $result = $conn->query($sql);
    $data = [];

    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $data[] = $row;
        }
    }

    echo json_encode([
        'status' => 'success',
        'data' => $data
    ]);
    break;


case 'create':

    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        throw new Exception("Invalid JSON");
    }

    $rec_no       = $input['rec_no'] ?? '';
    $invoice_date = $input['invoice_date'] ?? '';
    $customer_id  = (int)($input['account_name'] ?? 0); // dropdown sends ID
    $payment_type = $input['payment_type'] ?? 'Debit';
    $payment_mode = $input['payment_mode'] ?? '';
    $amount       = (float)($input['amount'] ?? 0);
    $remark       = $input['remark'] ?? '';

    /* 🔹 GET customer_name from accounts table */
    $accStmt = $conn->prepare(
        "SELECT account_name FROM accounts WHERE id = ?"
    );
    $accStmt->bind_param("i", $customer_id);
    $accStmt->execute();
    $accRes = $accStmt->get_result();

    if ($accRes->num_rows === 0) {
        throw new Exception("Invalid account selected");
    }
    $customer_name = $accRes->fetch_assoc()['account_name'];

    /* 🔹 GET master_data_id + master_data name */
    $master = getPaymentsReceiptsMaster($conn);
    if (!$master) {
        throw new Exception("Masterdata not found");
    }

    $master_data_id = $master['id'];
    $master_data    = $master['name'];

    $sql = "
        INSERT INTO transactions_list
        (
            invoice_no,
            invoice_date,
            customer_id,
            customer_name,
            payment_mode_type,
            payment_mode,
            paid_amount,
            remark,
            master_data_id,
            master_data,
            created_date_time
        )
        VALUES (?,?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param(
    "ssisssdsis",
    $rec_no,
    $invoice_date,
    $customer_id,
    $customer_name,
    $payment_type,
    $payment_mode,
    $amount,
    $remark,
    $master_data_id,
    $master_data
);


    if (!$stmt->execute()) {
        throw new Exception($stmt->error);
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Payment/Receipt created'
    ]);
    break;





       case 'update':

    $id = (int)($_GET['id'] ?? 0);
    $input = json_decode(file_get_contents('php://input'), true);

    $rec_no       = $input['rec_no'] ?? '';
    $invoice_date = $input['invoice_date'] ?? '';
    $customer_id  = (int)($input['account_name'] ?? 0);
    $payment_type = $input['payment_type'] ?? 'Debit';
    $payment_mode = $input['payment_mode'] ?? '';
    $amount       = (float)($input['amount'] ?? 0);
    $remark       = $input['remark'] ?? '';

    /* customer name */
    $accStmt = $conn->prepare(
        "SELECT account_name FROM accounts WHERE id = ?"
    );
    $accStmt->bind_param("i", $customer_id);
    $accStmt->execute();
    $customer_name = $accStmt->get_result()->fetch_assoc()['account_name'];

    /* masterdata */
    $master = getPaymentsReceiptsMaster($conn);
    $master_data_id = $master['id'];
    $master_data    = $master['name'];

    $sql = "
        UPDATE transactions_list SET
            invoice_no = ?,
            invoice_date = ?,
            customer_id = ?,
            customer_name = ?,
            payment_mode_type = ?,
            payment_mode = ?,
            paid_amount = ?,
            remark = ?,
            master_data_id = ?,
            master_data = ?
        WHERE id = ?
    ";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param(
        "ssisssdsisi",
        $rec_no,
        $invoice_date,
        $customer_id,
        $customer_name,
        $payment_type,
        $payment_mode,
        $amount,
        $remark,
        $master_data_id,
        $master_data,
        $id
    );

    if (!$stmt->execute()) {
        throw new Exception($stmt->error);
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Payment/Receipt updated'
    ]);
    break;



       case 'delete':
    $input = json_decode(file_get_contents('php://input'), true);
    $id = intval($input['id'] ?? 0);

    $sql = "DELETE FROM transactions_list WHERE id=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $id);

    if (!$stmt->execute()) {
        throw new Exception($stmt->error);
    }

    echo json_encode(['status' => 'success', 'message' => 'Payment/Receipt deleted']);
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
