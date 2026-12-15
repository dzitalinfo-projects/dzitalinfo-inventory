import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import Header from "./components/header";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Purchase from "./pages/Purchase";
import Products from "./pages/Products";
import Clients from "./pages/Clients";
import Orders from "./pages/Orders";
import Suppliers from "./pages/Suppliers";
import Sales from "./pages/Sales";
import Reports from "./pages/Reports";
import GST from "./pages/GST";
import Accounts from "./pages/Accounts";
import ServiceReportCustomer from "./pages/ServiceBillInvoiceCustomer";
import ServicePdfReportCustomer from "./pages/ServiceBillPdfCustomer";
import Inventory from "./pages/Inventory";
import Analytics from "./pages/Analytics";
import PaymentsAndReceipts from "./pages/PaymentsAndReceipts";
import DebitNote from "./pages/DebitNote";
import Company from "./pages/Company";
import Groups from "./pages/Groups";
import Manufacture from "./pages/Manufacture";
import Routepage from "./pages/Routepage";
import Brands from "./pages/Brands";
import Banks from "./pages/Banks";
import Users from "./pages/Users";
import My_purchases from "./pages/My_purchases";
import Purchase_invoice from "./pages/Purchase_invoice";
import My_sales from "./pages/My_sales";
import Sale_invoice from "./pages/Sale_invoice";
import Sale_thermal from "./pages/Sale_thermal";
import ExpiryStock from "./components/ExpiryStock";
import ProfitLoss from "./pages/ProfitLoss";
import Doctors from "./pages/Doctors";
import Species from "./pages/Species";
import Breed from "./pages/Breed";
import IssueCategory from "./pages/IssueCategory";
import Tests from "./pages/Tests";
import TestCategory from "./pages/TestCategory";
import AccountReportByCustomer from "./pages/AccountReportByCustomer";
import ReferBy from "./pages/ReferBy";

import Service from "./pages/Service";
import ServiceBill from "./pages/ServiceBill";
import ServiceReport from "./pages/ServiceReport";

import ServiceCharges from "./pages/ServiceCharges";
import ServiceChargeReport from "./pages/ServiceChargeReport";
import IssueCategoryDetail from "./pages/IssueCategoryDetail";
import StockOnDate from "./pages/StockOnDate";
import Vaccine from "./pages/Vaccine";
import VaccineCategory from "./pages/VaccineCategory";
import Categories from "./pages/Categories";
import SubCategories from "./pages/SubCategories";
import LabBill from "./pages/LabBill";
import LabBillReport from "./pages/LabBillReport";
import LabInvoicePage from "./pages/LabInvoicePage";
import Purchase_thermal from "./pages/Purchase_thermal";
import ServiceBillInvoice from "./pages/ServiceBillInvoice";
import ItemWiseReport from "./pages/ItemWiseReport";
import ItemOutstanding from "./pages/ItemOutstanding";
// ── GST Report pages ────────────────────────────────────────
import ItemPurchasingGstReport from "./pages/itemPurchasingGstReport";
import ItemPurchasingGstReport2 from "./pages/itemPurchasingGstReport2";
import B2BReportPage from "./pages/B2BReport";
import B2CReport from "./pages/B2CReport";
import HsnWiseGet from "./pages/HsnWiseGet";
import Gstr3b from "./pages/Gstr3b";
import Gstr3b2 from "./pages/Gstr3b2";
import CustomerWiseSalesTax from "./pages/Customerwisesalestax";
import BillNumberWiseSales from "./pages/billNumberWiseSales";
import DateWiseSales from "./pages/Datewisesales";
import BuyerToCustomerSales from "./pages/Buyertocustomersales";
import AccountLedger from "./pages/AccountLedger";
import PaymentsInvoice from "./pages/Payments_invoice";
import PaymentsThermal from "./pages/Payments_thermal";
import PaymentsReport from "./pages/Payments_report";
import MyPrebills from "./pages/MyPrebills";
import OPBill from "./pages/OPBill";
import OPInvoice from "./pages/OPInvoice";
import OPReport from "./pages/OPReport";
import OpSources from "./pages/OpSources";
import OpType from "./pages/OpType";
import Departments from "./pages/Departments";
import PaymentModes from "./pages/PaymentModes";
import LabTests from "./pages/LabTests";
import LabBillInvoicePage from "./pages/LabBillInvoicePage";
import Purchase_invoice_A5 from "./pages/Purchase_invoice_A5";
import Sale_invoice_A5 from "./pages/Sale_invoice_A5";

import axios from "axios"; // Make sure axios is imported

// ── GLOBAL FETCH INTERCEPTOR (For most pages) ───────────────────
(function () {
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    let [resource, config] = args;
    const clientCode = localStorage.getItem("client_code");

    if (clientCode) {
      let url = typeof resource === "string" ? resource : resource.url;
      if (url.includes("dzitalinfo-inventory-api") || !url.startsWith("http")) {
        const urlObj = new URL(url, window.location.origin);
        urlObj.searchParams.set("client_code", clientCode);
        const finalUrl = urlObj.toString();
        if (typeof resource === "string") {
          resource = finalUrl;
        } else {
          resource = new Request(finalUrl, resource);
        }
      }
    }
    return originalFetch(resource, config);
  };
})();

