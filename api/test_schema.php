<?php
require_once __DIR__ . "/db.php";

$result = $conn->query("DESCRIBE logins");
$columns = [];
while ($row = $result->fetch_assoc()) {
    $columns[] = $row['Field'];
}
echo json_encode($columns);
?>
