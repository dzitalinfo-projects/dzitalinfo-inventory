<?php
// filepath: get_purchase_details.php

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'db.php';

$response = ['status' => 'error', 'data' => null, 'message' => ''];

try {
    if (!isset($_GET['id']) || empty($_GET['id'])) {
        throw new Exception('Purchase ID is required');
    }

    $id = intval($_GET['id']);

    $query = "
        SELECT 
            id,
            transaction_number,
            invoice_no,
            invoice_date,
            place_of_supply,
            billing_adress as billing_address,
            delivery_adress as delivery_address,
            payment_mode,
            payment_mode_type,
            master_data_id,
            master_data,
            paid_amount,
            invoice_taxable,
            gstin_number,
            customer_mobile as mobile,
            customer_name as account_name,
            invoice_disc_per,
            invoice_disc_amt,
            invoice_additional_charges,
            adjust_amount as adjustment_amount,
            invoice_value,
            invoice_tax_amt,
            remark,
            customer_id,
            invoice_cgst_amt,
            invoice_sgst_amt,
            invoice_igst_amt
        FROM transactions_list 
        WHERE id = $id 
        LIMIT 1
    ";

    $result = $conn->query($query);

    if (!$result) {
        throw new Exception('Query failed: ' . $conn->error);
    }

    if ($result->num_rows === 0) {
        throw new Exception('Purchase not found');
    }

    $purchase = $result->fetch_assoc();
    $transaction_number = $purchase['transaction_number'];

  
// Around line 90, in the items query:

$items_query = "
    SELECT 
        id,
        product_id,
        product_name,
        batch_number as batch,  -- CHANGED: from 'batch_no' to 'batch'
        exp_date as expiry,
        unit_price,
        tax,
        tax_value,
        purchase_price,
        cases,
        pieces,
        free_cases,
        free_pieces,
        total_pieces,
        mrp,
        hsn_code,
        uom as unit,
        scheme_per as discount,
        scheme_amt,
        subtotal,
        profit_per as profit,
        sale_price as selling_price,
        base_price,
        taxable_value,
        cgst_value,
        sgst_value,
        igst_value
    FROM store_details 
    WHERE transaction_number = '$transaction_number'
    ORDER BY id ASC
";
    $itemsResult = $conn->query($items_query);

    if (!$itemsResult) {
        throw new Exception('Items query failed: ' . $conn->error);
    }

    $items = [];
    while ($row = $itemsResult->fetch_assoc()) {
        $row['product_id'] = (int)$row['product_id'];
        $row['unit_price'] = (float)$row['unit_price'];
        $row['tax'] = (float)$row['tax'];
        $row['purchase_price'] = (float)$row['purchase_price'];
        $row['cases'] = (float)$row['cases'];
        $row['pieces'] = (float)$row['pieces'];
        $row['free_cases'] = (float)$row['free_cases'];
        $row['free_pieces'] = (float)$row['free_pieces'];
        $row['mrp'] = (float)$row['mrp'];
        $row['discount'] = (float)$row['discount'];
        $row['subtotal'] = (float)$row['subtotal'];
        $row['profit'] = (float)$row['profit'];
        $row['selling_price'] = (float)$row['selling_price'];
        $row['base_price'] = (float)$row['base_price'];
        
        $items[] = $row;
    }

    $purchase['id'] = (int)$purchase['id'];
    $purchase['customer_id'] = (int)$purchase['customer_id'];
    $purchase['paid_amount'] = (float)$purchase['paid_amount'];
    $purchase['invoice_taxable'] = (float)$purchase['invoice_taxable'];
    $purchase['invoice_disc_per'] = (float)$purchase['invoice_disc_per'];
    $purchase['invoice_disc_amt'] = (float)$purchase['invoice_disc_amt'];
    $purchase['invoice_additional_charges'] = (float)$purchase['invoice_additional_charges'];
    $purchase['adjustment_amount'] = (float)$purchase['adjustment_amount'];
    $purchase['invoice_value'] = (float)$purchase['invoice_value'];
    $purchase['invoice_tax_amt'] = (float)$purchase['invoice_tax_amt'];
    $purchase['invoice_cgst_amt'] = (float)$purchase['invoice_cgst_amt'];
    $purchase['invoice_sgst_amt'] = (float)$purchase['invoice_sgst_amt'];
    $purchase['invoice_igst_amt'] = (float)$purchase['invoice_igst_amt'];

    $purchase['items'] = $items;
    $purchase['bill_type'] = $purchase['payment_mode'];
    $purchase['supplier_id'] = $purchase['customer_id'];

    $response['status'] = 'success';
    $response['data'] = $purchase;

} catch (Exception $e) {
    $response['status'] = 'error';
    $response['message'] = $e->getMessage();
}

echo json_encode($response);
if (isset($conn)) {
    $conn->close();
}
?>