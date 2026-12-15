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
  FaTasks,FaSun,FaMoon 
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

// ── THEME TOGGLE BUTTON ───────────────────────────────────────
const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`relative w-14 h-7 rounded-full transition-all duration-500 focus:outline-none ${
        isDark
          ? "bg-slate-700 border border-slate-600"
          : "bg-sky-100 border border-sky-200"
      }`}
      style={{ flexShrink: 0 }}
    >
      {/* Track icons */}
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-amber-400 text-xs pointer-events-none">
        <FaSun size={12} />
      </span>
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">
        <FaMoon  size={11} />
      </span>

      {/* Sliding pill */}
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full shadow-md transition-all duration-400 flex items-center justify-center ${
          isDark
            ? "translate-x-7 bg-slate-900 text-blue-400"
            : "translate-x-0.5 bg-white text-amber-500"
        }`}
      >
        {isDark ? <FaMoon  size={12} /> : <FaSun  size={13} />}
      </span>
    </button>
  );
};

const MenuLink = ({ to, icon, children, onClick }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
          isActive
            ? isLight
              ? "bg-sky-600 text-white shadow"
              : "bg-blue-600 text-white shadow"
            : isLight
              ? "text-slate-600 hover:text-slate-900 hover:bg-sky-50"
              : "text-slate-300 hover:text-white"
        }`
      }
    >
      <span className="text-base">{icon}</span>
      <span>{children}</span>
    </NavLink>
  );
};

