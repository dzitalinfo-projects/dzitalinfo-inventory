<?php
require_once __DIR__ . "/db.php";
$result = $conn->query("SELECT id, invoice_no, supplier_id, place_of_supply, invoice_value FROM store_details WHERE invoice_no='688' LIMIT 5");
if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        echo json_encode($row) . "\n";
    }
} else {
    echo json_encode(["error" => "No records found"]);
}
?>
