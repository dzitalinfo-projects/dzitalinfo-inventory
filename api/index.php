<?php
// index.php (test)
$activeMenu = 'Dashboard';
include 'db.php';
include 'header.php';
?>
<main class="max-w-7xl mx-auto px-6 py-8">
  <h2 class="text-2xl text-white mb-4">Quick test page</h2>
  <div class="p-6 bg-[#0a0f14] rounded-lg border border-slate-700">
    <p class="text-slate-300">Connected to DB: <strong>dzital_pharmacy</strong></p>
    <?php
      // sample query to show products exist
      $res = $conn->query("SELECT COUNT(*) as cnt FROM products");
      if ($res) {
        $row = $res->fetch_assoc();
        echo '<p class="mt-2 text-slate-300">Products count: <strong>' . intval($row['cnt']) . '</strong></p>';
      } else {
        echo '<p class="mt-2 text-red-400">Could not read products table (check DB).</p>';
      }
    ?>
  </div>
</main>
