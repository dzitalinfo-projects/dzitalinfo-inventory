<?php 
    require_once('config.php');
    ?>
    <!DOCTYPE html>

    <!--[if IE 8]> <html lang="en" class="ie8 no-js"> <![endif]-->
    <!--[if IE 9]> <html lang="en" class="ie9 no-js"> <![endif]-->
    <!--[if !IE]><!-->
    <html lang="en">
        <!--<![endif]-->
        <!-- BEGIN HEAD -->

        <head>
            <meta charset="utf-8" />
            <title><?php echo $company;?></title>
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <meta content="width=device-width, initial-scale=1" name="viewport" />
            <meta content="" name="description" />
            <meta content="" name="author" />
            <!-- BEGIN GLOBAL MANDATORY STYLES -->
            <link href="http://fonts.googleapis.com/css?family=Open+Sans:400,300,600,700&subset=all" rel="stylesheet" type="text/css" />
        <?php include'header_css.php';?>
            <!-- END THEME LAYOUT STYLES -->
            <link rel="shortcut icon" href="favicon.ico" /> </head>
        <!-- END HEAD -->

        <body class="page-container-bg-solid page-md">
        <?php $page='dashboard.php';?>
            <!-- BEGIN HEADER -->
        <?php include'header.php'; ?>
            <!-- END HEADER -->
            <!-- BEGIN CONTAINER -->
            <div class="page-container">
                <!-- BEGIN CONTENT -->
                <div class="page-content-wrapper">
                    <!-- BEGIN CONTENT BODY -->
                
                    <!-- BEGIN PAGE CONTENT BODY -->
                    <div class="page-content">
                        <div class="container">
                            <!-- BEGIN PAGE CONTENT INNER -->
                            <div class="page-content-inner">
                                <div class="row">
                                    <div>
                                        <div class="portlet light ">
                                            <div class="portlet-title">
                                            <center>  <div class="caption caption-md">
                                                    <i class="icon-bar-chart font-dark hide"></i>
                                                <span class="caption-subject font-dark bold uppercase">STOCK POSITION VALUE OF <?php echo $company;?> </span>
                                                </div></center>
                                            
                                            </div>
                                            <div class="portlet-body">
                                                <div class="row list-separated">
                                                    <div>
                                                        
                                                        <div class="uppercase font-hg font-red-flamingo">
                                                    <table class="table table-striped table-bordered table-hover" style="font-weight:bold" >
                                        <thead>
                                            <tr style="font-weight:bold">
                                                <th style="font-weight:bold;text-align:center">SUPPLIER</th>            
                <th style="font-weight:bold;text-align:center">STOCK VALUE(EXCLUDING TAX)</th><th style="font-weight:bold;text-align:center">STOCK VALUE(INCLUDING TAX)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
    <?php $supplier = "SELECT  * FROM `a_suppliers` order by Supplier_Name asc "; 
                    $supplier_result = mysql_query($supplier) ;
                    while($supplier_row = mysql_fetch_assoc($supplier_result)) { 
                    $exc_tax=0;$inc_tax=0;
                    $result = mysql_query("SELECT * FROM a_stock_items  where Supplier_Number='".$supplier_row['Supplier_ID']."'");
                    while($row = mysql_fetch_array($result)){
                        
    $queryp = "SELECT  sum(Purchasing_Quantity) as Purchasing_Quantity, sum(free_quantity) as free_quantity FROM `a_purchases_detail` where Stock_Item='".$row['Stock_ID']."' "; 
    $resultp = mysql_query($queryp) ;
    $rowp = mysql_fetch_assoc($resultp); 
    $ptot=$rowp['Purchasing_Quantity']+$rowp['free_quantity'];

    $querys = "SELECT  sum(Sales_Quantity) as Sales_Quantity, sum(free_qty) as free_qty FROM `a_sales_detail` where Stock_Item='".$row['Stock_ID']."' "; 
    $results = mysql_query($querys) ;
    $rows = mysql_fetch_assoc($results); 
    $stot=$rows['Sales_Quantity']+$rows['free_qty'];

    $rqty=($ptot+$row['Quantity'])-($stot+$row['Sqty']);				
                    
        $exc_tax +=$row['unit_price']*$rqty;
        $inc_tax +=$row['Purchasing_Price']*$rqty;

    }
    if($inc_tax>0){	
            $tot_exc_tax +=$exc_tax;
        $tot_inc_tax +=$inc_tax;		
                    ?> 
    <tr><td><a href="supplierStockList?Supplier_ID=<?php echo $supplier_row['Supplier_ID'];?>" target="_blank"><?php echo $supplier_row['Supplier_Name'];?></a></td>

        <td><?php    echo number_format($exc_tax,2);?> </td>
    <td><?php   echo number_format($inc_tax,2);?> </td>

    </tr>

    <?php }}?>				
                                    
        <tr><td></td><td></td><td></td></tr>							 
    <tr><td>TOTAL</td><td><?php echo number_format($tot_exc_tax,2);?></td><td><?php echo number_format($tot_inc_tax,2);?></td></tr>								 
                                        </tbody>
                                    </table>
                                                        </div>
                                                    </div>
                                                </div>
                                            
                                            </div>
                                        </div>
                                    </div>

                            
                                </div>
                            
                            </div>
                            <!-- END PAGE CONTENT INNER -->
                        </div>
                    </div>
                    <!-- END PAGE CONTENT BODY -->
                    <!-- END CONTENT BODY -->
                </div>
                <!-- END CONTENT -->
            </div>
            <!-- END CONTAINER -->
            <!-- BEGIN FOOTER -->
            <!-- BEGIN INNER FOOTER -->
            <?php include'footer.php'; ?>
            <!-- END INNER FOOTER -->
            <!-- END FOOTER -->
            <!--[if lt IE 9]>
    <script src="assets/global/plugins/respond.min.js"></script>
    <script src="assets/global/plugins/excanvas.min.js"></script> 
    <![endif]-->
            <!-- BEGIN CORE PLUGINS -->
        <?php include'footer_js.php';?>
            <!-- END THEME LAYOUT SCRIPTS -->
        </body>

    </html>