<?php
	require_once('auth.php');
	
	$Purchase_Number=$_GET['Purchase_Number'];
	
	date_default_timezone_set('Asia/Kolkata');
$date_time = date('Y-m-d H:i:s');
$date = date('Y-m-d');

$from_date='2020-01-01';
$on_date=$date;
$to_date=$date;
$Supplier_ID=$_POST['Supplier_ID'];

if($_POST['on_date']!=''){
$on_date=$_POST['on_date'];	
}
if($_POST['to_date']!=''){
$to_date=$_POST['to_date'];	
}


$day_before = date('Y-m-d', strtotime( $on_date . ' -1 day' ) );

if($_GET['Supplier_ID']!=''){
	$Supplier_ID=$_GET['Supplier_ID'];
}


 $supplier = "SELECT  * FROM `a_suppliers` where Supplier_ID='".$Supplier_ID."' "; 
				$supplier_result = mysql_query($supplier) ;
				$supplier_row = mysql_fetch_assoc($supplier_result);
				$Supplier_Name=$supplier_row['Supplier_Name'];
	
?><?php $err=$_GET['err']; if($err!=''){ echo "<script type=\"text/javascript\">alert('".$err."')</script>"; ?><?php }?>
<html>
<head>
<?php include 'css.php';?>   
</head>
<body>
  <script src="https://ajax.googleapis.com/ajax/libs/jquery/1.11.2/jquery.min.js"></script>
	<link href="src/facebox.css" media="screen" rel="stylesheet" type="text/css" />
  <script src="src/facebox.js" type="text/javascript"></script>
  <script type="text/javascript">
    jQuery(document).ready(function($) {
      $('a[rel*=facebox]').facebox({
        loadingImage : 'src/loading.gif',
        closeImage   : 'src/closelabel.png'
      })
    })
  </script>
    <!--  wrapper -->

	
	
    <div>
<div>
                <!-- Page Header -->
                <div >
				<br />
			<center>	<h5 style="font-weight:bold;color:red">STOCK POSITION OF <?php echo $Supplier_Name;?> FOR <?php echo $company;?> FROM <?php  $display_from_date=explode('-',$on_date); echo $display_from_date[2].'-'.$display_from_date[1].'-'.$display_from_date[0];?> TO <?php  $display_to_date=explode('-',$to_date); echo $display_to_date[2].'-'.$display_to_date[1].'-'.$display_to_date[0];?> </h5></center>
                      <!-- Advanced Tables -->
					
					  
                    <div class="panel panel-default">
                        <div class="panel-heading">
                  
<center>	<form name="mrn_ent" action="supplierStockList"  method="post" enctype="multipart/form-data" class="noprint">
			<input type="date" placeholder="FROM DATE" onpaste="return false;" onKeyPress="return isDate(event)" name="on_date"  required  size="30" value="<?php echo $on_date;?>">
			<input type="date" placeholder="TO DATE" onpaste="return false;" onKeyPress="return isDate(event)" name="to_date"  required  size="30" value="<?php echo $to_date;?>">
			<br /><br />
			<select name="Supplier_ID" class="form-control" style="width:220px;" >
<option value="0">
All</option>
<?php $supplier = "SELECT  * FROM `a_suppliers` order by Supplier_Name asc "; 
				$supplier_result = mysql_query($supplier) ;
				while($supplier_row = mysql_fetch_assoc($supplier_result)) { ?> 
<option <?php if($supplier_row['Supplier_ID']==$Supplier_ID){?>selected<?php }?> value="<?php echo $supplier_row['Supplier_ID'];?>" <?php if($Supplier_Number==$supplier_row['Supplier_ID']){?>selected<?php }?>>
<?php echo $supplier_row['Supplier_Name'];?></option>
				<?php }?>
</select>	
			<br />
<input type="submit" value="submit" />
</form>				</center>  
					
