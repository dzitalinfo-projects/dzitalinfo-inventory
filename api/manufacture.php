<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

include "db.php";

$action = $_GET['action'] ?? "";

/* ===============================================
   GET ALL MANUFACTURERS
================================================ */
if ($action == "get") {

    $sql = "SELECT * FROM manufacturers ORDER BY id DESC"; 
    $result = $conn->query($sql);

    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    echo json_encode(["status" => "success", "data" => $data]);
    exit();
}

/* ===============================================
   ADD MANUFACTURER
================================================ */
if ($action == "add") {

    $post = json_decode(file_get_contents("php://input"), true);

    $name   = $post["name"] ?? "";
    $status = $post["status"] ?? "";

    // FIX HERE: allow "0" as valid value
    if ($name === "" || $status === "") {
        echo json_encode(["status" => "error", "message" => "Missing fields"]);
        exit();
    }

    $sql = "INSERT INTO manufacturers (name, status) VALUES (?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("si", $name, $status);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Added successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => $stmt->error]);
    }
    exit();
}

/* ===============================================
   UPDATE MANUFACTURER
================================================ */
if ($action == "update") {

    $post = json_decode(file_get_contents("php://input"), true);

    $id     = $post["id"] ?? "";
    $name   = $post["name"] ?? "";
    $status = $post["status"] ?? "";

    // FIX HERE also
    if ($id === "" || $name === "" || $status === "") {
        echo json_encode(["status" => "error", "message" => "Missing fields"]);
        exit();
    }

    $sql = "UPDATE manufacturers SET name=?, status=? WHERE id=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sii", $name, $status, $id);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Updated successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Update failed"]);
    }
    exit();
}

/* ===============================================
   DELETE MANUFACTURER
================================================ */
if ($action == "delete") {

    $id = $_GET["id"] ?? "";

    if ($id === "") {
        echo json_encode(["status" => "error", "message" => "ID missing"]);
        exit();
    }

    $sql = "DELETE FROM manufacturers WHERE id=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Deleted successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Deletion failed"]);
    }
    exit();
}

echo json_encode(["status" => "error", "message" => "Invalid action"]);
?>