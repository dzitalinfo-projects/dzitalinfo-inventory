<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Test database connection
require_once __DIR__ . "/db.php";


// Test query
$query = "SELECT * FROM company LIMIT 1";
$result = $conn->query($query);

if ($result === false) {
    echo json_encode(['status' => 'error', 'message' => 'Query Error: ' . $conn->error]);
} else {
    echo json_encode(['status' => 'success', 'message' => 'API and DB working fine']);
}

$conn->close();
?>
