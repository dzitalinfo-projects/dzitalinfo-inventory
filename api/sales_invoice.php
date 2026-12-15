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

// $netAmount = round($taxable + $totalTax + (float)$header['adjust_amount'], 2);
$netAmount = round($taxable + $totalTax + (float)$header['invoice_additional_charges'] - (float)$header['invoice_disc_amt'], 2);



function amountInWords($number)
{
    $number = round($number, 2);
    $no = floor($number);
    $point = round(($number - $no) * 100);

    $words = array(
        0 => '',
        1 => 'One',
        2 => 'Two',
        3 => 'Three',
        4 => 'Four',
        5 => 'Five',
        6 => 'Six',
        7 => 'Seven',
        8 => 'Eight',
        9 => 'Nine',
        10 => 'Ten',
        11 => 'Eleven',
        12 => 'Twelve',
        13 => 'Thirteen',
        14 => 'Fourteen',
        15 => 'Fifteen',
        16 => 'Sixteen',
        17 => 'Seventeen',
        18 => 'Eighteen',
        19 => 'Nineteen',
        20 => 'Twenty',
        30 => 'Thirty',
        40 => 'Forty',
        50 => 'Fifty',
        60 => 'Sixty',
        70 => 'Seventy',
        80 => 'Eighty',
        90 => 'Ninety'
    );

    $digits = array('', 'Hundred', 'Thousand', 'Lakh', 'Crore');
    $str = array();
    $i = 0;

    while ($no > 0) {
        $divider = ($i == 1) ? 10 : 100;
        $number = $no % $divider;
        $no = floor($no / $divider);
        $i += ($divider == 10) ? 1 : 2;

        if ($number) {
            $plural = (($counter = count($str)) && $number > 9) ? '' : '';
            $hundred = ($counter == 1 && $str[0]) ? ' and ' : '';
            $str[] = ($number < 21)
                ? $words[$number] . ' ' . $digits[$counter] . $plural . $hundred
                : $words[floor($number / 10) * 10] . ' ' .
                  $words[$number % 10] . ' ' . $digits[$counter] . $plural . $hundred;
        } else {
            $str[] = null;
        }
    }

    $result = implode('', array_reverse($str));
    $paise = ($point > 0)
        ? ' And ' . $words[floor($point / 10) * 10] . ' ' . $words[$point % 10] . ' Paise'
        : '';

    return strtoupper(trim($result . ' Rupees' . $paise . ' Only'));
}

?>

<!DOCTYPE html>
<html>
<head>
<title>Sales Invoice</title>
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
<b>BillType :</b> <?= ucfirst($header['payment_mode_type']) ?><br>
<b>Credit Bal :</b> <?= number_format($header['invoice_value'],2) ?>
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
<th>SL</th>
<th>DESC; GOODS</th>
<th>HSN</th>
<th>MRP</th>
<th>RATE</th>
<th>DISC%</th>
<th>TAX%</th>
<th>S.RATE</th>
<th>QTY</th>
<th>T.QTY</th>
<th>FREE</th>

<th>TAXABLE</th>
<th>TAX</th>
<th>TOTAL</th>
</tr>

<?php $i=1; foreach($items as $row): ?>
<tr>
<td><?= $i++ ?></td>
<td><?= $row['product_name'] ?></td>
<td><?= $row['hsn_code'] ?></td>
<td><?= number_format($row['mrp'],2) ?></td>
<td><?= number_format($row['unit_price'],2) ?></td>
<td><?= number_format($row['scheme_per'],2) ?></td>
<td><?= number_format($row['tax'],2) ?></td>
<td><?= number_format($row['sale_price'],2) ?></td>
<td><?= $row['cases'] ?>/<?= $row['pieces'] ?></td>
<td><?= $row['total_pieces'] ?></td>
<td><?= $row['free_cases'] ?>/<?= $row['free_pieces'] ?></td>
<td class="right"><?= number_format($row['taxable_value'],2) ?></td>
<td class="right"><?= number_format($row['tax_value'],2) ?></td>
<td class="right"><?= number_format($row['subtotal'],2) ?></td>

</tr>
<?php endforeach; ?>

<tr class="bold">
<td colspan="11" class="right">TOTAL</td>
<td class="right"><?= number_format($taxable,2) ?></td>
<td class="right"><?= number_format($totalTax,2) ?></td>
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
<b>IFSC :</b> <?= $company['ifsc_code'] ?><br>
<b>A/C :</b> <?= $company['account_number'] ?><br><br>

CGST : <?= number_format($header['invoice_cgst_amt'],2) ?> |
SGST : <?= number_format($header['invoice_sgst_amt'],2) ?> |
IGST : <?= number_format($header['invoice_igst_amt'],2) ?><br><br>

Subject to <?= strtoupper($company['city']) ?> Jurisdiction Only.
</td>

<td width="35%">
<table>
<tr><td>Taxable value</td><td class="right"><?= number_format($taxable,2) ?></td></tr>
<tr><td>GST amount</td><td class="right"><?= number_format($totalTax,2) ?></td></tr>
<tr><td>Adjustment</td><td class="right"><?= number_format($header['invoice_additional_charges'],2) ?></td></tr>
<tr><td>Discount</td><td class="right"><?= number_format($header['invoice_disc_amt'],2) ?></td></tr>
<tr class="bold">
<td>Net Receivable</td>
<td class="right"><?= number_format($netAmount,2) ?></td>
</tr>
</table>
</td>
</tr>
</table>

<!-- ================= FOOTER ================= -->
<table>
<tr>
<td width="65%">
<b>Declaration :</b><br>
We declare this invoice shows the actual price of the goods,
described and all the particulars are true and correct.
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
