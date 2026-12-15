<?php
$input = file_get_contents('php://input');
error_log("=== JSON TEST ===");
error_log("Length: " . strlen($input));
error_log("Content: " . $input);
error_log("Decoded: " . json_encode(json_decode($input, true)));
echo json_encode(["input" => $input]);
?>
