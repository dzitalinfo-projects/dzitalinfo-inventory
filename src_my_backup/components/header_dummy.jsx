// import React, { useState, useEffect, useRef } from "react";
// import { NavLink, useNavigate } from "react-router-dom";
// import {
//   FaBell,
//   FaUserCircle,
//   FaSearch,
//   FaTachometerAlt,
//   FaTruck,
//   FaBoxOpen,
//   FaUsers,
//   FaShoppingCart,
//   FaChartLine,
//   FaFileAlt,
//   FaPercentage,
//   FaWallet,
//   FaBars,
//   FaTimes,
//   FaSignOutAlt,
//   FaBuilding,
//   FaUserTie,
//   FaTags,
//   FaCapsules,
//   FaRoad,
//   FaMoneyBill,
//   FaBox,
//   FaUniversity
// } from "react-icons/fa";

// const MenuLink = ({ to, icon, children, onClick }) => (
//   <NavLink
//     to={to}
//     onClick={onClick}
//     className={({ isActive }) =>
//       `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
//         isActive
//           ? "bg-blue-600 text-white shadow"
//           : "text-slate-300 hover:text-white"
//       }`
//     }
//   >
//     <span className="text-base">{icon}</span>
//     <span>{children}</span>
//   </NavLink>
// );

// export default function Header({ onLogout, user }) {
//   const [mobileMenu, setMobileMenu] = useState(false);
//   const [userMenu, setUserMenu] = useState(false);
//   const [inventoryDropdown, setInventoryDropdown] = useState(false);
//     const [reportsDropdown, setReportsDropdown] = useState(false);  // ADD THIS LINE
//   const reportsRef = useRef(null);  // ADD THIS LINE
//   const navigate = useNavigate();
//   const inventoryRef = useRef(null);

//   // Close dropdown when clicking outside
//  // Close dropdown when clicking outside
// useEffect(() => {
//   function handleClickOutside(event) {
//     if (inventoryRef.current && !inventoryRef.current.contains(event.target)) {
//       setInventoryDropdown(false);
//     }
//     if (reportsRef.current && !reportsRef.current.contains(event.target)) {  // ADD THIS
//       setReportsDropdown(false);
//     }
//   }

//   if (inventoryDropdown || reportsDropdown) {  // UPDATED
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }
// }, [inventoryDropdown, reportsDropdown]);  // UPDATED

//   const handleLogout = () => {
//     onLogout();
//     navigate("/login", { replace: true });
//   };

//   const inventoryOptions = [
//     { label: "Company", path: "/master-data/company", icon: FaBuilding },
//     { label: "Users", path: "/master-data/users", icon: FaUsers },
//     { label: "Groups", path: "/master-data/groups", icon: FaUserTie },
//     { label: "Brands", path: "/master-data/brands", icon: FaTags },
//     { label: "Manufacture", path: "/master-data/manufacture", icon: FaCapsules },
//     { label: "Routes", path: "/master-data/routes", icon: FaRoad },
//     { label: "Accounts", path: "/master-data/accounts", icon: FaMoneyBill },
//     { label: "Products", path: "/master-data/products", icon: FaBox },
//     { label: "Banks", path: "/master-data/banks", icon: FaUniversity },
//   ];

  

//    const reportsOptions = [
//     { label: "My Purchases", path: "/my-purchases", icon: FaShoppingCart },
//     { label: "My Sales", path: "/my-sales", icon: FaChartLine },
//   ];

//   return (
//     <header className="bg-[#0d1218] border-b border-slate-800 shadow-md sticky top-0 z-50">
     
//       {/* Desktop Menu */}
//       <nav className="bg-[#0c1115] border-t border-slate-800 hidden md:block overflow-visible">
//         <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 overflow-visible">



         
        

// <div className="flex items-center gap-3 mr-8">
//   <div className="bg-[#0ea5e9] text-black w-10 h-10 rounded-md flex items-center justify-center font-bold text-lg">
//     P
//   </div>
//   <div className="hidden sm:block">
//     <div className="text-white font-semibold">PHARMACY</div>
//     <div className="text-slate-400 text-xs">Inventory Management</div>
//   </div>
// </div>

        
//           <MenuLink to="/dashboard" icon={<FaTachometerAlt />}>Dashboard</MenuLink>
          