<a style="background-color: #4CAF50;border: none;color: white;padding: 15px 32px;text-align: center;text-decoration: none;font-size: 16px; float:right" onclick="myFunction()" class="noprint">PRINT</a>
	<script>
function myFunction(){
	window.print();
}
</script>
<style>
@media print{
   .noprint{
       display:none;
   }
}
</style>					
                        </div>
						


<style>
* {
  box-sizing: border-box;
}

#myInput {
  background-image: url('/css/searchicon.png');
  background-position: 10px 10px;
  background-repeat: no-repeat;
  width: 100%;
  font-size: 16px;
  padding: 12px 20px 12px 40px;
  border: 1px solid #ddd;
  margin-bottom: 12px;
}

#myTable {
  border-collapse: collapse;
  width: 100%;
  border: 1px solid #ddd;
  font-size: 12px;
}

#myTable th, #myTable td {
  text-align: left;
  padding: 12px;
}

#myTable tr {
  border-bottom: 1px solid #ddd;
}

#myTable tr.header, #myTable tr:hover {
  background-color: #f1f1f1;
}
th{font-size:12px;}
td{font-size:12px;}
</style>
						
		<script>
function myFunction2() {
  var input, filter, table, tr, td, i;
  input = document.getElementById("myInput");
  filter = input.value.toUpperCase();
  table = document.getElementById("myTable");
  tr = table.getElementsByTagName("tr");
  for (i = 0; i < tr.length; i++) {
    td = tr[i].getElementsByTagName("td")[1];
    if (td) {
      if (td.innerHTML.toUpperCase().indexOf(filter) > -1) {
        tr[i].style.display = "";
      } else {
        tr[i].style.display = "none";
      }
    }       
  }
}

</script>							 				

		<input type="text" id="myInput" onkeyup="myFunction2()" placeholder="Search for Product.." title="Type in a name">	

                        <div class="panel-body">
                            <div>
                                <table id="myTable" class="table table-striped table-bordered table-hover order-column">
                                    <thead>
  <tr class="header">
                                    	  <th>SNO.</th>
									<th>PRODUCT DESC,</th>
									<th>OpeningStock</th>
									<th>OpeningValue</th>
									<th>RecievedStock</th>
									<th>RecievedValue</th>
									<th>IssuedStock</th>
									<th>IssuedValue</th>
									<th>ClosingStock</th>
									<th>ClosingValue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
									
									<?php
$sno=1;
$query = "SELECT * FROM a_stock_items WHERE status =0 and Supplier_Number='".$Supplier_ID."' order by Stock_Name "; 

