import React, { useState, useEffect, useRef } from "react";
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
  const gridCols = options.length <= 3 ? 3 : options.length <= 6 ? 3 : 4;
  const positionClass = position === "right" ? "right-0" : "left-0";

  return (
    <div
      className={`absolute ${positionClass} top-12 w-auto min-w-max bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 p-4 mt-2 overflow-hidden backdrop-blur-sm`}
    >
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mb-4" />

      <div
        className={`grid gap-3`}
        style={{
          gridTemplateColumns: `repeat(${Math.min(gridCols, options.length)}, minmax(140px, 1fr))`,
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

  // ── Desktop dropdown states ────────────────────────
  const [inventoryDropdown, setInventoryDropdown] = useState(false);
  const [tasksDropdown, setTasksDropdown] = useState(false);
  const [reportsDropdown, setReportsDropdown] = useState(false);
  const [servicesDropdown, setServicesDropdown] = useState(false);
  const [clinicDropdown, setClinicDropdown] = useState(false);

  // ── Mobile accordion states (separate from desktop) ─
  const [mobileInventoryOpen, setMobileInventoryOpen] = useState(false);
  const [mobileTasksOpen, setMobileTasksOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [mobileClinicOpen, setMobileClinicOpen] = useState(false);
  const [mobileReportsOpen, setMobileReportsOpen] = useState(false);

  const inventoryRef = useRef(null);
  const tasksRef = useRef(null);
  const reportsRef = useRef(null);
  const servicesRef = useRef(null);
  const clinicRef = useRef(null);
  const userMenuRef = useRef(null);

  const navigate = useNavigate();

  // ── Close desktop dropdowns on outside click ───────
  useEffect(() => {
    function handleClickOutside(event) {
      if (inventoryRef.current && !inventoryRef.current.contains(event.target))
        setInventoryDropdown(false);
      if (reportsRef.current && !reportsRef.current.contains(event.target))
        setReportsDropdown(false);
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

  // ── Mobile navigation: close menu then navigate ────
  const handleMobileNav = (path) => {
    setMobileMenu(false);
    setMobileInventoryOpen(false);
    setMobileTasksOpen(false);
    setMobileServicesOpen(false);
    setMobileClinicOpen(false);
    setMobileReportsOpen(false);
    // Small delay ensures state flushes before route change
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
  ];

  const clinicOptions = [
    { label: "Clinic", path: "/service-bill", icon: FaShoppingCart },
    { label: "S.Charges", path: "/service-charges", icon: FaMoneyBill },
    { label: "Lab Bill", path: "/lab-bill", icon: FaFlask },
  ];

  const reportsOptions = [
    { label: "My Purchases", path: "/my-purchases", icon: FaShoppingCart },
    { label: "My Sales", path: "/my-sales", icon: FaChartLine },
    { label: "Profit & Loss", path: "/profit-loss", icon: FaPercentage },
    { label: "Expiry Report", path: "/expiry-report", icon: FaFileAlt },
    { label: "Service Report", path: "/service-report", icon: FaFileAlt },
    { label: "Stock On Date", path: "/stock-on-date", icon: FaFileAlt },
    { label: "HSN Wise GST Report", path: "/hsnwise", icon: FaFileAlt },
    { label: "B2B Report", path: "/b2breport", icon: FaFileAlt },
    { label: "B2C Report", path: "/b2creport", icon: FaFileAlt },
    { label: "GSTR-3B Report", path: "/gstr3b", icon: FaFileAlt },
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
    { label: "Lab Bill Report", path: "/lab-bill-report", icon: FaFileAlt },
  ];

  return (
    <header className="bg-[#0d1218] border-b border-slate-800 shadow-md sticky top-0 z-50">
      {/* ── Desktop Nav ─────────────────────────────── */}
      <nav className="bg-[#0c1115] border-t border-slate-800 hidden md:block overflow-visible">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-2 overflow-visible flex-wrap">
          {/* Logo */}
          <div className="flex items-center gap-3 mr-6 shrink-0">
            <div className="bg-[#0ea5e9] text-black w-10 h-10 rounded-md flex items-center justify-center font-bold text-lg">
              P
            </div>
            <div className="hidden lg:block">
              <div className="text-white font-semibold">PHARMACY</div>
              <div className="text-slate-400 text-xs">Inventory Management</div>
            </div>
          </div>

          {/* Nav Items */}
          <div className="flex items-center gap-1 flex-wrap overflow-visible flex-1">
            <MenuLink to="/dashboard" icon={<FaTachometerAlt />}>
              Dashboard
            </MenuLink>

            {/* Masterdata Dropdown */}
            <div className="relative" ref={inventoryRef}>
              <DropdownBtn
                isOpen={inventoryDropdown}
                onClick={() => {
                  setInventoryDropdown(!inventoryDropdown);
                  setTasksDropdown(false);
                  setServicesDropdown(false);
                  setClinicDropdown(false);
                  setReportsDropdown(false);
                }}
                icon={FaBoxOpen}
                label="Masterdata"
              />
              {inventoryDropdown && (
                <DropdownMenu
                  position="left"
                  options={inventoryOptions}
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
                  setTasksDropdown(!tasksDropdown);
                  setInventoryDropdown(false);
                  setServicesDropdown(false);
                  setClinicDropdown(false);
                  setReportsDropdown(false);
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

            {/* Services Dropdown */}
            <div className="relative" ref={servicesRef}>
              <DropdownBtn
                isOpen={servicesDropdown}
                onClick={() => {
                  setServicesDropdown(!servicesDropdown);
                  setInventoryDropdown(false);
                  setTasksDropdown(false);
                  setClinicDropdown(false);
                  setReportsDropdown(false);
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

            {/* Clinic Dropdown */}
            <div className="relative" ref={clinicRef}>
              <DropdownBtn
                isOpen={clinicDropdown}
                onClick={() => {
                  setClinicDropdown(!clinicDropdown);
                  setInventoryDropdown(false);
                  setTasksDropdown(false);
                  setServicesDropdown(false);
                  setReportsDropdown(false);
                }}
                icon={FaShoppingCart}
                label="Clinic"
              />
              {clinicDropdown && (
                <DropdownMenu
                  position="right"
                  options={clinicOptions}
                  onSelect={(path) => {
                    navigate(path);
                    setClinicDropdown(false);
                  }}
                />
              )}
            </div>

            {/* Reports Dropdown */}
            <div className="relative" ref={reportsRef}>
              <DropdownBtn
                isOpen={reportsDropdown}
                onClick={() => {
                  setReportsDropdown(!reportsDropdown);
                  setInventoryDropdown(false);
                  setTasksDropdown(false);
                  setServicesDropdown(false);
                  setClinicDropdown(false);
                }}
                icon={FaFileAlt}
                label="Reports"
              />
              {reportsDropdown && (
                <DropdownMenu
                  position="right"
                  options={reportsOptions}
                  onSelect={(path) => {
                    navigate(path);
                    setReportsDropdown(false);
                  }}
                />
              )}
            </div>
          </div>

          {/* User Menu */}
          <div className="relative shrink-0 ml-auto" ref={userMenuRef}>
            <button
              onClick={() => setUserMenu(!userMenu)}
              className="p-2 rounded-md hover:bg-slate-800 flex items-center gap-2"
            >
              <FaUserCircle className="text-slate-300 text-xl" />
              {user && (
                <span className="text-sm text-slate-300 hidden lg:inline">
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
        <div className="flex items-center gap-2">
          <div className="bg-[#0ea5e9] text-black w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm shrink-0">
            P
          </div>
          <span className="text-white font-semibold text-sm">PHARMACY</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile user info */}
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
          {/* Dashboard */}
          <MenuLink
            to="/dashboard"
            icon={<FaTachometerAlt />}
            onClick={() => setMobileMenu(false)}
          >
            Dashboard
          </MenuLink>

          {/* Masterdata */}
          <MobileAccordion
            icon={FaBoxOpen}
            label="Masterdata"
            isOpen={mobileInventoryOpen}
            onToggle={() => setMobileInventoryOpen(!mobileInventoryOpen)}
            options={inventoryOptions}
            onNavigate={handleMobileNav}
          />

          {/* Inventory */}
          <MobileAccordion
            icon={FaTasks}
            label="Inventory"
            isOpen={mobileTasksOpen}
            onToggle={() => setMobileTasksOpen(!mobileTasksOpen)}
            options={tasksOptions}
            onNavigate={handleMobileNav}
          />

          {/* Payments */}
          <MenuLink
            to="/payments-receipts"
            icon={<FaFileAlt />}
            onClick={() => setMobileMenu(false)}
          >
            Payments
          </MenuLink>

          {/* Services */}
          <MobileAccordion
            icon={FaClipboardList}
            label="Services"
            isOpen={mobileServicesOpen}
            onToggle={() => setMobileServicesOpen(!mobileServicesOpen)}
            options={servicesOptions}
            onNavigate={handleMobileNav}
          />

          {/* Clinic */}
          <MobileAccordion
            icon={FaShoppingCart}
            label="Clinic"
            isOpen={mobileClinicOpen}
            onToggle={() => setMobileClinicOpen(!mobileClinicOpen)}
            options={clinicOptions}
            onNavigate={handleMobileNav}
          />

          {/* Reports */}
          <MobileAccordion
            icon={FaFileAlt}
            label="Reports"
            isOpen={mobileReportsOpen}
            onToggle={() => setMobileReportsOpen(!mobileReportsOpen)}
            options={reportsOptions}
            onNavigate={handleMobileNav}
          />

          {/* Divider */}
          <div className="h-px bg-slate-700 my-2" />

          {/* User info + Logout */}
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
