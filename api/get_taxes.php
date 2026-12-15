
<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

try {
    // Database connection
   require_once __DIR__ . "/db.php";

    // If transaction_number is provided, fetch that tax record
    if (isset($_GET['transaction_number'])) {
        $transaction_number = $conn->real_escape_string($_GET['transaction_number']);
        $query = "SELECT id, tax FROM tax WHERE transaction_number = '$transaction_number' LIMIT 1";
        $result = $conn->query($query);

        if ($result && $row = $result->fetch_assoc()) {
            echo json_encode([
                'status' => 'success',
                'data' => $row
            ]);
        } else {
            echo json_encode([
                'status' => 'error',
                'message' => 'Tax record not found'
            ]);
        }
        $conn->close();
        exit;
    }

    // Fetch all taxes (default)
    $query = "SELECT id, tax FROM tax ORDER BY tax ASC";
    $result = $conn->query($query);

    if (!$result) {
        throw new Exception('Query failed: ' . $conn->error);
    }

    $taxes = [];
    while ($row = $result->fetch_assoc()) {
        $taxes[] = $row;
    }

    $conn->close();

    // Return success response
    echo json_encode([
        'status' => 'success',
        'data' => $taxes
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
?>