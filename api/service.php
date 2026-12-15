<?php
// 🔴 ADD THESE HEADERS (TOP ONLY)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

// 🔴 ADD THIS (IMPORTANT for PUT/DELETE)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

// service.php
include 'db.php';
$table = "services";

// CREATE
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['name'])) {
    $name = $conn->real_escape_string($_POST['name']);
    $order_no = intval($_POST['order_no']);
    $status = intval($_POST['status'] ?? 1);
    $conn->query("INSERT INTO $table (name,  status) VALUES ('$name', $status)");
    echo json_encode(['success'=>true, 'id'=>$conn->insert_id]);
    exit;
}

// READ (all)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = [];
    $q = "SELECT * FROM $table";
    $res = $conn->query($q);
    while ($row = $res->fetch_assoc()) $rows[] = $row;
    echo json_encode($rows);
    exit;
}

// UPDATE
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    parse_str(file_get_contents("php://input"), $_PUT);
    $id = intval($_PUT['id']);
    $name = $conn->real_escape_string($_PUT['name']);
    $order_no = intval($_PUT['order_no']);
    $status = intval($_PUT['status']);
    $conn->query("UPDATE $table SET name='$name',  status=$status WHERE id=$id");
    echo json_encode(['success'=>true]);
    exit;
}

// DELETE
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    parse_str(file_get_contents("php://input"), $_DELETE);
    $id = intval($_DELETE['id']);
    $conn->query("DELETE FROM $table WHERE id=$id");
    echo json_encode(['success'=>true]);
    exit;
}
?>
