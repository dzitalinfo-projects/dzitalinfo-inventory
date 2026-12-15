<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

if (!isset($_FILES['file'])) {
    echo json_encode([
        "success" => false,
        "message" => "No file received"
    ]);
    exit;
}

$file = $_FILES['file'];

$uploadDir = __DIR__ . "/uploads/service_files/";
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$ext = pathinfo($file['name'], PATHINFO_EXTENSION);
$newName = uniqid("service_", true) . "." . $ext;
$targetPath = $uploadDir . $newName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    echo json_encode([
        "success" => false,
        "message" => "Upload failed"
    ]);
    exit;
}

/* IMPORTANT: RETURN WEB PATH (NOT SERVER PATH) */
$filePath = "uploads/service_files/" . $newName;

echo json_encode([
    "success" => true,
    "file_path" => $filePath,
    "file_name" => $file['name']
]);
