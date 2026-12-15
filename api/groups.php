<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

include "db.php";

$action = $_GET['action'] ?? '';

/*=========================================================
    GET ALL GROUPS
=========================================================*/
if ($action == "get") {

    $sql = "SELECT * FROM groups ORDER BY id DESC";
    $result = $conn->query($sql);

    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    echo json_encode(["status" => "success", "data" => $data]);
    exit();
}

/*=========================================================
    ADD GROUP
=========================================================*/
if ($action == "add") {

    $post = json_decode(file_get_contents("php://input"), true);

    $name   = $post['name'] ?? '';
    $status = $post['status'] ?? '';

    if (!$name || !$status) {
        echo json_encode(["status" => "error", "message" => "Required fields missing"]);
        exit();
    }

    $sql = "INSERT INTO groups (name, status) VALUES (?, ?)";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ss", $name, $status);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Group Added"]);
    } else {
        echo json_encode(["status" => "error", "message" => $stmt->error]);
    }
    exit();
}

/*=========================================================
    UPDATE GROUP
=========================================================*/
if ($action == "update") {

    $post = json_decode(file_get_contents("php://input"), true);

    $id     = $post['id'] ?? '';
    $name   = $post['name'] ?? '';
    $status = $post['status'] ?? '';

    if (!$id || !$name || !$status) {
        echo json_encode(["status" => "error", "message" => "Required fields missing"]);
        exit();
    }

    $sql = "UPDATE groups SET name=?, status=? WHERE id=?";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssi", $name, $status, $id);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Group Updated"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Update failed"]);
    }
    exit();
}

/*=========================================================
    DELETE GROUP
=========================================================*/
if ($action == "delete") {

    $id = $_GET['id'] ?? '';

    if (!$id) {
        echo json_encode(["status" => "error", "message" => "ID missing"]);
        exit();
    }

    $sql = "DELETE FROM groups WHERE id=?";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Group Deleted"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Delete failed"]);
    }
    exit();
}

echo json_encode(["status" => "error", "message" => "Invalid action"]);
?>