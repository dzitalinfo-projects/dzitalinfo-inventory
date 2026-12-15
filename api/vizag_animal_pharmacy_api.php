<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");


require "vizag_animal_pharmacy_db.php";
$from_date = $_GET['from_date'];
$to_date   = $_GET['to_date'];
$transac   = $_GET['transac'];


if ($transac === 'get_service_bills_by_dates') {

    $sql = "SELECT * FROM service_bills where date between '".$from_date."' and '".$to_date."' ORDER BY id DESC";
    $stmt = $conn->prepare($sql);

    if ($stmt->execute()) {

        $result = $stmt->get_result();
        $data = [];

        while ($row = $result->fetch_assoc()) {
            $data[] = $row;
        }

        echo json_encode([
            "status" => true,
            "count"  => count($data),
            "data"   => $data
        ]);

    } else {
        echo json_encode([
            "status" => false,
            "message" => $stmt->error
        ]);
    }

    $stmt->close();
}


/*
|--------------------------------------------------------------------------
| METHOD NOT ALLOWED
|--------------------------------------------------------------------------
*/
else {
    http_response_code(405);
    echo json_encode([
        "status" => false,
        "message" => "Method Not Allowed"
    ]);
}

$conn->close();
?>