//           {/* Inventory Dropdown */}
//           <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 overflow-visible">

//           <div className="relative group" ref={inventoryRef}>
//             <button
//               onClick={() => setInventoryDropdown(!inventoryDropdown)}
//               className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
//                 inventoryDropdown
//                   ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
//                   : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
//               }`}
//             >
//               {/* Shimmer Effect */}
//               <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${inventoryDropdown ? "animate-pulse" : ""}`}></div>
              
//               <FaBoxOpen className="text-base relative z-10" />
//               <span className="relative z-10">Masterdata</span>
//               <span className={`text-xs transition-transform duration-300 relative z-10 ${inventoryDropdown ? "rotate-180" : ""}`}>▼</span>
//             </button>
            
//             {/* Dropdown Menu */}
//             {inventoryDropdown && (
//               <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
//                 {/* Decorative Top Line */}
//                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                
//                 {inventoryOptions.map((option, idx) => {
//                   const Icon = option.icon;
//                   return (
//                     <button
//                       key={idx}
//                       onClick={() => {
//                         navigate(option.path);
//                         setInventoryDropdown(false);
//                       }}
//                       className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
//                     >
//                       {/* Animated Background */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
//                       {/* Click Effect Ripple */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
//                       {/* Icon */}
//                       <div className="relative z-10 flex-shrink-0">
//                         <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
//                       </div>
                      
//                       {/* Label */}
//                       <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                      
//                       {/* Arrow */}
//                       <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
                      
//                       {/* Bottom Border on Hover */}
//                       <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
//                     </button>
//                   );
//                 })}
                
//                 {/* Decorative Bottom Line */}
//                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
//               </div>
//             )}
//           </div>
          
//           <MenuLink to="/orders" icon={<FaShoppingCart />}>Orders</MenuLink>
//           <MenuLink to="/purchase" icon={<FaShoppingCart />}>Purchase</MenuLink>
//                     <MenuLink to="/sales" icon={<FaChartLine />}>Sales</MenuLink>

//           <MenuLink to="/payments-receipts" icon={<FaFileAlt />}>Payments</MenuLink>
                  

//           {/* <MenuLink to="/reports" icon={<FaFileAlt />}>Reports</MenuLink> */}



//                     {/* Reports Dropdown */}
//           <div className="relative group" ref={reportsRef}>
//             <button
//               onClick={() => setReportsDropdown(!reportsDropdown)}
//               className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
//                 reportsDropdown
//                   ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
//                   : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
//               }`}
//             >
//               {/* Shimmer Effect */}
//               <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${reportsDropdown ? "animate-pulse" : ""}`}></div>
              
//               <FaFileAlt className="text-base relative z-10" />
//               <span className="relative z-10">Reports</span>
//               <span className={`text-xs transition-transform duration-300 relative z-10 ${reportsDropdown ? "rotate-180" : ""}`}>▼</span>
//             </button>
            
//             {/* Dropdown Menu */}
//             {reportsDropdown && (
//               <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
//                 {/* Decorative Top Line */}
//                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                
//                 {reportsOptions.map((option, idx) => {
//                   const Icon = option.icon;
//                   return (
//                     <button
//                       key={idx}
//                       onClick={() => {
//                         navigate(option.path);
//                         setReportsDropdown(false);
//                       }}
//                       className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
//                     >
//                       {/* Animated Background */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
//                       {/* Click Effect Ripple */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
//                       {/* Icon */}
//                       <div className="relative z-10 flex-shrink-0">
//                         <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
//                       </div>
                      
//                       {/* Label */}
//                       <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                      
//                       {/* Arrow */}
//                       <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
                      
//                       {/* Bottom Border on Hover */}
//                       <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
//                     </button>
//                   );
//                 })}
                
