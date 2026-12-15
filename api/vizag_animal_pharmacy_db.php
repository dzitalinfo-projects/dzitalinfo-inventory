<?php

define("DB_HOST", "localhost");
define("DB_USER", "torque_e3_veerababu");
define("DB_PASS", "Hibujji@123");
define("DB_NAME", "torque_e3_vizag_animal_pharmacy");

$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Set charset to utf8mb4 (IMPORTANT)
if (!$conn->set_charset("utf8mb4")) {
    die("Error loading character set utf8mb4: " . $conn->error);
}

?>



  