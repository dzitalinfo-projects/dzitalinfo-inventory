<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

include 'db.php';

$table = $_GET['table'] ?? '';

$allowedTables = [
  "doctors",
  "species",
  "breed",
  "issue_category",
  "issue_category_detail",
  "test_category",
  "tests",
   "vaccine_category",
  "vaccine"
  

];

if (!in_array($table, $allowedTables)) {
  echo json_encode(["error" => "Invalid table"]);
  exit;
}

/* ===== CREATE ===== */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $name   = $conn->real_escape_string($_POST['name']);
  $status = intval($_POST['status'] ?? 1);

  if ($table === "tests") {
    $test_category_id = intval($_POST['test_category_id']);
    $conn->query("
      INSERT INTO tests (test_category_id, name, status)
      VALUES ($test_category_id, '$name', $status)
    ");
  }

  elseif ($table === "issue_category_detail") {
    $issue_category_id = intval($_POST['issue_category_id']);
    $conn->query("
      INSERT INTO issue_category_detail (issue_category_id, name, status)
      VALUES ($issue_category_id, '$name', $status)
    ");
  }

  else {
    $conn->query("
      INSERT INTO $table (name, status)
      VALUES ('$name', $status)
    ");
  }

  echo json_encode(["success" => true]);
  exit;
}

/* ===== READ ===== */
/* ===== READ ===== */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

  /* 🔹 Vaccination sub-items */
  if ($table === "issue_category_detail") {

    $issue_category_id = intval($_GET['issue_category_id'] ?? 0);

    if ($issue_category_id === 0) {
      echo json_encode([]);
      exit;
    }

    $stmt = $conn->prepare("
      SELECT id, name
      FROM issue_category_detail
      WHERE issue_category_id = ?
        AND status = 1
      ORDER BY id ASC
    ");

    $stmt->bind_param("i", $issue_category_id);
    $stmt->execute();

    $res = $stmt->get_result();
    $rows = [];

    while ($row = $res->fetch_assoc()) {
      $rows[] = $row;
    }

    echo json_encode($rows);
    exit;
  }

  /* 🔹 All other tables */
  $rows = [];
  $res = $conn->query("SELECT * FROM $table WHERE status = 1");

  while ($row = $res->fetch_assoc()) {
    $rows[] = $row;
  }

  echo json_encode($rows);
  exit;
}


/* ===== UPDATE ===== */
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
  parse_str(file_get_contents("php://input"), $data);

  $id     = intval($data['id']);
  $name   = $conn->real_escape_string($data['name']);
  $status = intval($data['status']);

  if ($table === "tests") {
    $catId = intval($data['test_category_id']);
    $conn->query("
      UPDATE tests
      SET test_category_id=$catId, name='$name', status=$status
      WHERE id=$id
    ");
  }

  elseif ($table === "issue_category_detail") {
    $issueCatId = intval($data['issue_category_id']);
    $conn->query("
      UPDATE issue_category_detail
      SET issue_category_id=$issueCatId, name='$name', status=$status
      WHERE id=$id
    ");
  }

  else {
    $conn->query("
      UPDATE $table
      SET name='$name', status=$status
      WHERE id=$id
    ");
  }

  echo json_encode(["success" => true]);
  exit;
}

/* ===== DELETE ===== */
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
  parse_str(file_get_contents("php://input"), $data);
  $id = intval($data['id']);
  $conn->query("DELETE FROM $table WHERE id=$id");
  echo json_encode(["success" => true]);
  exit;
}


// ===== ADD VACCINE AND VACCINE CATEGORY =====

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

  $name   = $conn->real_escape_string($_POST['name']);
  $status = intval($_POST['status'] ?? 1);

  /* ✅ ADD VACCINE */
  if ($table === "vaccine") {

    $vaccine_category_id = intval($_POST['vaccine_category_id']);

    $conn->query("
      INSERT INTO vaccine (vaccine_category_id, name, status)
      VALUES ($vaccine_category_id, '$name', $status)
    ");

    echo json_encode(["success" => true]);
    exit;
  }

  /* ✅ ADD VACCINE CATEGORY */
  if ($table === "vaccine_category") {

    $conn->query("
      INSERT INTO vaccine_category (name, status)
      VALUES ('$name', $status)
    ");

    echo json_encode(["success" => true]);
    exit;
  }

  // 🔁 EXISTING CODE CONTINUES BELOW (tests, issue_category, etc)
}

if ($table === "vaccine_category") {

  $res = $conn->query("
    SELECT id, name
    FROM vaccine_category
    WHERE status = 1
    ORDER BY name ASC
  ");

  echo json_encode($res->fetch_all(MYSQLI_ASSOC));
  exit;
}


if ($table === "vaccine") {

  $vaccine_category_id = intval($_GET['vaccine_category_id'] ?? 0);

  if ($vaccine_category_id === 0) {
    echo json_encode([]);
    exit;
  }

  $stmt = $conn->prepare("
    SELECT id, name
    FROM vaccine
    WHERE vaccine_category_id = ?
      AND status = 1
    ORDER BY name ASC
  ");

  $stmt->bind_param("i", $vaccine_category_id);
  $stmt->execute();

  echo json_encode(
    $stmt->get_result()->fetch_all(MYSQLI_ASSOC)
  );
  exit;
}


if ($_SERVER['REQUEST_METHOD'] === 'PUT') {

  parse_str(file_get_contents("php://input"), $data);

  $id     = intval($data['id']);
  $name   = $conn->real_escape_string($data['name']);
  $status = intval($data['status']);

  /* ✅ UPDATE VACCINE */
  if ($table === "vaccine") {

    $vaccine_category_id = intval($data['vaccine_category_id']);

    $conn->query("
      UPDATE vaccine
      SET vaccine_category_id = $vaccine_category_id,
          name = '$name',
          status = $status
      WHERE id = $id
    ");

    echo json_encode(["success" => true]);
    exit;
  }

  /* ✅ UPDATE VACCINE CATEGORY */
  if ($table === "vaccine_category") {

    $conn->query("
      UPDATE vaccine_category
      SET name = '$name',
          status = $status
      WHERE id = $id
    ");

    echo json_encode(["success" => true]);
    exit;
  }

  // 🔁 EXISTING UPDATE CODE CONTINUES
}


if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {

  parse_str(file_get_contents("php://input"), $data);
  $id = intval($data['id']);

  /* ✅ DELETE VACCINE */
  if ($table === "vaccine") {
    $conn->query("DELETE FROM vaccine WHERE id = $id");
    echo json_encode(["success" => true]);
    exit;
  }

  /* ✅ DELETE VACCINE CATEGORY */
  if ($table === "vaccine_category") {
    $conn->query("DELETE FROM vaccine_category WHERE id = $id");
    echo json_encode(["success" => true]);
    exit;
  }

  // 🔁 EXISTING DELETE CODE CONTINUES
}
// 🔹 Vaccines by category
if ($table === "vaccine") {
  $catId = intval($_GET['vaccine_category_id'] ?? 0);

  if ($catId === 0) {
    echo json_encode([]);
    exit;
  }

  $stmt = $conn->prepare("
    SELECT id, name
    FROM vaccine
    WHERE vaccine_category_id = ?
      AND status = 1
    ORDER BY name ASC
  ");
  $stmt->bind_param("i", $catId);
  $stmt->execute();

  echo json_encode($stmt->get_result()->fetch_all(MYSQLI_ASSOC));
  exit;
}