//                 {/* Decorative Bottom Line */}
//                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
//               </div>
//             )}
//           </div>
//           </div>

// <div className="flex items-center gap-3 ml-auto">
//   <div className="relative">
//     <button
//       onClick={() => setUserMenu(!userMenu)}
//       className="p-2 rounded-md hover:bg-slate-800 flex items-center gap-2"
//     >
//       <FaUserCircle className="text-slate-300 text-xl" />
//       {user && <span className="text-sm text-slate-300 hidden sm:inline">{user.login_name}</span>}
//     </button>
//     {/* User Dropdown */}
//     {userMenu && (
//       <div className="absolute right-0 mt-2 w-48 bg-[#1a2332] border border-[#2d3e5f] rounded-lg shadow-xl z-50">
//         <div className="p-4 border-b border-[#2d3e5f]">
//           <p className="text-white font-semibold">{user?.login_name}</p>
//           <p className="text-gray-400 text-sm">{user?.login_type || 'User'}</p>
//         </div>
//         <button
//           onClick={handleLogout}
//           className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-900/20 transition"
//         >
//           <FaSignOutAlt />
//           Logout
//         </button>
//       </div>
//     )}
//   </div>
// </div>


//           {/* <MenuLink to="/accounts" icon={<FaWallet />}>Accounts</MenuLink> */}
//         </div>
//       </nav>

//       {/* Mobile Dropdown Menu */}
//       {mobileMenu && (
//         <div className="md:hidden bg-[#0c1115] border-t border-slate-800 px-4 py-3 flex flex-col gap-2">
//           <MenuLink to="/dashboard" icon={<FaTachometerAlt />} onClick={() => setMobileMenu(false)}>Dashboard</MenuLink>
//           <MenuLink to="/suppliers" icon={<FaTruck />} onClick={() => setMobileMenu(false)}>Suppliers</MenuLink>
          
//           {/* Mobile Inventory Dropdown */}
//           <div>
//             <button
//               onClick={() => setInventoryDropdown(!inventoryDropdown)}
//               className={`w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
//                 inventoryDropdown
//                   ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600"
//                   : "text-slate-300 hover:text-white hover:bg-slate-700/50"
//               }`}
//             >
//               {/* Shimmer Effect */}
//               <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${inventoryDropdown ? "animate-pulse" : ""}`}></div>
              
//               <FaBoxOpen className="text-base relative z-10" />
//               <span className="relative z-10">Inventory</span>
//               <span className={`text-xs ml-auto transition-transform duration-300 relative z-10 ${inventoryDropdown ? "rotate-180" : ""}`}>▼</span>
//             </button>
            
//             {inventoryDropdown && (
//               <div className="ml-2 flex flex-col gap-1 mt-2 border-l-2 border-blue-500/50 pl-3 bg-blue-900/10 rounded-lg p-2">
//                 {inventoryOptions.map((option, idx) => {
//                   const Icon = option.icon;
//                   return (
//                     <button
//                       key={idx}
//                       onClick={() => {
//                         navigate(option.path);
//                         setInventoryDropdown(false);
//                         setMobileMenu(false);
//                       }}
//                       className="text-left flex items-center gap-1 px-3 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-blue-600/20 rounded transition duration-200 group relative overflow-hidden active:scale-95"
//                     >
//                       {/* Animated Background */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-500/5 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
//                       {/* Click Effect Ripple */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
//                       <Icon className="text-blue-400 group-hover:text-cyan-300 transition group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 duration-300 relative z-10 flex-shrink-0" />
//                       <span className="relative z-10 group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
//                     </button>
//                   );
//                 })}
//               </div>
//             )}
//           </div>
          
