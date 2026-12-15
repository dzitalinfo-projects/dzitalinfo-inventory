<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST");
header("Access-Control-Allow-Headers: Content-Type");

include "db.php";

$action = $_GET['action'] ?? '';

/*=========================================================
    GET ALL CLIENTS
=========================================================*/
if ($action == "get") {
    $sql = "SELECT * FROM logins ORDER BY id DESC";
    $result = $conn->query($sql);

    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    echo json_encode(["status" => "success", "data" => $data]);
    exit();
}

/*=========================================================
    ADD CLIENT
=========================================================*/
if ($action == "add") {

    $post = json_decode(file_get_contents("php://input"), true);

    $login_name     = $post['login_name'] ?? '';
    $login_password = $post['login_password'] ?? '';
    $login_type     = $post['login_type'] ?? '';
    $login_status   = $post['login_status'] ?? 'Active';

    if ($login_name == '' || $login_password == '') {
        echo json_encode(["status" => "error", "message" => "Required fields missing"]);
        exit();
    }

    // auto values
    $created_date    = date("Y-m-d H:i:s");
    $created_by_id   = 0;   // or NULL
    $created_by_name = "";  // or NULL

    // ✅ UPDATED INSERT QUERY (all columns included)
    $sql = "INSERT INTO logins
           (login_name, login_password, login_type, login_status, created_date, created_by_id, created_by_name)
            VALUES (?,?,?,?,?,?,?)";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param(
        "sssssis",
        $login_name,
        $login_password,
        $login_type,
        $login_status,
        $created_date,
        $created_by_id,
        $created_by_name
    );

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Client Added Successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => $stmt->error]);
    }
    exit();
}

/*=========================================================
    UPDATE CLIENT
=========================================================*/
if ($action == "update") {

    $post = json_decode(file_get_contents("php://input"), true);

    $id             = $post['id'];
    $login_name     = $post['login_name'];
    $login_password = $post['login_password'];
    $login_type     = $post['login_type'];
    $login_status   = $post['login_status'];

    $updated_date = date("Y-m-d H:i:s");

    $sql = "UPDATE logins SET 
            login_name=?, login_password=?, login_type=?, login_status=?, updated_date=?
            WHERE id=?";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sssssi",
        $login_name,
        $login_password,
        $login_type,
        $login_status,
        $updated_date,
        $id
    );

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Client Updated"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Update failed"]);
    }
    exit();
}

/*=========================================================
    DELETE CLIENT
=========================================================*/
if ($action == "delete") {
    $id = $_GET['id'];

    $sql = "DELETE FROM logins WHERE id=$id";

    if ($conn->query($sql)) {
        echo json_encode(["status" => "success", "message" => "Client Deleted"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Delete failed"]);
    }
    exit();
}

echo json_encode(["status" => "error", "message" => "Invalid action"]);
?>