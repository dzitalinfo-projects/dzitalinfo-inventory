<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");

require_once __DIR__ . "/db.php";

/* =====================================================
   🔹 FETCH SERVICES FOR DROPDOWN
   URL: ServiceCharges.php?action=services
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['action'] ?? '') === 'services') {

    $sql = "SELECT id, name FROM services WHERE status = 1 ORDER BY name";
    $res = $conn->query($sql);

    $rows = [];
    while ($row = $res->fetch_assoc()) {
        $rows[] = $row;
    }

    echo json_encode($rows);
    exit;
}

/* =====================================================
   🔹 READ JSON BODY
===================================================== */
$data = json_decode(file_get_contents("php://input"), true);

/* =====================================================
   🔹 INSERT / UPDATE SERVICE CHARGES
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    /* 🔸 UPDATE */
    if (!empty($data['id'])) {

        $stmt = $conn->prepare("
            UPDATE service_charges SET
                date = ?,
                customer_name = ?,
                customer_mobile = ?,
                specie_name = ?,
                service = ?,
                amount = ?
            WHERE id = ?
        ");

        $stmt->bind_param(
            "ssssssi",
            $data['date'],
            $data['customer_name'],
            $data['customer_mobile'],
            $data['specie_name'],
            $data['service'],
            $data['amount'],
            $data['id']
        );
    }
    /* 🔸 INSERT */
    else {

        $stmt = $conn->prepare("
            INSERT INTO service_charges
                (date, customer_name, customer_mobile, specie_name, service, amount)
            VALUES
                (?,?,?,?,?,?)
        ");

        $stmt->bind_param(
            "sssssd",
            $data['date'],
            $data['customer_name'],
            $data['customer_mobile'],
            $data['specie_name'],
            $data['service'],
            $data['amount']
        );
    }

    $success = $stmt->execute();

    echo json_encode([
        "success" => $success,
        "error"   => $success ? null : $stmt->error
    ]);
    exit;
}

/* =====================================================
   🔹 GET SINGLE RECORD (EDIT)
   URL: ServiceCharges.php?id=1
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['id'])) {

    $stmt = $conn->prepare("SELECT * FROM service_charges WHERE id = ?");
    $stmt->bind_param("i", $_GET['id']);
    $stmt->execute();

    echo json_encode($stmt->get_result()->fetch_assoc());
    exit;
}

/* =====================================================
   🔹 GET ALL SERVICE CHARGES
===================================================== */
/* =====================================================
   🔹 GET SERVICE CHARGES WITH DATE FILTER
   URL:
   ServiceCharges.php?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $from_date = $_GET['from_date'] ?? null;
    $to_date   = $_GET['to_date'] ?? null;

    // ✅ If date range provided
    if (!empty($from_date) && !empty($to_date)) {

        $stmt = $conn->prepare("
            SELECT * FROM service_charges
            WHERE date BETWEEN ? AND ?
            ORDER BY date DESC
        ");
        $stmt->bind_param("ss", $from_date, $to_date);
        $stmt->execute();

        $result = $stmt->get_result();

    } 
    // ✅ Otherwise return all
    else {

        $result = $conn->query(
            "SELECT * FROM service_charges ORDER BY id DESC"
        );
    }

    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }

    echo json_encode($rows);
    $conn->close();
    exit;
}