//           <MenuLink to="/orders" icon={<FaShoppingCart />} onClick={() => setMobileMenu(false)}>Orders</MenuLink>
//           <MenuLink to="/purchase" icon={<FaShoppingCart />} onClick={() => setMobileMenu(false)}>Purchase</MenuLink>
//           <MenuLink to="/payments-receipts" icon={<FaFileAlt />} onClick={() => setMobileMenu(false)}>Payments And Reciepts</MenuLink>
//           <MenuLink to="/sales" icon={<FaChartLine />} onClick={() => setMobileMenu(false)}>Sales</MenuLink>
//           {/* Mobile Reports Dropdown */}
//           <div>
//             <button
//               onClick={() => setReportsDropdown(!reportsDropdown)}
//               className={`w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
//                 reportsDropdown
//                   ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600"
//                   : "text-slate-300 hover:text-white hover:bg-slate-700/50"
//               }`}
//             >
//               {/* Shimmer Effect */}
//               <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${reportsDropdown ? "animate-pulse" : ""}`}></div>
              
//               <FaFileAlt className="text-base relative z-10" />
//               <span className="relative z-10">Reports</span>
//               <span className={`text-xs ml-auto transition-transform duration-300 relative z-10 ${reportsDropdown ? "rotate-180" : ""}`}>▼</span>
//             </button>
            
//             {reportsDropdown && (
//               <div className="ml-2 flex flex-col gap-1 mt-2 border-l-2 border-blue-500/50 pl-3 bg-blue-900/10 rounded-lg p-2">
//                 {reportsOptions.map((option, idx) => {
//                   const Icon = option.icon;
//                   return (
//                     <button
//                       key={idx}
//                       onClick={() => {
//                         navigate(option.path);
//                         setReportsDropdown(false);
//                         setMobileMenu(false);
//                       }}
//                       className="text-left flex items-center gap-1 px-3 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-blue-600/20 rounded transition duration-200 group relative overflow-hidden active:scale-95"
//                     >
//                       {/* Animated Background */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-500/5 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
//                       {/* Click Effect Ripple */}
//                       <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
//                       <Icon className="text-blue-400 group-hover:text-cyan-300 transition group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 duration-300 relative z-10 flex-shrink-0" />
//                       <span className="relative z-10 group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
//                     </button>
//                   );
//                 })}
//               </div>
//             )}
//           </div>          <MenuLink to="/debit-note" icon={<FaFileAlt />} onClick={() => setMobileMenu(false)}>Debit Note</MenuLink>
//           <MenuLink to="/accounts" icon={<FaWallet />} onClick={() => setMobileMenu(false)}>Accounts</MenuLink>
//           <button
//             onClick={() => {
//               handleLogout();
//               setMobileMenu(false);
//             }}
//             className="flex items-center gap-2 px-3 py-2 text-red-400 hover:bg-red-900/20 rounded-md transition"
//           >
//             <FaSignOutAlt />
//             Logout
//           </button>
//         </div>
//       )}
//     </header>
//   );
// }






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
  FaUniversity
  
} from "react-icons/fa";


import { FaTasks } from "react-icons/fa"; // (at the top if not already imported)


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

