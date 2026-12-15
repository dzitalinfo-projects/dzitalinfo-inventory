<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/db.php';

try {
    $query = "SELECT id, name FROM payment_mode_types WHERE status = 1 ORDER BY name";
    $result = $conn->query($query);

    if (!$result) {
        throw new Exception('Database query failed: ' . $conn->error);
    }

    $billTypes = [];
    while ($row = $result->fetch_assoc()) {
        $billTypes[] = $row;
    }

    echo json_encode(['status' => 'success', 'data' => $billTypes]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>