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
  FaTasks,
  FaSun,
  FaMoon,
  FaChevronDown,
  FaChevronRight,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

/* ─── STYLES ────────────────────────────────────────────────── */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');

  :root {
    --hdr-h: 64px;
  }

  .hdr-root {
    font-family: 'DM Sans', sans-serif;
  }

  /* ── Light ── */
  .hdr-light {
    --bg: #ffffff;
    --bg-nav: #f8fafc;
    --border: #e2e8f0;
    --accent: #0891b2;
    --accent-hover: #0e7490;
    --accent-soft: #ecfeff;
    --accent-glow: rgba(8,145,178,0.15);
    --text-primary: #0f172a;
    --text-secondary: #475569;
    --text-muted: #94a3b8;
    --pill-active-bg: #0891b2;
    --pill-active-text: #fff;
    --pill-hover-bg: #f0f9ff;
    --drop-bg: #ffffff;
    --drop-border: #e0f2fe;
    --drop-item-bg: #f8fafc;
    --drop-item-hover: #e0f2fe;
    --drop-icon: #0891b2;
    --logo-bg: linear-gradient(135deg, #0891b2, #06b6d4);
    --user-bg: #f1f5f9;
    --toggle-track: #e0f2fe;
    --shadow: 0 4px 24px rgba(8,145,178,0.10);
    --shadow-drop: 0 8px 40px rgba(8,145,178,0.14);
  }

  /* ── Dark ── */
  .hdr-dark {
    --bg: #0a0f1a;
    --bg-nav: #0d1422;
    --border: #1e2d45;
    --accent: #22d3ee;
    --accent-hover: #06b6d4;
    --accent-soft: rgba(34,211,238,0.08);
    --accent-glow: rgba(34,211,238,0.18);
    --text-primary: #f0f6ff;
    --text-secondary: #94a3b8;
    --text-muted: #475569;
    --pill-active-bg: rgba(34,211,238,0.18);
    --pill-active-text: #22d3ee;
    --pill-hover-bg: rgba(34,211,238,0.07);
    --drop-bg: #111827;
    --drop-border: #1e3a5f;
    --drop-item-bg: #0f1a2e;
    --drop-item-hover: rgba(34,211,238,0.10);
    --drop-icon: #22d3ee;
    --logo-bg: linear-gradient(135deg, #0891b2, #22d3ee);
    --user-bg: #141e30;
    --toggle-track: #1e3a5f;
    --shadow: 0 4px 32px rgba(0,0,0,0.4);
    --shadow-drop: 0 12px 48px rgba(0,0,0,0.6);
  }

  /* ── Header wrapper ── */
  .hdr-bar {
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow);
    position: sticky;
    top: 0;
    z-index: 40;
    height: var(--hdr-h);
    display: flex;
    align-items: center;
  }

  .hdr-inner {
    display: flex;
    align-items: center;
    width: 100%;
    max-width: 1600px;
    margin: 0 auto;
    padding: 0 20px;
    gap: 6px;
    height: 100%;
  }

  /* ── Logo ── */
  .hdr-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-right: 10px;
    flex-shrink: 0;
    text-decoration: none;
  }

  .hdr-logo-badge {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: var(--logo-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 17px;
    color: #fff;
    flex-shrink: 0;
    box-shadow: 0 2px 12px var(--accent-glow);
    overflow: hidden;
  }

  img.hdr-logo-badge {
    background: #fff;
    display: block;
  }

  .hdr-logo-text {
    display: flex;
    flex-direction: column;
    line-height: 1.1;
  }

  .hdr-logo-name {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 14px;
    color: var(--text-primary);
    letter-spacing: 0.02em;
  }

  .hdr-logo-sub {
    font-size: 10px;
    color: var(--text-muted);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  /* ── Divider ── */
  .hdr-divider {
    width: 1px;
    height: 28px;
    background: var(--border);
    margin: 0 6px;
    flex-shrink: 0;
  }

  /* ── Nav pills ── */
  .hdr-nav {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 1;
  }

  .hdr-pill {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border-radius: 8px;
    font-size: 13.5px;
    font-weight: 500;
    color: var(--text-secondary);
    cursor: pointer;
    background: transparent;
    border: none;
    transition: all 0.18s ease;
    text-decoration: none;
    white-space: nowrap;
    position: relative;
  }

  .hdr-pill:hover {
    background: var(--pill-hover-bg);
    color: var(--accent);
  }

  .hdr-pill.active {
    background: var(--pill-active-bg);
    color: var(--pill-active-text);
  }

  .hdr-pill.open {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .hdr-pill svg.icon {
    font-size: 13px;
    flex-shrink: 0;
  }

  .hdr-pill .chevron {
    font-size: 10px;
    transition: transform 0.2s;
    margin-left: 2px;
  }

  .hdr-pill .chevron.rotated {
    transform: rotate(180deg);
  }

  /* ── Dropdown ── */
  .hdr-drop-wrap {
    position: relative;
  }

  .hdr-drop {
    position: absolute;
    top: calc(100% + 8px);
    background: var(--drop-bg);
    border: 1px solid var(--drop-border);
    border-radius: 14px;
    box-shadow: var(--shadow-drop);
    padding: 14px;
    z-index: 200;
    min-width: 520px;
    animation: dropIn 0.16s ease;
  }

  .hdr-drop.right { right: 0; }
  .hdr-drop.left  { left: 0; }

  @keyframes dropIn {
    from { opacity: 0; transform: translateY(-6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .hdr-drop-grid {
    display: grid;
    gap: 6px;
  }

  .hdr-drop-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 12px 8px;
    border-radius: 10px;
    background: var(--drop-item-bg);
    border: 1px solid transparent;
    cursor: pointer;
    transition: all 0.16s ease;
    text-align: center;
  }

  .hdr-drop-item:hover {
    background: var(--drop-item-hover);
    border-color: var(--drop-border);
    transform: translateY(-1px);
  }

  .hdr-drop-item svg {
    font-size: 18px;
    color: var(--drop-icon);
    transition: transform 0.18s;
  }

  .hdr-drop-item:hover svg {
    transform: scale(1.15);
  }

  .hdr-drop-item span {
    font-size: 11.5px;
    font-weight: 500;
    color: var(--text-secondary);
    line-height: 1.25;
    word-break: break-word;
  }

  .hdr-drop-item:hover span {
    color: var(--text-primary);
  }

  /* ── Right actions ── */
  .hdr-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    margin-left: 8px;
  }

  /* ── Theme toggle ── */
  .hdr-toggle {
    width: 52px;
    height: 28px;
    border-radius: 99px;
    background: var(--toggle-track);
    border: 1px solid var(--border);
    position: relative;
    cursor: pointer;
    transition: background 0.3s;
    flex-shrink: 0;
    outline: none;
  }

  .hdr-toggle-thumb {
    position: absolute;
    top: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--bg);
    box-shadow: 0 1px 6px rgba(0,0,0,0.18);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: left 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    font-size: 10px;
  }

  .hdr-toggle-thumb.left  { left: 3px; color: #f59e0b; }
  .hdr-toggle-thumb.right { left: 27px; color: #6366f1; }

  /* ── User button ── */
  .hdr-user-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 99px;
    background: var(--user-bg);
    border: 1px solid var(--border);
    cursor: pointer;
    transition: all 0.18s;
    outline: none;
  }

  .hdr-user-btn:hover {
    border-color: var(--accent);
  }

  .hdr-user-btn .avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--logo-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 700;
    color: #fff;
    font-family: 'Space Grotesk', sans-serif;
    flex-shrink: 0;
  }

  .hdr-user-btn .uname {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-primary);
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ── User menu ── */
  .hdr-user-menu {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    width: 200px;
    background: var(--drop-bg);
    border: 1px solid var(--drop-border);
    border-radius: 12px;
    box-shadow: var(--shadow-drop);
    overflow: hidden;
    animation: dropIn 0.16s ease;
    z-index: 200;
  }

  .hdr-user-info {
    padding: 14px 16px;
    border-bottom: 1px solid var(--border);
  }

  .hdr-user-info .un {
    font-weight: 600;
    font-size: 14px;
    color: var(--text-primary);
  }

  .hdr-user-info .ut {
    font-size: 11px;
    color: var(--text-muted);
    margin-top: 2px;
  }

  .hdr-logout-btn {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    font-size: 13.5px;
    font-weight: 500;
    color: #ef4444;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: background 0.15s;
  }

  .hdr-logout-btn:hover {
    background: rgba(239,68,68,0.07);
  }

  /* ── Mobile hamburger ── */
  .hdr-hamburger {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--user-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--text-secondary);
    font-size: 16px;
    transition: all 0.15s;
  }

  .hdr-hamburger:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  /* ── Mobile drawer ── */
  .hdr-mobile-drawer {
    background: var(--bg);
    border-top: 1px solid var(--border);
    padding: 12px;
    max-height: 80vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .mob-link {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--text-secondary);
    text-decoration: none;
    transition: all 0.15s;
    cursor: pointer;
    border: none;
    background: transparent;
    width: 100%;
    text-align: left;
  }

  .mob-link:hover, .mob-link.active {
    background: var(--accent-soft);
    color: var(--accent);
  }

  .mob-link svg.icon { font-size: 14px; flex-shrink: 0; }
  .mob-link .flex-1 { flex: 1; }

  .mob-accordion-body {
    margin: 2px 0 4px 0;
    padding: 4px 0 4px 20px;
    border-left: 2px solid var(--drop-border);
    margin-left: 24px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .mob-sub-link {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 7px;
    font-size: 13px;
    color: var(--text-secondary);
    cursor: pointer;
    transition: all 0.14s;
    border: none;
    background: transparent;
    width: 100%;
    text-align: left;
  }

  .mob-sub-link:hover {
    background: var(--drop-item-hover);
    color: var(--accent);
  }

  .mob-sub-link svg { font-size: 12px; color: var(--drop-icon); flex-shrink: 0; }

  .mob-divider {
    height: 1px;
    background: var(--border);
    margin: 8px 0;
  }

  /* ── Responsive ── */
  @media (max-width: 1200px) {
    .hdr-logo-text { display: none; }
  }

  @media (max-width: 768px) {
    .hdr-nav, .hdr-divider { display: none; }
    .hdr-bar { height: 56px; }
    .hdr-inner { justify-content: space-between; }
    .hdr-logo { margin-right: 0; }
    .hdr-logo-text { display: flex; }
    .hdr-actions { margin-left: auto; }
    .hdr-user-btn { display: none; }
  }

  @media (min-width: 769px) {
    .hdr-mobile-drawer { display: none !important; }
    .hdr-hamburger { display: none !important; }
  }

  @media (max-width: 1080px) and (min-width: 769px) {
    .hdr-pill .label { display: none; }
    .hdr-pill { padding: 7px 10px; }
    .hdr-pill .chevron { display: none; }
  }
`;

/* ─── THEME TOGGLE ──────────────────────────────────────────── */
const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <button
      className="hdr-toggle"
      onClick={toggleTheme}
      title={isDark ? "Switch to Light" : "Switch to Dark"}
      aria-label="Toggle theme"
    >
      <span className={`hdr-toggle-thumb ${isDark ? "right" : "left"}`}>
        {isDark ? <FaMoon /> : <FaSun />}
      </span>
    </button>
  );
};

/* ─── NAV PILL (NavLink) ────────────────────────────────────── */
const NavPill = ({ to, icon: Icon, children, onClick }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) => `hdr-pill${isActive ? " active" : ""}`}
  >
    <Icon className="icon" />
    <span className="label">{children}</span>
  </NavLink>
);

/* ─── DROPDOWN BUTTON ───────────────────────────────────────── */
const DropBtn = ({ icon: Icon, label, isOpen, onClick }) => (
  <button className={`hdr-pill${isOpen ? " open" : ""}`} onClick={onClick}>
    <Icon className="icon" />
    <span className="label">{label}</span>
    <FaChevronDown className={`chevron${isOpen ? " rotated" : ""}`} />
  </button>
);

/* ─── DROPDOWN MENU ─────────────────────────────────────────── */
const DropMenu = ({ options, onSelect, position = "left", cols = 3 }) => {
  const colCount = options.length > 9 ? 4 : cols;
  return (
    <div className={`hdr-drop ${position}`}>
      <div
        className="hdr-drop-grid"
        style={{
          gridTemplateColumns: `repeat(${colCount}, minmax(110px, 1fr))`,
        }}
      >
        {options.map((opt, i) => {
          const Icon = opt.icon;
          return (
            <button
              key={i}
              className="hdr-drop-item"
              onClick={() => onSelect(opt.path)}
            >
              <Icon />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ─── MOBILE ACCORDION ──────────────────────────────────────── */
const MobAccordion = ({
  icon: Icon,
  label,
  isOpen,
  onToggle,
  options,
  onNavigate,
}) => (
  <div>
    <button className="mob-link" onClick={onToggle}>
      <Icon className="icon" />
      <span className="flex-1">{label}</span>
      <FaChevronDown
        style={{
          fontSize: 10,
          transition: "transform 0.2s",
          transform: isOpen ? "rotate(180deg)" : "none",
        }}
      />
    </button>
    {isOpen && (
      <div className="mob-accordion-body">
        {options.map((opt, i) => {
          const OIcon = opt.icon;
          return (
            <button
              key={i}
              className="mob-sub-link"
              onClick={() => onNavigate(opt.path)}
            >
              <OIcon />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    )}
  </div>
);

/* ─── ROLE HELPER ───────────────────────────────────────────── */
// Uses login_type_name fetched live from login_types table.
// Falls back to login_type_name stored at login time, then numeric map.
const getRoleLabel = (user, liveTypeName) => {
  if (liveTypeName && liveTypeName.trim()) return liveTypeName.trim();
  if (user?.login_type_name && user.login_type_name.trim())
    return user.login_type_name.trim();
  const t = user?.login_type;
  if (!t && t !== 0) return "User";
  if (t === 1 || t === "1") return "Admin";
  if (t === 2 || t === "2") return "Manager";
  if (t === 3 || t === "3") return "Staff";
  if (typeof t === "string" && t.trim()) return t;
  return "User";
};

/* ─── MAIN HEADER ───────────────────────────────────────────── */
export default function Header({ onLogout, user }) {
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState("PHARMACY");
  const [companyLetter, setCompanyLetter] = useState("P");
  const [companyLogo, setCompanyLogo] = useState("");
  const [companyType, setCompanyType] = useState(0);
  const isInventory = companyType === 1;

  const [clinicServices, setClinicServices] = useState(1);
  const [quotMode, setQuotMode] = useState(false);
  const showClinicServices = !isInventory && clinicServices === 1;

  // Live role name fetched from login_types table — always reflects DB truth
  const [liveTypeName, setLiveTypeName] = useState("");

  // ── Role flags ──────────────────────────────────────────────
  // Admin (login_type === 1 OR live type name === "admin") sees everything.
  // Cashier / Staff / Manager: Purchase, Payments, My Purchases, Payments Report are hidden.
  // liveTypeName is fetched fresh from login_types table on every load.
  const normRole = (s) => (s || "").toString().toLowerCase().replace(/[\s_-]/g, "");
  const isSuperAdmin =
    normRole(liveTypeName) === "superadmin" ||
    normRole(user?.login_type_name) === "superadmin";

  const isAdmin =
    isSuperAdmin ||
    user?.login_type === 1 ||
    user?.login_type === "1" ||
    liveTypeName?.trim().toLowerCase() === "admin" ||
    user?.login_type_name?.trim().toLowerCase() === "admin";

  useEffect(() => {
    const typeId = user?.login_type;
    if (!typeId) return;
    fetch(`${API_BASE}/login_types.php`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success" && Array.isArray(d.data)) {
          const match = d.data.find((lt) => String(lt.id) === String(typeId));
          if (match?.name) setLiveTypeName(match.name);
        }
      })
      .catch(() => {});
  }, [user?.login_type]);

  // Desktop dropdowns
  const [openDrop, setOpenDrop] = useState(null); // "master"|"inv"|"svc"|"clinic"|"gst"|"reports"
  const [userMenu, setUserMenu] = useState(false);

  // Mobile
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobAccordion, setMobAccordion] = useState(null);

  const headerRef = useRef(null);
  const userRef = useRef(null);

  /* fetch company */
  const fetchCompany = () => {
    fetch(`${API_BASE}/company.php?action=list`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "success" && d.data?.length) {
          const c = d.data[d.data.length - 1];
          const n = c.company_name || "PHARMACY";
          setCompanyName(n.toUpperCase());
          setCompanyLetter(n.charAt(0).toUpperCase());
          setCompanyLogo(c.company_logo || "");
          setCompanyType(Number(c.is_it_inventory_pharmacy ?? 0));
          setClinicServices(String(c.show_clinic_services) === "0" ? 0 : 1);
          setQuotMode(String(c.purchase_item_mode) === "0");
        }
      })
      .catch(console.log);
  };

  useEffect(() => {
    fetchCompany();
    const iv = setInterval(fetchCompany, 3000);
    window.addEventListener("companyTypeChanged", fetchCompany);
    return () => {
      clearInterval(iv);
      window.removeEventListener("companyTypeChanged", fetchCompany);
    };
  }, []);

  /* close dropdowns on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setOpenDrop(null);
        setUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = (name) => setOpenDrop((p) => (p === name ? null : name));

  const go = (path) => {
    navigate(path);
    setOpenDrop(null);
  };
  const mobileGo = (path) => {
    setMobileOpen(false);
    setMobAccordion(null);
    setTimeout(() => navigate(path), 10);
  };

  const handleLogout = () => {
    onLogout();
    navigate("/login", { replace: true });
  };

  /* ── nav data ── */
  const masterOptions = [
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
    {
      label: "Payment Modes",
      path: "/master-data/payment-modes",
      icon: FaMoneyBill,
    },
    { label: "Category", path: "/master-data/categories", icon: FaListAlt },
    {
      label: "Sub Category",
      path: "/master-data/sub-categories",
      icon: FaListAlt,
    },
    { label: "Lab Tests", path: "/master-data/lab-tests", icon: FaFlask },
    { label: "Refer By", path: "/master-data/refer-by", icon: FaHandshake },
  ];

  const invOptions = [
    { label: "Orders", path: "/orders", icon: FaShoppingCart },
    { label: "Purchase", path: "/purchase", icon: FaTruck },
    { label: "Sales", path: "/sales", icon: FaChartLine },
  ];

  // Non-admin users cannot see Purchase
  const filteredInv = isAdmin
    ? invOptions
    : invOptions.filter((o) => o.path !== "/purchase");

  const svcOptions = [
    { label: "Service", path: "/service", icon: FaClipboardList },
    { label: "Doctors", path: "/doctor", icon: FaStethoscope },
    { label: "Species", path: "/species", icon: FaVials },
    { label: "Breed", path: "/breed", icon: FaTags },
    { label: "Issue Category", path: "/issue-category", icon: FaListAlt },
    {
      label: "Issue Cat. Detail",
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

  const allReports = [
    { label: "My Orders", path: "/my-orders", icon: FaClipboardList },
    { label: "My Purchases", path: "/my-purchases", icon: FaShoppingCart },
    { label: "My Sales", path: "/my-sales", icon: FaChartLine },
    { label: quotMode ? "My Quotations" : "My Prebills", path: "/my-prebills", icon: FaFileAlt },
    { label: "OP Report", path: "/op-report", icon: FaStethoscope },
    { label: "Profit & Loss", path: "/profit-loss", icon: FaPercentage },
    { label: "Expiry Report", path: "/expiry-report", icon: FaFileAlt },
    { label: "Service Report", path: "/service-report", icon: FaFileAlt },
    { label: "Stock On Date", path: "/stock-on-date", icon: FaFileAlt },
    {
      label: "Account Outstanding",
      path: "/accountReportByCustomer",
      icon: FaFileAlt,
    },
    {
      label: "Service Charges Report",
      path: "/service-charge-report",
      icon: FaFileAlt,
    },
    { label: "Item Wise Report", path: "/item-wise-report", icon: FaFileAlt },
    { label: "Item Outstanding", path: "/item-outstanding", icon: FaFileAlt },
    { label: "Bills Outstanding", path: "/bills-outstanding", icon: FaFileAlt },
    { label: "Lab Bill Report", path: "/lab-bill-report", icon: FaFileAlt },
    { label: "Payments Report", path: "/payments-report", icon: FaFileAlt },
    { label: "Account Ledger", path: "/account-ledger", icon: FaFileAlt },
  ];

  // Build reports list:
  // 1. Inventory mode: hide service/clinic/lab/op reports
  // 2. Non-admin (cashier etc.): also hide My Purchases and Payments Report
  const reportsOptions = (() => {
    let list = allReports;

    if (!showClinicServices) {
      list = list.filter(
        (o) =>
          o.path !== "/service-report" &&
          o.path !== "/service-charge-report" &&
          o.path !== "/lab-bill-report" &&
          o.path !== "/op-report",
      );
    }

    if (!isAdmin) {
      list = list.filter(
        (o) => o.path !== "/my-purchases" && o.path !== "/payments-report",
      );
    }

    return list;
  })();

  // Company → super-admin only. Inventory mode also hides category/sub-category/lab tests.
  const filteredMaster = masterOptions.filter((o) => {
    if (o.path === "/master-data/company" && !isSuperAdmin) return false;
    if (
      !showClinicServices &&
      (o.path === "/master-data/categories" ||
        o.path === "/master-data/sub-categories" ||
        o.path === "/master-data/lab-tests")
    )
      return false;
    return true;
  });

  const userInitial = user?.login_name?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      <style>{styles}</style>
      <header
        className={`hdr-root ${theme === "dark" ? "hdr-dark" : "hdr-light"}`}
        ref={headerRef}
      >
        <div className="hdr-bar">
          <div className="hdr-inner">
            {/* ── Logo ── */}
            <NavLink to="/dashboard" className="hdr-logo">
              {companyLogo ? (
                <img
                  src={companyLogo}
                  alt={companyName}
                  className="hdr-logo-badge"
                  style={{
                    objectFit: "contain",
                    padding: 3,
                    background: "#fff",
                  }}
                  onError={(e) => {
                    const span = document.createElement("div");
                    span.className = "hdr-logo-badge";
                    span.textContent = companyLetter;
                    e.currentTarget.replaceWith(span);
                  }}
                />
              ) : (
                <div className="hdr-logo-badge">{companyLetter}</div>
              )}
              <div className="hdr-logo-text">
                <span className="hdr-logo-name">{companyName}</span>
                <span className="hdr-logo-sub">Inventory Management</span>
              </div>
            </NavLink>

            <div className="hdr-divider" />

            {/* ── Desktop nav ── */}
            <nav className="hdr-nav">
              <NavPill to="/dashboard" icon={FaTachometerAlt}>
                Dashboard
              </NavPill>

              {/* Masterdata */}
              <div className="hdr-drop-wrap">
                <DropBtn
                  icon={FaBoxOpen}
                  label="Masterdata"
                  isOpen={openDrop === "master"}
                  onClick={() => toggle("master")}
                />
                {openDrop === "master" && (
                  <DropMenu
                    options={filteredMaster}
                    onSelect={go}
                    position="left"
                    cols={4}
                  />
                )}
              </div>

              {/* Inventory — Purchase hidden for non-admins */}
              <div className="hdr-drop-wrap">
                <DropBtn
                  icon={FaTasks}
                  label="Inventory"
                  isOpen={openDrop === "inv"}
                  onClick={() => toggle("inv")}
                />
                {openDrop === "inv" && (
                  <DropMenu
                    options={filteredInv}
                    onSelect={go}
                    position="left"
                    cols={3}
                  />
                )}
              </div>

              {/* Payments — hidden for non-admins */}
              {isAdmin && (
                <NavPill to="/payments-receipts" icon={FaWallet}>
                  Payments
                </NavPill>
              )}

              {/* Services — pharmacy mode only */}
              {showClinicServices && (
                <div className="hdr-drop-wrap">
                  <DropBtn
                    icon={FaClipboardList}
                    label="Services"
                    isOpen={openDrop === "svc"}
                    onClick={() => toggle("svc")}
                  />
                  {openDrop === "svc" && (
                    <DropMenu
                      options={svcOptions}
                      onSelect={go}
                      position="left"
                      cols={4}
                    />
                  )}
                </div>
              )}

              {/* Clinic — pharmacy mode only */}
              {showClinicServices && (
                <div className="hdr-drop-wrap">
                  <DropBtn
                    icon={FaShoppingCart}
                    label="Clinic"
                    isOpen={openDrop === "clinic"}
                    onClick={() => toggle("clinic")}
                  />
                  {openDrop === "clinic" && (
                    <DropMenu
                      options={clinicOptions}
                      onSelect={go}
                      position="left"
                      cols={2}
                    />
                  )}
                </div>
              )}

              {/* GST */}
              <div className="hdr-drop-wrap">
                <DropBtn
                  icon={FaPercentage}
                  label="GST"
                  isOpen={openDrop === "gst"}
                  onClick={() => toggle("gst")}
                />
                {openDrop === "gst" && (
                  <DropMenu
                    options={gstOptions}
                    onSelect={go}
                    position="right"
                    cols={4}
                  />
                )}
              </div>

              {/* Reports */}
              <div className="hdr-drop-wrap">
                <DropBtn
                  icon={FaChartLine}
                  label="Reports"
                  isOpen={openDrop === "reports"}
                  onClick={() => toggle("reports")}
                />
                {openDrop === "reports" && (
                  <DropMenu
                    options={reportsOptions}
                    onSelect={go}
                    position="right"
                    cols={4}
                  />
                )}
              </div>
            </nav>

            {/* ── Right actions ── */}
            <div className="hdr-actions">
              <ThemeToggle />

              {/* User menu */}
              <div className="hdr-drop-wrap" ref={userRef}>
                <button
                  className="hdr-user-btn"
                  onClick={() => setUserMenu((p) => !p)}
                >
                  <div className="avatar">{userInitial}</div>
                  {user && <span className="uname">{user.login_name}</span>}
                  <FaChevronDown
                    style={{
                      fontSize: 10,
                      color: "var(--text-muted)",
                      transition: "transform 0.2s",
                      transform: userMenu ? "rotate(180deg)" : "none",
                    }}
                  />
                </button>
                {userMenu && (
                  <div className="hdr-user-menu">
                    <div className="hdr-user-info">
                      <div className="un">{user?.login_name}</div>
                      <div className="ut">
                        {getRoleLabel(user, liveTypeName)}
                      </div>
                    </div>
                    <button className="hdr-logout-btn" onClick={handleLogout}>
                      <FaSignOutAlt /> Logout
                    </button>
                  </div>
                )}
              </div>

              {/* Hamburger */}
              <button
                className="hdr-hamburger"
                onClick={() => setMobileOpen((p) => !p)}
                aria-label="Menu"
              >
                {mobileOpen ? <FaTimes /> : <FaBars />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile drawer ── */}
        {mobileOpen && (
          <div className="hdr-mobile-drawer">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `mob-link${isActive ? " active" : ""}`
              }
              onClick={() => setMobileOpen(false)}
            >
              <FaTachometerAlt className="icon" />
              <span>Dashboard</span>
            </NavLink>

            <MobAccordion
              icon={FaBoxOpen}
              label="Masterdata"
              isOpen={mobAccordion === "master"}
              onToggle={() =>
                setMobAccordion((p) => (p === "master" ? null : "master"))
              }
              options={filteredMaster}
              onNavigate={mobileGo}
            />

            {/* Inventory — Purchase hidden for non-admins */}
            <MobAccordion
              icon={FaTasks}
              label="Inventory"
              isOpen={mobAccordion === "inv"}
              onToggle={() =>
                setMobAccordion((p) => (p === "inv" ? null : "inv"))
              }
              options={filteredInv}
              onNavigate={mobileGo}
            />

            {/* Payments — hidden for non-admins */}
            {isAdmin && (
              <NavLink
                to="/payments-receipts"
                className={({ isActive }) =>
                  `mob-link${isActive ? " active" : ""}`
                }
                onClick={() => setMobileOpen(false)}
              >
                <FaWallet className="icon" />
                <span>Payments</span>
              </NavLink>
            )}

            {/* Services — pharmacy mode only */}
            {showClinicServices && (
              <MobAccordion
                icon={FaClipboardList}
                label="Services"
                isOpen={mobAccordion === "svc"}
                onToggle={() =>
                  setMobAccordion((p) => (p === "svc" ? null : "svc"))
                }
                options={svcOptions}
                onNavigate={mobileGo}
              />
            )}

            {/* Clinic — pharmacy mode only */}
            {showClinicServices && (
              <MobAccordion
                icon={FaShoppingCart}
                label="Clinic"
                isOpen={mobAccordion === "clinic"}
                onToggle={() =>
                  setMobAccordion((p) => (p === "clinic" ? null : "clinic"))
                }
                options={clinicOptions}
                onNavigate={mobileGo}
              />
            )}

            <MobAccordion
              icon={FaPercentage}
              label="GST"
              isOpen={mobAccordion === "gst"}
              onToggle={() =>
                setMobAccordion((p) => (p === "gst" ? null : "gst"))
              }
              options={gstOptions}
              onNavigate={mobileGo}
            />

            <MobAccordion
              icon={FaChartLine}
              label="Reports"
              isOpen={mobAccordion === "reports"}
              onToggle={() =>
                setMobAccordion((p) => (p === "reports" ? null : "reports"))
              }
              options={reportsOptions}
              onNavigate={mobileGo}
            />

            <div className="mob-divider" />

            {user && (
              <div style={{ padding: "8px 12px" }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {user.login_name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-muted)",
                    marginTop: 2,
                  }}
                >
                  {getRoleLabel(user, liveTypeName)}
                </div>
              </div>
            )}

            <button
              className="hdr-logout-btn"
              style={{ borderRadius: 8 }}
              onClick={() => {
                setMobileOpen(false);
                handleLogout();
              }}
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        )}
      </header>
    </>
  );
}