// ── GLOBAL AXIOS INTERCEPTOR (Specifically for Payment Page) ─────
axios.interceptors.request.use(
  (config) => {
    const clientCode = localStorage.getItem("client_code");

    if (clientCode) {
      config.params = {
        ...config.params,
        client_code: clientCode,
      };
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// ── INTERNAL COMPONENT THAT USES THEME ──────────────────────────────
function AppContent() {
  const { theme } = useTheme(); // ✅ NOW USING THEME
  const isLight = theme === "light"; // ✅ GET LIGHT MODE FLAG

  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ✅ PUBLIC ROUTES - Accessible WITHOUT login
  const publicRoutes = [
    "/service-bill-invoice-customer/",
    "/service-bill-pdf-customer/",
    "/invoice/",
    "/public-invoice/",
    "/sale-invoice/",
    "/sale-thermal/",
    "/purchase-invoice/",
    "/purchase-thermal/",
  ];

  const isPublicRoute = publicRoutes.some((route) =>
    location.pathname.startsWith(route),
  );

  // ✅ ROUTES THAT HIDE HEADER
  const hideHeaderRoutes = [
    "/service-bill-pdf-customer/",
    "/service-bill-invoice-customer/",
    "/invoice",
    "/purchase-invoice/",
    "/purchase-thermal/",
    "/sale-invoice/",
    "/sale-thermal/",
    "/public-invoice/",
    "/op-invoice/",
    "/lab-bill-invoice/",
  ];

  const hideHeader = hideHeaderRoutes.some((route) =>
    location.pathname.startsWith(route),
  );

  useEffect(() => {
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    const storedUser = localStorage.getItem("user");
    if (loggedIn && storedUser) {
      setIsLoggedIn(true);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setUser(null);
  };

  // ✅ LOADING STATE - THEME AWARE
  if (loading) {
    return (
      <div
        className={`min-h-screen ${isLight ? "bg-white" : "bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e]"} flex items-center justify-center`}
      >
        <div className="text-center">
          <div
            className={`inline-block animate-spin rounded-full h-12 w-12 border-b-2 ${isLight ? "border-sky-500" : "border-blue-500"} mb-4`}
          ></div>
          <p className={isLight ? "text-slate-600" : "text-gray-400"}>
            Loading...
          </p>
        </div>
      </div>
    );
  }

  // ✅ PUBLIC ROUTES - NO LOGIN REQUIRED
  if (isPublicRoute) {
    return (
      <>
        <Routes>
          {/* ✅ PUBLIC ROUTES - These work WITHOUT login */}
          <Route path="/sale-invoice/:id" element={<Sale_invoice />} />
          <Route path="/sale-thermal/:id" element={<Sale_thermal />} />
          <Route path="/purchase-invoice/:id" element={<Purchase_invoice />} />
          <Route path="/purchase-thermal/:id" element={<Purchase_thermal />} />
          <Route path="/invoice" element={<LabInvoicePage />} />
          <Route path="/invoice/:transId" element={<LabInvoicePage />} />
          <Route
            path="/service-bill-invoice-customer/:trans_num"
            element={<ServiceReportCustomer />}
          />
          <Route
            path="/service-bill-pdf-customer/:trans_num"
            element={<ServicePdfReportCustomer />}
          />
          <Route path="/public-invoice/:id" element={<Purchase_invoice />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </>
    );
  }

  // ✅ NOT LOGGED IN and NOT PUBLIC ROUTE → Show login
  if (!isLoggedIn) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // ✅ LOGGED IN → Show full app with header
  // ✅ NOW WITH DYNAMIC BACKGROUND COLOR BASED ON THEME
  return (
    <div
      className={`h-screen flex flex-col ${isLight ? "bg-slate-50 text-slate-900" : "bg-[#0a0f14] text-slate-200"} overflow-hidden transition-colors duration-300`}
    >
      {/* ✅ Sticky header — stays at top always */}
      {!hideHeader && (
        <div className="print:hidden flex-none">
          <Header onLogout={handleLogout} user={user} />
        </div>
      )}

      {/* ✅ Scrollable content area */}
      <main
        className={`flex-1 overflow-y-auto ${isLight ? "bg-white" : "bg-[#0a0f14]"}`}
      >
        <div
          className={`w-full px-3 md:px-6 py-6 ${isLight ? "bg-slate-50" : ""}`}
        >
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/purchase" element={<Purchase />} />
            <Route path="/products" element={<Products />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route
              path="/payments-receipts"
              element={<PaymentsAndReceipts />}
            />
            <Route path="/debit-note" element={<DebitNote />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/gst" element={<GST />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/my-purchases" element={<My_purchases />} />
            <Route
              path="/purchase-invoice/:id"
              element={<Purchase_invoice />}
            />
            <Route
              path="/purchase-invoice-a5/:id"
              element={<Purchase_invoice_A5 />}
            />
            <Route
              path="/purchase-thermal/:id"
              element={<Purchase_thermal />}
            />
            <Route path="/my-sales" element={<My_sales />} />
            <Route path="/sale-invoice/:id" element={<Sale_invoice />} />
            <Route path="/sale-invoice-a5/:id" element={<Sale_invoice_A5 />} />
            <Route path="/sale-thermal/:id" element={<Sale_thermal />} />
            <Route path="/my-prebills" element={<MyPrebills />} />
            <Route path="/profit-loss" element={<ProfitLoss />} />
            <Route path="/expiry-report" element={<ExpiryStock />} />
            <Route path="/stock-on-date" element={<StockOnDate />} />
            <Route path="/payments-invoice/:id" element={<PaymentsInvoice />} />
            <Route path="/payments-thermal/:id" element={<PaymentsThermal />} />
            <Route path="/account-ledger" element={<AccountLedger />} />
            <Route path="/op-bill" element={<OPBill />} />
            <Route path="/op-invoice/:op_num" element={<OPInvoice />} />
            <Route path="/op-report" element={<OPReport />} />
            <Route path="/op-sources" element={<OpSources />} />
            <Route path="/op-type" element={<OpType />} />
            <Route path="/departments" element={<Departments />} />

            <Route
              path="/accountReportByCustomer"
              element={<AccountReportByCustomer />}
            />

            {/* GST Reports */}
            <Route path="/b2breport" element={<B2BReportPage />} />
            <Route path="/b2creport" element={<B2CReport />} />
            <Route path="/hsnwise" element={<HsnWiseGet />} />
            <Route path="/gstr3b" element={<Gstr3b />} />
            <Route path="/gstr3b2" element={<Gstr3b2 />} />
            <Route
              path="/itemPurchasingGstReport"
              element={<ItemPurchasingGstReport />}
            />
            <Route
              path="/itemPurchasingGstReport2"
              element={<ItemPurchasingGstReport2 />}
            />
            <Route
              path="/customerWiseSalesTax"
              element={<CustomerWiseSalesTax />}
            />
            <Route
              path="/billNumberWiseSales"
              element={<BillNumberWiseSales />}
            />
            <Route path="/dateWiseSales" element={<DateWiseSales />} />
            <Route
              path="/buyerToCustomerSales"
              element={<BuyerToCustomerSales />}
            />

            <Route path="/payments-report" element={<PaymentsReport />} />

            <Route path="/master-data/company" element={<Company />} />
            <Route path="/master-data/accounts" element={<Accounts />} />
            <Route path="/master-data/products" element={<Products />} />
            <Route path="/master-data/groups" element={<Groups />} />
            <Route path="/master-data/manufacture" element={<Manufacture />} />
            <Route path="/master-data/routes" element={<Routepage />} />
            <Route path="/master-data/refer-by" element={<ReferBy />} />
            <Route path="/master-data/brands" element={<Brands />} />
            <Route path="/master-data/banks" element={<Banks />} />
            <Route path="/master-data/users" element={<Users />} />
            <Route path="/master-data/lab-tests" element={<LabTests />} />
            <Route
              path="/master-data/payment-modes"
              element={<PaymentModes />}
            />
            <Route
              path="/service-bill-invoice/:trans_num"
              element={<ServiceBillInvoice />}
            />
            <Route path="/service" element={<Service />} />
            <Route path="/service-bill" element={<ServiceBill />} />
            <Route path="/service-report" element={<ServiceReport />} />
            <Route path="/doctor" element={<Doctors />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/species" element={<Species />} />
            <Route path="/breed" element={<Breed />} />
            <Route path="/issue-category" element={<IssueCategory />} />
            <Route
              path="/issuecategorydetail"
              element={<IssueCategoryDetail />}
            />
            <Route path="/tests" element={<Tests />} />
            <Route path="/test-category" element={<TestCategory />} />
            <Route path="/service-charges" element={<ServiceCharges />} />
            <Route
              path="/service-charge-report"
              element={<ServiceChargeReport />}
            />
            <Route
              path="/service-bill-invoice-customer/:trans_num"
              element={<ServiceReportCustomer />}
            />
            <Route
              path="/service-bill-pdf-customer/:trans_num"
              element={<ServicePdfReportCustomer />}
            />
            <Route path="/master-data/categories" element={<Categories />} />
            <Route
              path="/master-data/sub-categories"
              element={<SubCategories />}
            />
            <Route
              path="/lab-bill-invoice/:billNo"
              element={<LabBillInvoicePage />}
            />
            <Route path="/item-wise-report" element={<ItemWiseReport />} />

            <Route path="/lab-bill" element={<LabBill />} />
            <Route path="/invoice" element={<LabInvoicePage />} />
            <Route path="/invoice/:transId" element={<LabInvoicePage />} />
            <Route path="/lab-bill-report" element={<LabBillReport />} />
            <Route path="/vaccine" element={<Vaccine />} />
            <Route path="/vaccine-category" element={<VaccineCategory />} />
            <Route path="/item-outstanding" element={<ItemOutstanding />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

// ── OUTER APP WITH THEME PROVIDER ──────────────────────────────
export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