export default function Header({ onLogout, user }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [inventoryDropdown, setInventoryDropdown] = useState(false);
  const [tasksDropdown, setTasksDropdown] = useState(false);
    const [reportsDropdown, setReportsDropdown] = useState(false);  // ADD THIS LINE
    const [servicesDropdown, setServicesDropdown] = useState(false);
const servicesRef = useRef(null);
    const tasksRef = useRef(null);
  const reportsRef = useRef(null);  // ADD THIS LINE

const [clinicDropdown, setClinicDropdown] = useState(false);
const clinicRef = useRef(null);

  const tasksOptions = [
  { label: "Orders", path: "/orders", icon: FaShoppingCart },
  { label: "Purchase", path: "/purchase", icon: FaShoppingCart },
  { label: "Sales", path: "/sales", icon: FaChartLine },
];


  const navigate = useNavigate();
  const inventoryRef = useRef(null);

  // Close dropdown when clicking outside
 // Close dropdown when clicking outside
useEffect(() => {
  function handleClickOutside(event) {
    if (inventoryRef.current && !inventoryRef.current.contains(event.target)) {
      setInventoryDropdown(false);
    }
    if (reportsRef.current && !reportsRef.current.contains(event.target)) {  // ADD THIS
      setReportsDropdown(false);
    }
    if (tasksRef.current && !tasksRef.current.contains(event.target)) {
  setTasksDropdown(false);
}

if (clinicRef.current && !clinicRef.current.contains(event.target)) {
  setClinicDropdown(false);
}

  if (servicesRef.current && !servicesRef.current.contains(event.target)) {
        setServicesDropdown(false);
      }
  }

  if (inventoryDropdown || reportsDropdown || tasksDropdown || servicesDropdown || clinicDropdown) {  // UPDATED
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }
}, [inventoryDropdown, reportsDropdown, tasksDropdown, servicesDropdown, clinicDropdown ]);  // UPDATED
  const handleLogout = () => {
    onLogout();
    navigate("/login", { replace: true });
  };

  const inventoryOptions = [
    { label: "Company", path: "/master-data/company", icon: FaBuilding },
    { label: "Users", path: "/master-data/users", icon: FaUsers },
    { label: "Groups", path: "/master-data/groups", icon: FaUserTie },
    { label: "Brands", path: "/master-data/brands", icon: FaTags },
    { label: "Manufacture", path: "/master-data/manufacture", icon: FaCapsules },
    { label: "Routes", path: "/master-data/routes", icon: FaRoad },
    { label: "Accounts", path: "/master-data/accounts", icon: FaMoneyBill },
    { label: "Products", path: "/master-data/products", icon: FaBox },
    { label: "Banks", path: "/master-data/banks", icon: FaUniversity },
  ];


  const servicesOptions = [
    { label: "Service", path: "/service", icon: FaClipboardList },
    { label: "Doctors", path: "/doctor", icon: FaStethoscope },
    { label: "Species", path: "/species", icon: FaVials },
    { label: "Breed", path: "/breed", icon: FaTags },
    { label: "Issue Category", path: "/issue-category", icon: FaListAlt },
    { label: "Issue Category Detail", path: "/issuecategorydetail", icon: FaListAlt },
    { label: "Tests", path: "/tests", icon: FaChartLine },
    { label: "Test Category", path: "/test-category", icon: FaChartLine },
    { label: "Vaccine", path: "/vaccine", icon: FaSyringe },
    { label: "Vaccine Category", path: "/vaccine-category", icon: FaSyringe },
  ];
  
// Add this with your other options arrays:
const clinicOptions = [
  { label: "Clinic", path: "/service-bill", icon: FaShoppingCart },
  { label: "S.Charges", path: "/service-charges", icon: FaMoneyBill },
];
   const reportsOptions = [
    { label: "My Purchases", path: "/my-purchases", icon: FaShoppingCart },
    { label: "My Sales", path: "/my-sales", icon: FaChartLine },
    // { label: "service-charges", path: "/service-charges", icon: FaFileAlt },
    // { label: "clinic", path: "/service-bill", icon: FaFileAlt },
    { label: "Service Report", path: "/service-report", icon: FaFileAlt },

    { label: "Service Charges Report", path: "/service-charge-report", icon: FaFileAlt },
  ];

  return (
    <header className="bg-[#0d1218] border-b border-slate-800 shadow-md sticky top-0 z-50">
     
      {/* Desktop Menu */}
      <nav className="bg-[#0c1115] border-t border-slate-800 hidden md:block overflow-visible">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 overflow-visible">



         
        

<div className="flex items-center gap-3 mr-8">
  <div className="bg-[#0ea5e9] text-black w-10 h-10 rounded-md flex items-center justify-center font-bold text-lg">
    P
  </div>
  <div className="hidden sm:block">
    <div className="text-white font-semibold">PHARMACY</div>
    <div className="text-slate-400 text-xs">Inventory Management</div>
  </div>
</div>

        
          <MenuLink to="/dashboard" icon={<FaTachometerAlt />}>Dashboard</MenuLink>
          
          {/* Inventory Dropdown */}
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 overflow-visible">

          <div className="relative group" ref={inventoryRef}>
            <button
              onClick={() => setInventoryDropdown(!inventoryDropdown)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
                inventoryDropdown
                  ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
              }`}
            >
              {/* Shimmer Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${inventoryDropdown ? "animate-pulse" : ""}`}></div>
              
              <FaBoxOpen className="text-base relative z-10" />
              <span className="relative z-10">Masterdata</span>
              <span className={`text-xs transition-transform duration-300 relative z-10 ${inventoryDropdown ? "rotate-180" : ""}`}>▼</span>
            </button>
            
            {/* Dropdown Menu */}
            {inventoryDropdown && (
              <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
                {/* Decorative Top Line */}
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                
                {inventoryOptions.map((option, idx) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        navigate(option.path);
                        setInventoryDropdown(false);
                      }}
                      className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
                    >
                      {/* Animated Background */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
                      {/* Click Effect Ripple */}
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
                      {/* Icon */}
                      <div className="relative z-10 flex-shrink-0">
                        <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
                      </div>
                      
                      {/* Label */}
                      <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                      
                      {/* Arrow */}
                      <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
                      
                      {/* Bottom Border on Hover */}
                      <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
                    </button>
                  );
                })}
                
                {/* Decorative Bottom Line */}
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
              </div>
            )}
          </div>
          
       {/* Tasks Dropdown */}
       <div className="relative group" ref={tasksRef}>

