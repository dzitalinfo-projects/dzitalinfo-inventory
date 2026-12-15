<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once __DIR__ . "/db.php";

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['next_bill'])) {

    $year = "VAP";
    $month = date("m");

   $res = $conn->query("
    SELECT IFNULL(MAX(id), 0) + 1 AS next_id
    FROM service_bills
");

$row  = $res->fetch_assoc();
$next = $row['next_id'];


    $bill = $year . "/".$month . "/" . str_pad($next, 3, "0", STR_PAD_LEFT);

    echo json_encode(["bill_no" => $bill]);
    exit;
}



/* ================= POST ================= */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $data = json_decode(file_get_contents("php://input"), true);

    $tests  = $data['tests'] ?? '';
    $issues = $data['issue_category'] ?? '';

    $amount = (!empty($data['amount']) && is_numeric($data['amount']))
        ? (float)$data['amount']
        : 0.0;

    $vaccinations = (isset($data['vaccinations']) && is_array($data['vaccinations']))
        ? $data['vaccinations']
        : [];

    $conn->begin_transaction();

    try {

        /* ================= UPDATE ================= */
        if (!empty($data['trans_num'])) {
			
			$trans_num=$data['trans_num'];
			if($data['send_method']==1 || $data['send_method']==3)
		{
	
			//sms code start
			
					// ✅ Call the SMS API from backend
			$smsApiUrl = "https://dzitalinfo.com/whatsapp-sms-api/send-sms?".http_build_query(['customer_mobile' => $data['customer_mobile'],'customer_name' => $data['customer_name'],'to_sms' => "service-bill-invoice",'transaction_number' => $trans_num,'msg_from' => "vizag-animal-pharmacy"]);
			
			// Use cURL to call the API
			$ch = curl_init();
			curl_setopt($ch, CURLOPT_URL, $smsApiUrl);
			curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
			curl_setopt($ch, CURLOPT_TIMEOUT, 30);
			curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			$error = curl_error($ch);
			curl_close($ch);

			
			//sms code end
		
		}
		 sleep(10); // 10 seconds gap
			if($data['send_method']==2 || $data['send_method']==3)
		{

			//sms code start
			
					// ✅ Call the SMS API from backend
			$smsApiUrl = "https://dzitalinfo.com/whatsapp-sms-api/send-sms?".http_build_query(['customer_mobile' => $data['customer_mobile'],'customer_name' => $data['customer_name'],'to_sms' => "service-bill-pdf",'transaction_number' => $trans_num,'msg_from' => "vizag-animal-pharmacy"]);
			
			// Use cURL to call the API
			$ch = curl_init();
			curl_setopt($ch, CURLOPT_URL, $smsApiUrl);
			curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
			curl_setopt($ch, CURLOPT_TIMEOUT, 30);
			curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			$error = curl_error($ch);
			curl_close($ch);

			
			//sms code end
		
		}

            $stmt = $conn->prepare("
                UPDATE service_bills SET
                  bill_no=?, amount=?, doctor_name=?, specie_name=?,
                  patient_name=?, gender=?, breed_name=?, date_of_birth=?,
                  age=?, body_weight=?, tests=?, issue_category=?, date=?,
                  customer_name=?, customer_mobile=?, customer_address=?,
                  observation=?, diagnosis=?, treatment=?, followup=?, followup_date=?
                WHERE trans_num=?
            ");

           $stmt->bind_param(
    "sdssssssssssssssssssss", // ✅ 21 types (extra 's' added)
    $data['bill_no'],
    $amount,
    $data['doctor_name'],
    $data['specie_name'],
    $data['patient_name'],
    $data['gender'],
    $data['breed_name'],
    $data['date_of_birth'],
    $data['age'],
    $data['body_weight'],
    $tests,
    $issues,
    $data['date'],
    $data['customer_name'],
    $data['customer_mobile'],
    $data['customer_address'],
    $data['observation'],
    $data['diagnosis'],
    $data['treatment'],
    $data['followup'],
    $data['followup_date'],
    $data['trans_num'] // ✅ NOW MATCHED
);
 $trans_num = $data['trans_num'];

        } 
        /* ================= INSERT ================= */
        else {
			

          $trans_num = "TRX" . time();
$bill_no= $data['bill_no'];

		
		if($data['send_method']==1 || $data['send_method']==3)
		{

			//sms code start
			
					// ✅ Call the SMS API from backend
			$smsApiUrl = "https://dzitalinfo.com/whatsapp-sms-api/send-sms?".http_build_query(['customer_mobile' => $data['customer_mobile'],'customer_name' => $data['customer_name'],'to_sms' => "service-bill-invoice",'transaction_number' => $trans_num,'msg_from' => "vizag-animal-pharmacy"]);
			
			// Use cURL to call the API
			$ch = curl_init();
			curl_setopt($ch, CURLOPT_URL, $smsApiUrl);
			curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
			curl_setopt($ch, CURLOPT_TIMEOUT, 30);
			curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			$error = curl_error($ch);
			curl_close($ch);

			
			//sms code end
		
		}
		 sleep(10); // 10 seconds gap
			if($data['send_method']==2 || $data['send_method']==3)
		{

			//sms code start
			
					// ✅ Call the SMS API from backend
			$smsApiUrl = "https://dzitalinfo.com/whatsapp-sms-api/send-sms?".http_build_query(['customer_mobile' => $data['customer_mobile'],'customer_name' => $data['customer_name'],'to_sms' => "service-bill-pdf",'transaction_number' => $trans_num,'msg_from' => "vizag-animal-pharmacy"]);
			
			// Use cURL to call the API
			$ch = curl_init();
			curl_setopt($ch, CURLOPT_URL, $smsApiUrl);
			curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
			curl_setopt($ch, CURLOPT_TIMEOUT, 30);
			curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			$error = curl_error($ch);
			curl_close($ch);

			
			//sms code end
		
		}

          $check = $conn->prepare("SELECT id FROM service_bills WHERE bill_no=?");
$check->bind_param("s", $bill_no);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
 //  echo json_encode(["success"=>false,"message"=>"Duplicate Bill Number"]);
 //  exit;
}


$stmt = $conn->prepare("
    INSERT INTO service_bills (
      trans_num, bill_no, amount, doctor_name,
      specie_name, patient_name, gender, breed_name,
      date_of_birth, age, body_weight, tests,
      issue_category, date, customer_name,
      customer_mobile, customer_address, observation,
      diagnosis, treatment, followup,followup_date
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
");

$stmt->bind_param(
    "ssdsssssssssssssssssss",
    $trans_num,
    $data['bill_no'],
    $amount,
    $data['doctor_name'],
    $data['specie_name'],
    $data['patient_name'],
    $data['gender'],
    $data['breed_name'],
    $data['date_of_birth'],
    $data['age'],
    $data['body_weight'],
    $tests,
    $issues,
    $data['date'],
    $data['customer_name'],
    $data['customer_mobile'],
    $data['customer_address'],
    $data['observation'],
    $data['diagnosis'],
    $data['treatment'],
    $data['followup'],
    $data['followup_date']
);

        }

        if (!$stmt->execute()) {
            throw new Exception($stmt->error);
        }

        /* ================= SERVICE BILL PHOTOS ================= */

// delete old photos if updating
$pdel = $conn->prepare("DELETE FROM service_bill_photos WHERE trans_num=?");
$pdel->bind_param("s", $trans_num);
$pdel->execute();

$photoStmt = $conn->prepare("
INSERT INTO service_bill_photos
(trans_num,file_name,file_path,file_type,file_size)
VALUES (?,?,?,?,?)
");

$files = [
    $data['file1'] ?? null,
    $data['file2'] ?? null,
    $data['file3'] ?? null,
    $data['file4'] ?? null,
    $data['file5'] ?? null
];

foreach ($files as $path) {

    if (!$path) continue;   // ✅ optional files

    $fileName = basename($path);
    $ext = pathinfo($path, PATHINFO_EXTENSION);

    $fileType = strtolower($ext) === 'pdf' ? 'pdf' : 'image';
    $fileSize = 0;

    $photoStmt->bind_param(
        "ssssi",
        $trans_num,
        $fileName,
        $path,
        $fileType,
        $fileSize
    );

    if (!$photoStmt->execute()) {
        throw new Exception($photoStmt->error);
    }
}


        /* ================= VACCINATIONS ================= */

        $del = $conn->prepare(
            "DELETE FROM service_vaccinations WHERE trans_num=?"
        );
        $del->bind_param("s", $trans_num);
        $del->execute();

        if (!empty($vaccinations)) {

            $vstmt = $conn->prepare("
                INSERT INTO service_vaccinations
                (trans_num, vaccine_category_id, vaccine_name, vaccination_date, reminder_dates)
                VALUES (?, ?, ?, ?, ?)
            ");

            foreach ($vaccinations as $v) {

                if (empty($v['vaccine_name'])) continue;

                $vaccination_date = $v['vaccination_date'] ?? null;
                $reminder_dates   = $v['reminder_dates'] ?? null;

                $vstmt->bind_param(
                    "sssss",
                    $trans_num,
                    $v['vaccine_category_id'],
                    $v['vaccine_name'],
                    $vaccination_date,
                    $reminder_dates
                );

                if (!$vstmt->execute()) {
                    throw new Exception($vstmt->error);
                }
            }
        }

        $conn->commit();

        echo json_encode([
            "success"   => true,
            "trans_num" => $trans_num
        ]);
        exit;

      }  catch (Exception $e) {

    $conn->rollback();

    echo json_encode([
        "success" => false,
        "message" => "MYSQL ERROR: " . $e->getMessage()
    ]);
    exit;
}
}

/* ================= GET BY TRANS NUM ================= */
if (isset($_GET['trans_num'])) {

    $stmt = $conn->prepare(
        "SELECT * FROM service_bills WHERE trans_num=?"
    );
    $stmt->bind_param("s", $_GET['trans_num']);
    $stmt->execute();
    $bill = $stmt->get_result()->fetch_assoc();

    if ($bill) {

    $pstmt = $conn->prepare("
  SELECT file_name, file_path, file_type
  FROM service_bill_photos
  WHERE trans_num = ?
");
$pstmt->bind_param("s", $_GET['trans_num']);
$pstmt->execute();

$bill['photos'] = $pstmt->get_result()->fetch_all(MYSQLI_ASSOC);


        $vstmt = $conn->prepare("
            SELECT vaccine_category_id, vaccine_name, vaccination_date, reminder_dates
            FROM service_vaccinations
            WHERE trans_num=?
        ");
        $vstmt->bind_param("s", $_GET['trans_num']);
        $vstmt->execute();

        $bill['vaccinations'] =
            $vstmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    echo json_encode($bill ?: []);
    exit;
}

/* ================= GET ALL ================= */
/* ================= GET WITH DATE FILTER ================= */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $from_date = $_GET['from_date'] ?? null;
    $to_date   = $_GET['to_date'] ?? null;

    // ✅ If date range provided
    if (!empty($from_date) && !empty($to_date)) {

        $stmt = $conn->prepare("
            SELECT * FROM service_bills
            WHERE date BETWEEN ? AND ?
            ORDER BY date DESC
        ");
        $stmt->bind_param("ss", $from_date, $to_date);
        $stmt->execute();

        $result = $stmt->get_result();

    } 
    // ✅ Otherwise load all (fallback)
    else {
        $result = $conn->query(
            "SELECT * FROM service_bills ORDER BY id DESC"
        );
    }

    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }

    echo json_encode($rows);
    $conn->close();
    exit;
}
$conn->close();   

?>     