<?php
ob_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Database connection
require_once __DIR__ . "/db.php";

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

try {
    switch ($method) {
        case 'GET':
            if ($action === 'list') {
                getAccounts($conn);
            } elseif ($action === 'single' && isset($_GET['id'])) {
                getSingleAccount($conn, $_GET['id']);
            } else {
                getAccounts($conn);
            }
            break;
        case 'POST':
            addAccount($conn);
            break;
        case 'PUT':
            updateAccount($conn);
            break;
        case 'DELETE':
            deleteAccount($conn);
            break;
        default:
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Exception: ' . $e->getMessage()]);
}

function getAccounts($conn) {
    $query = "SELECT * FROM accounts ORDER BY account_name ASC";
    $result = $conn->query($query);
    
    if (!$result) {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Query failed: ' . $conn->error]);
        return;
    }
    
    $accounts = [];
    while ($row = $result->fetch_assoc()) {
        $accounts[] = $row;
    }
    
    echo json_encode(['status' => 'success', 'data' => $accounts]);
}

function getSingleAccount($conn, $id) {
    $id = intval($id);
    $query = "SELECT * FROM accounts WHERE id = " . $id;
    $result = $conn->query($query);
    
    if (!$result) {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Query failed: ' . $conn->error]);
        return;
    }
    
    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Account not found']);
        return;
    }
    
    $account = $result->fetch_assoc();
    echo json_encode(['status' => 'success', 'data' => $account]);
}

function addAccount($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON']);
        return;
    }
    
    $account_name = $conn->real_escape_string($data['account_name'] ?? '');
    $other_reg_number = $conn->real_escape_string($data['other_reg_number'] ?? '');
    $mobile_number = $conn->real_escape_string($data['mobile_number'] ?? '');
    $gstin = $conn->real_escape_string($data['gstin'] ?? '');
    $state = $conn->real_escape_string($data['state'] ?? '');
    $address = $conn->real_escape_string($data['address'] ?? '');
    $city = $conn->real_escape_string($data['city'] ?? '');
    $debit_amount = $conn->real_escape_string($data['debit_amount'] ?? '');
    $credit_amount = $conn->real_escape_string($data['credit_amount'] ?? '');
    $bank_name = $conn->real_escape_string($data['bank_name'] ?? '');
    $acc_number = $conn->real_escape_string($data['acc_number'] ?? '');
    $ifsc_code = $conn->real_escape_string($data['ifsc_code'] ?? '');
    $status = (isset($data['status']) && ($data['status'] === 'Active' || $data['status'] === '1')) ? 1 : 0;
    $routes = $conn->real_escape_string($data['routes'] ?? '');
    $drug_license = $conn->real_escape_string($data['drug_license'] ?? '');
    $eligible_discount_percentage = floatval($data['eligible_discount_percentage'] ?? 0.00);
    
    $query = "INSERT INTO accounts (
        account_name, other_reg_number, mobile_number, gstin, state, adress, city, 
        debit_amount, credit_amount, bank_name, acc_number, ifsc_code, status, routes, drug_license, eligible_discount_percentage
    ) VALUES (
        '$account_name', '$other_reg_number', '$mobile_number', '$gstin', '$state', 
        '$address', '$city', '$debit_amount', '$credit_amount', '$bank_name', '$acc_number', 
        '$ifsc_code', '$status', '$routes', '$drug_license', '$eligible_discount_percentage'
    )";
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Account added successfully', 'id' => $conn->insert_id]);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Insert failed: ' . $conn->error]);
    }
}

function updateAccount($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || !isset($data['id'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid data or missing ID']);
        return;
    }
    
    $id = intval($data['id']);
    $updates = [];
    
    $fields = ['account_name', 'other_reg_number', 'mobile_number', 'gstin', 'state', 'adress', 
               'city', 'debit_amount', 'credit_amount', 'bank_name', 'acc_number', 'ifsc_code', 
               'status', 'routes', 'drug_license', 'eligible_discount_percentage'];
    
    foreach ($fields as $field) {
        if (isset($data[$field])) {
            if ($field === 'status') {
                $value = ($data[$field] === 'Active' || $data[$field] === '1') ? 1 : 0;
            } elseif ($field === 'eligible_discount_percentage') {
                $value = floatval($data[$field]);
            } else {
                $value = $conn->real_escape_string($data[$field]);
            }
            $updates[] = "$field = '$value'";
        }
    }
    
    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'No fields to update']);
        return;
    }
    
    $query = "UPDATE accounts SET " . implode(', ', $updates) . " WHERE id = " . $id;
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Account updated successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Update failed: ' . $conn->error]);
    }
}

function deleteAccount($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || !isset($data['id'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'ID is required']);
        return;
    }
    
    $id = intval($data['id']);
    $query = "DELETE FROM accounts WHERE id = " . $id;
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Account deleted successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Delete failed: ' . $conn->error]);
    }
}

$conn->close();
ob_end_flush();
?>