<div className="relative group">
  <button
    onClick={() => setTasksDropdown?.(prev => !prev)}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
      tasksDropdown
        ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
        : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
    }`}
    type="button"
  >
    <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${tasksDropdown ? "animate-pulse" : ""}`}></div>
    <FaTasks className="text-base relative z-10" />
    <span className="relative z-10">Inventory</span>
    <span className={`text-xs transition-transform duration-300 relative z-10 ${tasksDropdown ? "rotate-180" : ""}`}>▼</span>
  </button>
  {tasksDropdown && (
    <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
      {tasksOptions.map((option, idx) => {
        const Icon = option.icon;
        return (
          <button
            key={idx}
            onClick={() => {
              navigate(option.path);
              setTasksDropdown?.(false);
            }}
            className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
            <div className="relative z-10 flex-shrink-0">
              <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
            </div>
            <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
            <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
            <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
          </button>
        );
      })}
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
    </div>
  )}
</div>
</div>


          <MenuLink to="/payments-receipts" icon={<FaFileAlt />}>Payments</MenuLink>


<div className="relative" ref={servicesRef}>
            <button
              onClick={() => setServicesDropdown(!servicesDropdown)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
                servicesDropdown
                  ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
              }`}
            >
              {/* Shimmer Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${servicesDropdown ? "animate-pulse" : ""}`}></div>
              
              <FaClipboardList className="text-base relative z-10" />
              <span className="relative z-10">Services</span>
              <span className={`text-xs transition-transform duration-300 relative z-10 ${servicesDropdown ? "rotate-180" : ""}`}>▼</span>
            </button>
            {servicesDropdown && (
              <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                {servicesOptions.map((option, idx) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        navigate(option.path);
                        setServicesDropdown(false);
                      }}
                      className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      <div className="relative z-10 flex-shrink-0">
                        <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
                      </div>
                      <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                      <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
                      <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
                    </button>
                  );
                })}
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
              </div>
            )}
          </div>


                  

          {/* <MenuLink to="/reports" icon={<FaFileAlt />}>Reports</MenuLink> */}
<div className="relative group" ref={clinicRef}>
  <button
    onClick={() => setClinicDropdown(!clinicDropdown)}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
      clinicDropdown
        ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
        : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
    }`}
  >
    <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${clinicDropdown ? "animate-pulse" : ""}`}></div>
    <FaShoppingCart className="text-base relative z-10" />
    <span className="relative z-10">Clinic</span>
    <span className={`text-xs transition-transform duration-300 relative z-10 ${clinicDropdown ? "rotate-180" : ""}`}>▼</span>
  </button>
  {clinicDropdown && (
    <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
      {clinicOptions.map((option, idx) => {
        const Icon = option.icon;
        return (
          <button
            key={idx}
            onClick={() => {
              navigate(option.path);
              setClinicDropdown(false);
            }}
            className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
            <div className="relative z-10 flex-shrink-0">
              <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
            </div>
            <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
            <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
            <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
          </button>
        );
      })}
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
    </div>
  )}