if($Supplier_ID==0){
    $query = "SELECT * FROM a_stock_items WHERE status =0  order by Stock_Name "; 
}
$result = mysql_query($query);
		while($row = mysql_fetch_assoc($result))
		{
			if($row['Stock_Name']!=''){	

				$category_purchases_before = "SELECT sum(Purchasing_Quantity+free_quantity) as pqty,avg(Purchasing_Price) as Purchasing_Total_Amount FROM a_purchases_detail where (purchased_date between '$from_date' and  '$day_before') and Stock_Item='".$row['Stock_ID']."'"; 
				$result_purchases_before = mysql_query($category_purchases_before) ;
				while($row_purchases_before = mysql_fetch_assoc($result_purchases_before)) {	

					 $purcase_pqty_before=$row_purchases_before['pqty'];
					 $purcase_Amount_before=$row_purchases_before['Purchasing_Total_Amount'];


				}
				
					$category_debit_purchases_before = "SELECT sum(Purchasing_Quantity+free_quantity) as pqty,avg(Purchasing_Price) as Purchasing_Total_Amount FROM a_purchases_detail_note where (purchased_date between '$from_date' and  '$day_before') and Stock_Item='".$row['Stock_ID']."'"; 
				$result_debit_purchases_before = mysql_query($category_debit_purchases_before) ;
				while($row_debit_purchases_before = mysql_fetch_assoc($result_debit_purchases_before)) {	

					 $purcase_debit_pqty_before=$row_debit_purchases_before['pqty'];
					 $purcase_debit_Amount_before=$row_debit_purchases_before['Purchasing_Total_Amount'];


				}
				
				$category_purchases_before = "SELECT sum(Purchasing_Quantity+free_quantity) as pqty,avg(Purchasing_Price) as Purchasing_Total_Amount FROM a_purchases_detail where  Stock_Item='".$row['Stock_ID']."'"; 
				$result_purchases_before = mysql_query($category_purchases_before) ;
				while($row_purchases_before = mysql_fetch_assoc($result_purchases_before)) {	

					 $pr_avg=$row_purchases_before['Purchasing_Total_Amount'];


				}

				$category_purchases_after = "SELECT sum(Purchasing_Quantity+free_quantity) as pqty,avg(Purchasing_Price) as Purchasing_Total_Amount FROM a_purchases_detail where (purchased_date between '$on_date' and  '$to_date') and Stock_Item='".$row['Stock_ID']."' "; 
				$result_purchases_after = mysql_query($category_purchases_after) ;
				while($row_purchases_after = mysql_fetch_assoc($result_purchases_after)) {	

					 $purcase_pqty_after=$row_purchases_after['pqty'];
					 $purcase_Amount_after=$row_purchases_after['Purchasing_Total_Amount'];


				}
				
				$category_debit_purchases_before = "SELECT sum(Purchasing_Quantity+free_quantity) as pqty,avg(Purchasing_Price) as Purchasing_Total_Amount FROM a_purchases_detail_note where (purchased_date between '$on_date' and  '$to_date') and Stock_Item='".$row['Stock_ID']."'"; 
				$result_debit_purchases_before = mysql_query($category_debit_purchases_before) ;
				while($row_debit_purchases_before = mysql_fetch_assoc($result_debit_purchases_before)) {	

					 $purcase_debit_pqty_after=$row_debit_purchases_before['pqty'];
					 $purcase_debit_Amount_after=$row_debit_purchases_before['Purchasing_Total_Amount'];


				}

				$category_sales_detail="SELECT sum(Sales_Quantity+free_qty) as sqty FROM a_sales_detail where (saled_date between  '$from_date' and  '$day_before') and Stock_Item='".$row['Stock_ID']."'";
				$result_sales_detail = mysql_query($category_sales_detail) ;
				while($row_sales_detail = mysql_fetch_assoc($result_sales_detail)) {	
					
					$sales_pqty_before=$row_sales_detail['sqty'];

				}
				
				$category_credit_sales_detail="SELECT sum(Sales_Quantity+free_qty) as sqty FROM a_sales_detail_note where (saled_date between  '$from_date' and  '$day_before') and Stock_Item='".$row['Stock_ID']."'";
				$result_credit_sales_detail = mysql_query($category_credit_sales_detail) ;
				while($row_credit_sales_detail = mysql_fetch_assoc($result_credit_sales_detail)) {	
					
					$sales_credit_pqty_before=$row_credit_sales_detail['sqty'];

				}
				
				$category_sales_detail="SELECT sum(Sales_Quantity+free_qty) as sqty FROM a_sales_detail where (saled_date between '$on_date' and '$to_date') and Stock_Item='".$row['Stock_ID']."'";
				$result_sales_detail = mysql_query($category_sales_detail) ;
				while($row_sales_detail = mysql_fetch_assoc($result_sales_detail)) {	
					
					$sales_pqty_after=$row_sales_detail['sqty'];

				}
				
				$category_credit_sales_detail="SELECT sum(Sales_Quantity+free_qty) as sqty FROM a_sales_detail_note where (saled_date between  '$on_date' and  '$to_date') and Stock_Item='".$row['Stock_ID']."'";
				$result_credit_sales_detail = mysql_query($category_credit_sales_detail) ;
				while($row_credit_sales_detail = mysql_fetch_assoc($result_credit_sales_detail)) {	
					
					$sales_credit_pqty_after=$row_credit_sales_detail['sqty'];

				}
				

?>
								 <tr>
                                    	  <td><?php echo $sno; $sno++; ?></td>
									<td><?php echo $row['Stock_Name'].' MRP.'.$row['mrp'];?></td>
									<td><?php $op_stock+=($purcase_pqty_before+$purcase_debit_pqty_before)-($sales_pqty_before+$sales_credit_pqty_before); echo ($purcase_pqty_before+$purcase_debit_pqty_before)-($sales_pqty_before+$sales_credit_pqty_before);  ?></td>
									
									<td><?php $opening_val+=(($purcase_pqty_before+$purcase_debit_pqty_before)-($sales_pqty_before+$sales_credit_pqty_before))*$pr_avg; $op_stock_val+=(($purcase_pqty_before+$purcase_debit_pqty_before)-($sales_pqty_before+$sales_credit_pqty_before))*$pr_avg;  echo (($purcase_pqty_before+$purcase_debit_pqty_before)-($sales_pqty_before+$sales_credit_pqty_before))*$pr_avg;  ?></td>

									<td><?php $af_purch_tot+=$purcase_pqty_after+$purcase_debit_pqty_after;  echo $purcase_pqty_after+$purcase_debit_pqty_after;  ?></td>
									<td><?php $af_purch_val+=($purcase_pqty_after+$purcase_debit_pqty_after)*$pr_avg; $af_purch_val_tot+=($purcase_pqty_after+$purcase_debit_pqty_after)*$pr_avg; echo ($purcase_pqty_after+$purcase_debit_pqty_after)*$pr_avg;  ?></td>

									<td><?php $af_sale_tot+=($sales_pqty_after+$sales_credit_pqty_after); echo $sales_pqty_after+$sales_credit_pqty_after;  ?></td>
									<td><?php $af_sale_val+=($sales_pqty_after+$sales_credit_pqty_after)*$pr_avg; $af_sale_val_tot+=($sales_pqty_after+$sales_credit_pqty_after)*$pr_avg; echo ($sales_pqty_after+$sales_credit_pqty_after)*$pr_avg;  ?></td>
									<td><?php $closing_stock=(($purcase_pqty_before+$purcase_pqty_after+$purcase_debit_pqty_before+$purcase_debit_pqty_after)-($sales_pqty_before+$sales_pqty_after+$sales_credit_pqty_before+$sales_credit_pqty_after)); $closing_stock_total+=$closing_stock; echo  $closing_stock; 
									//echo $purcase_pqty_before.'hello';echo '<br />';echo //$purcase_pqty_after;echo '<br />';
									//echo $sales_pqty_before;echo '<br />';$sales_pqty_after;
									?></td>
<td><?php  $closing_stock_val+=$closing_stock*$pr_avg; $closing_stock_val_tot+=$closing_stock*$pr_avg; echo $closing_stock*$pr_avg;  ?></td>
</tr>
									
                                      
<?php 
				}
			}
		?>


<tr>
                                    	  <td></td>
									<td><b>Total</b></td>
										<td><?php echo round($op_stock,2);?></td>
										<td><?php echo round($op_stock_val,2);?></td>
										<td><?php echo round($af_purch_tot,2);?></td>
										<td><?php echo round($af_purch_val_tot,2);?></td>
										<td><?php echo round($af_sale_tot,2);?></td>
										<td><?php echo round($af_sale_val_tot,2);?></td>
										<td><?php echo round($closing_stock_total,2);?></td>
										<td><?php echo round($closing_stock_val_tot,2);?></td>
                                        </tr>


                                    </tbody>
                                </table>
                            </div>
                            
                        </div>
						
						
						
						
						

                    </div>
                    <!--End Advanced Tables -->
                </div>
                <!--End Page Header -->
            </div>

            

    
        <!-- end page-wrapper -->

    </div>
    <!-- end wrapper -->
	
	
	


    <!-- Core Scripts - Include with every page -->
<?php include'footer_js.php';?>

 

 
</body>

</html>
