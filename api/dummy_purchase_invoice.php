<?php
include 'db.php';

if (!isset($_GET['transaction_number'])) {
    die("Transaction number missing");
}

$txn = $conn->real_escape_string($_GET['transaction_number']);

/* =========================
   COMPANY DETAILS
========================= */
$company = $conn->query("
    SELECT *
    FROM company
    WHERE status = 0
    LIMIT 1
")->fetch_assoc();

if (!$company) {
    die("Company details not found");
}

/* =========================
   HEADER (transactions_list)
========================= */
$header = $conn->query("
    SELECT *
    FROM transactions_list
    WHERE transaction_number = '$txn'
")->fetch_assoc();

if (!$header) {
    die("Invoice not found");
}

/* =========================
   ITEMS (store_details)
========================= */
$itemRes = $conn->query("
    SELECT *
    FROM store_details
    WHERE transaction_number = '$txn'
");

/* =========================
   CALCULATIONS
========================= */
$items = [];
$taxable = 0;
$totalTax = 0;

while ($row = $itemRes->fetch_assoc()) {
    $taxable += (float)$row['taxable_value'];
    $totalTax += (float)$row['tax_value'];
    
    $items[] = $row;
}

// $netAmount = round($taxable + $totalTax + (float)$header['invoice_additional_charges'], 2);
$netAmount = round($taxable + $totalTax + (float)$header['invoice_additional_charges'] - (float)$header['invoice_disc_amt'], 2);

// Helper function to convert amount to words (simple version)
function amountInWords($number) {
    // You can replace this with a more robust number-to-words function if needed
    return strtoupper(trim(preg_replace('/\s+/', ' ', ucwords(num2words($number)))));
}

// Dummy num2words function for demonstration (replace with your own if needed)
function num2words($number) {
    $no = floor($number);
    $point = round($number - $no, 2) * 100;
    $hundred = null;
    $digits_1 = strlen($no);
    $i = 0;
    $str = array();
    $words = array(
        0 => '', 1 => 'one', 2 => 'two',
        3 => 'three', 4 => 'four', 5 => 'five', 6 => 'six',
        7 => 'seven', 8 => 'eight', 9 => 'nine',
        10 => 'ten', 11 => 'eleven', 12 => 'twelve',
        13 => 'thirteen', 14 => 'fourteen', 15 => 'fifteen',
        16 => 'sixteen', 17 => 'seventeen', 18 => 'eighteen',
        19 => 'nineteen', 20 => 'twenty', 30 => 'thirty',
        40 => 'forty', 50 => 'fifty', 60 => 'sixty',
        70 => 'seventy', 80 => 'eighty', 90 => 'ninety'
    );
    $digits = array('', 'hundred', 'thousand', 'lakh', 'crore');
    while ($i < $digits_1) {
        $divider = ($i == 2) ? 10 : 100;
        $number = floor($no % $divider);
        $no = floor($no / $divider);
        $i += ($divider == 10) ? 1 : 2;
        if ($number) {
            $plural = (($counter = count($str)) && $number > 9) ? 's' : null;
            $hundred = ($counter == 1 && $str[0]) ? ' and ' : null;
            $str[] = ($number < 21) ? $words[$number] .
                " " . $digits[$counter] . $plural . " " . $hundred
                : $words[floor($number / 10) * 10]
                . " " . $words[$number % 10] . " " . $digits[$counter] . $plural . " " . $hundred;
        } else $str[] = null;
    }
    $str = array_reverse($str);
    $result = implode('', $str);
    if ($point) {
        $result .= " and " . $words[$point / 10] . " " . $words[$point % 10] . " paise";
    }
    return ucwords($result . " only");
}
?>
<!DOCTYPE html>
<html>
<head>
<title>Purchase Invoice</title>
<style>
body { font-family: Arial; font-size: 13px; }
table { width:100%; border-collapse: collapse; }
td, th { border:1px solid #000; padding:4px; vertical-align:top; }
.center { text-align:center; }
.right { text-align:right; }
.bold { font-weight:bold; }
.no-border td { border:none; }
.btn {
    padding:10px 25px;
    background:#4CAF50;
    color:#fff;
    border:none;
    cursor:pointer;
    margin:5px;
}



/* ...existing code... */
.header-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
}
.header-cell {
    padding: 0;
    border: none;
}
.company-box {
    border: 2px double #000;
    padding: 10px 0;
    text-align: center;
    background: #fff;
}
.company-name {
    font-size: 22px;
    font-weight: bold;
    letter-spacing: 1px;
    margin-bottom: 2px;
}
.company-details {
    font-size: 13px;
    margin-bottom: 2px;
}
.invoice-title {
    font-size: 16px;
    font-weight: bold;
    margin-top: 4px;
    letter-spacing: 2px;
}
</style>
</head>

<body>

<!-- ================= HEADER ================= -->
<table class="header-table">
<tr>
    <td class="header-cell">
        <div class="company-box">
            <div class="company-name"><?= strtoupper($company['company_name']) ?></div>
            <div class="company-details">
                <?= $company['adress'] ?>, <?= $company['city'] ?>, <?= $company['state'] ?><br>
                GSTIN: <?= $company['gstin_number'] ?><br>
                Mobile: <?= $company['proprietor_mobile'] ?> | Drug License: <?= $company['drug_license'] ?>
            </div>
            <div class="invoice-title">TAX INVOICE</div>
        </div>
    </td>
</tr>
</table>

<!-- ================= INVOICE INFO ================= -->
<table>
<tr>
<td width="50%">
<b>GSTIN :</b> <?= $header['gstin_number'] ?><br>
<b>Invoice No :</b> <?= $header['invoice_no'] ?><br>
<b>Invoice Date :</b> <?= $header['invoice_date'] ?>
</td>
<td width="50%">
<b>Place of supply :</b> <?= $header['place_of_supply'] ?><br>
<b>BillType :</b> <?= $header['payment_mode_type'] ?><br>
</td>
</tr>
<tr>
<td>
<b>Billed To</b><br>
<?= $header['customer_name'] ?><br>
<?= $header['billing_adress'] ?><br>
<?= $company['state'] ?>
</td>
<td>
<b>Shipped To</b><br>
<?= $header['customer_name'] ?><br>
<?= $header['delivery_adress'] ?><br>
<?= $company['state'] ?>
</td>
</tr>
</table>

<!-- ================= ITEMS ================= -->
<table class="center">
<tr class="bold">
<th>SL.</th>
<th>DESC; GOODS</th>
<th>HSN CODE</th>
<th>RATE</th>
<th>TAX %</th>
<th>CESS %</th>
<th>PRATE<br>Amount</th>
<th>QTY<br>C/P</th>
<th>F.QTY<br>C/P</th>
<th>TOTAL<br>Amount</th>
</tr>
<?php $i=1; foreach($items as $row): ?>
<tr>
<td><?= $i++ ?></td>
<td><?= $row['product_name'] ?></td>
<td><?= $row['hsn_code'] ?></td>
<td><?= number_format($row['unit_price'],2) ?></td>
<td><?= number_format($row['tax'],2) ?></td>
<td><?= number_format($row['cess'] ?? 0,2) ?></td>
<td><?= number_format($row['sale_price'],2) ?></td>
<td><?= $row['cases'] ?>/<?= $row['pieces'] ?></td>
<td><?= $row['free_cases'] ?>/<?= $row['free_pieces'] ?></td>
<td><?= number_format($row['subtotal'],2) ?></td>
</tr>
<?php endforeach; ?>
<tr class="bold">
<td colspan="9" class="right">TOTAL :</td>
<td>
    <?php
    $totalAmount = 0;
    foreach ($items as $row) {
        $totalAmount += (float)$row['subtotal'];
    }
    echo number_format($totalAmount, 2);
    ?>
</td>
</tr>
</table>

<!-- ================= SUMMARY ================= -->
<table>
<tr>
<td width="65%">
<b>AMOUNT CHARGABLE (In words)</b><br>
<?= amountInWords($netAmount) ?><br><br>

<b>BANK :</b> <?= $company['bank'] ?><br>
<b>IFSC CODE :</b> <?= $company['ifsc_code'] ?><br>
<b>A/C :</b> <?= $company['account_number'] ?><br>
Subject to <?= strtoupper($company['city']) ?> Jurisdiction Only. [Above Prices Incl., OF TAXES]
</td>
<td width="35%">
<table>
<tr><td>Tax</td><td><?= number_format($row['tax'] ?? 0,2) ?></td></tr>
<tr><td>Taxable</td><td><?= number_format($taxable,2) ?></td></tr>
<tr><td>Tax Amt</td><td><?= number_format($totalTax,2) ?></td></tr>
<tr><td>cess Amt</td><td><?= number_format($row['cess'] ?? 0,2) ?></td></tr>
<tr><td>Adjustment amount</td><td><?= number_format($header['invoice_additional_charges'],2) ?></td></tr>
<tr><td>Discount</td><td><?= number_format($header['invoice_disc_amt'],2) ?></td></tr>
</table>
<br>
<span class="bold" style="font-size:18px;">Net Receivable  : <?= number_format($netAmount,2) ?></span>
</td>
</tr>
</table>

<!-- ================= FOOTER ================= -->
<table>
<tr>
<td width="65%">
<b>Declaration:</b><br>
We declare this invoice shows the actual price of the goods, described and all the particulars are true and correct
</td>
<td width="35%" class="right bold">
FOR <?= strtoupper($company['company_name']) ?><br><br>
Authorized Signature
</td>
</tr>
</table>

<br>
<div class="center">
<button class="btn" onclick="window.print()">PRINT</button>
<button class="btn" onclick="window.history.back()">BACK</button>
</div>
</body>
</html>