</div>


                    {/* Reports Dropdown */}
          <div className="relative group" ref={reportsRef}>
            <button
              onClick={() => setReportsDropdown(!reportsDropdown)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
                reportsDropdown
                  ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg shadow-blue-600/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50 group-hover:shadow-lg group-hover:shadow-blue-500/20"
              }`}
            >
              {/* Shimmer Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${reportsDropdown ? "animate-pulse" : ""}`}></div>
              
              <FaFileAlt className="text-base relative z-10" />
              <span className="relative z-10">Reports</span>
              <span className={`text-xs transition-transform duration-300 relative z-10 ${reportsDropdown ? "rotate-180" : ""}`}>▼</span>
            </button>
            
            {/* Dropdown Menu */}
            {reportsDropdown && (
              <div className="absolute left-0 top-12 w-64 bg-gradient-to-b from-[#1f2937] to-[#111827] border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-600/20 z-50 py-2 mt-1 overflow-hidden backdrop-blur-sm">
                {/* Decorative Top Line */}
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                
                {reportsOptions.map((option, idx) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        navigate(option.path);
                        setReportsDropdown(false);
                      }}
                      className="w-full flex items-center gap-1 px-4 py-3.5 text-slate-300 hover:text-white transition duration-200 group relative overflow-hidden active:scale-95"
                    >
                      {/* Animated Background */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-600/10 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
                      {/* Click Effect Ripple */}
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
                      {/* Icon */}
                      <div className="relative z-10 flex-shrink-0">
                        <Icon className="text-lg text-blue-400 group-hover:text-cyan-300 group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 transition duration-300" />
                      </div>
                      
                      {/* Label */}
                      <span className="relative z-10 flex-1 text-sm font-medium group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                      
                      {/* Arrow */}
                      <span className="relative z-10 text-slate-500 group-hover:text-cyan-300 transition opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-active:opacity-100 duration-200">→</span>
                      
                      {/* Bottom Border on Hover */}
                      <div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-400 to-blue-500/0 scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition duration-300 origin-left"></div>
                    </button>
                  );
                })}
                
                {/* Decorative Bottom Line */}
                <div className="h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent mt-1"></div>
              </div>
            )}
          </div>
          </div>

<div className="flex items-center gap-3 ml-auto">
  <div className="relative">
    <button
      onClick={() => setUserMenu(!userMenu)}
      className="p-2 rounded-md hover:bg-slate-800 flex items-center gap-2"
    >
      <FaUserCircle className="text-slate-300 text-xl" />
      {user && <span className="text-sm text-slate-300 hidden sm:inline">{user.login_name}</span>}
    </button>
    {/* User Dropdown */}
    {userMenu && (
      <div className="absolute right-0 mt-2 w-48 bg-[#1a2332] border border-[#2d3e5f] rounded-lg shadow-xl z-50">
        <div className="p-4 border-b border-[#2d3e5f]">
          <p className="text-white font-semibold">{user?.login_name}</p>
          <p className="text-gray-400 text-sm">{user?.login_type || 'User'}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-900/20 transition"
        >
          <FaSignOutAlt />
          Logout
        </button>
      </div>
    )}
  </div>
