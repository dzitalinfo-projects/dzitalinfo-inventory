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
                getCompanies($conn);
            } elseif ($action === 'single' && isset($_GET['id'])) {
                getSingleCompany($conn, $_GET['id']);
            } else {
                getCompanies($conn);
            }
            break;
        case 'POST':
            addCompany($conn);
            break;
        case 'PUT':
            updateCompany($conn);
            break;
        case 'DELETE':
            deleteCompany($conn);
            break;
        default:
            http_response_code(405);
            echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Exception: ' . $e->getMessage()]);
}

function getCompanies($conn) {
    $query = "SELECT * FROM company ORDER BY company_name ASC";
    $result = $conn->query($query);
    
    if (!$result) {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
        return;
    }
    
    $companies = [];
    while ($row = $result->fetch_assoc()) {
        $companies[] = $row;
    }
    
    echo json_encode(['status' => 'success', 'data' => $companies]);
}

function getSingleCompany($conn, $id) {
    $id = intval($id);
    $query = "SELECT * FROM company WHERE id = " . $id;
    $result = $conn->query($query);
    
    if (!$result) {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Query failed: ' . $conn->error]);
        return;
    }
    
    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['status' => 'error', 'message' => 'Company not found']);
        return;
    }
    
    $company = $result->fetch_assoc();
    echo json_encode(['status' => 'success', 'data' => $company]);
}

function addCompany($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON']);
        return;
    }
    
    // Map form fields to database columns
    $company_name = $conn->real_escape_string($data['company_name'] ?? '');
    $proprietor_name = $conn->real_escape_string($data['proprietor_name'] ?? '');
    $proprietor_mobile = $conn->real_escape_string($data['proprietor_mobile'] ?? '');
    $gstin_number = $conn->real_escape_string($data['gstin_number'] ?? '');
    $gstin_type = $conn->real_escape_string($data['gstin_type'] ?? '');
    $aadhar_number = $conn->real_escape_string($data['aadhar_number'] ?? '');
    $address = $conn->real_escape_string($data['adress'] ?? '');
    $city = $conn->real_escape_string($data['city'] ?? '');
    $state = $conn->real_escape_string($data['state'] ?? '');
    $country = $conn->real_escape_string($data['country'] ?? '');
    $bank = $conn->real_escape_string($data['bank'] ?? '');
    $account_number = $conn->real_escape_string($data['account_number'] ?? '');
    $ifsc_code = $conn->real_escape_string($data['ifsc_code'] ?? '');
    $upi_number = $conn->real_escape_string($data['upi_number'] ?? '');
    $date_of_purchase = $conn->real_escape_string($data['date_of_purchase'] ?? '');
    $date_of_renewal = $conn->real_escape_string($data['date_of_renewal'] ?? '');
    $date_of_expire = $conn->real_escape_string($data['date_of_expire'] ?? '');
    $drug_license = $conn->real_escape_string($data['drug_license'] ?? '');
    $food_license = $conn->real_escape_string($data['food_license'] ?? '');
    $company_code = $conn->real_escape_string($data['company_code'] ?? '');
    $academic_start = $conn->real_escape_string($data['academic_start'] ?? '');
    $academic_end = $conn->real_escape_string($data['academic_end'] ?? '');
    $status = $conn->real_escape_string($data['status'] ?? '');
    $terms_and_conditions = $conn->real_escape_string($data['terms_and_conditions'] ?? '');
    
    $query = "INSERT INTO company (
        company_name, proprietor_name, proprietor_mobile, gstin_number, gstin_type, 
        aadhar_number, adress, city, state, country, bank, account_number, ifsc_code, 
        upi_number, date_of_purchase, date_of_renewal, date_of_expire, drug_license, 
        food_license, company_code, academic_start, academic_end, status, terms_and_conditions
    ) VALUES (
        '$company_name', '$proprietor_name', '$proprietor_mobile', '$gstin_number', '$gstin_type',
        '$aadhar_number', '$address', '$city', '$state', '$country', '$bank', '$account_number',
        '$ifsc_code', '$upi_number', '$date_of_purchase', '$date_of_renewal', '$date_of_expire',
        '$drug_license', '$food_license', '$company_code', '$academic_start', '$academic_end',
        '$status', '$terms_and_conditions'
    )";
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Company added successfully', 'id' => $conn->insert_id]);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Insert failed: ' . $conn->error]);
    }
}

function updateCompany($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || !isset($data['id'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid data or missing ID']);
        return;
    }
    
    $id = intval($data['id']);
    $updates = [];
    
    // Build update query
    $fields = ['company_name', 'proprietor_name', 'proprietor_mobile', 'gstin_number', 'gstin_type',
               'aadhar_number', 'adress', 'city', 'state', 'country', 'bank', 'account_number',
               'ifsc_code', 'upi_number', 'date_of_purchase', 'date_of_renewal', 'date_of_expire',
               'drug_license', 'food_license', 'company_code', 'academic_start', 'academic_end',
               'status', 'terms_and_conditions'];
    
    foreach ($fields as $field) {
        if (isset($data[$field])) {
            $value = $conn->real_escape_string($data[$field]);
            $updates[] = "$field = '$value'";
        }
    }
    
    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'No fields to update']);
        return;
    }
    
    $query = "UPDATE company SET " . implode(', ', $updates) . " WHERE id = " . $id;
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Company updated successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Update failed: ' . $conn->error]);
    }
}

function deleteCompany($conn) {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!$data || !isset($data['id'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'ID is required']);
        return;
    }
    
    $id = intval($data['id']);
    $query = "DELETE FROM company WHERE id = " . $id;
    
    if ($conn->query($query) === TRUE) {
        echo json_encode(['status' => 'success', 'message' => 'Company deleted successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Delete failed: ' . $conn->error]);
    }
}

$conn->close();
ob_end_flush();
?>
