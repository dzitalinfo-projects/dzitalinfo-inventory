<?php
require_once __DIR__ . "/db.php";
$result = $conn->query('DESCRIBE transactions_list');
while ($row = $result->fetch_assoc()) {
    echo $row['Field'] . PHP_EOL;
}
?>