</div>


          {/* <MenuLink to="/accounts" icon={<FaWallet />}>Accounts</MenuLink> */}
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {mobileMenu && (
        <div className="md:hidden bg-[#0c1115] border-t border-slate-800 px-4 py-3 flex flex-col gap-2">
          <MenuLink to="/dashboard" icon={<FaTachometerAlt />} onClick={() => setMobileMenu(false)}>Dashboard</MenuLink>
          <MenuLink to="/suppliers" icon={<FaTruck />} onClick={() => setMobileMenu(false)}>Suppliers</MenuLink>
          
          {/* Mobile Inventory Dropdown */}
          <div>
            <button
              onClick={() => setInventoryDropdown(!inventoryDropdown)}
              className={`w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
                inventoryDropdown
                  ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50"
              }`}
            >
              {/* Shimmer Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${inventoryDropdown ? "animate-pulse" : ""}`}></div>
              
              <FaBoxOpen className="text-base relative z-10" />
              <span className="relative z-10">Inventory</span>
              <span className={`text-xs ml-auto transition-transform duration-300 relative z-10 ${inventoryDropdown ? "rotate-180" : ""}`}>▼</span>
            </button>
            
            {inventoryDropdown && (
              <div className="ml-2 flex flex-col gap-1 mt-2 border-l-2 border-blue-500/50 pl-3 bg-blue-900/10 rounded-lg p-2">
                {inventoryOptions.map((option, idx) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        navigate(option.path);
                        setInventoryDropdown(false);
                        setMobileMenu(false);
                      }}
                      className="text-left flex items-center gap-1 px-3 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-blue-600/20 rounded transition duration-200 group relative overflow-hidden active:scale-95"
                    >
                      {/* Animated Background */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-500/5 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
                      {/* Click Effect Ripple */}
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
                      <Icon className="text-blue-400 group-hover:text-cyan-300 transition group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 duration-300 relative z-10 flex-shrink-0" />
                      <span className="relative z-10 group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          

                    <MenuLink to="/payments-receipts" icon={<FaFileAlt />} onClick={() => setMobileMenu(false)}>Payments And Reciepts</MenuLink>

          {/* Mobile Reports Dropdown */}
          <div>
            <button
              onClick={() => setReportsDropdown(!reportsDropdown)}
              className={`w-full text-left flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition duration-300 relative overflow-hidden ${
                reportsDropdown
                  ? "text-white bg-gradient-to-r from-blue-600 to-cyan-600"
                  : "text-slate-300 hover:text-white hover:bg-slate-700/50"
              }`}
            >
              {/* Shimmer Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent ${reportsDropdown ? "animate-pulse" : ""}`}></div>
              
              <FaFileAlt className="text-base relative z-10" />
              <span className="relative z-10">Reports</span>
              <span className={`text-xs ml-auto transition-transform duration-300 relative z-10 ${reportsDropdown ? "rotate-180" : ""}`}>▼</span>
            </button>
            
            {reportsDropdown && (
              <div className="ml-2 flex flex-col gap-1 mt-2 border-l-2 border-blue-500/50 pl-3 bg-blue-900/10 rounded-lg p-2">
                {reportsOptions.map((option, idx) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        navigate(option.path);
                        setReportsDropdown(false);
                        setMobileMenu(false);
                      }}
                      className="text-left flex items-center gap-1 px-3 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-blue-600/20 rounded transition duration-200 group relative overflow-hidden active:scale-95"
                    >
                      {/* Animated Background */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-blue-500/5 to-cyan-600/0 opacity-0 group-hover:opacity-100 transition duration-300"></div>
                      
                      {/* Click Effect Ripple */}
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-400/20 to-blue-500/0 opacity-0 group-active:opacity-100 transition duration-500"></div>
                      
                      <Icon className="text-blue-400 group-hover:text-cyan-300 transition group-hover:scale-125 group-hover:rotate-12 group-active:rotate-180 group-active:scale-110 duration-300 relative z-10 flex-shrink-0" />
                      <span className="relative z-10 group-hover:translate-x-0.5 transition duration-200">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>          <MenuLink to="/debit-note" icon={<FaFileAlt />} onClick={() => setMobileMenu(false)}>Debit Note</MenuLink>
          <MenuLink to="/accounts" icon={<FaWallet />} onClick={() => setMobileMenu(false)}>Accounts</MenuLink>
          <button
            onClick={() => {
              handleLogout();
              setMobileMenu(false);
            }}
            className="flex items-center gap-2 px-3 py-2 text-red-400 hover:bg-red-900/20 rounded-md transition"
          >
            <FaSignOutAlt />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
