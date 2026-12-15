<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Database connection
include 'db.php';

try {
    if (isset($_GET['transaction_number'])) {
        $transaction_number = mysqli_real_escape_string($conn, $_GET['transaction_number']);
        $query = "SELECT id, name, status FROM payment_modes WHERE transaction_number = '$transaction_number' LIMIT 1";
        $result = mysqli_query($conn, $query);

        if ($result && $row = mysqli_fetch_assoc($result)) {
            echo json_encode([
                "status" => "success",
                "data" => $row
            ]);
        } else {
            echo json_encode([
                "status" => "error",
                "message" => "Payment mode not found"
            ]);
        }
        exit;
    }

    // Default: return all active payment modes
    $query = "SELECT id, name, status FROM payment_modes WHERE status = 1 ORDER BY name ASC";
    $result = mysqli_query($conn, $query);
    
    if (!$result) {
        throw new Exception("Database query failed");
    }
    
    $data = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $data[] = $row;
    }
    
    echo json_encode($data);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => $e->getMessage()
    ]);
}
?>