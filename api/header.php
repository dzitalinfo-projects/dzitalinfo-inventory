<?php
/**
 * Modern Pharmacy Management System
 * Header with Navigation Menu
 */
if (!isset($activeMenu)) $activeMenu = $_GET['active'] ?? '';
?>
<header class="bg-gradient-to-r from-[#0d1218] to-[#1a1f2e] border-b border-slate-800 shadow-xl sticky top-0 z-50">
  <div class="max-w-full mx-auto px-6 py-4">
    <div class="flex items-center justify-between mb-4">
      <!-- Left: logo + brand -->
      <div class="flex items-center gap-4">
        <div class="bg-gradient-to-br from-blue-500 to-cyan-500 text-white w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-xl shadow-lg">
          💊
        </div>
        <div>
          <h1 class="text-white font-bold text-xl tracking-wide">PharmaCare</h1>
          <p class="text-slate-400 text-xs -mt-1">Modern Pharmacy Management</p>
        </div>
      </div>

      <!-- Center: search -->
      <div class="flex-1 max-w-xl mx-8 hidden md:block">
        <div class="relative">
          <svg class="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
          </svg>
          <input type="search" placeholder="Search medicines, HSN, batch..." class="w-full bg-[#0a0f14] text-slate-200 border border-slate-700 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
        </div>
      </div>

      <!-- Right: Icons -->
      <div class="flex items-center gap-6 text-slate-300">
        <button class="p-2 rounded-lg hover:bg-slate-800 transition relative">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.5 1.5H3.75A2.25 2.25 0 0 0 1.5 3.75v12.5A2.25 2.25 0 0 0 3.75 18.5h12.5a2.25 2.25 0 0 0 2.25-2.25V9.5m-15-4h15m-13 2h11m-9 4h7m-5 2h3"/>
          </svg>
          <span class="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <button class="p-2 rounded-lg hover:bg-slate-800 transition">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 10a3 3 0 100-6 3 3 0 000 6zM.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Menu row -->
    <nav class="border-t border-slate-800 pt-3">
      <ul class="flex gap-1 flex-wrap items-center overflow-x-auto pb-2">
        <?php
        $menu_items = [
          'Dashboard' => ['link' => 'dashboard.php', 'icon' => '📊'],
          'Billing' => ['link' => 'billing.php', 'icon' => '🧾'],
          'Medicines' => ['link' => 'products.php', 'icon' => '💊'],
          'Stock' => ['link' => 'stock_management.php', 'icon' => '📦'],
          'Customers' => ['link' => 'customers.php', 'icon' => '👥'],
          'Suppliers' => ['link' => 'suppliers.php', 'icon' => '🚚'],
          'Purchase' => ['link' => 'purchase_order.php', 'icon' => '📋'],
          'Reports' => ['link' => 'reports.php', 'icon' => '📈'],
        ];
        
        foreach ($menu_items as $label => $data) {
          $active = (strtolower($activeMenu) === strtolower($label)) ? true : false;
          $link = $data['link'];
          $icon = $data['icon'];
          
          $baseClass = 'px-4 py-2 rounded-lg font-medium text-sm transition whitespace-nowrap flex items-center gap-2';
          $activeClass = $active ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-300 hover:text-white hover:bg-slate-800';
          
          echo "<li><a href=\"$link\" class=\"$baseClass $activeClass\">$icon $label</a></li>";
        }
        ?>
      </ul>
    </nav>
  </div>
</header>

