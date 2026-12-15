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

include 'db.php';



$response = ['status' => 'error', 'message' => ''];

try {

    /* -------------------- READ INPUT -------------------- */
    $data = json_decode(file_get_contents('php://input'), true);

    if (
        !$data ||
        !isset($data['id']) ||
        empty($data['id']) ||
        !isset($data['items']) ||
        empty($data['items'])
    ) {
        throw new Exception('Invalid JSON data or missing purchase ID/items');
    }

    $id = intval($data['id']);

    /* -------------------- FETCH TRANSACTION NUMBER -------------------- */
    $txnRes = $conn->query(
        "SELECT transaction_number 
         FROM transactions_list 
         WHERE id = $id 
         LIMIT 1"
    );

    if (!$txnRes || $txnRes->num_rows === 0) {
        throw new Exception("Transaction not found for ID: $id");
    }

    $txnRow = $txnRes->fetch_assoc();
    $transaction_number = $conn->real_escape_string($txnRow['transaction_number']);


    // 🔥 FALLBACK: if master_data not sent from frontend, get existing value
if (empty($data['master_data'])) {
    $prevMD = $conn->query("
        SELECT master_data_id, master_data
        FROM transactions_list
        WHERE transaction_number = '$transaction_number'
        LIMIT 1
    ");

    if ($prevMD && $row = $prevMD->fetch_assoc()) {
        $masterdata_id = $row['master_data_id'];
        $masterdata_value = $row['master_data'];
    }
}


    /* -------------------- BEGIN TRANSACTION -------------------- */
    $conn->begin_transaction();

    /* -------------------- MASTER DATA -------------------- */
    $master_data_from_frontend = $conn->real_escape_string($data['master_data'] ?? 'purchases');
   

    if (!empty($data['master_data'])) {

    $mdRes = $conn->query(
        "SELECT id, masterdata_id 
         FROM masterdata 
         WHERE masterdata_id = '$master_data_from_frontend' 
         LIMIT 1"
    );

    if ($mdRes && $mdRow = $mdRes->fetch_assoc()) {
        $masterdata_id = $mdRow['id'];
        $masterdata_value = $mdRow['masterdata_id'];
    }
}


    /* -------------------- UPDATE transactions_list -------------------- */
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
    $tax_total = floatval($data['invoice_tax_amt'] ?? 0);

    $invoice_cgst_amt = floatval($data['invoice_cgst_amt'] ?? 0);
    $invoice_sgst_amt = floatval($data['invoice_sgst_amt'] ?? 0);
    $invoice_igst_amt = floatval($data['invoice_igst_amt'] ?? 0);

    $billing_address = $conn->real_escape_string($data['billing_address'] ?? '');
    $delivery_address = $conn->real_escape_string($data['delivery_address'] ?? '');
    $remark = $conn->real_escape_string($data['remark'] ?? '');
    $payment_mode = $conn->real_escape_string($data['payment_mode'] ?? '');
    $payment_mode_type = 'Credit';

    $invoice_disc_per = floatval($data['invoice_disc_per'] ?? 0);
    $gstin_number = $conn->real_escape_string($data['gstin_number'] ?? '');
    $mobile = $conn->real_escape_string($data['customer_mobile'] ?? '');
    $account_name = $conn->real_escape_string($data['customer_name'] ?? '');
    // $customer_id = intval($data['customer_id'] ?? 0);
    $customer_id = isset($data['customer_id']) && intval($data['customer_id']) > 0
    ? intval($data['customer_id'])
    : null;


    // ✅ PRESERVE PREVIOUS customer_id IF NOT SENT FROM FRONTEND
if ($customer_id === null) {
    $prevCust = $conn->query("
        SELECT customer_id 
        FROM transactions_list 
        WHERE transaction_number = '$transaction_number'
        LIMIT 1
    ");
    if ($prevCust && $row = $prevCust->fetch_assoc()) {
        $customer_id = intval($row['customer_id']);
    } else {
        $customer_id = 0;
    }
}

    $updated_by_id = intval($data['updated_by_id'] ?? 0);

    $updateTxn = "
        UPDATE transactions_list SET
            invoice_no = '$invoice_no',
            invoice_date = '$bill_date',
            
            place_of_supply = '$place_of_supply',
            billing_adress = '$billing_address',
            delivery_adress = '$delivery_address',
            payment_mode = '$payment_mode',
            payment_mode_type = '$payment_mode_type',
            master_data_id = " . ($masterdata_id ?? "NULL") . ",
            master_data = " . ($masterdata_value ? "'$masterdata_value'" : "NULL") . ",
            paid_amount = $paid_amount,
            invoice_taxable = $invoice_taxable,
            gstin_number = '$gstin_number',
            customer_mobile = '$mobile',
            customer_name = '$account_name',
            invoice_disc_per = $invoice_disc_per,
            invoice_disc_amt = $invoice_disc_amt,
            invoice_additional_charges = $invoice_additional_charges,
            adjust_amount = $adjust_amount,
            invoice_value = $invoice_value,
            invoice_tax_amt = $tax_total,
            remark = '$remark',
            customer_id = $customer_id,
            invoice_cgst_amt = $invoice_cgst_amt,
            invoice_sgst_amt = $invoice_sgst_amt,
            invoice_igst_amt = $invoice_igst_amt,
            updated_by_id = $updated_by_id
        WHERE transaction_number = '$transaction_number'
    ";

    if (!$conn->query($updateTxn)) {
        throw new Exception('Update transactions_list failed: ' . $conn->error);
    }

    /* -------------------- DELETE OLD ITEMS -------------------- */
    if (!$conn->query(
        "DELETE FROM store_details WHERE transaction_number = '$transaction_number'"
    )) {
        throw new Exception('Delete store_details failed: ' . $conn->error);
    }

    /* -------------------- INSERT NEW ITEMS -------------------- */
    foreach ($data['items'] as $item) {

        $product_id = intval($item['product_id'] ?? 0);
        $product_name = $conn->real_escape_string($item['product_name'] ?? '');
        $batch_no = $conn->real_escape_string($item['batch_no'] ?? '');
        $expiry = $conn->real_escape_string($item['expiry'] ?? '');

        $cases = floatval($item['cases'] ?? 0);
        $pieces = floatval($item['pieces'] ?? 0);
        $free_cases = floatval($item['free_cases'] ?? 0);
        $free_pieces = floatval($item['free_pieces'] ?? 0);

            $mrp = floatval($item['mrp'] ?? 0);
    $hsn_code = $conn->real_escape_string($item['hsn_code'] ?? '');
        $scheme_per = floatval($item['discount'] ?? 0);
        $scheme_amt = floatval($item['scheme_amount'] ?? 0);
            $subtotal = floatval($item['subtotal'] ?? 0);
             $profit_per = floatval($item['profit_per'] ?? 0);
    $sale_price = floatval($item['sale_price'] ?? $item['selling_price'] ?? 0);


        $unit_price = floatval($item['unit_price'] ?? 0);
        $purchase_price = floatval($item['purchase_price'] ?? 0);
        $tax_percent = floatval($item['tax'] ?? 0);

        $paid_qty = $cases * $pieces;
        $free_qty = $free_cases * $free_pieces;
        $total_pieces = max(1, $paid_qty + $free_qty);

        $base_price = floatval($item['base_price'] ?? 0);
        $tax_value = ($base_price * $paid_qty * $tax_percent) / 100;
        $taxable_value = $paid_qty * $base_price;

        $cgst_value = 0;
        $sgst_value = 0;
        $igst_value = 0;

        if (strtolower(str_replace(' ', '', $place_of_supply)) === 'outstate') {
            $igst_value = $tax_value;
        } else {
            $cgst_value = $tax_value / 2;
            $sgst_value = $tax_value / 2;
        }

        $insertItem = "
            INSERT INTO store_details
            (transaction_number, invoice_no, invoice_date,  customer_id, customer_name,
             place_of_supply, product_id, product_name, batch_number, exp_date,
             unit_price, gstin_number, tax, tax_value, purchase_price,
             cases, pieces, free_cases, free_pieces, total_pieces,
             created_date, created_date_time,
             invoice_taxable, invoice_tax_amt,invoice_disc_per,invoice_disc_amt,invoice_additional_charges,hsn_code,mrp,scheme_per,scheme_amt,subtotal,profit_per, sale_price, 
             master_data_id, master_data,
             taxable_value, cgst_value, sgst_value, igst_value, base_price)
            VALUES
            ('$transaction_number', '$invoice_no', '$bill_date',
             $supplier_id, '$account_name',
             '$place_of_supply', $product_id, '$product_name', '$batch_no', '$expiry',
             $unit_price, '$gstin_number', $tax_percent, $tax_value, $purchase_price,
             $cases, $pieces, $free_cases, $free_pieces, $total_pieces,
             NOW(), NOW(),
             $invoice_taxable, $tax_total,'$invoice_disc_per',$invoice_disc_amt, $invoice_additional_charges,'$hsn_code',$mrp,$scheme_per,$scheme_amt,$subtotal,$profit_per, $sale_price,
             " . ($masterdata_id ?? "NULL") . ",
             " . ($masterdata_value ? "'$masterdata_value'" : "NULL") . ",
             $taxable_value, $cgst_value, $sgst_value, $igst_value, $base_price
            )
        ";

        if (!$conn->query($insertItem)) {
            throw new Exception('Insert store_details failed: ' . $conn->error);
        }
    }

    $conn->commit();

    $response['status'] = 'success';
    $response['message'] = 'Purchase updated successfully';
    $response['transaction_number'] = $transaction_number;

} catch (Exception $e) {

    if ($conn->errno) {
        $conn->rollback();
    }

    $response['status'] = 'error';
    $response['message'] = $e->getMessage();
}

echo json_encode($response);
$conn->close();
