<?php
/**
 * Modern Pharmacy Management System
 * Dashboard Stats API
 */

header("Content-Type: application/json");
enable_cors();

require_once __DIR__ . '/../db.php';

try {
    // Total medicines
    $totalMedicines = $db->fetchOne("SELECT COUNT(*) as count FROM products");
    
    // Total customers
    $totalCustomers = $db->fetchOne("SELECT COUNT(*) as count FROM accounts");
    
    // Today's sales
    $todaySales = $db->fetchOne(
        "SELECT COALESCE(SUM(invoice_value), 0) as total FROM transactions_list 
         WHERE DATE(invoice_date) = DATE(NOW())"
    );
    
    // Low stock count
    $lowStockCount = $db->fetchOne(
        "SELECT COUNT(DISTINCT p.id) as count 
         FROM products p
         LEFT JOIN store_details sd ON p.id = sd.product_id
         GROUP BY p.id
         HAVING COALESCE(SUM(sd.total_pieces), 0) <= 10"
    );
    
    // Total transactions
    $totalTransactions = $db->fetchOne("SELECT COUNT(*) as count FROM transactions_list");
    
    // Total revenue (monthly)
    $monthlyRevenue = $db->fetchOne(
        "SELECT COALESCE(SUM(invoice_value), 0) as total FROM transactions_list 
         WHERE MONTH(invoice_date) = MONTH(NOW()) AND YEAR(invoice_date) = YEAR(NOW())"
    );
    
    api_success([
        "total_medicines" => $totalMedicines['count'] ?? 0,
        "total_customers" => $totalCustomers['count'] ?? 0,
        "today_sales" => $todaySales['total'] ?? 0,
        "low_stock_count" => $lowStockCount['count'] ?? 0,
        "total_transactions" => $totalTransactions['count'] ?? 0,
        "monthly_revenue" => $monthlyRevenue['total'] ?? 0
    ]);
    
} catch (Exception $e) {
    api_error("Error: " . $e->getMessage(), 500);
}
?>
