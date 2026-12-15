<?php
/**
 * Modern Pharmacy Management System
 * Configuration & Environment Checks
 * Ensures safe startup and operation
 */

// Prevent direct access to sensitive operations
if (php_sapi_name() !== 'cli' && basename($_SERVER['PHP_SELF'] ?? '') === 'config.php') {
    header("HTTP/1.0 404 Not Found");
    exit;
}

// Error reporting configuration
if (function_exists('error_reporting')) {
    error_reporting(E_ALL);
    ini_set('display_errors', 0); // Don't display errors to users
    ini_set('log_errors', 1);
    ini_set('error_log', __DIR__ . '/logs/error.log');
}

// Create logs directory if not exists
if (!is_dir(__DIR__ . '/logs')) {
    @mkdir(__DIR__ . '/logs', 0755, true);
}

// Session configuration for security
if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_secure', 0); // Set to 1 if using HTTPS
    ini_set('session.cookie_httponly', 1);
    ini_set('session.use_strict_mode', 1);
    @session_start();
}

/**
 * System Health Check
 */
class SystemCheck {
    public static function check() {
        $issues = [];
        
        // Check PHP version
        if (version_compare(PHP_VERSION, '7.4.0', '<')) {
            $issues[] = "PHP version must be 7.4 or higher (Current: " . PHP_VERSION . ")";
        }
        
        // Check extensions
        $required_extensions = ['mysqli', 'json', 'filter'];
        foreach ($required_extensions as $ext) {
            if (!extension_loaded($ext)) {
                $issues[] = "Required PHP extension missing: $ext";
            }
        }
        
        // Check directories
        $required_dirs = [
            __DIR__ . '/api' => 'API directory',
            __DIR__ . '/logs' => 'Logs directory'
        ];
        
        foreach ($required_dirs as $dir => $name) {
            if (!is_dir($dir) && !@mkdir($dir, 0755, true)) {
                $issues[] = "$name does not exist and cannot be created: $dir";
            }
        }
        
        return $issues;
    }
    
    public static function report() {
        $issues = self::check();
        if (!empty($issues)) {
            return [
                'status' => 'warning',
                'issues' => $issues
            ];
        }
        return ['status' => 'ok'];
    }
}

/**
 * Set default headers for security
 */
function set_secure_headers() {
    // Prevent clickjacking
    header("X-Frame-Options: SAMEORIGIN");
    
    // Prevent MIME type sniffing
    header("X-Content-Type-Options: nosniff");
    
    // Enable XSS protection
    header("X-XSS-Protection: 1; mode=block");
    
    // Referrer policy
    header("Referrer-Policy: strict-origin-when-cross-origin");
    
    // Content Security Policy (basic)
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;");
}

// Set secure headers on all pages
if (php_sapi_name() !== 'cli') {
    set_secure_headers();
}

/**
 * Global error handler
 */
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    // Log error to file
    $error_msg = "[" . date('Y-m-d H:i:s') . "] " . $errstr . " in " . $errfile . ":" . $errline . "\n";
    @error_log($error_msg, 3, __DIR__ . '/logs/error.log');
    
    // For API calls, return JSON error
    if (strpos($_SERVER['REQUEST_URI'] ?? '', '/api/') !== false) {
        http_response_code(500);
        header("Content-Type: application/json");
        echo json_encode([
            "status" => "error",
            "message" => "An error occurred. Please try again later."
        ]);
        exit;
    }
    
    return false;
});

/**
 * Global exception handler
 */
set_exception_handler(function($exception) {
    // Log exception to file
    $error_msg = "[" . date('Y-m-d H:i:s') . "] Exception: " . $exception->getMessage() . 
                 " in " . $exception->getFile() . ":" . $exception->getLine() . "\n";
    @error_log($error_msg, 3, __DIR__ . '/logs/error.log');
    
    // For API calls, return JSON error
    if (strpos($_SERVER['REQUEST_URI'] ?? '', '/api/') !== false) {
        http_response_code(500);
        header("Content-Type: application/json");
        echo json_encode([
            "status" => "error",
            "message" => "An unexpected error occurred. Please try again later."
        ]);
        exit;
    }
    
    // For web pages, show error message
    http_response_code(500);
    echo "<div style='padding: 20px; background: #fee; color: #c33; font-family: monospace;'>";
    echo "<h2>System Error</h2>";
    echo "<p>An unexpected error occurred. Please refresh the page or contact support.</p>";
    echo "</div>";
    exit;
});

// Ensure critical functions exist
if (!function_exists('api_success')) {
    die("Critical: Database utilities not loaded");
}

// Performance: Enable output buffering
ob_start();

// Define version
define('PHARMACARE_VERSION', '1.0.0');
define('PHARMACARE_NAME', 'Modern Pharmacy Management System');

?>
