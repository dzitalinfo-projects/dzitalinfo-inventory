<?php
require_once __DIR__ . "/db.php";
$result = $conn->query('DESCRIBE store_details');
while ($row = $result->fetch_assoc()) {
    echo $row['Field'] . '|' . $row['Type'] . PHP_EOL;
}
?>
