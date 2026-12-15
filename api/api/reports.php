<?php
/**
 * Modern Pharmacy Management System
 * Reports & Analytics API
 */

header("Content-Type: application/json");
enable_cors();

require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'sales-summary':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getSalesSummary();
            break;
            
        case 'profit-loss':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getProfitLoss();
            break;
            
        case 'stock-value':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getStockValue();
            break;
            
        case 'tax-report':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getTaxReport();
            break;
            
        case 'expiry-report':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getExpiryReport();
            break;
            
        case 'customer-report':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getCustomerReport();
            break;
            
        case 'medicine-sales':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getMedicineSalesReport();
            break;
            
        default:
            api_error("Unknown action: $action", 404);
    }
} catch (Exception $e) {
    api_error("Server error: " . $e->getMessage(), 500);
}

/**
 * Sales summary report
 */
function getSalesSummary() {
    global $db;
    
    $from_date = $_GET['from_date'] ?? date('Y-m-01');
    $to_date = $_GET['to_date'] ?? date('Y-m-d');
    
    $summary = $db->fetchOne(
        "SELECT 
            COUNT(*) as total_transactions,
            SUM(invoice_value) as total_sales,
            SUM(invoice_tax_amt) as total_tax,
            SUM(paid_amount) as total_paid,
            AVG(invoice_value) as avg_transaction,
            SUM(invoice_disc_amt) as total_discount
         FROM transactions_list
         WHERE DATE(invoice_date) BETWEEN ? AND ?",
        [$from_date, $to_date],
        "ss"
    );
    
    $daily = $db->fetchAll(
        "SELECT DATE(invoice_date) as date,
                COUNT(*) as transactions,
                SUM(invoice_value) as sales
         FROM transactions_list
         WHERE DATE(invoice_date) BETWEEN ? AND ?
         GROUP BY DATE(invoice_date)
         ORDER BY date DESC",
        [$from_date, $to_date],
        "ss"
    );
    
    api_success([
        "summary" => $summary,
        "daily_breakdown" => $daily,
        "period" => ["from" => $from_date, "to" => $to_date]
    ]);
}

/**
 * Profit and Loss report
 */
function getProfitLoss() {
    global $db;
    
    $from_date = $_GET['from_date'] ?? date('Y-m-01');
    $to_date = $_GET['to_date'] ?? date('Y-m-d');
    
    // Calculate revenue
    $revenue = $db->fetchOne(
        "SELECT SUM(invoice_value) as total FROM transactions_list 
         WHERE DATE(invoice_date) BETWEEN ? AND ?",
        [$from_date, $to_date],
        "ss"
    );
    
    // Calculate cost of goods sold
    $cogs = $db->fetchOne(
        "SELECT SUM(sd.unit_price * sd.total_pieces) as total 
         FROM store_details sd
         WHERE DATE(sd.supply_date) BETWEEN ? AND ?",
        [$from_date, $to_date],
        "ss"
    );
    
    $totalRevenue = floatval($revenue['total'] ?? 0);
    $totalCogs = floatval($cogs['total'] ?? 0);
    $grossProfit = $totalRevenue - $totalCogs;
    $profitMargin = $totalRevenue > 0 ? ($grossProfit / $totalRevenue) * 100 : 0;
    
    api_success([
        "revenue" => $totalRevenue,
        "cogs" => $totalCogs,
        "gross_profit" => $grossProfit,
        "profit_margin" => $profitMargin,
        "period" => ["from" => $from_date, "to" => $to_date]
    ]);
}

/**
 * Current stock value report
 */
function getStockValue() {
    global $db;
    
    $stockValue = $db->fetchOne(
        "SELECT 
            COUNT(DISTINCT product_id) as total_medicines,
            SUM(total_pieces) as total_quantity,
            SUM(unit_price * total_pieces) as total_cost_value,
            SUM(mrp * total_pieces) as total_mrp_value
         FROM store_details
         WHERE total_pieces > 0"
    );
    
    // Top medicines by stock value
    $topMedicines = $db->fetchAll(
        "SELECT p.name, p.hsn_code,
                SUM(sd.total_pieces) as quantity,
                SUM(sd.unit_price * sd.total_pieces) as cost_value,
                SUM(sd.mrp * sd.total_pieces) as mrp_value
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         GROUP BY sd.product_id
         ORDER BY mrp_value DESC
         LIMIT 20"
    );
    
    api_success([
        "summary" => $stockValue,
        "top_medicines" => $topMedicines
    ]);
}

