import React, { useState, useEffect, useRef } from "react";
import { API_BASE } from "../config";

import { NavLink, useNavigate } from "react-router-dom";
import {
  FaBell,
  FaUserCircle,
  FaSearch,
  FaTachometerAlt,
  FaTruck,
  FaBoxOpen,
  FaUsers,
  FaShoppingCart,
  FaChartLine,
  FaFileAlt,
  FaPercentage,
  FaWallet,
  FaBars,
  FaTimes,
  FaSignOutAlt,
  FaBuilding,
  FaUserTie,
  FaTags,
  FaCapsules,
  FaRoad,
  FaMoneyBill,
  FaBox,
  FaClipboardList,
  FaStethoscope,
  FaVials,
  FaListAlt,
  FaSyringe,
  FaUniversity,
  FaFlask,
  FaHandshake,
} from "react-icons/fa";
import { FaTasks } from "react-icons/fa";

const MenuLink = ({ to, icon, children, onClick }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
        isActive
          ? "bg-blue-600 text-white shadow"
          : "text-slate-300 hover:text-white"
      }`
    }
  >
    <span className="text-base">{icon}</span>
    <span>{children}</span>
  </NavLink>
);

// ── DROPDOWN BUTTON ───────────────────────────────────
const DropdownBtn = ({ isOpen, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
      isOpen
        ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
        : "text-slate-300 hover:text-white hover:bg-slate-700/50"
    }`}
  >
    <div
      className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${isOpen ? "animate-pulse" : ""}`}
    />
    <Icon className="text-base relative z-10" />
    <span className="relative z-10">{label}</span>
    <span
      className={`text-xs transition-transform duration-300 relative z-10 ${isOpen ? "rotate-180" : ""}`}
    >
      ▼
    </span>
  </button>
);

// ── GRID-BASED DROPDOWN MENU ───────────────────────────────────
const DropdownMenu = ({ options, onSelect, position = "left" }) => {
  // ✅ FIXED: Clinic dropdown always shows exactly 3 columns
  let gridCols = 3;
  if (options.length > 6) {
    gridCols = 4;
  }

  const positionClass = position === "right" ? "right-0" : "left-0";

  return (
    <div
      className={`absolute ${positionClass} top-12 w-auto min-w-max bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 p-4 mt-2 overflow-hidden backdrop-blur-sm`}
    >
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mb-4" />

      <div
        className={`grid gap-3`}
        style={{
          gridTemplateColumns: `repeat(${gridCols}, minmax(140px, 1fr))`,
        }}
      >
        {options.map((option, idx) => {
          const Icon = option.icon;
          return (
            <button
              key={idx}
              onClick={() => onSelect(option.path)}
              className="p-4 rounded-lg border border-slate-700/50 hover:border-blue-500/60 bg-slate-800/30 hover:bg-gradient-to-br hover:from-blue-600/20 hover:to-cyan-600/20 transition duration-300 group relative overflow-hidden flex flex-col items-center gap-2 text-center active:scale-95"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/5 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300" />
              <div className="relative z-10">
                <Icon className="text-2xl text-blue-400 group-hover:text-cyan-300 group-hover:scale-110 transition duration-300" />
              </div>
              <span className="relative z-10 flex-1 text-xs font-medium text-slate-300 group-hover:text-white transition duration-200 line-clamp-2">
                {option.label}
              </span>
              <div className="absolute bottom-0 left-0 h-0.5 w-full bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 transition duration-300 origin-left" />
            </button>
          );
        })}
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-4" />
    </div>
  );
};

// ── MOBILE ACCORDION SECTION ──────────────────────────
const MobileAccordion = ({
  icon: Icon,
  label,
  isOpen,
  onToggle,
  options,
  onNavigate,
}) => (
  <div>
    <button
      onClick={onToggle}
      className="w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-700/50 transition"
    >
      <Icon className="text-base" />
      <span className="flex-1">{label}</span>
      <span
        className={`text-xs transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
      >
        ▼
      </span>
    </button>
    {isOpen && (
      <div className="ml-3 border-l-2 border-blue-500/50 pl-3 flex flex-col gap-1 mt-1 mb-1">
        {options.map((opt, idx) => {
          const OptIcon = opt.icon;
          return (
            <button
              key={idx}
              onClick={() => onNavigate(opt.path)}
              className="text-left flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-blue-600/20 rounded transition"
            >
              <OptIcon className="text-blue-400 text-sm shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    )}
  </div>
);

export default function Header({ onLogout, user }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [companyName, setCompanyName] = useState("PHARMACY");
  const [companyLetter, setCompanyLetter] = useState("P");
  const [companyType, setCompanyType] = useState(0); // 0 = Pharmacy, 1 = Inventory
  const isInventory = companyType === 1;

  // ── Desktop dropdown states ────────────────────────
  const [inventoryDropdown, setInventoryDropdown] = useState(false);
  const [tasksDropdown, setTasksDropdown] = useState(false);
  const [reportsDropdown, setReportsDropdown] = useState(false);
  const [gstDropdown, setGstDropdown] = useState(false);
  const [servicesDropdown, setServicesDropdown] = useState(false);
  const [clinicDropdown, setClinicDropdown] = useState(false);

  // ── Mobile accordion states (separate from desktop) ─
  const [mobileInventoryOpen, setMobileInventoryOpen] = useState(false);
  const [mobileTasksOpen, setMobileTasksOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [mobileClinicOpen, setMobileClinicOpen] = useState(false);
  const [mobileReportsOpen, setMobileReportsOpen] = useState(false);
  const [mobileGstOpen, setMobileGstOpen] = useState(false);

  const inventoryRef = useRef(null);
  const tasksRef = useRef(null);
  const reportsRef = useRef(null);
  const gstRef = useRef(null);
  const servicesRef = useRef(null);
  const clinicRef = useRef(null);
  const userMenuRef = useRef(null);

  const navigate = useNavigate();

  const fetchCompanyData = () => {
    fetch(`${API_BASE}/company.php?action=list`)
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success" && data.data && data.data.length > 0) {
          const latestCompany = data.data[data.data.length - 1];

          const name = latestCompany.company_name || "PHARMACY";
          setCompanyName(name.toUpperCase());
          setCompanyLetter(name.charAt(0).toUpperCase());

          const type = Number(latestCompany.is_it_inventory_pharmacy ?? 0);
          setCompanyType(type);

          console.log("Live DB company type =", type);
        }
      })
      .catch((err) => console.log(err));
  };

  useEffect(() => {
    fetchCompanyData();

    const interval = setInterval(() => {
      fetchCompanyData();
    }, 3000);

    window.addEventListener("companyTypeChanged", fetchCompanyData);

    return () => {
      clearInterval(interval);
      window.removeEventListener("companyTypeChanged", fetchCompanyData);
    };
  }, []);

  // ── Close desktop dropdowns on outside click ───────
  useEffect(() => {
    function handleClickOutside(event) {
      if (inventoryRef.current && !inventoryRef.current.contains(event.target))
        setInventoryDropdown(false);
      if (reportsRef.current && !reportsRef.current.contains(event.target))
        setReportsDropdown(false);
      if (gstRef.current && !gstRef.current.contains(event.target))
        setGstDropdown(false);
      if (tasksRef.current && !tasksRef.current.contains(event.target))
        setTasksDropdown(false);
      if (clinicRef.current && !clinicRef.current.contains(event.target))
        setClinicDropdown(false);
      if (servicesRef.current && !servicesRef.current.contains(event.target))
        setServicesDropdown(false);
      if (userMenuRef.current && !userMenuRef.current.contains(event.target))
        setUserMenu(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    onLogout();
    navigate("/login", { replace: true });
  };

  // ── Close ALL dropdowns helper ─────────────────────
  const closeAll = () => {
    setInventoryDropdown(false);
    setTasksDropdown(false);
    setServicesDropdown(false);
    setClinicDropdown(false);
    setReportsDropdown(false);
    setGstDropdown(false);
  };

  // ── Mobile navigation: close menu then navigate ────
  const handleMobileNav = (path) => {
    setMobileMenu(false);
    setMobileInventoryOpen(false);
    setMobileTasksOpen(false);
    setMobileServicesOpen(false);
    setMobileClinicOpen(false);
    setMobileReportsOpen(false);
    setMobileGstOpen(false);
    setTimeout(() => navigate(path), 10);
  };

  // ── Menu Options ───────────────────────────────────
  const inventoryOptions = [
    { label: "Company", path: "/master-data/company", icon: FaBuilding },
    { label: "Users", path: "/master-data/users", icon: FaUsers },
    { label: "Groups", path: "/master-data/groups", icon: FaUserTie },
    { label: "Brands", path: "/master-data/brands", icon: FaTags },
    {
      label: "Manufacture",
      path: "/master-data/manufacture",
      icon: FaCapsules,
    },
    { label: "Routes", path: "/master-data/routes", icon: FaRoad },
    { label: "Accounts", path: "/master-data/accounts", icon: FaMoneyBill },
    { label: "Products", path: "/master-data/products", icon: FaBox },
    { label: "Banks", path: "/master-data/banks", icon: FaUniversity },
    { label: "Category", path: "/master-data/categories", icon: FaListAlt },
    {
      label: "Sub Category",
      path: "/master-data/sub-categories",
      icon: FaListAlt,
    },
    { label: "Refer By", path: "/master-data/refer-by", icon: FaHandshake },
  ];

  const tasksOptions = [
    { label: "Orders", path: "/orders", icon: FaShoppingCart },
    { label: "Purchase", path: "/purchase", icon: FaShoppingCart },
    { label: "Sales", path: "/sales", icon: FaChartLine },
  ];

  const servicesOptions = [
    { label: "Service", path: "/service", icon: FaClipboardList },
    { label: "Doctors", path: "/doctor", icon: FaStethoscope },
    { label: "Species", path: "/species", icon: FaVials },
    { label: "Breed", path: "/breed", icon: FaTags },
    { label: "Issue Category", path: "/issue-category", icon: FaListAlt },
    {
      label: "Issue Category Detail",
      path: "/issuecategorydetail",
      icon: FaListAlt,
    },
    { label: "Tests", path: "/tests", icon: FaChartLine },
    { label: "Test Category", path: "/test-category", icon: FaChartLine },
    { label: "Vaccine", path: "/vaccine", icon: FaSyringe },
    { label: "Vaccine Category", path: "/vaccine-category", icon: FaSyringe },
    { label: "OP Sources", path: "/op-sources", icon: FaRoad },
    { label: "OP Type", path: "/op-type", icon: FaListAlt },
    { label: "Departments", path: "/departments", icon: FaBuilding },
  ];

  // ✅ UPDATED: Added OP to clinicOptions - will display in 3-column grid
  const clinicOptions = [
    { label: "Clinic", path: "/service-bill", icon: FaShoppingCart },
    { label: "S.Charges", path: "/service-charges", icon: FaMoneyBill },
    { label: "Lab Bill", path: "/lab-bill", icon: FaFlask },
    { label: "OP", path: "/op-bill", icon: FaSyringe },
  ];

  // ✅ Reports — no GST duplicates, clean list
  const reportsOptions = [
    { label: "My Purchases", path: "/my-purchases", icon: FaShoppingCart },
    { label: "My Sales", path: "/my-sales", icon: FaChartLine },
    { label: "My Prebills", path: "/my-prebills", icon: FaFileAlt },
    { label: "OP Report", path: "/op-report", icon: FaStethoscope },
    { label: "Profit & Loss", path: "/profit-loss", icon: FaPercentage },
    { label: "Expiry Report", path: "/expiry-report", icon: FaFileAlt },
    { label: "Service Report", path: "/service-report", icon: FaFileAlt },
    { label: "Stock On Date", path: "/stock-on-date", icon: FaFileAlt },
    {
      label: "Account Report By Customer",
      path: "/accountReportByCustomer",
      icon: FaFileAlt,
    },
    {
      label: "Service Charges Report",
      path: "/service-charge-report",
      icon: FaFileAlt,
    },
    { label: "Item Wise Report", path: "/item-wise-report", icon: FaFileAlt },
    { label: "Lab Bill Report", path: "/lab-bill-report", icon: FaFileAlt },
    { label: "Payments Report", path: "/payments-report", icon: FaFileAlt },
    { label: "Account Ledger", path: "/account-ledger", icon: FaFileAlt },
  ];

  // ✅ GST — all GST-related reports grouped here
  const gstOptions = [
    {
      label: "Purchase GST (M-1)",
      path: "/itemPurchasingGstReport",
      icon: FaFileAlt,
    },
    {
      label: "Purchase GST (M-2)",
      path: "/itemPurchasingGstReport2",
      icon: FaFileAlt,
    },
    { label: "B2B Invoices", path: "/b2breport", icon: FaFileAlt },
    { label: "B2C Invoices", path: "/b2creport", icon: FaFileAlt },
    { label: "HSN Codes", path: "/hsnwise", icon: FaFileAlt },
    { label: "GSTR-3B (M-1)", path: "/gstr3b", icon: FaFileAlt },
    { label: "GSTR-3B (M-2)", path: "/gstr3b2", icon: FaFileAlt },
    {
      label: "Customer-Wise Sales",
      path: "/customerWiseSalesTax",
      icon: FaFileAlt,
    },
    { label: "Bill-Wise Sales", path: "/billNumberWiseSales", icon: FaFileAlt },
    { label: "Date-Wise Sales", path: "/dateWiseSales", icon: FaFileAlt },
    { label: "Buyer-Customer", path: "/buyerToCustomerSales", icon: FaFileAlt },
  ];

  return (
    <header className="bg-[#0d1218] border-b border-slate-800 shadow-md sticky top-0 z-50">
      {/* ── Desktop Nav — single row, no wrap ───────── */}
      <nav className="bg-[#0c1115] border-t border-slate-800 hidden md:block overflow-visible">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center gap-1 overflow-visible">
          {/* ✅ Dynamic Company Logo */}
          <div className="flex items-center gap-2 mr-4 shrink-0">
            <div className="bg-[#0ea5e9] text-black w-9 h-9 rounded-md flex items-center justify-center font-bold text-lg shrink-0">
              {companyLetter}
            </div>
            <div className="hidden xl:block">
              <div className="text-white font-semibold text-sm leading-tight">
                {companyName}
              </div>
              <div className="text-slate-400 text-xs">Inventory Management</div>
            </div>
          </div>

          {/* Nav Items — single row, no flex-wrap */}
          <div className="flex items-center gap-0.5 overflow-visible flex-1">
            <MenuLink to="/dashboard" icon={<FaTachometerAlt />}>
              Dashboard
            </MenuLink>

            {/* Masterdata Dropdown */}
            <div className="relative" ref={inventoryRef}>
              <DropdownBtn
                isOpen={inventoryDropdown}
                onClick={() => {
                  closeAll();
                  setInventoryDropdown(!inventoryDropdown);
                }}
                icon={FaBoxOpen}
                label="Masterdata"
              />
              {inventoryDropdown && (
                <DropdownMenu
                  position="left"
                  options={
                    isInventory
                      ? inventoryOptions.filter(
                          (o) =>
                            o.path !== "/master-data/categories" &&
                            o.path !== "/master-data/sub-categories",
                        )
                      : inventoryOptions
                  }
                  onSelect={(path) => {
                    navigate(path);
                    setInventoryDropdown(false);
                  }}
                />
              )}
            </div>

            {/* Inventory Dropdown */}
            <div className="relative" ref={tasksRef}>
              <DropdownBtn
                isOpen={tasksDropdown}
                onClick={() => {
                  closeAll();
                  setTasksDropdown(!tasksDropdown);
                }}
                icon={FaTasks}
                label="Inventory"
              />
              {tasksDropdown && (
                <DropdownMenu
                  position="left"
                  options={tasksOptions}
                  onSelect={(path) => {
                    navigate(path);
                    setTasksDropdown(false);
                  }}
                />
              )}
            </div>

            <MenuLink to="/payments-receipts" icon={<FaFileAlt />}>
              Payments
            </MenuLink>

            {/* Services Dropdown — hidden in Inventory mode */}
            {!isInventory && (
              <div className="relative" ref={servicesRef}>
                <DropdownBtn
                  isOpen={servicesDropdown}
                  onClick={() => {
                    closeAll();
                    setServicesDropdown(!servicesDropdown);
                  }}
                  icon={FaClipboardList}
                  label="Services"
                />
                {servicesDropdown && (
                  <DropdownMenu
                    position="right"
                    options={servicesOptions}
                    onSelect={(path) => {
                      navigate(path);
                      setServicesDropdown(false);
                    }}
                  />
                )}
              </div>
            )}

            {/* ✅ Clinic Dropdown — hidden in Inventory mode, includes OP */}
            {!isInventory && (
              <div className="relative" ref={clinicRef}>
                <DropdownBtn
                  isOpen={clinicDropdown}
                  onClick={() => {
                    closeAll();
                    setClinicDropdown(!clinicDropdown);
                  }}
                  icon={FaShoppingCart}
                  label="Clinic"
                />
                {clinicDropdown && (
                  <DropdownMenu
                    position="left"
                    options={clinicOptions}
                    onSelect={(path) => {
                      navigate(path);
                      setClinicDropdown(false);
                    }}
                  />
                )}
              </div>
            )}

            {/* ✅ GST Dropdown */}
            <div className="relative" ref={gstRef}>
              <DropdownBtn
                isOpen={gstDropdown}
                onClick={() => {
                  closeAll();
                  setGstDropdown(!gstDropdown);
                }}
                icon={FaFileAlt}
                label="GST"
              />
              {gstDropdown && (
                <DropdownMenu
                  position="right"
                  options={gstOptions}
                  onSelect={(path) => {
                    navigate(path);
                    setGstDropdown(false);
                  }}
                />
              )}
            </div>

            {/* ✅ Reports Dropdown — right beside GST */}
            <div className="relative" ref={reportsRef}>
              <DropdownBtn
                isOpen={reportsDropdown}
                onClick={() => {
                  closeAll();
                  setReportsDropdown(!reportsDropdown);
                }}
                icon={FaFileAlt}
                label="Reports"
              />
              {reportsDropdown && (
                <DropdownMenu
                  position="right"
                  options={
                    isInventory
                      ? reportsOptions.filter(
                          (o) =>
                            o.path !== "/service-report" &&
                            o.path !== "/service-charge-report" &&
                            o.path !== "/lab-bill-report",
                        )
                      : reportsOptions
                  }
                  onSelect={(path) => {
                    navigate(path);
                    setReportsDropdown(false);
                  }}
                />
              )}
            </div>
          </div>

          {/* User Menu */}
          <div className="relative shrink-0 ml-2" ref={userMenuRef}>
            <button
              onClick={() => setUserMenu(!userMenu)}
              className="p-2 rounded-md hover:bg-slate-800 flex items-center gap-2"
            >
              <FaUserCircle className="text-slate-300 text-xl" />
              {user && (
                <span className="text-sm text-slate-300 hidden xl:inline">
                  {user.login_name}
                </span>
              )}
            </button>
            {userMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-[#1a2332] border border-[#2d3e5f] rounded-lg shadow-xl z-50">
                <div className="p-4 border-b border-[#2d3e5f]">
                  <p className="text-white font-semibold">{user?.login_name}</p>
                  <p className="text-gray-400 text-sm">
                    {user?.login_type || "User"}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-900/20 transition"
                >
                  <FaSignOutAlt /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Mobile Top Bar ──────────────────────────── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3">
        {/* ✅ Dynamic Mobile Logo */}
        <div className="flex items-center gap-2">
          <div className="bg-[#0ea5e9] text-black w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm shrink-0">
            {companyLetter}
          </div>
          <span className="text-white font-semibold text-sm">
            {companyName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <span className="text-xs text-slate-400 hidden xs:inline">
              {user.login_name}
            </span>
          )}
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="text-slate-300 hover:text-white p-2 rounded-md hover:bg-slate-800 transition"
            aria-label="Toggle menu"
          >
            {mobileMenu ? (
              <FaTimes className="text-xl" />
            ) : (
              <FaBars className="text-xl" />
            )}
          </button>
        </div>
      </div>

      {/* ── Mobile Slide-down Menu ──────────────────── */}
      {mobileMenu && (
        <div className="md:hidden bg-[#0c1115] border-t border-slate-800 px-3 py-3 flex flex-col gap-1 max-h-[80vh] overflow-y-auto">
          <MenuLink
            to="/dashboard"
            icon={<FaTachometerAlt />}
            onClick={() => setMobileMenu(false)}
          >
            Dashboard
          </MenuLink>

          <MobileAccordion
            icon={FaBoxOpen}
            label="Masterdata"
            isOpen={mobileInventoryOpen}
            onToggle={() => setMobileInventoryOpen(!mobileInventoryOpen)}
            options={
              isInventory
                ? inventoryOptions.filter(
                    (o) =>
                      o.path !== "/master-data/categories" &&
                      o.path !== "/master-data/sub-categories",
                  )
                : inventoryOptions
            }
            onNavigate={handleMobileNav}
          />

          <MobileAccordion
            icon={FaTasks}
            label="Inventory"
            isOpen={mobileTasksOpen}
            onToggle={() => setMobileTasksOpen(!mobileTasksOpen)}
            options={tasksOptions}
            onNavigate={handleMobileNav}
          />

          <MenuLink
            to="/payments-receipts"
            icon={<FaFileAlt />}
            onClick={() => setMobileMenu(false)}
          >
            Payments
          </MenuLink>

          {/* Services — hidden in Inventory mode */}
          {!isInventory && (
            <MobileAccordion
              icon={FaClipboardList}
              label="Services"
              isOpen={mobileServicesOpen}
              onToggle={() => setMobileServicesOpen(!mobileServicesOpen)}
              options={servicesOptions}
              onNavigate={handleMobileNav}
            />
          )}

          {/* ✅ Clinic — hidden in Inventory mode, includes OP */}
          {!isInventory && (
            <MobileAccordion
              icon={FaShoppingCart}
              label="Clinic"
              isOpen={mobileClinicOpen}
              onToggle={() => setMobileClinicOpen(!mobileClinicOpen)}
              options={clinicOptions}
              onNavigate={handleMobileNav}
            />
          )}

          {/* ✅ GST in mobile */}
          <MobileAccordion
            icon={FaFileAlt}
            label="GST"
            isOpen={mobileGstOpen}
            onToggle={() => setMobileGstOpen(!mobileGstOpen)}
            options={gstOptions}
            onNavigate={handleMobileNav}
          />

          {/* ✅ Reports in mobile — right after GST, no duplicates */}
          <MobileAccordion
            icon={FaFileAlt}
            label="Reports"
            isOpen={mobileReportsOpen}
            onToggle={() => setMobileReportsOpen(!mobileReportsOpen)}
            options={
              isInventory
                ? reportsOptions.filter(
                    (o) =>
                      o.path !== "/service-report" &&
                      o.path !== "/service-charge-report" &&
                      o.path !== "/lab-bill-report",
                  )
                : reportsOptions
            }
            onNavigate={handleMobileNav}
          />

          <div className="h-px bg-slate-700 my-2" />

          {user && (
            <div className="px-4 py-2">
              <p className="text-white text-sm font-semibold">
                {user.login_name}
              </p>
              <p className="text-slate-400 text-xs">
                {user.login_type || "User"}
              </p>
            </div>
          )}
          <button
            onClick={() => {
              setMobileMenu(false);
              handleLogout();
            }}
            className="flex items-center gap-2 px-4 py-3 text-red-400 hover:bg-red-900/20 rounded-md transition text-sm"
          >
            <FaSignOutAlt /> Logout
          </button>
        </div>
      )}
    </header>
  );
}