const DropdownBtn = ({ isOpen, onClick, icon: Icon, label }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
        isOpen
          ? isLight
            ? "text-white bg-sky-600 shadow-lg shadow-sky-200"
            : "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
          : isLight
            ? "text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            : "text-slate-300 hover:text-white hover:bg-slate-700/50"
      }`}
    >
      <Icon className="text-base relative z-10" />
      <span className="relative z-10">{label}</span>
      <span
        className={`text-xs transition-transform duration-300 relative z-10 ${isOpen ? "rotate-180" : ""}`}
      >
        ▼
      </span>
    </button>
  );
};

const DropdownMenu = ({ options, onSelect, position = "left" }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  let gridCols = 3;
  if (options.length > 6) gridCols = 4;
  const positionClass = position === "right" ? "right-0" : "left-0";

  return (
    <div
      className={`absolute ${positionClass} top-12 w-auto min-w-max border rounded-xl shadow-2xl z-50 p-4 mt-2 overflow-hidden backdrop-blur-sm ${
        isLight
          ? "bg-white border-sky-100 shadow-sky-100/60"
          : "bg-gradient-to-b from-[#1f2937] to-[#111827] border-blue-500/30 shadow-blue-600/20"
      }`}
    >
      <div
        className={`h-px mb-4 ${isLight ? "bg-sky-100" : "bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"}`}
      />
      <div
        className="grid gap-3"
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
              className={`p-4 rounded-lg border transition duration-300 group relative overflow-hidden flex flex-col items-center gap-2 text-center active:scale-95 ${
                isLight
                  ? "border-slate-100 hover:border-sky-200 bg-slate-50 hover:bg-sky-50"
                  : "border-slate-700/50 hover:border-blue-500/60 bg-slate-800/30 hover:bg-gradient-to-br hover:from-blue-600/20 hover:to-cyan-600/20"
              }`}
            >
              <div className="relative z-10">
                <Icon
                  className={`text-2xl transition duration-300 group-hover:scale-110 ${isLight ? "text-sky-500 group-hover:text-sky-600" : "text-blue-400 group-hover:text-cyan-300"}`}
                />
              </div>
              <span
                className={`relative z-10 flex-1 text-xs font-medium line-clamp-2 transition duration-200 ${isLight ? "text-slate-600 group-hover:text-slate-900" : "text-slate-300 group-hover:text-white"}`}
              >
                {option.label}
              </span>
              <div
                className={`absolute bottom-0 left-0 h-0.5 w-full scale-x-0 group-hover:scale-x-100 transition duration-300 origin-left ${isLight ? "bg-sky-400" : "bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0"}`}
              />
            </button>
          );
        })}
      </div>
      <div
        className={`h-px mt-4 ${isLight ? "bg-sky-100" : "bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"}`}
      />
    </div>
  );
};

const MobileAccordion = ({
  icon: Icon,
  label,
  isOpen,
  onToggle,
  options,
  onNavigate,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <div>
      <button
        onClick={onToggle}
        className={`w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition ${
          isLight
            ? "text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            : "text-slate-300 hover:text-white hover:bg-slate-700/50"
        }`}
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
        <div
          className={`ml-3 border-l-2 pl-3 flex flex-col gap-1 mt-1 mb-1 ${isLight ? "border-sky-300" : "border-blue-500/50"}`}
        >
          {options.map((opt, idx) => {
            const OptIcon = opt.icon;
            return (
              <button
                key={idx}
                onClick={() => onNavigate(opt.path)}
                className={`text-left flex items-center gap-2 px-3 py-2 text-sm rounded transition ${
                  isLight
                    ? "text-slate-600 hover:text-slate-900 hover:bg-sky-50"
                    : "text-slate-300 hover:text-white hover:bg-blue-600/20"
                }`}
              >
                <OptIcon
                  className={`text-sm shrink-0 ${isLight ? "text-sky-500" : "text-blue-400"}`}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function Header({ onLogout, user }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [companyName, setCompanyName] = useState("PHARMACY");
  const [companyLetter, setCompanyLetter] = useState("P");
  const [companyType, setCompanyType] = useState(0);
  const isInventory = companyType === 1;

  const [inventoryDropdown, setInventoryDropdown] = useState(false);
  const [tasksDropdown, setTasksDropdown] = useState(false);
  const [reportsDropdown, setReportsDropdown] = useState(false);
  const [gstDropdown, setGstDropdown] = useState(false);
  const [servicesDropdown, setServicesDropdown] = useState(false);
  const [clinicDropdown, setClinicDropdown] = useState(false);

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
        }
      })
      .catch((err) => console.log(err));
  };

  useEffect(() => {
    fetchCompanyData();
    const interval = setInterval(fetchCompanyData, 3000);
    window.addEventListener("companyTypeChanged", fetchCompanyData);
    return () => {
      clearInterval(interval);
      window.removeEventListener("companyTypeChanged", fetchCompanyData);
    };
  }, []);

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

  const closeAll = () => {
    setInventoryDropdown(false);
    setTasksDropdown(false);
    setServicesDropdown(false);
    setClinicDropdown(false);
    setReportsDropdown(false);
    setGstDropdown(false);
  };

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

  const clinicOptions = [
    { label: "Clinic", path: "/service-bill", icon: FaShoppingCart },
    { label: "S.Charges", path: "/service-charges", icon: FaMoneyBill },
    { label: "Lab Bill", path: "/lab-bill", icon: FaFlask },
    { label: "OP", path: "/op-bill", icon: FaSyringe },
  ];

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

  // ── HEADER BG based on theme ──────────────────────────────
  const headerBg = isLight
    ? "bg-white border-b border-sky-100 shadow-sm shadow-sky-100"
    : "bg-[#0d1218] border-b border-slate-800 shadow-md";

  const navBg = isLight
    ? "bg-white border-t border-sky-50"
    : "bg-[#0c1115] border-t border-slate-800";

  const userMenuBg = isLight
    ? "bg-white border border-sky-100 shadow-lg"
    : "bg-[#1a2332] border border-[#2d3e5f]";

  const logoAccent = isLight ? "bg-sky-600" : "bg-[#0ea5e9]";
  const logoText = isLight ? "text-slate-800" : "text-white";
  const logoSub = isLight ? "text-slate-400" : "text-slate-400";
  const mobileMenuBg = isLight
    ? "bg-white border-t border-sky-100"
    : "bg-[#0c1115] border-t border-slate-800";

  return (
    <header className={`${headerBg} sticky top-0 z-50`}>
      {/* ── Desktop Nav ───────────────────────────── */}
      <nav className={`${navBg} hidden md:block overflow-visible`}>
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center gap-1 overflow-visible">
          {/* Company Logo */}
          <div className="flex items-center gap-2 mr-4 shrink-0">
            <div
              className={`${logoAccent} text-white w-9 h-9 rounded-md flex items-center justify-center font-bold text-lg shrink-0`}
            >
              {companyLetter}
            </div>
            <div className="hidden xl:block">
              <div
                className={`${logoText} font-semibold text-sm leading-tight`}
              >
                {companyName}
              </div>
              <div className={`${logoSub} text-xs`}>Inventory Management</div>
            </div>
          </div>

          {/* Nav Items */}
          <div className="flex items-center gap-0.5 overflow-visible flex-1">
            <MenuLink to="/dashboard" icon={<FaTachometerAlt />}>
              Dashboard
            </MenuLink>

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

          {/* Right side: Theme Toggle + User Menu */}
          <div className="flex items-center gap-3 shrink-0 ml-2">
            <ThemeToggle />

            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenu(!userMenu)}
                className={`p-2 rounded-md flex items-center gap-2 transition ${isLight ? "hover:bg-sky-50" : "hover:bg-slate-800"}`}
              >
                <FaUserCircle
                  className={`text-xl ${isLight ? "text-slate-500" : "text-slate-300"}`}
                />
                {user && (
                  <span
                    className={`text-sm hidden xl:inline ${isLight ? "text-slate-600" : "text-slate-300"}`}
                  >
                    {user.login_name}
                  </span>
                )}
              </button>
              {userMenu && (
                <div
                  className={`absolute right-0 mt-2 w-48 rounded-lg shadow-xl z-50 ${userMenuBg}`}
                >
                  <div
                    className={`p-4 border-b ${isLight ? "border-sky-100" : "border-[#2d3e5f]"}`}
                  >
                    <p
                      className={`font-semibold ${isLight ? "text-slate-800" : "text-white"}`}
                    >
                      {user?.login_name}
                    </p>
                    <p className="text-gray-400 text-sm">
                      {user?.login_type || "User"}
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 transition rounded-b-lg"
                  >
                    <FaSignOutAlt /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* ── Mobile Top Bar ──────────────────────────── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div
            className={`${logoAccent} text-white w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm shrink-0`}
          >
            {companyLetter}
          </div>
          <span className={`font-semibold text-sm ${logoText}`}>
            {companyName}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user && (
            <span
              className={`text-xs hidden xs:inline ${isLight ? "text-slate-500" : "text-slate-400"}`}
            >
              {user.login_name}
            </span>
          )}
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className={`p-2 rounded-md transition ${isLight ? "text-slate-600 hover:text-slate-900 hover:bg-sky-50" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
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
        <div
          className={`md:hidden px-3 py-3 flex flex-col gap-1 max-h-[80vh] overflow-y-auto ${mobileMenuBg}`}
        >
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

          <MobileAccordion
            icon={FaFileAlt}
            label="GST"
            isOpen={mobileGstOpen}
            onToggle={() => setMobileGstOpen(!mobileGstOpen)}
            options={gstOptions}
            onNavigate={handleMobileNav}
          />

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

          <div
            className={`h-px my-2 ${isLight ? "bg-sky-100" : "bg-slate-700"}`}
          />
          {user && (
            <div className="px-4 py-2">
              <p
                className={`text-sm font-semibold ${isLight ? "text-slate-800" : "text-white"}`}
              >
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
            className="flex items-center gap-2 px-4 py-3 text-red-500 hover:bg-red-50 rounded-md transition text-sm"
          >
            <FaSignOutAlt /> Logout
          </button>
        </div>
      )}
    </header>
  );
}
