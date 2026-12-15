            <?php 
			
//https://dzitalinfo.com/whatsapp-sms-api/send-sms?customer_mobile=9182851772&customer_name=yaswanth&bill_no=12345&amount=200&msg_from=vizag-animal-pharmacy		
			
$msg_from=$_GET['msg_from'];
if($msg_from=="vizag-animal-pharmacy")
{
//sms code starts

		$customer_mobile=$_GET['customer_mobile'];
		$customer_name=$_GET['customer_name'];
		$amount=$_GET['amount'];
		$bill_no=$_GET['bill_no'];

		// WhatsApp API credentials
		$user = "dzitalinfo";
		$password = "Hibujji@123";

		// Message details
		$mobile  = $customer_mobile;
		$message = "Hi ".$customer_name.",  Invoice Amount Rs.".$amount." raised against bill no.".$bill_no." VIZAG ANIMAL PHARMACY 9642046066";

		$type    = "203"; // WhatsApp route

		// Encode message
		$message = urlencode($message);

		// API URL
		$url = "https://login.bulksmsgateway.in/textmobilesmsapi.php?"
			 . "user=".$user
			 . "&password=".$password
			 . "&mobile=".$mobile
			 . "&message=".$message
			 . "&type=".$type;

		// Initialize cURL
		$ch = curl_init();
		curl_setopt($ch, CURLOPT_URL, $url);
		curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
		curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // for older servers

		// Execute
		$response = curl_exec($ch);

		// Error handling
		if ($response === false) {
			echo "cURL Error: " . curl_error($ch);
		} else {
			echo "API Response: " . $response;
		}

		// Close cURL
		curl_close($ch);


//sms code end


}


?>