<?php

// Enable CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Max-Age: 3600');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

header('Content-Type: application/json');

error_reporting(E_ALL);
ini_set('display_errors', 0);

// Include database connection
include 'db.php';

$response = array('status' => 'error', 'message' => '');

try {
    $json_data = file_get_contents('php://input');
    $data = json_decode($json_data, true);

    if (!$data || !isset($data['items']) || empty($data['items'])) {
        throw new Exception('Invalid JSON data or no items');
    }

    // Generate unique transaction_number
    $transaction_number = 'TXN-' . time() . '-' . rand(1000, 9999);

    $invoice_no = $conn->real_escape_string($data['invoice_no'] ?? '');
    $bill_date = $conn->real_escape_string($data['bill_date'] ?? date('Y-m-d'));
    $supplier_id = intval($data['supplier_id'] ?? 0);
    $place_of_supply = $conn->real_escape_string($data['place_of_supply'] ?? '');

    $paid_amount = floatval($data['paid_amount'] ?? 0);
    $invoice_taxable = floatval($data['invoice_taxable'] ?? 0);
    $invoice_disc_amt = floatval($data['discount'] ?? 0);
    $invoice_additional_charges = floatval($data['extra_charges'] ?? 0);
    $adjust_amount = floatval($data['adjustment_amount'] ?? 0);
    $invoice_value = floatval($data['invoice_value'] ?? 0);
// GET TAX AMOUNT DIRECTLY FROM FRONTEND - CHANGED THIS LINE
    $tax_total = floatval($data['invoice_tax_amt'] ?? 0);

        // ADD THESE NEW LINES - GET TAX SPLIT FROM FRONTEND
    $invoice_cgst_amt = floatval($data['invoice_cgst_amt'] ?? 0);
    $invoice_sgst_amt = floatval($data['invoice_sgst_amt'] ?? 0);
    $invoice_igst_amt = floatval($data['invoice_igst_amt'] ?? 0);
        $payment_mode_type = 'Credit'; // ADD THIS LINE

            // After: $payment_mode_type = 'Credit'; // ADD THIS LINE

// Get master_data from frontend (should be 'purchases' or 'credit_note')
$master_data_from_frontend = $conn->real_escape_string($data['master_data'] ?? 'purchases');

// Default values
$masterdata_id = null;
$masterdata_value = null;

// Get the correct masterdata row based on payment type
$result = $conn->query("SELECT id, masterdata_id FROM masterdata WHERE masterdata_id = '$master_data_from_frontend' LIMIT 1");
if ($result && $row = $result->fetch_assoc()) {
    $masterdata_id = $row['id'];
    $masterdata_value = $row['masterdata_id'];
}

    // Calculate totals from items
    foreach ($data['items'] as $item) {
        $qty = floatval($item['cases'] ?? 0) + floatval($item['pieces'] ?? 0) + 
               floatval($item['free_cases'] ?? 0) + floatval($item['free_pieces'] ?? 0);
        $unit_price = floatval($item['unit_price'] ?? 0);
        $tax_percent = floatval($item['tax'] ?? 0);
       
        // $tax_total += ($unit_price * $qty * $tax_percent) / 100;
    }

    // Insert each item into store_details with transaction_number
   foreach ($data['items'] as $item) {
    $product_id = intval($item['product_id'] ?? 0);
    $product_name = $conn->real_escape_string($item['product_name'] ?? '');
    $batch_no = $conn->real_escape_string($item['batch_no'] ?? '');
    $expiry = $conn->real_escape_string($item['expiry'] ?? '');
    $cases = floatval($item['cases'] ?? 0);
    $pieces = floatval($item['pieces'] ?? 0);
    $free_cases = floatval($item['free_cases'] ?? 0);
    $free_pieces = floatval($item['free_pieces'] ?? 0);
    $unit_price = floatval($item['unit_price'] ?? 0);
    $tax_percent = floatval($item['tax'] ?? 0);
    $purchase_price = floatval($item['purchase_price'] ?? 0);
    $profit_per = floatval($item['profit_per'] ?? 0);
    $sale_price = floatval($item['sale_price'] ?? $item['selling_price'] ?? 0);
    $mrp = floatval($item['mrp'] ?? 0);
    $hsn_code = $conn->real_escape_string($item['hsn_code'] ?? '');
    $uom = $conn->real_escape_string($item['unit'] ?? '');
    $gstin_number = $conn->real_escape_string($data['gstin_number'] ?? '');
    $mobile = $conn->real_escape_string($data['customer_mobile'] ?? '');
    $account_name = $conn->real_escape_string($data['customer_name'] ?? '');
    $invoice_disc_per = floatval($data['invoice_disc_per'] ?? 0);
    $scheme_per = floatval($item['discount'] ?? 0);
    $scheme_amt = floatval($item['scheme_amt'] ?? 0);
    $subtotal = floatval($item['subtotal'] ?? 0);
    $base_price = floatval($item['base_price'] ?? 0);
    $profit_value = floatval($item['profit_value'] ?? 0);

    // FIXED: Calculate total_pieces and qty correctly
    $paid_qty = ($cases * $pieces);
    $free_qty = ($free_cases * $free_pieces);
    $total_pieces = $paid_qty + $free_qty;
    if ($total_pieces <= 0) $total_pieces = 1; // fallback to 1 if zero

    $tax_value = ($base_price * $paid_qty * $tax_percent) / 100;
    $taxable_value = ($cases * $pieces) * $base_price;

    // --- ADD THIS BLOCK FOR TAX SPLIT ---
    $cgst_value = 0;
    $sgst_value = 0;
    $igst_value = 0;
    if (strtolower(str_replace(' ', '', $place_of_supply)) === 'outstate' || strtolower(str_replace(' ', '', $place_of_supply)) === 'outofstate') {
        $igst_value = $tax_value;
    } else {
        $cgst_value = $tax_value / 2;
        $sgst_value = $tax_value / 2;
    }
    // --- END TAX SPLIT ---

    $item_query = "INSERT INTO store_details
    (transaction_number, invoice_no, invoice_date, customer_id, customer_name, place_of_supply,
     product_id, product_name, batch_number, exp_date, unit_price, gstin_number,
     tax, tax_value, purchase_price, profit_per, sale_price, 
     cases, pieces, free_cases, free_pieces, total_pieces, mrp, hsn_code, uom, created_date, created_date_time,
     invoice_taxable,invoice_tax_amt,invoice_disc_per,invoice_disc_amt,invoice_additional_charges,adjust_amount,invoice_value,scheme_per,scheme_amt,subtotal,
     master_data_id, master_data,taxable_value,cgst_value,sgst_value,igst_value,base_price,profit_value)
    VALUES
    ('$transaction_number', '$invoice_no', '$bill_date', $supplier_id, '$account_name', '$place_of_supply',
     $product_id, '$product_name', '$batch_no', '$expiry', $unit_price, '$gstin_number',
     $tax_percent, $tax_value, $purchase_price, $profit_per, $sale_price,
     $cases, $pieces, $free_cases, $free_pieces, $total_pieces, $mrp, '$hsn_code', '$uom', NOW(), NOW(),
     $invoice_taxable,$tax_total,'$invoice_disc_per',$invoice_disc_amt, $invoice_additional_charges, $adjust_amount, $invoice_value,$scheme_per,$scheme_amt,$subtotal,
     ".($masterdata_id !== null ? $masterdata_id : "NULL").", ".($masterdata_value !== null ? "'$masterdata_value'" : "NULL").", $taxable_value,$cgst_value,$sgst_value,$igst_value,$base_price,$profit_value)";

    if (!$conn->query($item_query)) {
        throw new Exception('Insert store_details failed: ' . $conn->error . ' | Query: ' . $item_query);
    }
}

    // Insert single header record into transactions_list with transaction_number
    $billing_address = $conn->real_escape_string($data['billing_address'] ?? '');
    $delivery_address = $conn->real_escape_string($data['delivery_address'] ?? '');
    $remark = $conn->real_escape_string($data['remark'] ?? '');
    $payment_mode = $conn->real_escape_string($data['payment_mode'] ?? '');
    $payment_mode_type = 'Credit'; // ADD THIS LINE
    $invoice_disc_per = floatval($data['invoice_disc_per'] ?? 0);
    $gstin_number = $conn->real_escape_string($data['gstin_number'] ?? '');
    $mobile = $conn->real_escape_string($data['customer_mobile'] ?? '');
    $account_name = $conn->real_escape_string($data['customer_name'] ?? '');
    $customer_id = intval($data['customer_id'] ?? 0);
    $invoice_cgst_amt = floatval($data['invoice_cgst_amt'] ?? 0);
    $invoice_sgst_amt = floatval($data['invoice_sgst_amt'] ?? 0);
    $invoice_igst_amt = floatval($data['invoice_igst_amt'] ?? 0);

    // MODIFY THESE TWO LINES - GET FROM FRONTEND
    $updated_by_id = intval($data['updated_by_id'] ?? 0);
    $updated_by_name = ''; // You can fetch the name based on ID 



    // After: $payment_mode_type = 'Credit'; // ADD THIS LINE

// // Default values
// $masterdata_id = null;
// $masterdata_value = null;

// // If payment_mode_type is Credit, get the id and value for "purchases"
// if (strtolower($payment_mode_type) === 'credit') {
//     $result = $conn->query("SELECT id, masterdata_id FROM masterdata WHERE masterdata_id = 'purchases' LIMIT 1");
//     if ($result && $row = $result->fetch_assoc()) {
//         $masterdata_id = $row['id'];
//         $masterdata_value = $row['masterdata_id'];
//     }
// }




    $trans_query = "INSERT INTO transactions_list
    (transaction_number, invoice_no, invoice_date, place_of_supply, billing_adress, delivery_adress, payment_mode,payment_mode_type,master_data_id,master_data,
     paid_amount, invoice_taxable, gstin_number, customer_mobile, customer_name, invoice_disc_per,
     invoice_disc_amt, invoice_additional_charges, adjust_amount, invoice_value, 
     invoice_tax_amt, remark, created_date, created_date_time,
     customer_id,invoice_cgst_amt,invoice_sgst_amt,invoice_igst_amt,updated_by_id,updated_by_name)
    VALUES
    ('$transaction_number', '$invoice_no', '$bill_date', '$place_of_supply', '$billing_address', '$delivery_address', '$payment_mode','$payment_mode_type', ".($masterdata_id !== null ? $masterdata_id : "NULL").", ".($masterdata_value !== null ? "'$masterdata_value'" : "NULL").", 
     $paid_amount, $invoice_taxable, '$gstin_number', '$mobile', '$account_name', $invoice_disc_per,
     $invoice_disc_amt, $invoice_additional_charges, $adjust_amount, $invoice_value,
     $tax_total, '$remark', NOW(), NOW(), $customer_id, $invoice_cgst_amt, $invoice_sgst_amt, $invoice_igst_amt, $updated_by_id, '$updated_by_name')"; // ADD THESE VALUES)";

    if (!$conn->query($trans_query)) {
        throw new Exception('Insert transactions_list failed: ' . $conn->error);
    }

    $response['status'] = 'success';
    $response['message'] = 'Purchase saved successfully';
    $response['transaction_number'] = $transaction_number;

} catch (Exception $e) {
    $response['status'] = 'error';
    $response['message'] = $e->getMessage();
}

echo json_encode($response);
$conn->close();
?>