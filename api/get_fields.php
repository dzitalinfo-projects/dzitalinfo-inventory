<?php
require_once __DIR__ . "/db.php";
$result = $conn->query('DESCRIBE store_details');
$fields = array();
while ($row = $result->fetch_assoc()) {
    $fields[] = $row['Field'];
}
echo json_encode($fields);
?>