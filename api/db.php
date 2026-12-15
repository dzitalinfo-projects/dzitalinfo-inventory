<?php
/**
 * Modern Pharmacy Management System
 * Database Connection & Utilities
 * Enhanced with safety checks and error handling
 */

// Load configuration and security settings
require_once __DIR__ . '/config.php';
define("DB_HOST", "localhost");
define("DB_USER", "root");
define("DB_PASS", "");
define("DB_NAME", "torque_e3_vizag_animal_pharmacy");

// Initialize Connection with error handling
try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

    if ($conn->connect_errno) {
        throw new Exception("Database connection failed: " . $conn->connect_error);
    }

    // Set charset to prevent encoding issues
    if (!$conn->set_charset("utf8mb4")) {
        throw new Exception("Failed to set charset: " . $conn->error);
    }
} catch (Exception $e) {
    http_response_code(503);
    header("Content-Type: application/json");
    echo json_encode([
        "status" => "error",
        "message" => "Database service unavailable. Please try again later.",
        "debug" => (php_sapi_name() === 'cli' ? $e->getMessage() : null)
    ]);
    exit;
}

/**
 * Database Query Helper Class
 * Provides safe, prepared statement interface for all database operations
 */
class Database {
    private $conn;
    private $lastError = "";

    public function __construct($connection) {
        if (!$connection) {
            throw new Exception("Invalid database connection");
        }
        $this->conn = $connection;
    }

    /**
     * Get last error message
     */
    public function getLastError() {
        return $this->lastError;
    }

    /**
     * Execute prepared statement (safe from SQL injection)
     */
    public function query($sql, $params = [], $types = "") {
        try {
            if (empty($sql)) {
                throw new Exception("SQL query cannot be empty");
            }

            $stmt = $this->conn->prepare($sql);
            if (!$stmt) {
                throw new Exception("Prepare failed: " . $this->conn->error);
            }

            if ($params && $types) {
                if (strlen($types) !== count($params)) {
                    throw new Exception("Type string length does not match parameters count");
                }
                $stmt->bind_param($types, ...$params);
            }

            if (!$stmt->execute()) {
                throw new Exception("Execute failed: " . $stmt->error);
            }

            return $stmt;
        } catch (Exception $e) {
            $this->lastError = $e->getMessage();
            throw $e;
        }
    }

    /**
     * Fetch single row
     */
    public function fetchOne($sql, $params = [], $types = "") {
        $stmt = $this->query($sql, $params, $types);
        $result = $stmt->get_result();
        return $result->fetch_assoc();
    }

    /**
     * Fetch all rows
     */
    public function fetchAll($sql, $params = [], $types = "") {
        $stmt = $this->query($sql, $params, $types);
        $result = $stmt->get_result();
        $rows = [];
        while ($row = $result->fetch_assoc()) {
            $rows[] = $row;
        }
        return $rows;
    }

    /**
     * Insert & return last insert ID
     */
    public function insert($sql, $params = [], $types = "") {
        $this->query($sql, $params, $types);
        return $this->conn->insert_id;
    }

    /**
     * Update rows
     */
    public function update($sql, $params = [], $types = "") {
        $this->query($sql, $params, $types);
        return $this->conn->affected_rows;
    }

    /**
     * Delete rows
     */
    public function delete($sql, $params = [], $types = "") {
        $this->query($sql, $params, $types);
        return $this->conn->affected_rows;
    }

    /**
     * Start transaction
     */
    public function beginTransaction() {
        $this->conn->begin_transaction();
    }

    /**
     * Commit transaction
     */
    public function commit() {
        $this->conn->commit();
    }

    /**
     * Rollback transaction
     */
    public function rollback() {
        $this->conn->rollback();
    }

    /**
     * Get raw connection
     */
    public function getConnection() {
        return $this->conn;
    }
}

// Initialize Database Helper
$db = new Database($conn);

/**
 * API Response Helpers
 */
function api_success($data = [], $message = "Success", $code = 200) {
    http_response_code($code);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode([
        "status" => "success",
        "message" => $message,
        "data" => $data
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function api_error($message = "Error", $code = 400) {
    if (empty($message)) {
        $message = "An error occurred";
    }
    http_response_code($code);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode([
        "status" => "error",
        "message" => (string) $message,
        "code" => (int) $code
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Enable CORS for API endpoints safely
 */
function enable_cors() {
    $allowed_origins = [
        'http://localhost',
        'http://localhost:8080',
        'http://127.0.0.1',
        'http://127.0.0.1:8080'
    ];

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    // Allow requests from localhost and same-origin
    if (empty($origin) || strpos($origin, 'localhost') !== false || strpos($origin, '127.0.0.1') !== false) {
        header("Access-Control-Allow-Origin: *");
    }

    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Max-Age: 3600");

    // Handle preflight requests
    if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
        http_response_code(200);
        exit;
    }
}

/**
 * Validate required fields in request data
 */
function validate_required($data, $fields) {
    if (!is_array($data)) {
        api_error("Invalid data format", 422);
    }

    foreach ($fields as $field) {
        if (!isset($data[$field])) {
            api_error("Missing required field: $field", 422);
        }

        $value = $data[$field];
        if (is_string($value) && trim($value) === "") {
            api_error("Field '$field' cannot be empty", 422);
        }
    }
}

/**
 * Sanitize input to prevent injection attacks
 */
function sanitize_input($input) {
    if (is_array($input)) {
        return array_map('sanitize_input', $input);
    }

    if (is_string($input)) {
        return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
    }

    return $input;
}
?>
