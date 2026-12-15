<?php
header('Content-Type: application/json');

// Test with sample data
$data = [
    'invoice_no' => '123',
    'bill_date' => '2025-12-10',
    'supplier_id' => '1',
    'account_name' => 'Test Supplier',
    'place_of_supply' => 'Andhra Pradesh',
    'billing_address' => 'test address',
    'delivery_address' => 'test address',
    'mobile' => '9999999999',
    'gstin_number' => '12345678901',
    'discount' => 0,
    'extra_charges' => 0,
    'adjustment_amount' => 0,
    'invoice_value' => 0,
    'remark' => '',
    'items' => [
        [
            'product_id' => '1',
            'product_name' => 'Test Product',
            'batch_no' => 'BATCH001',
            'expiry' => '2025-12-31',
            'unit_price' => 100,
            'base_price' => 100,
            'tax' => 10,
            'purchase_price' => 90,
            'profit_per' => 10,
            'sale_price' => 110,
            'selling_price' => 110,
            'cases' => 1,
            'pieces' => 0,
            'free_cases' => 0,
            'free_pieces' => 0,
            'mrp' => 120,
            'hsn_code' => '123456',
            'unit' => 'box',
            'discount' => 0
        ]
    ]
];

echo json_encode([
    'status' => 'success',
    'message' => 'Sample payload structure validated',
    'payload' => $data,
    'json_encoded' => json_encode($data),
    'json_length' => strlen(json_encode($data))
]);
?>
