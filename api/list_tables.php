<?php
require_once __DIR__ . "/db.php";
$result = $conn->query('SHOW TABLES');
while ($row = $result->fetch_row()) {
    echo $row[0] . PHP_EOL;
}
?>
