<?php
require_once __DIR__ . "/db.php";

$result = $conn->query("SELECT * FROM login_types");
echo json_encode($result->fetch_all(MYSQLI_ASSOC));
?>
