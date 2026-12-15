<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Database connection
require_once __DIR__ . "/db.php";


$query = "SELECT id, tax_name FROM tax ORDER BY tax_name ASC";
$result = $conn->query($query);
$taxes = [];

if ($result) {
    while ($row = $result->fetch_assoc()) {
        $taxes[] = $row;
    }
}

echo json_encode(['status' => 'success', 'data' => $taxes]);

$conn->close();
?>
