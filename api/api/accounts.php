<?php
/**
 * Account Search & Details API
 * Provides account suggestions and details for purchase forms
 */

header("Content-Type: application/json; charset=utf-8");
enable_cors();

require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'search':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            searchAccounts();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getAccountDetails();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Search for account names (for autocomplete suggestions)
 */
function searchAccounts() {
    global $db;
    
    $query = $_GET['q'] ?? '';
    
    if (strlen(trim($query)) < 1) {
        api_success(['suggestions' => []]);
        return;
    }
    
    // Sanitize input
    $query = sanitize_input($query);
    $searchTerm = '%' . $query . '%';
    
    try {
        $accounts = $db->fetchAll(
            "SELECT id, account_name, mobile_number, city, account_type 
             FROM accounts 
             WHERE account_name LIKE ? 
             AND status = 1
             ORDER BY account_name ASC
             LIMIT 10",
            [$searchTerm],
            "s"
        );
        
        // Format suggestions (without exposing all details yet)
        $suggestions = array_map(function($acc) {
            return [
                'id' => intval($acc['id']),
                'name' => sanitizeHtml($acc['account_name']),
                'city' => sanitizeHtml($acc['city'] ?? ''),
                'type' => sanitizeHtml($acc['account_type'] ?? 'Supplier')
            ];
        }, $accounts ?? []);
        
        api_success(['suggestions' => $suggestions]);
    } catch (Exception $e) {
        api_error("Search failed: " . $e->getMessage(), 500);
    }
}

/**
 * Get full account details by ID
 */
function getAccountDetails() {
    global $db;
    
    $accountId = intval($_GET['id'] ?? 0);
    
    if ($accountId <= 0) {
        api_error("Invalid account ID", 400);
    }
    
    try {
        $account = $db->fetchOne(
            "SELECT 
                id,
                account_name,
                mobile_number,
                email,
                address,
                city,
                state,
                pincode,
                account_type,
                gstin,
                status,
                created_date
            FROM accounts 
            WHERE id = ? AND status = 1
            LIMIT 1",
            [$accountId],
            "i"
        );
        
        if (!$account) {
            api_error("Account not found", 404);
        }
        
        // Format response with sanitization
        $details = [
            'id' => intval($account['id']),
            'name' => sanitizeHtml($account['account_name']),
            'mobile' => sanitizeHtml($account['mobile_number'] ?? ''),
            'email' => sanitizeHtml($account['email'] ?? ''),
            'address' => sanitizeHtml($account['address'] ?? ''),
            'city' => sanitizeHtml($account['city'] ?? ''),
            'state' => sanitizeHtml($account['state'] ?? ''),
            'pincode' => sanitizeHtml($account['pincode'] ?? ''),
            'type' => sanitizeHtml($account['account_type'] ?? ''),
            'gstin' => sanitizeHtml($account['gstin'] ?? ''),
            'createdDate' => $account['created_date'] ?? null
        ];
        
        api_success($details);
    } catch (Exception $e) {
        api_error("Failed to fetch details: " . $e->getMessage(), 500);
    }
}

/**
 * Sanitize HTML to prevent XSS
 */
function sanitizeHtml($text) {
    if (!$text) return '';
    return htmlspecialchars(trim($text), ENT_QUOTES, 'UTF-8');
}
?>
