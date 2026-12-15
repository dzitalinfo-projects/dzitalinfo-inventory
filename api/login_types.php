<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Database connection
require_once __DIR__ . "/db.php";


$query = "SELECT id, name FROM login_types WHERE status = 1 ORDER BY name ASC";
$result = $conn->query($query);
$types = [];

if ($result) {
    while ($row = $result->fetch_assoc()) {
        $types[] = $row;
    }
}

echo json_encode(['status' => 'success', 'data' => $types]);

$conn->close();
?>
