<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

try {
    require_once __DIR__ . "/db.php";

    if (!isset($conn) || $conn->connect_error) {
        throw new Exception("Database connection failed");
    }

    /* Fetch customers */
    $customers = [];
    $customersSql = "SELECT id, account_name AS name FROM accounts ORDER BY account_name";
    $customersResult = $conn->query($customersSql);

    if (!$customersResult) {
        throw new Exception("Failed to fetch customers: " . $conn->error);
    }

    while ($row = $customersResult->fetch_assoc()) {
        $customers[] = ['id' => $row['id'], 'name' => $row['name']];
    }

    /* Get filters */
    $from = $_GET['from'] ?? null;
    $to = $_GET['to'] ?? null;
    $customer = $_GET['customer'] ?? null;

    /* If no filters, return only customers */
    if (!$from || !$to || !$customer) {
        echo json_encode([
            "customers" => $customers,
            "data" => null,
            "transactions" => []
        ]);
        exit;
    }

    /* Cast customer to integer */
    $customer = (int)$customer;

    /* ============ CALCULATE OPENING BALANCE (FROM 2022-01-01 TO BEFORE FROM DATE) ============ */
    $openingSql = "
        SELECT
            SUM(CASE WHEN payment_mode_type = 'Credit' THEN paid_amount ELSE 0 END) AS opening_credit,
            SUM(CASE WHEN payment_mode_type = 'Debit' THEN paid_amount ELSE 0 END) AS opening_debit,
            COUNT(DISTINCT id) as opening_count
        FROM transactions_list
        WHERE customer_id = ?
          AND invoice_date >= '2022-01-01'
          AND invoice_date < ?
    ";

    $stmt = $conn->prepare($openingSql);
    if (!$stmt) {
        throw new Exception("Prepare opening balance failed: " . $conn->error);
    }

    $stmt->bind_param("is", $customer, $from);
    $stmt->execute();
    $openingResult = $stmt->get_result();
    $openingRow = $openingResult->fetch_assoc();

    $openingCredit = (float)($openingRow['opening_credit'] ?? 0);
    $openingDebit = (float)($openingRow['opening_debit'] ?? 0);
    $openingBalance = $openingCredit - $openingDebit;
    $openingCount = (int)($openingRow['opening_count'] ?? 0);

    $stmt->close();

    /* ============ FETCH TRANSACTIONS IN DATE RANGE - PREVENT DUPLICATES ============ */
    $transactionsSql = "
        SELECT DISTINCT
            id,
            invoice_date,
            payment_mode_type,
            paid_amount,
            bill_reference,
            transaction_number
        FROM transactions_list
        WHERE customer_id = ?
          AND invoice_date >= ?
          AND invoice_date <= ?
        ORDER BY invoice_date ASC, id ASC
    ";

    $stmt = $conn->prepare($transactionsSql);
    if (!$stmt) {
        throw new Exception("Prepare failed: " . $conn->error);
    }

    $stmt->bind_param("iss", $customer, $from, $to);
    
    if (!$stmt->execute()) {
        throw new Exception("Execute failed: " . $stmt->error);
    }

    $result = $stmt->get_result();
    $transactions = [];
    $seenIds = []; // Track processed transaction IDs
    
    // Start with opening balance
    $runningCredit = $openingCredit;
    $runningDebit = $openingDebit;
    
    $periodCreditSum = 0;
    $periodDebitSum = 0;

    while ($row = $result->fetch_assoc()) {
        $transactionId = $row['id'];
        
        // Skip if we've already processed this ID
        if (in_array($transactionId, $seenIds)) {
            continue;
        }
        $seenIds[] = $transactionId;
        
        $paidAmount = (float)($row['paid_amount'] ?? 0);
        $paymentType = strtolower($row['payment_mode_type'] ?? '');
        
        // Check if it's credit or debit
        if ($paymentType === 'credit') {
            $runningCredit += $paidAmount;
            $periodCreditSum += $paidAmount;
            $creditAmount = $paidAmount;
            $debitAmount = 0;
        } else if ($paymentType === 'debit') {
            $runningDebit += $paidAmount;
            $periodDebitSum += $paidAmount;
            $creditAmount = 0;
            $debitAmount = $paidAmount;
        } else {
            $creditAmount = 0;
            $debitAmount = 0;
        }
        
        $transactions[] = [
            'id' => $row['id'],
            'invoice_date' => $row['invoice_date'] ?? '',
            'remark' => $row['bill_reference'] ?? $row['transaction_number'] ?? 'No remark',
            'credit' => $creditAmount,
            'debit' => $debitAmount,
            'balance' => $runningCredit - $runningDebit
        ];
    }

    $stmt->close();

    /* ============ VERIFY WITH DIRECT COUNT ============ */
    $verifyCountSql = "
        SELECT 
            COUNT(DISTINCT id) as total_count,
            SUM(CASE WHEN payment_mode_type = 'Credit' THEN paid_amount ELSE 0 END) AS verify_credit,
            SUM(CASE WHEN payment_mode_type = 'Debit' THEN paid_amount ELSE 0 END) AS verify_debit
        FROM transactions_list
        WHERE customer_id = ?
          AND invoice_date >= ?
          AND invoice_date <= ?
    ";

    $stmt = $conn->prepare($verifyCountSql);
    $stmt->bind_param("iss", $customer, $from, $to);
    $stmt->execute();
    $verifyResult = $stmt->get_result();
    $verifyRow = $verifyResult->fetch_assoc();
    
    $periodCredit = (float)($verifyRow['verify_credit'] ?? 0);
    $periodDebit = (float)($verifyRow['verify_debit'] ?? 0);
    $actualCount = (int)($verifyRow['total_count'] ?? 0);

    $stmt->close();

    // Closing balance = Opening balance + Period transactions
    $closingBalance = $openingBalance + $periodCredit - $periodDebit;

    /* Return response */
    echo json_encode([
        "customers" => $customers,
        "data" => [
            "opening_credit" => $openingCredit,
            "opening_debit" => $openingDebit,
            "opening_balance" => $openingBalance,
            "credit" => $periodCredit,
            "debit" => $periodDebit,
            "closing" => $closingBalance
        ],
        "transactions" => $transactions,
        "debug" => [
            "total_transactions_found" => count($transactions),
            "actual_db_count" => $actualCount,
            "from_date" => $from,
            "to_date" => $to,
            "customer_id" => $customer,
            "opening_balance" => $openingBalance,
            "opening_count" => $openingCount,
            "period_credit" => $periodCredit,
            "period_debit" => $periodDebit,
            "closing_balance" => $closingBalance,
            "duplicate_check" => count($seenIds) != $actualCount ? "DUPLICATES FOUND" : "NO DUPLICATES",
            "seen_ids_count" => count($seenIds)
        ]
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "error" => $e->getMessage(),
        "file" => basename($e->getFile()),
        "line" => $e->getLine()
    ]);
}
?>