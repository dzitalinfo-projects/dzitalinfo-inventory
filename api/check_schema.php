<?php
require_once 'db.php';

header('Content-Type: text/plain');

echo "=== transactions_list columns ===\n";
$result = $conn->query('DESCRIBE transactions_list');
if ($result) {
    while ($row = $result->fetch_assoc()) {
        echo $row['Field'] . " (" . $row['Type'] . ")\n";
    }
}

echo "\n=== store_details columns ===\n";
$result = $conn->query('DESCRIBE store_details');
if ($result) {
    while ($row = $result->fetch_assoc()) {
        echo $row['Field'] . " (" . $row['Type'] . ")\n";
    }
}
?>
