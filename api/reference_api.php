<?php
// reference_api.php
header('Content-Type: application/json');
require_once __DIR__ . "/db.php";

$table = $_GET['table'] ?? $_POST['table'] ?? '';
$allowed = ['doctor', 'species', 'breed', 'issue_category', 'test_category', 'tests'];
if (!in_array($table, $allowed)) die(json_encode(['error'=>'Invalid table']));

// CREATE
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['name'])) {
    $name = $conn->real_escape_string($_POST['name']);
    $status = intval($_POST['status'] ?? 1);
    if ($table === 'tests') {
        $cat = intval($_POST['test_category_id']);
        $conn->query("INSERT INTO tests (name, status, test_category_id) VALUES ('$name', $status, $cat)");
    } else {
        $conn->query("INSERT INTO $table (name, status) VALUES ('$name', $status)");
    }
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
    $status = intval($_PUT['status']);
    if ($table === 'tests') {
        $cat = intval($_PUT['test_category_id']);
        $conn->query("UPDATE tests SET name='$name', status=$status, test_category_id=$cat WHERE id=$id");
    } else {
        $conn->query("UPDATE $table SET name='$name', status=$status WHERE id=$id");
    }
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
