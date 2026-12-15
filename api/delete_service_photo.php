<?php
header("Content-Type: application/json");
require_once __DIR__ . "/db.php";

$data = json_decode(file_get_contents("php://input"), true);

$trans_num = $data['trans_num'] ?? null;
$file_path = $data['file_path'] ?? null;

if (!$trans_num || !$file_path) {
    echo json_encode(["success" => false, "message" => "Invalid request"]);
    exit;
}

/* Delete physical file */
$fullPath = __DIR__ . "/" . $file_path;
if (file_exists($fullPath)) {
    unlink($fullPath);
}

/* Delete DB record */
$stmt = $conn->prepare("
    DELETE FROM service_bill_photos
    WHERE trans_num = ? AND file_path = ?
");
$stmt->bind_param("ss", $trans_num, $file_path);
$stmt->execute();

echo json_encode(["success" => true]);