/**
 * Tax report
 */
function getTaxReport() {
    global $db;
    
    $from_date = $_GET['from_date'] ?? date('Y-m-01');
    $to_date = $_GET['to_date'] ?? date('Y-m-d');
    
    $taxSummary = $db->fetchOne(
        "SELECT SUM(invoice_tax_amt) as total_tax,
                SUM(invoice_value) as total_value,
                COUNT(*) as transactions
         FROM transactions_list
         WHERE DATE(invoice_date) BETWEEN ? AND ?",
        [$from_date, $to_date],
        "ss"
    );
    
    // Tax breakdown by rate
    $taxBreakdown = $db->fetchAll(
        "SELECT p.tax,
                COUNT(DISTINCT tl.id) as transactions,
                SUM(tl.invoice_tax_amt) as tax_collected
         FROM transactions_list tl
         WHERE DATE(tl.invoice_date) BETWEEN ? AND ?
         GROUP BY p.tax",
        [$from_date, $to_date],
        "ss"
    );
    
    api_success([
        "summary" => $taxSummary,
        "breakdown" => $taxBreakdown,
        "period" => ["from" => $from_date, "to" => $to_date]
    ]);
}

/**
 * Expiry report
 */
function getExpiryReport() {
    global $db;
    
    $expiredItems = $db->fetchAll(
        "SELECT sd.id, sd.batch_number, p.name, p.hsn_code,
                sd.exp_date, sd.total_pieces
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE sd.exp_date < CURDATE()
         ORDER BY sd.exp_date DESC"
    );
    
    $expiringItems = $db->fetchAll(
        "SELECT sd.id, sd.batch_number, p.name, p.hsn_code,
                sd.exp_date, sd.total_pieces,
                DATEDIFF(sd.exp_date, CURDATE()) as days_remaining
         FROM store_details sd
         JOIN products p ON sd.product_id = p.id
         WHERE sd.exp_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
         ORDER BY sd.exp_date ASC"
    );
    
    api_success([
        "expired_items" => $expiredItems,
        "expiring_items" => $expiringItems
    ]);
}

/**
 * Customer report
 */
function getCustomerReport() {
    global $db;
    
    $topCustomers = $db->fetchAll(
        "SELECT a.id, a.account_name, a.mobile_number,
                COUNT(tl.id) as transactions,
                SUM(tl.invoice_value) as total_spent,
                AVG(tl.invoice_value) as avg_purchase,
                MAX(tl.invoice_date) as last_purchase
         FROM accounts a
         LEFT JOIN transactions_list tl ON a.id = tl.customer_id
         GROUP BY a.id
         ORDER BY total_spent DESC
         LIMIT 20"
    );
    
    $totalCustomers = $db->fetchOne("SELECT COUNT(*) as count FROM accounts WHERE status = 1");
    
    api_success([
        "top_customers" => $topCustomers,
        "total_customers" => $totalCustomers['count'],
        "generated_at" => date('Y-m-d H:i:s')
    ]);
}

/**
 * Medicine sales report
 */
function getMedicineSalesReport() {
    global $db;
    
    $from_date = $_GET['from_date'] ?? date('Y-m-01');
    $to_date = $_GET['to_date'] ?? date('Y-m-d');
    
    $sales = $db->fetchAll(
        "SELECT p.id, p.name, p.hsn_code, p.manufacturer,
                COUNT(DISTINCT tl.id) as times_sold,
                SUM(sd.total_pieces) as total_quantity_sold,
                SUM(tl.invoice_value) as total_revenue
         FROM products p
         LEFT JOIN store_details sd ON p.id = sd.product_id
         LEFT JOIN transactions_list tl ON DATE(tl.invoice_date) BETWEEN ? AND ?
         GROUP BY p.id
         HAVING total_quantity_sold > 0
         ORDER BY total_revenue DESC
         LIMIT 50",
        [$from_date, $to_date],
        "ss"
    );
    
    api_success([
        "sales" => $sales,
        "period" => ["from" => $from_date, "to" => $to_date]
    ]);
}
?>
