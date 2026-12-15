  import React, {
    useState,
    useEffect,
    useCallback,
    useMemo,
    memo,
    useRef,
  } from "react";
  import { API_BASE } from "../config";
  import { useTheme } from "../context/ThemeContext";
  import {
    FiEdit3,
    FiX,
    FiAlertCircle,
    FiCheckCircle,
    FiRefreshCw,
    FiUpload,
    FiEye,
    FiEyeOff,
    FiImage,
    FiTrash2,
    FiToggleLeft,
    FiShoppingBag,
    FiSave,
    FiDatabase,
    FiDownload,
  } from "react-icons/fi";
  import {
    MdBusiness,
    MdPhone,
    MdLocationOn,
    MdCardGiftcard,
    MdWork,
    MdPerson,
    MdLocationCity,
    MdQrCode,
  } from "react-icons/md";

  // ─── Logo Image Component with Error Handling ────────────────────────────
  const LogoImage = memo(({ src, alt, className, fallback = null }) => {
    const [hasError, setHasError] = useState(false);
    const [isLoading, setIsLoading] = useState(!!src);

    const handleError = () => {
      console.warn("Image failed to load:", src);
      setHasError(true);
      setIsLoading(false);
    };

    const handleLoad = () => {
      setIsLoading(false);
      setHasError(false);
    };

    if (hasError || !src) {
      return fallback || <div className={className} />;
    }

    return (
      <img
        src={src}
        alt={alt}
        className={className}
        onError={handleError}
        onLoad={handleLoad}
        style={{
          opacity: isLoading ? 0.5 : 1,
          transition: "opacity 0.3s ease-in-out",
        }}
      />
    );
  });
  LogoImage.displayName = "LogoImage";

  const getThemePalette = (isLight) => ({
    pageBg: isLight
      ? "linear-gradient(135deg, #f0f4f8 0%, #e8f0f7 50%, #dfe9f3 100%)"
      : "linear-gradient(135deg, #0a0e27 0%, #1a1f3a 50%, #0f1629 100%)",
    headerText: isLight ? "text-slate-900" : "text-white",
    headerSubText: isLight ? "text-slate-500" : "text-slate-400",
    errorBg: isLight
      ? "bg-red-50 border-red-300 text-red-700"
      : "bg-red-900/30 border-red-500/50 text-red-300",
    successBg: isLight
      ? "bg-emerald-50 border-emerald-300 text-emerald-700"
      : "bg-emerald-900/30 border-emerald-500/50 text-emerald-300",
    inputBg: isLight
      ? "bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
      : "bg-slate-800/60 border-slate-600 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
    cardBg: isLight
      ? "bg-white/80 backdrop-blur-xl border-white/60 shadow-md hover:shadow-xl"
      : "bg-slate-900/50 backdrop-blur-xl border-slate-700/60 shadow-xl hover:shadow-2xl",
    cardTitle: isLight ? "text-slate-900" : "text-white",
    cardText: isLight ? "text-slate-600" : "text-slate-300",
    cardStrong: isLight ? "text-slate-800" : "text-slate-100",
    textMuted: isLight ? "text-slate-400" : "text-slate-500",
    badgeActive: isLight
      ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
      : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50",
    badgeInactive: isLight
      ? "bg-red-100 text-red-700 ring-1 ring-red-300"
      : "bg-red-500/20 text-red-300 ring-1 ring-red-500/50",
    badgeInventory: isLight
      ? "bg-purple-100 text-purple-700 ring-1 ring-purple-300"
      : "bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/50",
    badgePharmacy: isLight
      ? "bg-blue-100 text-blue-700 ring-1 ring-blue-300"
      : "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/50",
    buttonPrimary: isLight
      ? "bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white shadow-md hover:shadow-lg"
      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-md hover:shadow-lg",
    cancelBtnBg: isLight
      ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
      : "bg-slate-700/60 hover:bg-slate-600/60 text-white border border-slate-600",
    modalBg: isLight
      ? "bg-white border border-slate-200 shadow-2xl"
      : "bg-[#0f1629] border border-slate-700/50 shadow-2xl",
    modalHeaderBg: isLight
      ? "bg-slate-50/80 border-b border-slate-200"
      : "bg-slate-800/60 border-b border-slate-700/60",
    sectionBg: isLight
      ? "bg-slate-50/70 border border-slate-200/80"
      : "bg-slate-800/30 border border-slate-700/60",
    sectionHeadBg: isLight
      ? "bg-white/60 border-b border-slate-200/60"
      : "bg-slate-800/50 border-b border-slate-700/50",
    sectionTitle: isLight ? "text-slate-500" : "text-slate-400",
    divider: isLight ? "border-slate-100" : "border-slate-700/50",
    uploadZone: isLight
      ? "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40"
      : "border-slate-600 bg-slate-800/40 hover:border-blue-500 hover:bg-blue-500/10",
    uploadZoneQr: isLight
      ? "border-slate-300 bg-slate-50 hover:border-violet-400 hover:bg-violet-50/40"
      : "border-slate-600 bg-slate-800/40 hover:border-violet-500 hover:bg-violet-500/10",
  });

  const EMPTY_FORM = {
    company_name: "",
    proprietor_name: "",
    proprietor_mobile: "",
    gstin_number: "",
    gstin_type: "0",
    aadhar_number: "",
    adress: "",
    city: "",
    state: "",
    country: "",
    bank: "",
    account_number: "",
    ifsc_code: "",
    upi_number: "",
    date_of_purchase: "",
    date_of_renewal: "",
    date_of_expire: "",
    project_amount: "",
    renewal_amount: "",
    drug_license: "",
    food_license: "",
    company_code: "",
    academic_start: "",
    academic_end: "",
    status: "",
    terms_and_conditions: "",
    is_it_inventory_pharmacy: "0",
    show_logo: "1",
    show_qr: "0",

    age_baby_min: "0.00",
    age_children_min: "1.00",
    age_adult_min: "12.10",
    // Sale header field visibility
    show_refer_by: "1",
    show_route: "1",
    show_sales_by: "0",
    show_gender: "1",
    show_age: "1",
    show_vehicle_number: "1",
    show_billing_address: "1",
    show_shipping_address: "1",
    invoice_prefix: "SAL",
    // Purchase table column visibility
    show_place_of_supply: "1",
    show_uom: "1",
    show_hsn: "1",
    show_batch: "1",
    show_expiry: "1",
    show_mrp: "1",
    show_manufacturer: "1",
    show_discount: "1",
    show_sale_price: "1",
    show_profit: "1",
    show_discount_amount: "1",
    show_tax: "1",
    // Sale table column visibility
    sale_show_place_of_supply: "1",
    sale_show_uom: "1",
    sale_show_hsn: "1",
    sale_show_batch: "1",
    sale_show_expiry: "1",
    sale_show_mrp: "1",
    sale_show_discount: "1",
    sale_show_discount_amount: "1",
    sale_show_sale_price: "1",
    sale_show_tax: "1",
    sale_show_profit: "1",
    sale_show_mrp_on_disc: "1",
    show_rate: "1",
    show_margin: "1",
    show_cases: "1",
    show_pieces: "1",
    show_free_qty: "1",
    sale_show_rate: "1",
    sale_show_margin: "1",
    sale_show_cases: "1",
    sale_show_pieces: "1",
    sale_show_free_qty: "1",
    show_imei: "1",
    sale_show_imei: "1",
    show_strips: "0",
    show_strip_amt: "0",
    show_tax_amount: "0",
    show_taxable_amount: "0",
    sale_show_strips: "0",
    sale_show_strip_amt: "0",
    sale_show_tax_amount: "0",
    sale_show_taxable_amount: "0",
    show_prebill: "0",
    sale_show_manufacturer: "0",
    purchase_item_mode: "1",
    show_clinic_services: "1",
    whole_sale_eligible: "0",
    secret_pin: "",
    sale_show_purchase_price: "0",
    sale_show_mrp_on_invoice: "1",
    purchase_show_mrp_on_invoice: "1",
  };

  // ─── Field ────────────────────────────────────────────────────────────────────
  const Field = memo(({ label, required, children }) => (
    <div className="flex flex-col gap-1">
      <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  ));
  Field.displayName = "Field";

  // ─── Section ──────────────────────────────────────────────────────────────────
  const Section = memo(
    ({ icon, iconColor, title, children, className = "", p }) => (
      <div className={`rounded-xl overflow-hidden ${p.sectionBg} ${className}`}>
        <div className={`flex items-center gap-2 px-4 py-2 ${p.sectionHeadBg}`}>
          <span style={{ color: iconColor, fontSize: 14 }}>{icon}</span>
          <span
            className={`text-[10px] font-bold uppercase tracking-widest ${p.sectionTitle}`}
          >
            {title}
          </span>
        </div>
        <div className="p-4">{children}</div>
      </div>
    ),
  );
  Section.displayName = "Section";

  // ─── Toggle Switch ────────────────────────────────────────────────────────
  const Toggle = memo(({ checked, onChange, label, sublabel, isLight }) => (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col">
        <span
          className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
        >
          {label}
        </span>
        {sublabel && (
          <span
            className={`text-xs mt-0.5 ${isLight ? "text-slate-400" : "text-slate-500"}`}
          >
            {sublabel}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
          checked ? "bg-blue-500" : isLight ? "bg-slate-200" : "bg-slate-700"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  ));
  Toggle.displayName = "Toggle";

  // ─── Logo Upload ──────────────────────────────────────────────────────────────
  const LogoUpload = memo(
    ({ currentLogo, onLogoChange, onLogoRemove, isLight, p }) => {
      const fileInputRef = useRef(null);
      const [dragOver, setDragOver] = useState(false);

      const handleFile = useCallback(
        (file) => {
          if (!file) return;
          if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            return;
          }
          if (file.size > 2 * 1024 * 1024) {
            alert("Image must be under 2MB.");
            return;
          }
          const reader = new FileReader();
          reader.onload = (e) => onLogoChange(e.target.result, file);
          reader.readAsDataURL(file);
        },
        [onLogoChange],
      );

      const handleDrop = useCallback(
        (e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files[0]);
        },
        [handleFile],
      );
      const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setDragOver(true);
      }, []);
      const handleDragLeave = useCallback(() => setDragOver(false), []);

      return (
        <div className="flex flex-col gap-3">
          {currentLogo ? (
            <div className="flex items-center gap-4">
              <div
                className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex items-center justify-center ${
                  isLight
                    ? "border-slate-200 bg-white"
                    : "border-slate-700 bg-slate-800"
                }`}
              >
                <LogoImage
                  src={currentLogo}
                  alt="Company Logo"
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span
                  className={`text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}
                >
                  Logo uploaded ✓
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isLight
                        ? "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                        : "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"
                    }`}
                  >
                    <FiUpload size={11} /> Change
                  </button>
                  <button
                    type="button"
                    onClick={onLogoRemove}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isLight
                        ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
                        : "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30"
                    }`}
                  >
                    <FiTrash2 size={11} /> Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 cursor-pointer transition-all duration-150 ${p.uploadZone} ${dragOver ? "scale-[1.01]" : ""}`}
            >
              <div
                className={`p-3 rounded-xl ${isLight ? "bg-blue-100" : "bg-blue-500/20"}`}
              >
                <FiImage
                  className={`text-xl ${isLight ? "text-blue-500" : "text-blue-400"}`}
                />
              </div>
              <div className="text-center">
                <p
                  className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
                >
                  Drop logo here or <span className="text-blue-500">browse</span>
                </p>
                <p
                  className={`text-xs mt-0.5 ${isLight ? "text-slate-400" : "text-slate-500"}`}
                >
                  PNG, JPG, SVG · Max 2MB
                </p>
              </div>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </div>
      );
    },
  );
  LogoUpload.displayName = "LogoUpload";

  // ─── QR Upload ────────────────────────────────────────────────────────────────
  const QrUpload = memo(({ currentQr, onQrChange, onQrRemove, isLight, p }) => {
    const fileInputRef = useRef(null);
    const [dragOver, setDragOver] = useState(false);

    const handleFile = useCallback(
      (file) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
          alert("Please select an image file.");
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          alert("QR image must be under 2MB.");
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => onQrChange(e.target.result, file);
        reader.readAsDataURL(file);
      },
      [onQrChange],
    );

    const handleDrop = useCallback(
      (e) => {
        e.preventDefault();
        setDragOver(false);
        handleFile(e.dataTransfer.files[0]);
      },
      [handleFile],
    );
    const handleDragOver = useCallback((e) => {
      e.preventDefault();
      setDragOver(true);
    }, []);
    const handleDragLeave = useCallback(() => setDragOver(false), []);

    return (
      <div className="flex flex-col gap-3">
        {currentQr ? (
          <div className="flex items-center gap-4">
            <div
              className={`w-24 h-24 rounded-xl overflow-hidden border-2 flex items-center justify-center ${
                isLight
                  ? "border-violet-200 bg-white"
                  : "border-violet-700 bg-slate-800"
              }`}
            >
              <LogoImage
                src={currentQr}
                alt="QR Code"
                className="w-full h-full object-contain p-1"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span
                className={`text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}
              >
                QR Code uploaded ✓
              </span>
              <p
                className={`text-xs ${isLight ? "text-slate-400" : "text-slate-500"}`}
              >
                Will appear on invoices when enabled
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    isLight
                      ? "bg-violet-50 text-violet-600 hover:bg-violet-100 border border-violet-200"
                      : "bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 border border-violet-500/30"
                  }`}
                >
                  <FiUpload size={11} /> Change
                </button>
                <button
                  type="button"
                  onClick={onQrRemove}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    isLight
                      ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
                      : "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30"
                  }`}
                >
                  <FiTrash2 size={11} /> Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 cursor-pointer transition-all duration-150 ${p.uploadZoneQr} ${dragOver ? "scale-[1.01]" : ""}`}
          >
            <div
              className={`p-3 rounded-xl ${isLight ? "bg-violet-100" : "bg-violet-500/20"}`}
            >
              <MdQrCode
                className={`text-xl ${isLight ? "text-violet-500" : "text-violet-400"}`}
              />
            </div>
            <div className="text-center">
              <p
                className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
              >
                Drop QR image here or{" "}
                <span className="text-violet-500">browse</span>
              </p>
              <p
                className={`text-xs mt-0.5 ${isLight ? "text-slate-400" : "text-slate-500"}`}
              >
                PNG, JPG · Max 2MB · Use a square QR for best results
              </p>
            </div>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>
    );
  });
  QrUpload.displayName = "QrUpload";

  // ─── Toggle Row ────────────────────────────────────────────────────────────
  const SaleFieldToggleRow = memo(
    ({
      fieldKey,
      label,
      description,
      icon,
      accentColor,
      formData,
      onChange,
      isLight,
      p,
    }) => {
      const checked = formData[fieldKey] === "1";
      return (
        <div
          className={`flex items-center justify-between gap-4 p-3 rounded-xl border transition-all duration-150 ${
            checked
              ? isLight
                ? "bg-blue-50/60 border-blue-200"
                : "bg-blue-500/10 border-blue-500/30"
              : isLight
                ? "bg-slate-50 border-slate-200"
                : "bg-slate-800/30 border-slate-700/60"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: checked
                  ? `${accentColor}22`
                  : isLight
                    ? "#f1f5f9"
                    : "#1e293b",
              }}
            >
              <span
                style={{
                  color: checked ? accentColor : isLight ? "#94a3b8" : "#475569",
                  fontSize: 15,
                }}
              >
                {icon}
              </span>
            </div>
            <div>
              <p
                className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
              >
                {label}
              </p>
              <p
                className={`text-xs mt-0.5 ${isLight ? "text-slate-400" : "text-slate-500"}`}
              >
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange(fieldKey, checked ? "0" : "1")}
            className="relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none"
            style={{
              background: checked ? accentColor : isLight ? "#e2e8f0" : "#334155",
            }}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                checked ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      );
    },
  );
  SaleFieldToggleRow.displayName = "SaleFieldToggleRow";

  // ─── Reusable Show/Hide All footer ───────────────────────────────────────────
  const ToggleAllFooter = ({
    defs,
    formData,
    setFormData,
    isLight,
    accentLight,
    accentDark,
  }) => {
    const enabledCount = defs.filter((f) => formData[f.key] === "1").length;
    return (
      <div
        className={`mt-4 pt-3 border-t flex items-center justify-between ${
          isLight ? "border-slate-200" : "border-slate-700"
        }`}
      >
        <span
          className={`text-xs ${isLight ? "text-slate-400" : "text-slate-500"}`}
        >
          {enabledCount} of {defs.length} visible
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const all = {};
              defs.forEach((f) => {
                all[f.key] = "1";
              });
              setFormData((prev) => ({ ...prev, ...all }));
            }}
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition ${
              isLight
                ? `${accentLight || "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"}`
                : `${accentDark || "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"}`
            }`}
          >
            Show All
          </button>
          <button
            type="button"
            onClick={() => {
              const none = {};
              defs.forEach((f) => {
                none[f.key] = "0";
              });
              setFormData((prev) => ({ ...prev, ...none }));
            }}
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition ${
              isLight
                ? "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                : "bg-slate-700/60 text-slate-300 hover:bg-slate-700 border border-slate-600"
            }`}
          >
            Hide All
          </button>
        </div>
      </div>
    );
  };

    // ─── Backup & Empty Panel ─────────────────────────────────────────────────────
  const BK_KEY = "pharmacy_key";
  const BK_PSWD = "phar@123";

  const BACKUP_TYPES = [
    {
      key: "purchase",
      label: "Purchase",
      color: "#f97316",
      desc: "All purchase bills, their items and split payments",
      warn: "If stock is calculated from bills, stock figures will change.",
    },
    {
      key: "sales",
      label: "Sales",
      color: "#10b981",
      desc: "All sale bills, their items, split payments and prebills",
      warn: "If stock is calculated from bills, stock figures will change.",
    },
    {
      key: "orders",
      label: "Orders",
      color: "#3b82f6",
      desc: "All order entries",
      warn: "",
    },
    {
      key: "credit_note",
      label: "Credit Note",
      color: "#8b5cf6",
      desc: "All credit notes",
      warn: "",
    },
    {
      key: "debit_note",
      label: "Debit Note",
      color: "#ec4899",
      desc: "All debit notes",
      warn: "",
    },
    {
      key: "payments",
      label: "Payments & Receipts",
      color: "#14b8a6",
      desc: "All payment and receipt entries",
      warn: "Bill paid / unpaid status will be recalculated.",
    },
  ];

  const BackupPanel = memo(({ isLight, p }) => {
    const [counts, setCounts] = useState({});
    const [dbName, setDbName] = useState("");
    const [busy, setBusy] = useState("");
    const [msg, setMsg] = useState(null);
    const [confirmType, setConfirmType] = useState(null);
    const [typed, setTyped] = useState("");

    const loadCounts = useCallback(async () => {
      try {
        const res = await fetch(`${API_BASE}/company.php?action=bk_counts`);
        const r = await res.json();
        if (r.status === "success") {
          setCounts(r.data || {});
          setDbName(r.db || "");
        }
      } catch (e) {
        /* ignore */
      }
    }, []);

    useEffect(() => {
      loadCounts();
    }, [loadCounts]);

    const handleBackup = async () => {
      setBusy("backup");
      setMsg(null);
      try {
        const res = await fetch(
          `${API_BASE}/company.php?action=bk_backup&key=${BK_KEY}&pswd=${encodeURIComponent(BK_PSWD)}`,
        );
        if (!res.ok) {
          let t = "Backup failed";
          try {
            const j = await res.json();
            t = j.message || t;
          } catch (e) {
            /* ignore */
          }
          throw new Error(t);
        }
        const blob = await res.blob();
        let name = `${dbName || "database"}_backup_${new Date().toISOString().slice(0, 10)}.sql`;
        const cd = res.headers.get("Content-Disposition") || "";
        const m = cd.match(/filename="?([^";]+)"?/);
        if (m) name = m[1];
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setMsg({ type: "ok", text: `Backup downloaded: ${name}` });
      } catch (err) {
        setMsg({ type: "err", text: err.message });
      } finally {
        setBusy("");
      }
    };

    const closeConfirm = () => {
      setConfirmType(null);
      setTyped("");
    };

    const handleEmpty = async () => {
      if (!confirmType || typed.trim() !== "EMPTY") return;
      const t = confirmType;
      setBusy(t.key);
      setMsg(null);
      try {
        const res = await fetch(`${API_BASE}/company.php?action=bk_empty`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: t.key,
            confirm: "EMPTY",
            key: BK_KEY,
            pswd: BK_PSWD,
          }),
        });
        const r = await res.json();
        if (r.status === "success") {
          const d = r.deleted || {};
          setMsg({
            type: "ok",
            text: `${t.label} emptied — ${d.bills ?? 0} bills, ${d.items ?? 0} item rows${
              d.split_payments ? `, ${d.split_payments} split payments` : ""
            } deleted.`,
          });
          loadCounts();
        } else {
          setMsg({ type: "err", text: r.message || "Failed to empty" });
        }
      } catch (err) {
        setMsg({ type: "err", text: "Error: " + err.message });
      } finally {
        setBusy("");
        closeConfirm();
      }
    };

    return (
      <div className="flex flex-col gap-4">
        {msg && (
          <div
            className={`p-3 border rounded-xl flex items-center gap-2 text-sm ${
              msg.type === "ok" ? p.successBg : p.errorBg
            }`}
          >
            {msg.type === "ok" ? (
              <FiCheckCircle size={15} className="shrink-0" />
            ) : (
              <FiAlertCircle size={15} className="shrink-0" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        {/* Full backup */}
        <Section
          icon={<FiDatabase />}
          iconColor="#3b82f6"
          title="Full Database Backup"
          p={p}
        >
          <div className="flex flex-col gap-3">
            <p
              className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}
            >
              Downloads the whole database
              {dbName ? ` (${dbName})` : ""} as a .sql file — all tables, with
              structure and data. You can restore it by importing it in
              phpMyAdmin.
            </p>
            <button
              type="button"
              onClick={handleBackup}
              disabled={busy === "backup"}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${p.buttonPrimary}`}
            >
              <FiDownload size={15} />
              {busy === "backup" ? "Preparing backup..." : "Backup Database (SQL)"}
            </button>
          </div>
        </Section>

        {/* Individual empty */}
        <Section
          icon={<FiTrash2 />}
          iconColor="#ef4444"
          title="Empty Data (Individually)"
          p={p}
        >
          <div
            className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${
              isLight
                ? "bg-red-50 border border-red-200 text-red-700"
                : "bg-red-500/10 border border-red-500/30 text-red-300"
            }`}
          >
            <FiAlertCircle size={13} className="shrink-0 mt-0.5" />
            <span>
              Emptying permanently deletes the records and cannot be undone.
              Always take a full backup first.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BACKUP_TYPES.map((t) => {
              const c = counts[t.key] || {};
              const total = (c.bills || 0) + (c.items || 0);
              return (
                <div
                  key={t.key}
                  className={`flex flex-col gap-2 p-3 rounded-xl border ${p.sectionBg}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: t.color }}
                    />
                    <span
                      className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
                    >
                      {t.label}
                    </span>
                  </div>
                  <p className={`text-xs ${p.textMuted}`}>{t.desc}</p>
                  <p
                    className={`text-xs font-medium ${isLight ? "text-slate-600" : "text-slate-300"}`}
                  >
                    {c.bills || 0} bills · {c.items || 0} item rows
                  </p>
                  <button
                    type="button"
                    disabled={total === 0 || busy !== ""}
                    onClick={() => {
                      setConfirmType(t);
                      setTyped("");
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                      isLight
                        ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
                        : "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30"
                    }`}
                  >
                    <FiTrash2 size={12} />
                    {busy === t.key ? "Emptying..." : `Empty ${t.label}`}
                  </button>
                </div>
              );
            })}
          </div>
        </Section>

        {/* Confirm popup */}
        {confirmType && (
          <div
            className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60"
            onClick={closeConfirm}
          >
            <div
              className={`w-full max-w-md rounded-2xl p-5 ${p.modalBg}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 mb-2">
                <FiAlertCircle className="text-red-500" size={18} />
                <h3 className={`text-base font-bold ${p.cardTitle}`}>
                  Empty {confirmType.label}?
                </h3>
              </div>
              <p className={`text-sm mb-2 ${p.cardText}`}>
                This will permanently delete {confirmType.desc.toLowerCase()}
                {dbName ? ` from ${dbName}` : ""}. This cannot be undone.
              </p>
              {confirmType.warn && (
                <p
                  className={`text-xs mb-2 ${isLight ? "text-amber-600" : "text-amber-400"}`}
                >
                  Note: {confirmType.warn}
                </p>
              )}
              <p className={`text-xs mb-1 ${p.textMuted}`}>
                Type <b>EMPTY</b> to confirm
              </p>
              <input
                type="text"
                value={typed}
                autoFocus
                autoComplete="off"
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleEmpty();
                  }
                }}
                className={`w-full border rounded-lg px-3 py-2 text-sm outline-none mb-4 ${p.inputBg}`}
                placeholder="EMPTY"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleEmpty}
                  disabled={typed.trim() !== "EMPTY" || busy !== ""}
                  className="flex-1 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Yes, Empty
                </button>
                <button
                  type="button"
                  onClick={closeConfirm}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${p.cancelBtnBg}`}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  });
  BackupPanel.displayName = "BackupPanel";

  // ─── Modal ────────────────────────────────────────────────────────────────────
  const CompanyFormModal = memo(
    ({ initialData, editingId, isLight, onClose, onSave }) => {
      const p = useMemo(() => getThemePalette(isLight), [isLight]);

      const [formData, setFormData] = useState(() => ({
        ...EMPTY_FORM,
        ...Object.fromEntries(
          Object.entries(initialData || {}).map(([k, v]) => [
            k,
            v == null ? "" : String(v),
          ]),
        ),
      }));

      const [logoPreview, setLogoPreview] = useState(
        () => initialData?.company_logo || "",
      );
      const [logoFile, setLogoFile] = useState(null);
      const [logoRemoved, setLogoRemoved] = useState(false);

      // ── QR state ──────────────────────────────────────────────────────────────
      const [qrPreview, setQrPreview] = useState(
        () => initialData?.company_qr || "",
      );
      const [qrFile, setQrFile] = useState(null);
      const [qrRemoved, setQrRemoved] = useState(false);

      const [submitting, setSubmitting] = useState(false);
      const [localError, setLocalError] = useState("");
      const [activeTab, setActiveTab] = useState("basic");

      const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
      }, []);

      const handleFieldSet = useCallback((key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
      }, []);

      const handleLogoChange = useCallback((preview, file) => {
        setLogoPreview(preview);
        setLogoFile(file);
        setLogoRemoved(false);
      }, []);

      const handleLogoRemove = useCallback(() => {
        setLogoPreview("");
        setLogoFile(null);
        setLogoRemoved(true);
      }, []);

      const handleToggleShowLogo = useCallback(() => {
        setFormData((prev) => ({
          ...prev,
          show_logo: prev.show_logo === "1" ? "0" : "1",
        }));
      }, []);

      // ── QR handlers ──────────────────────────────────────────────────────────
      const handleQrChange = useCallback((preview, file) => {
        setQrPreview(preview);
        setQrFile(file);
        setQrRemoved(false);
      }, []);

      const handleQrRemove = useCallback(() => {
        setQrPreview("");
        setQrFile(null);
        setQrRemoved(true);
      }, []);

      const handleToggleShowQr = useCallback(() => {
        setFormData((prev) => ({
          ...prev,
          show_qr: prev.show_qr === "1" ? "0" : "1",
        }));
      }, []);

      const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setLocalError("");
        try {
          const fd = new FormData();
          if (editingId) {
            fd.append("id", editingId);
            fd.append("_method", "PUT");
          }
          Object.entries(formData).forEach(([k, v]) => fd.append(k, v));

          // Logo
          if (logoFile) {
            fd.append("company_logo", logoFile);
          } else if (logoRemoved) {
            fd.append("remove_logo", "1");
          }

          // QR
          if (qrFile) {
            fd.append("company_qr", qrFile);
          } else if (qrRemoved) {
            fd.append("remove_qr", "1");
          }

          const response = await fetch(`${API_BASE}/company.php`, {
            method: "POST",
            body: fd,
          });
          const result = await response.json();
          if (result.status === "success") {
            onSave(
              editingId
                ? "Company updated successfully!"
                : "Company added successfully!",
            );
          } else {
            setLocalError(result.message || "Something went wrong.");
          }
        } catch (err) {
          setLocalError("Error saving company: " + err.message);
        } finally {
          setSubmitting(false);
        }
      };

      const inputCls = `w-full border rounded-lg px-3 py-2 text-sm outline-none transition-all duration-150 ${p.inputBg}`;
      const selectCls = `w-full border rounded-lg px-3 py-2 text-sm outline-none transition-all duration-150 ${p.inputBg}`;

      const tabs = [
        { id: "basic", label: "Basic Info", icon: <MdBusiness size={14} /> },
        {
          id: "address",
          label: "Address & Tax",
          icon: <MdLocationOn size={14} />,
        },
        { id: "banking", label: "Banking", icon: <MdWork size={14} /> },
        { id: "dates", label: "Dates & Terms", icon: <MdPerson size={14} /> },
        { id: "logo", label: "Logo & QR", icon: <FiImage size={13} /> },
        { id: "agelimit", label: "Age Limit", icon: <MdPerson size={14} /> },
        { id: "backup", label: "Backup", icon: <FiDatabase size={13} /> },
        {
          id: "purchasefields",
          label: "Purchase Fields",
          icon: <FiShoppingBag size={13} />,
        },
        {
          id: "salefields",
          label: "Sale Fields",
          icon: <FiToggleLeft size={14} />,
        },
      ];

      // ── Sale header field definitions ────────────────────────────────────────
      const saleFieldDefs = [
        {
          key: "show_refer_by",
          label: "Refer By / Doctor",
          description: "Doctor or referral source field on sale form",
          icon: <MdPerson />,
          accentColor: "#8b5cf6",
        },
        {
          key: "show_route",
          label: "Route",
          description: "Delivery route selection on sale form",
          icon: <MdLocationOn />,
          accentColor: "#10b981",
        },
              {
          key: "show_sales_by",
          label: "Sales By",
          description: "Select the sales person (from accounts) on the sale form",
          icon: <MdPerson />,
          accentColor: "#6366f1",
        },
        {
          key: "show_gender",
          label: "Gender",
          description: "Customer gender field on sale form",
          icon: <MdPerson />,
          accentColor: "#ec4899",
        },
        {
          key: "show_age",
          label: "Age",
          description: "Customer age field on sale form",
          icon: <MdPerson />,
          accentColor: "#f59e0b",
        },
        {
          key: "show_vehicle_number",
          label: "Vehicle Number",
          description: "Vehicle details & charges section on sale form",
          icon: <MdWork />,
          accentColor: "#f97316",
        },
        {
          key: "show_billing_address",
          label: "Billing Address",
          description: "Billing address section on sale form",
          icon: <MdLocationCity />,
          accentColor: "#3b82f6",
        },
        {
          key: "show_shipping_address",
          label: "Shipping Address",
          description: "Shipping / delivery address section on sale form",
          icon: <MdLocationCity />,
          accentColor: "#06b6d4",
        },
        {
          key: "show_prebill",
          label: "Prebill Button",
          description: "Show Prebill button on the sale form",
          icon: <FiSave />,
          accentColor: "#0ea5e9",
        },
                {
          key: "sale_show_purchase_price",
          label: "Show Purchase Price",
          description: "Show buy price in product search dropdown on sale form",
          icon: <FiEye />,
          accentColor: "#ef4444",
        },
      ];

      // ── Sale table column definitions ─────────────────────────────────────────
      const saleTableColDefs = [
        {
          key: "sale_show_place_of_supply",
          label: "Place of Supply",
          description: "Place of supply dropdown in sale header",
          icon: <MdLocationOn />,
          accentColor: "#10b981",
        },
        {
          key: "sale_show_uom",
          label: "UOM",
          description: "Unit of measure column in sale table",
          icon: <MdWork />,
          accentColor: "#6366f1",
        },
        {
          key: "sale_show_hsn",
          label: "HSN Code",
          description: "HSN code column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#f59e0b",
        },
        {
          key: "sale_show_batch",
          label: "Batch",
          description: "Batch number column in sale table",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "sale_show_expiry",
          label: "Expiry Date",
          description: "Expiry date column in sale table",
          icon: <MdPerson />,
          accentColor: "#ef4444",
        },
        {
          key: "sale_show_mrp",
          label: "MRP",
          description: "Maximum retail price column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#06b6d4",
        },
        {
          key: "sale_show_mrp_on_disc",
          label: "MRP on Disc",
          description: "MRP after discount column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#14b8a6",
        },
        {
          key: "sale_show_discount",
          label: "Discount %",
          description: "Discount percentage column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#f97316",
        },
        {
          key: "sale_show_discount_amount",
          label: "Discount Amount",
          description: "Inline unit price after discount (calculated)",
          icon: <MdCardGiftcard />,
          accentColor: "#ec4899",
        },
        {
          key: "sale_show_sale_price",
          label: "Sale Price",
          description: "Selling price column in sale table",
          icon: <MdWork />,
          accentColor: "#10b981",
        },
        {
          key: "sale_show_tax",
          label: "Tax %",
          description: "Tax/GST percentage column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#a855f7",
        },
        {
          key: "sale_show_profit",
          label: "Profit",
          description: "Profit value column in sale table",
          icon: <MdWork />,
          accentColor: "#22c55e",
        },
        {
          key: "sale_show_rate",
          label: "Rate",
          description: "Rate column in sale table",
          icon: <MdWork />,
          accentColor: "#0ea5e9",
        },
        {
          key: "sale_show_margin",
          label: "Margin",
          description: "Margin column in sale table",
          icon: <MdWork />,
          accentColor: "#22c55e",
        },
        {
          key: "sale_show_cases",
          label: "Cases",
          description: "Cases column in sale table",
          icon: <MdWork />,
          accentColor: "#f59e0b",
        },
        {
          key: "sale_show_pieces",
          label: "Pieces",
          description: "Pieces column in sale table",
          icon: <MdWork />,
          accentColor: "#ec4899",
        },
        {
          key: "sale_show_free_qty",
          label: "Free Qty",
          description: "Free quantity column in sale table",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "sale_show_imei",
          label: "IMEI Number",
          description: "IMEI number column in sale table",
          icon: <MdPhone />,
          accentColor: "#14b8a6",
        },
        {
          key: "sale_show_strips",
          label: "Strips",
          description: "Strips column in sale table",
          icon: <MdWork />,
          accentColor: "#06b6d4",
        },
        {
          key: "sale_show_strip_amt",
          label: "Strip Amount",
          description: "Strip amount column in sale table",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "sale_show_tax_amount",
          label: "Tax Amount (Row)",
          description: "Tax amount column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#a855f7",
        },
        {
          key: "sale_show_taxable_amount",
          label: "Taxable Amount (Row)",
          description: "Taxable amount column in sale table",
          icon: <MdCardGiftcard />,
          accentColor: "#10b981",
        },
        {
          key: "sale_show_manufacturer",
          label: "Manufacturer",
          description: "Manufacturer column in sale table",
          icon: <MdBusiness />,
          accentColor: "#3b82f6",
        },
      ];

      // ── Purchase table column definitions ─────────────────────────────────────
      const purchaseFieldDefs = [
        {
          key: "show_place_of_supply",
          label: "Place of Supply",
          description: "Place of supply dropdown in header",
          icon: <MdLocationOn />,
          accentColor: "#10b981",
        },
        {
          key: "show_uom",
          label: "UOM",
          description: "Unit of measure column in table",
          icon: <MdWork />,
          accentColor: "#6366f1",
        },
        {
          key: "show_hsn",
          label: "HSN Code",
          description: "HSN code column in table",
          icon: <MdCardGiftcard />,
          accentColor: "#f59e0b",
        },
        {
          key: "show_batch",
          label: "Batch",
          description: "Batch number column in table",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "show_expiry",
          label: "Expiry Date",
          description: "Expiry date column in table",
          icon: <MdPerson />,
          accentColor: "#ef4444",
        },
        {
          key: "show_mrp",
          label: "MRP",
          description: "Maximum retail price column",
          icon: <MdCardGiftcard />,
          accentColor: "#06b6d4",
        },
        {
          key: "show_manufacturer",
          label: "Manufacturer",
          description: "Manufacturer column in table",
          icon: <MdBusiness />,
          accentColor: "#3b82f6",
        },
        {
          key: "show_discount",
          label: "Discount %",
          description: "Discount percentage column",
          icon: <MdCardGiftcard />,
          accentColor: "#f97316",
        },
        {
          key: "show_discount_amount",
          label: "Discount Amount",
          description: "Inline discount amount column (calculated)",
          icon: <MdCardGiftcard />,
          accentColor: "#ec4899",
        },
        {
          key: "show_sale_price",
          label: "Sale Price",
          description: "Selling price column in table",
          icon: <MdWork />,
          accentColor: "#10b981",
        },
        {
          key: "show_profit",
          label: "Profit %",
          description: "Profit percentage column in table",
          icon: <MdWork />,
          accentColor: "#22c55e",
        },
        {
          key: "show_tax",
          label: "Tax %",
          description: "Tax/GST percentage column",
          icon: <MdCardGiftcard />,
          accentColor: "#a855f7",
        },
        {
          key: "show_rate",
          label: "Rate",
          description: "Purchase rate column",
          icon: <MdWork />,
          accentColor: "#0ea5e9",
        },
        {
          key: "show_margin",
          label: "Margin",
          description: "Margin column",
          icon: <MdWork />,
          accentColor: "#22c55e",
        },
        {
          key: "show_cases",
          label: "Cases",
          description: "Cases column",
          icon: <MdWork />,
          accentColor: "#f59e0b",
        },
        {
          key: "show_pieces",
          label: "Pieces",
          description: "Pieces column",
          icon: <MdWork />,
          accentColor: "#ec4899",
        },
        {
          key: "show_free_qty",
          label: "Free Qty",
          description: "Free quantity column",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "show_imei",
          label: "IMEI Number",
          description: "IMEI number column in purchase table",
          icon: <MdPhone />,
          accentColor: "#14b8a6",
        },
        {
          key: "show_strips",
          label: "Strips",
          description: "Strips column in purchase table",
          icon: <MdWork />,
          accentColor: "#06b6d4",
        },
        {
          key: "show_strip_amt",
          label: "Strip Amount",
          description: "Strip amount column in purchase table",
          icon: <MdWork />,
          accentColor: "#8b5cf6",
        },
        {
          key: "show_tax_amount",
          label: "Tax Amount",
          description: "Tax amount column in purchase table",
          icon: <MdCardGiftcard />,
          accentColor: "#a855f7",
        },
        {
          key: "show_taxable_amount",
          label: "Taxable Amount",
          description: "Taxable amount column in purchase table",
          icon: <MdCardGiftcard />,
          accentColor: "#10b981",
        },
      ];

      // When Item-wise Purchase is OFF, only these two fields remain visible
      const NON_ITEM_MODE_KEYS = ["show_tax_amount", "show_taxable_amount"];

      const visiblePurchaseFieldDefs =
        formData.purchase_item_mode === "1"
          ? purchaseFieldDefs
          : purchaseFieldDefs.filter((d) =>
              NON_ITEM_MODE_KEYS.includes(d.key),
            );

      return (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[999]"
            onClick={onClose}
          />

          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <div
              className={`relative w-full max-w-3xl rounded-2xl flex flex-col ${p.modalBg}`}
              style={{ maxHeight: "92vh" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className={`flex items-center justify-between px-5 py-4 rounded-t-2xl shrink-0 ${p.modalHeaderBg}`}
              >
                <div className="flex items-center gap-3">
                  {logoPreview ? (
                    <div
                      className={`w-10 h-10 rounded-xl overflow-hidden border flex items-center justify-center ${
                        isLight
                          ? "border-slate-200 bg-white"
                          : "border-slate-700 bg-slate-800"
                      }`}
                    >
                      <LogoImage
                        src={logoPreview}
                        alt="logo"
                        className="w-full h-full object-contain p-0.5"
                      />
                    </div>
                  ) : (
                    <div
                      className={`p-2 rounded-xl ${isLight ? "bg-blue-100" : "bg-blue-500/20"}`}
                    >
                      <FiEdit3
                        className={isLight ? "text-blue-600" : "text-blue-400"}
                        size={16}
                      />
                    </div>
                  )}
                  <div>
                    <h2
                      className={`text-base font-bold leading-tight ${p.cardTitle}`}
                    >
                      {editingId ? "Edit Company" : "Add New Company"}
                    </h2>
                    {formData.company_name && (
                      <p className={`text-xs mt-0.5 ${p.textMuted}`}>
                        {formData.company_name}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {formData.status && (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        formData.status === "Active"
                          ? p.badgeActive
                          : p.badgeInactive
                      }`}
                    >
                      {formData.status}
                    </span>
                  )}
                  <button
                    onClick={onClose}
                    className={`p-2 rounded-lg transition-colors ${
                      isLight
                        ? "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        : "text-slate-500 hover:bg-slate-700 hover:text-slate-300"
                    }`}
                  >
                    <FiX size={18} />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div
                className={`flex gap-1 px-5 pt-3 pb-0 shrink-0 border-b overflow-x-auto ${p.divider}`}
              >
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all duration-150 -mb-px whitespace-nowrap ${
                      activeTab === tab.id
                        ? isLight
                          ? "border-blue-500 text-blue-600 bg-blue-50/50"
                          : "border-blue-400 text-blue-400 bg-blue-500/10"
                        : isLight
                          ? "border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                          : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/40"
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                    {tab.id === "logo" && (logoPreview || qrPreview) && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ml-0.5" />
                    )}
                    {(tab.id === "salefields" ||
                      tab.id === "backup" ||
                      tab.id === "purchasefields" ||
                      tab.id === "logo" ||
                      tab.id === "agelimit") && (
                      <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm">
                        NEW
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Error */}
              {localError && (
                <div
                  className={`mx-5 mt-3 p-3 border rounded-xl flex items-center gap-2 text-sm shrink-0 ${p.errorBg}`}
                >
                  <FiAlertCircle size={15} className="shrink-0" />
                  <span>{localError}</span>
                </div>
              )}

              {/* Body */}
              <form
                onSubmit={handleSubmit}
                className="flex flex-col flex-1 overflow-hidden"
              >
                <div className="flex-1 overflow-y-auto px-5 py-4">
                 {/* ── BASIC TAB ── */}
                  {activeTab === "basic" && (
                  <div className="flex flex-col gap-4">
                      <Section
                        icon={<MdBusiness />}
                        iconColor="#3b82f6"
                        title="Basic Information"
                        p={p}
                      >
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="col-span-2 sm:col-span-3">
                            <Field label="Company Name" required>
                              <input
                                type="text"
                                name="company_name"
                                value={formData.company_name}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="e.g. Dzital Pharmacy"
                                autoComplete="off"
                                required
                              />
                            </Field>
                          </div>
                          <div className="col-span-2">
                            <Field label="Proprietor Name">
                              <input
                                type="text"
                                name="proprietor_name"
                                value={formData.proprietor_name}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="Full name"
                                autoComplete="off"
                              />
                            </Field>
                          </div>
                          <Field label="Mobile">
                            <input
                              type="tel"
                              name="proprietor_mobile"
                              value={formData.proprietor_mobile}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="10-digit"
                              autoComplete="off"
                            />
                          </Field>
                          <Field label="Aadhar Number">
                            <input
                              type="text"
                              name="aadhar_number"
                              value={formData.aadhar_number}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="12-digit"
                              autoComplete="off"
                            />
                          </Field>
                          <Field label="Company Code">
                            <input
                              type="text"
                              name="company_code"
                              value={formData.company_code}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="Code"
                              autoComplete="off"
                            />
                          </Field>
                          <Field label="Status">
                            <select
                              name="status"
                              value={formData.status}
                              onChange={handleChange}
                              className={selectCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            >
                              <option value="">Select status</option>
                              <option value="Active">Active</option>
                              <option value="Inactive">Inactive</option>
                            </select>
                          </Field>
                          <Field label="Company Type">
                            <select
                              name="is_it_inventory_pharmacy"
                              value={formData.is_it_inventory_pharmacy}
                              onChange={handleChange}
                              className={selectCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            >
                              <option value="0">Pharmacy</option>
                              <option value="1">Inventory</option>
                            </select>
                          </Field>
                          {formData.is_it_inventory_pharmacy === "0" && (
                            <Field label="Clinic & Services">
                              <select
                                name="show_clinic_services"
                                value={formData.show_clinic_services === "0" ? "0" : "1"}
                                onChange={handleChange}
                                className={selectCls}
                                style={{ colorScheme: isLight ? "light" : "dark" }}
                              >
                                <option value="1">Yes</option>
                                <option value="0">No</option>
                              </select>
                            </Field>
                          )}
                        </div>
                      </Section>

                      {/* NEW: Wholesale section */}
                      <Section
                        icon={<FiShoppingBag />}
                        iconColor="#ef4444"
                        title="Wholesale Pricing"
                        p={p}
                      >
                        <SaleFieldToggleRow
                          fieldKey="whole_sale_eligible"
                          label="Wholesale Eligible"
                          description="ON: Purchase shows W.Profit / W.S.Price, Accounts get a Wholesale Eligible option, and Sale uses the wholesale price for eligible accounts"
                          icon={<FiShoppingBag />}
                          accentColor="#ef4444"
                          formData={formData}
                          onChange={handleFieldSet}
                          isLight={isLight}
                          p={p}
                        />
                      </Section>
                    </div>
                  )}

                  {/* ── ADDRESS TAB ── */}
                  {activeTab === "address" && (
                    <div className="flex flex-col gap-4">
                      <Section
                        icon={<MdLocationOn />}
                        iconColor="#10b981"
                        title="Address & Location"
                        p={p}
                      >
                        <div className="flex flex-col gap-3">
                          <Field label="Street Address">
                            <textarea
                              name="adress"
                              value={formData.adress}
                              onChange={handleChange}
                              rows={3}
                              className={`${inputCls} resize-none`}
                              placeholder="Enter full address..."
                            />
                          </Field>
                          <div className="grid grid-cols-3 gap-3">
                            <Field label="City">
                              <input
                                type="text"
                                name="city"
                                value={formData.city}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="City"
                                autoComplete="off"
                              />
                            </Field>
                            <Field label="State">
                              <input
                                type="text"
                                name="state"
                                value={formData.state}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="State"
                                autoComplete="off"
                              />
                            </Field>
                            <Field label="Country">
                              <input
                                type="text"
                                name="country"
                                value={formData.country}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="Country"
                                autoComplete="off"
                              />
                            </Field>
                          </div>
                        </div>
                      </Section>
                      <Section
                        icon={<MdCardGiftcard />}
                        iconColor="#f59e0b"
                        title="Tax & Compliance"
                        p={p}
                      >
                        <div className="flex flex-col gap-3">
                          <div className="grid grid-cols-2 gap-3">
                            <Field label="GSTIN Number">
                              <input
                                type="text"
                                name="gstin_number"
                                value={formData.gstin_number}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="15-digit GSTIN"
                                autoComplete="off"
                              />
                            </Field>
                            <Field label="Has GSTIN?">
                              <select
                                name="gstin_type"
                                value={formData.gstin_type}
                                onChange={handleChange}
                                className={selectCls}
                                style={{
                                  colorScheme: isLight ? "light" : "dark",
                                }}
                              >
                                <option value="0">Yes</option>
                                <option value="1">No</option>
                              </select>
                            </Field>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <Field label="Drug License">
                              <input
                                type="text"
                                name="drug_license"
                                value={formData.drug_license}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="License no."
                                autoComplete="off"
                              />
                            </Field>
                            <Field label="Food License">
                              <input
                                type="text"
                                name="food_license"
                                value={formData.food_license}
                                onChange={handleChange}
                                className={inputCls}
                                placeholder="License no."
                                autoComplete="off"
                              />
                            </Field>
                          </div>
                        </div>
                      </Section>
                    </div>
                  )}

                  {/* ── BANKING TAB ── */}
                  {activeTab === "banking" && (
                    <Section
                      icon={<MdWork />}
                      iconColor="#8b5cf6"
                      title="Banking & Payments"
                      p={p}
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Bank Name">
                          <input
                            type="text"
                            name="bank"
                            value={formData.bank}
                            onChange={handleChange}
                            className={inputCls}
                            placeholder="Bank name"
                            autoComplete="off"
                          />
                        </Field>
                        <Field label="Account Number">
                          <input
                            type="text"
                            name="account_number"
                            value={formData.account_number}
                            onChange={handleChange}
                            className={inputCls}
                            placeholder="Account no."
                            autoComplete="off"
                          />
                        </Field>
                        <Field label="IFSC Code">
                          <input
                            type="text"
                            name="ifsc_code"
                            value={formData.ifsc_code}
                            onChange={handleChange}
                            className={inputCls}
                            placeholder="e.g. SBIN0001234"
                            autoComplete="off"
                          />
                        </Field>
                        <Field label="UPI ID">
                          <input
                            type="text"
                            name="upi_number"
                            value={formData.upi_number}
                            onChange={handleChange}
                            className={inputCls}
                            placeholder="upi@bank"
                            autoComplete="off"
                          />
                        </Field>
                      </div>
                    </Section>
                  )}

                  {/* ── DATES TAB ── */}
                  {activeTab === "dates" && (
                    <div className="flex flex-col gap-4">
                      <Section
                        icon={<MdPerson />}
                        iconColor="#06b6d4"
                        title="Important Dates"
                        p={p}
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="Invoice Prefix">
                            <input
                              type="text"
                              name="invoice_prefix"
                              value={formData.invoice_prefix}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="e.g. SAL, VAS, INV"
                              maxLength={10}
                              autoComplete="off"
                            />
                          </Field>
                          <Field label="Date of Purchase">
                            <input
                              type="date"
                              name="date_of_purchase"
                              value={formData.date_of_purchase}
                              onChange={handleChange}
                              className={inputCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            />
                          </Field>
                          <Field label="Date of Renewal">
                            <input
                              type="date"
                              name="date_of_renewal"
                              value={formData.date_of_renewal}
                              onChange={handleChange}
                              className={inputCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            />
                          </Field>
                          <Field label="Date of Expiry">
                            <input
                              type="date"
                              name="date_of_expire"
                              value={formData.date_of_expire}
                              onChange={handleChange}
                              className={inputCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            />
                          </Field>
                                                  <Field label="Project Amount">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              name="project_amount"
                              value={formData.project_amount}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="0.00"
                            />
                          </Field>
                          <Field label="Renewal Amount">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              name="renewal_amount"
                              value={formData.renewal_amount}
                              onChange={handleChange}
                              className={inputCls}
                              placeholder="0.00"
                            />
                          </Field>
                          <Field label="Academic Start">
                            <input
                              type="date"
                              name="academic_start"
                              value={formData.academic_start}
                              onChange={handleChange}
                              className={inputCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            />
                          </Field>
                          <Field label="Academic End">
                            <input
                              type="date"
                              name="academic_end"
                              value={formData.academic_end}
                              onChange={handleChange}
                              className={inputCls}
                              style={{ colorScheme: isLight ? "light" : "dark" }}
                            />
                          </Field>
                        </div>
                      </Section>
                      <Section
                        icon={<MdLocationCity />}
                        iconColor="#ec4899"
                        title="Terms & Conditions"
                        p={p}
                      >
                        <Field label="Terms & Conditions">
                          <textarea
                            name="terms_and_conditions"
                            value={formData.terms_and_conditions}
                            onChange={handleChange}
                            rows={4}
                            className={`${inputCls} resize-none`}
                            placeholder="Add any terms and conditions here..."
                          />
                        </Field>
                      </Section>
                    </div>
                  )}

                  {/* ── LOGO & QR TAB ── */}
                  {activeTab === "logo" && (
                    <div className="flex flex-col gap-4">
                      {/* Company Logo */}
                      <Section
                        icon={<FiImage />}
                        iconColor="#6366f1"
                        title="Company Logo"
                        p={p}
                      >
                        <LogoUpload
                          currentLogo={logoPreview}
                          onLogoChange={handleLogoChange}
                          onLogoRemove={handleLogoRemove}
                          isLight={isLight}
                          p={p}
                        />
                      </Section>
                      <Section
                        icon={
                          formData.show_logo === "1" ? <FiEye /> : <FiEyeOff />
                        }
                        iconColor="#f59e0b"
                        title="Logo Visibility"
                        p={p}
                      >
                        <div className="flex flex-col gap-4">
                          <Toggle
                            checked={formData.show_logo === "1"}
                            onChange={handleToggleShowLogo}
                            label="Show logo on invoices & documents"
                            sublabel={
                              formData.show_logo === "1"
                                ? "Logo will appear on all printed documents"
                                : "Logo will be hidden from all documents"
                            }
                            isLight={isLight}
                          />
                          <div
                            className={`rounded-xl p-4 border ${isLight ? "bg-white border-slate-200" : "bg-slate-800/40 border-slate-700"}`}
                          >
                            <p
                              className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${isLight ? "text-slate-400" : "text-slate-500"}`}
                            >
                              Invoice Preview
                            </p>
                            <div
                              className={`flex items-center gap-3 p-3 rounded-lg ${isLight ? "bg-slate-50" : "bg-slate-900/50"}`}
                            >
                              {formData.show_logo === "1" && logoPreview ? (
                                <LogoImage
                                  src={logoPreview}
                                  alt="preview"
                                  className="w-12 h-12 object-contain rounded-lg border border-slate-200"
                                />
                              ) : formData.show_logo === "1" ? (
                                <div
                                  className={`w-12 h-12 rounded-lg flex items-center justify-center border-2 border-dashed ${isLight ? "border-slate-300 bg-slate-100" : "border-slate-600 bg-slate-800"}`}
                                >
                                  <FiImage
                                    className={`${isLight ? "text-slate-300" : "text-slate-600"}`}
                                    size={18}
                                  />
                                </div>
                              ) : (
                                <div
                                  className={`w-12 h-12 rounded-lg flex items-center justify-center ${isLight ? "bg-slate-100" : "bg-slate-800"}`}
                                >
                                  <FiEyeOff
                                    className={`${isLight ? "text-slate-300" : "text-slate-600"}`}
                                    size={18}
                                  />
                                </div>
                              )}
                              <div className="flex-1">
                                <div
                                  className={`h-2.5 rounded w-3/4 mb-1.5 ${isLight ? "bg-slate-200" : "bg-slate-700"}`}
                                />
                                <div
                                  className={`h-2 rounded w-1/2 ${isLight ? "bg-slate-100" : "bg-slate-800"}`}
                                />
                              </div>
                            </div>
                            <p
                              className={`text-xs mt-2 ${isLight ? "text-slate-400" : "text-slate-600"}`}
                            >
                              {formData.show_logo === "1"
                                ? logoPreview
                                  ? "✓ Logo will be shown on documents"
                                  : "Upload a logo above to display it"
                                : "✗ Logo is hidden from all documents"}
                            </p>
                          </div>
                        </div>
                      </Section>

                      {/* ── QR Code section ── */}
                      <Section
                        icon={<MdQrCode />}
                        iconColor="#7c3aed"
                        title="Payment QR Code"
                        p={p}
                      >
                        <div className="flex flex-col gap-3">
                          <p
                            className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}
                          >
                            Upload your UPI / bank QR code to display on invoices
                            so customers can scan and pay directly.
                          </p>
                          <QrUpload
                            currentQr={qrPreview}
                            onQrChange={handleQrChange}
                            onQrRemove={handleQrRemove}
                            isLight={isLight}
                            p={p}
                          />
                        </div>
                      </Section>

                      <Section
                        icon={formData.show_qr === "1" ? <FiEye /> : <FiEyeOff />}
                        iconColor="#7c3aed"
                        title="QR Code Visibility"
                        p={p}
                      >
                        <div className="flex flex-col gap-4">
                          <Toggle
                            checked={formData.show_qr === "1"}
                            onChange={handleToggleShowQr}
                            label="Show QR code on invoices"
                            sublabel={
                              formData.show_qr === "1"
                                ? "QR code will appear on printed invoices"
                                : "QR code will be hidden from invoices"
                            }
                            isLight={isLight}
                          />
                          {/* QR invoice preview */}
                          <div
                            className={`rounded-xl p-4 border ${isLight ? "bg-white border-slate-200" : "bg-slate-800/40 border-slate-700"}`}
                          >
                            <p
                              className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${isLight ? "text-slate-400" : "text-slate-500"}`}
                            >
                              Invoice Preview
                            </p>
                            <div
                              className={`flex items-center gap-3 p-3 rounded-lg ${isLight ? "bg-slate-50" : "bg-slate-900/50"}`}
                            >
                              <div className="flex-1">
                                <div
                                  className={`h-2.5 rounded w-3/4 mb-1.5 ${isLight ? "bg-slate-200" : "bg-slate-700"}`}
                                />
                                <div
                                  className={`h-2 rounded w-1/2 mb-1 ${isLight ? "bg-slate-100" : "bg-slate-800"}`}
                                />
                                <div
                                  className={`h-2 rounded w-2/3 ${isLight ? "bg-slate-100" : "bg-slate-800"}`}
                                />
                              </div>
                              {formData.show_qr === "1" && qrPreview ? (
                                <LogoImage
                                  src={qrPreview}
                                  alt="qr preview"
                                  className="w-14 h-14 object-contain rounded-lg border-2 border-violet-200"
                                />
                              ) : formData.show_qr === "1" ? (
                                <div
                                  className={`w-14 h-14 rounded-lg flex items-center justify-center border-2 border-dashed ${isLight ? "border-violet-300 bg-violet-50" : "border-violet-700 bg-violet-900/20"}`}
                                >
                                  <MdQrCode
                                    className={`${isLight ? "text-violet-300" : "text-violet-700"}`}
                                    size={22}
                                  />
                                </div>
                              ) : (
                                <div
                                  className={`w-14 h-14 rounded-lg flex items-center justify-center ${isLight ? "bg-slate-100" : "bg-slate-800"}`}
                                >
                                  <FiEyeOff
                                    className={`${isLight ? "text-slate-300" : "text-slate-600"}`}
                                    size={18}
                                  />
                                </div>
                              )}
                            </div>
                            <p
                              className={`text-xs mt-2 ${isLight ? "text-slate-400" : "text-slate-600"}`}
                            >
                              {formData.show_qr === "1"
                                ? qrPreview
                                  ? "✓ QR code will appear on invoices"
                                  : "Upload a QR image above to display it"
                                : "✗ QR code is hidden from invoices"}
                            </p>
                          </div>
                        </div>
                      </Section>
                    </div>
                  )}

                  {/* ── AGE LIMIT TAB ── */}
                  {activeTab === "agelimit" && (
                    <Section
                      icon={<MdPerson />}
                      iconColor="#f97316"
                      title="Age Limit Ranges"
                      p={p}
                    >
                      <div className="flex flex-col gap-4">
                        {[
                          {
                            key: "age_baby_min",
                            label: "Baby",
                            color: "#ec4899",
                            sub: "years",
                          },
                          {
                            key: "age_children_min",
                            label: "Children",
                            color: "#3b82f6",
                            sub: "years",
                          },
                          {
                            key: "age_adult_min",
                            label: "Adult",
                            color: "#10b981",
                            sub: "years",
                          },
                        ].map(({ key, label, color, sub }) => (
                          <div
                            key={key}
                            className={`flex items-center gap-4 p-3 rounded-xl border ${p.sectionBg}`}
                          >
                            <div
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ background: color }}
                            />
                            <div className="flex-1">
                              <span
                                className={`text-sm font-semibold ${isLight ? "text-slate-700" : "text-slate-200"}`}
                              >
                                {label}
                              </span>
                              <span className={`text-xs ml-2 ${p.textMuted}`}>
                                {sub}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className={`text-xs ${p.textMuted}`}>
                                Max age:
                              </span>
                              <input
                                type="number"
                                name={key}
                                value={formData[key]}
                                onChange={handleChange}
                                onFocus={(e) => e.target.select()}
                                step="0.01"
                                min="0"
                                className={`w-20 border rounded-lg px-2 py-1 text-sm text-center outline-none transition-all ${p.inputBg}`}
                              />
                            </div>
                          </div>
                        ))}
                        <div
                          className={`rounded-xl p-3 border text-xs ${isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-slate-800/40 border-slate-700 text-slate-400"}`}
                        >
                          <p className="font-bold mb-1 uppercase tracking-widest text-[10px]">
                            Effective Ranges
                          </p>
                          <p>🍼 Baby: 0 – {formData.age_baby_min} years</p>
                          <p>
                            🧒 Children: {formData.age_baby_min} –{" "}
                            {formData.age_children_min} years
                          </p>
                          <p>
                            🧑 Adult: {formData.age_children_min} –{" "}
                            {formData.age_adult_min} years
                          </p>
                        </div>
                      </div>
                    </Section>
                  )}


                  {/* ── BACKUP TAB ── */}
                  {activeTab === "backup" && (
                    <BackupPanel isLight={isLight} p={p} />
                  )}


                  {/* ── SALE FIELDS TAB ── */}
                  {activeTab === "salefields" && (
                    <div className="flex flex-col gap-4">

                      

                      <Section
                        icon={<FiToggleLeft />}
                        iconColor="#3b82f6"
                        title="Sale Header Fields"
                        p={p}
                      >
                        <div
                          className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${isLight ? "bg-blue-50 border border-blue-200 text-blue-700" : "bg-blue-500/10 border border-blue-500/30 text-blue-300"}`}
                        >
                          <FiEye size={13} className="shrink-0 mt-0.5" />
                          <span>
                            Toggle which fields appear in the Sale form header —
                            customer info, addresses, and route details.
                          </span>
                        </div>
                        <div className="flex flex-col gap-2.5">
                          {saleFieldDefs.map((def) => (
                            <SaleFieldToggleRow
                              key={def.key}
                              fieldKey={def.key}
                              label={def.label}
                              description={def.description}
                              icon={def.icon}
                              accentColor={def.accentColor}
                              formData={formData}
                              onChange={handleFieldSet}
                              isLight={isLight}
                              p={p}
                            />
                          ))}
                        </div>
                        <ToggleAllFooter
                          defs={saleFieldDefs}
                          formData={formData}
                          setFormData={setFormData}
                          isLight={isLight}
                          accentLight="bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                          accentDark="bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"
                        />
                      </Section>
                      <Section
                        icon={<FiShoppingBag />}
                        iconColor="#f97316"
                        title="Sale Table Columns"
                        p={p}
                      >
                        <div
                          className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${isLight ? "bg-orange-50 border border-orange-200 text-orange-700" : "bg-orange-500/10 border border-orange-500/30 text-orange-300"}`}
                        >
                          <FiEye size={13} className="shrink-0 mt-0.5" />
                          <span>
                            Toggle which columns appear in the Sale items table —
                            batch, expiry, pricing, tax and more.
                          </span>
                        </div>

                        {formData.purchase_item_mode === "0" && (
                          <div className="mb-3">
                            <SaleFieldToggleRow
                              fieldKey="sale_show_mrp_on_invoice"
                              label="MRP on Invoice (Sale)"
                              description="ON: MRP and Tax% are shown on the invoice. OFF: they are hidden and the invoice uses the Qty / Sale Price (incl. tax) / Rate format"
                              icon={<MdCardGiftcard />}
                              accentColor="#14b8a6"
                              formData={formData}
                              onChange={handleFieldSet}
                              isLight={isLight}
                              p={p}
                            />
                          </div>
                        )}

                        <div className="flex flex-col gap-2.5">
                          {saleTableColDefs.map((def) => (
                            <SaleFieldToggleRow
                              key={def.key}
                              fieldKey={def.key}
                              label={def.label}
                              description={def.description}
                              icon={def.icon}
                              accentColor={def.accentColor}
                              formData={formData}
                              onChange={handleFieldSet}
                              isLight={isLight}
                              p={p}
                            />
                          ))}
                        </div>
                        <ToggleAllFooter
                          defs={saleTableColDefs}
                          formData={formData}
                          setFormData={setFormData}
                          isLight={isLight}
                          accentLight="bg-orange-50 text-orange-600 hover:bg-orange-100 border border-orange-200"
                          accentDark="bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/30"
                        />
                      </Section>
                    </div>
                  )}

                  {/* ── PURCHASE FIELDS TAB ── */}
                  {activeTab === "purchasefields" && (
                    <div className="flex flex-col gap-4">
                      <Section
                        icon={<FiShoppingBag />}
                        iconColor="#f97316"
                        title="Purchase Form Field Visibility"
                        p={p}
                      >
                        <div
                          className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${isLight ? "bg-orange-50 border border-orange-200 text-orange-700" : "bg-orange-500/10 border border-orange-500/30 text-orange-300"}`}
                        >
                          <FiEye size={13} className="shrink-0 mt-0.5" />
                          <span>
                            Toggle which fields appear on the Purchase entry form.
                            Hidden fields are removed from the table and header.
                          </span>
                        </div>

                        <div className="mb-3">
                          <SaleFieldToggleRow
                            fieldKey="purchase_item_mode"
                            label="Item-wise Purchase"
                            description="ON: add products in purchase. OFF: only enter totals manually (no items table)"
                            icon={<FiShoppingBag />}
                            accentColor="#ef4444"
                            formData={formData}
                            onChange={handleFieldSet}
                            isLight={isLight}
                            p={p}
                          />
                        </div>


                        {formData.purchase_item_mode === "0" && (
                          <div className="mb-3">
                            <SaleFieldToggleRow
                              fieldKey="purchase_show_mrp_on_invoice"
                              label="MRP on Invoice (Purchase)"
                              description="ON: MRP and Tax% are shown on the invoice. OFF: they are hidden and the invoice uses the Qty / Price (incl. tax) / Rate format"
                              icon={<MdCardGiftcard />}
                              accentColor="#14b8a6"
                              formData={formData}
                              onChange={handleFieldSet}
                              isLight={isLight}
                              p={p}
                            />
                          </div>
                        )}

                        <div className="flex flex-col gap-2.5">
                        {visiblePurchaseFieldDefs.map((def) => (
                            <SaleFieldToggleRow
                              key={def.key}
                              fieldKey={def.key}
                              label={def.label}
                              description={def.description}
                              icon={def.icon}
                              accentColor={def.accentColor}
                              formData={formData}
                              onChange={handleFieldSet}
                              isLight={isLight}
                              p={p}
                            />
                          ))}
                        </div>
                        <ToggleAllFooter
                        defs={visiblePurchaseFieldDefs}
                          formData={formData}
                          setFormData={setFormData}
                          isLight={isLight}
                          accentLight="bg-orange-50 text-orange-600 hover:bg-orange-100 border border-orange-200"
                          accentDark="bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/30"
                        />
                      </Section>
                    </div>
                  )}
                </div>

                {/* Progress dots */}
                <div
                  className={`flex items-center justify-center gap-1.5 py-2 shrink-0 ${isLight ? "border-t border-slate-100" : "border-t border-slate-800"}`}
                >
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-full transition-all duration-200 ${
                        activeTab === tab.id
                          ? "w-6 h-2 bg-blue-500"
                          : isLight
                            ? "w-2 h-2 bg-slate-200 hover:bg-slate-300"
                            : "w-2 h-2 bg-slate-700 hover:bg-slate-600"
                      }`}
                    />
                  ))}
                </div>

                {/* Footer */}
                <div
                  className={`flex gap-3 px-5 py-4 shrink-0 rounded-b-2xl ${isLight ? "bg-slate-50/80 border-t border-slate-200" : "bg-slate-900/80 border-t border-slate-700/50"}`}
                >
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 ${p.buttonPrimary}`}
                  >
                    {submitting ? (
                      <>
                        <svg
                          className="animate-spin h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>{editingId ? "Update Company" : "Create Company"}</>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${p.cancelBtnBg}`}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      );
    },
  );
  CompanyFormModal.displayName = "CompanyFormModal";

  // ─── Company Card ─────────────────────────────────────────────────────────────
  const CompanyCard = memo(({ company, p, isLight, onEdit, onToggleGstin }) => (
    <div
      className={`rounded-2xl border transition-all duration-300 hover:-translate-y-1 p-5 ${p.cardBg}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3
            className={`text-base font-bold leading-snug truncate ${p.cardTitle}`}
          >
            {company.company_name}
          </h3>
          {(company.city || company.state) && (
            <p
              className={`text-xs mt-0.5 flex items-center gap-1 ${p.textMuted}`}
            >
              <MdLocationOn size={11} />
              {[company.city, company.state].filter(Boolean).join(", ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 ml-3 shrink-0">
          {/* QR thumbnail on card */}
          {company.company_qr && company.show_qr === "1" && (
            <div
              className={`w-10 h-10 rounded-lg overflow-hidden border flex items-center justify-center ${isLight ? "border-violet-200 bg-white" : "border-violet-700 bg-slate-800"}`}
            >
              <LogoImage
                src={company.company_qr}
                alt="qr"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
          )}
          {company.company_logo ? (
            <div
              className={`w-11 h-11 rounded-xl overflow-hidden border flex items-center justify-center ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"}`}
            >
              <LogoImage
                src={company.company_logo}
                alt="logo"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
          ) : (
            <div
              className={`p-2 rounded-lg ${isLight ? "bg-blue-50" : "bg-blue-500/10"}`}
            >
              <MdBusiness
                className={`text-lg ${isLight ? "text-blue-600" : "text-blue-400"}`}
              />
            </div>
          )}
        </div>
      </div>

      <div className={`space-y-2 mb-3 pb-3 border-b ${p.divider}`}>
        {company.proprietor_name && (
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wide w-16 shrink-0 ${p.textMuted}`}
            >
              Owner
            </span>
            <span className={`text-xs font-medium truncate ${p.cardStrong}`}>
              {company.proprietor_name}
            </span>
          </div>
        )}
        {company.proprietor_mobile && (
          <div className="flex items-center gap-2">
            <MdPhone className={`text-xs shrink-0 ${p.textMuted}`} />
            <span className={`text-xs font-medium ${p.cardStrong}`}>
              {company.proprietor_mobile}
            </span>
          </div>
        )}
        {company.gstin_number && (
          <div className="flex items-center gap-2">
            <MdCardGiftcard className={`text-xs shrink-0 ${p.textMuted}`} />
            <button
              onClick={() => onToggleGstin(company)}
              title={
                company.gstin_type === "1"
                  ? "GST Disabled — click to enable"
                  : "GST Enabled — click to disable"
              }
              className={`text-xs font-mono px-2 py-0.5 rounded-full border transition-all ${
                company.gstin_type === "1"
                  ? isLight
                    ? "line-through text-slate-400 border-slate-200 bg-slate-50"
                    : "line-through text-slate-500 border-slate-700 bg-slate-800"
                  : isLight
                    ? "text-slate-800 border-slate-300 bg-white hover:border-amber-400 hover:text-amber-600"
                    : "text-slate-100 border-slate-600 bg-slate-800 hover:border-amber-500 hover:text-amber-400"
              }`}
            >
              {company.gstin_number.substring(0, 8)}•••
              <span
                className={`ml-1.5 text-[10px] font-bold ${company.gstin_type === "1" ? "text-red-400" : "text-emerald-400"}`}
              >
                {company.gstin_type === "1" ? "OFF" : "ON"}
              </span>
            </button>
          </div>
        )}
        {company.adress && (
          <div className="flex items-start gap-2">
            <MdLocationOn className={`text-xs mt-0.5 shrink-0 ${p.textMuted}`} />
            <span className={`text-xs leading-snug line-clamp-2 ${p.cardText}`}>
              {company.adress}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${company.status === "Active" ? p.badgeActive : p.badgeInactive}`}
        >
          {company.status || "Unknown"}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${parseInt(company.is_it_inventory_pharmacy) === 1 ? p.badgeInventory : p.badgePharmacy}`}
        >
          {parseInt(company.is_it_inventory_pharmacy) === 1
            ? "Inventory"
            : "Pharmacy"}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${company.show_logo === "1" ? (isLight ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-300" : "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/50") : isLight ? "bg-slate-100 text-slate-500 ring-1 ring-slate-300" : "bg-slate-700/50 text-slate-400 ring-1 ring-slate-600"}`}
        >
          {company.show_logo === "1" ? <FiEye size={9} /> : <FiEyeOff size={9} />}
          Logo {company.show_logo === "1" ? "On" : "Off"}
        </span>
        {/* QR badge */}
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${company.show_qr === "1" ? (isLight ? "bg-violet-100 text-violet-700 ring-1 ring-violet-300" : "bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/50") : isLight ? "bg-slate-100 text-slate-500 ring-1 ring-slate-300" : "bg-slate-700/50 text-slate-400 ring-1 ring-slate-600"}`}
        >
          <MdQrCode size={9} />
          QR {company.show_qr === "1" ? "On" : "Off"}
        </span>
        {(() => {
          const keys = [
            "show_refer_by",
            "show_route",
            "show_sales_by",
            "show_gender",
            "show_age",
            "show_vehicle_number",
            "show_billing_address",
            "show_shipping_address",
          ];
          const on = keys.filter(
            (k) => company[k] === "1" || company[k] === 1,
          ).length;
          return (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${isLight ? "bg-blue-100 text-blue-700 ring-1 ring-blue-300" : "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/50"}`}
            >
              <FiToggleLeft size={9} />
              {on}/{keys.length} sale fields
            </span>
          );
        })()}
        {(() => {
          const keys = [
            "sale_show_uom",
            "sale_show_hsn",
            "sale_show_batch",
            "sale_show_expiry",
            "sale_show_mrp",
            "sale_show_discount",
            "sale_show_sale_price",
            "sale_show_tax",
            "sale_show_profit",
            "sale_show_place_of_supply",
            "sale_show_discount_amount",
          ];
          const on = keys.filter(
            (k) => company[k] === "1" || company[k] === 1,
          ).length;
          return (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${isLight ? "bg-orange-100 text-orange-700 ring-1 ring-orange-300" : "bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/50"}`}
            >
              <FiToggleLeft size={9} />
              {on}/{keys.length} cols
            </span>
          );
        })()}
      </div>

      <button
        onClick={() => onEdit(company)}
        className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] ${p.buttonPrimary}`}
      >
        <FiEdit3 size={13} />
        Edit
      </button>
    </div>
  ));
  CompanyCard.displayName = "CompanyCard";

  // ─── Main ─────────────────────────────────────────────────────────────────────
  export default function Company() {
    const { theme } = useTheme();
    const isLight = theme === "light";
    const p = useMemo(() => getThemePalette(isLight), [isLight]);

    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [modalState, setModalState] = useState({ open: false, company: null });

    useEffect(() => {
      fetchCompanies();
    }, []);
    useEffect(() => {
      if (error) {
        const t = setTimeout(() => setError(""), 5000);
        return () => clearTimeout(t);
      }
    }, [error]);
    useEffect(() => {
      if (success) {
        const t = setTimeout(() => setSuccess(""), 4000);
        return () => clearTimeout(t);
      }
    }, [success]);
    useEffect(() => {
      document.body.style.overflow = modalState.open ? "hidden" : "";
      return () => {
        document.body.style.overflow = "";
      };
    }, [modalState.open]);

    const fetchCompanies = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/company.php?action=list`);
        const result = await response.json();
        if (result.status === "success") {
          setCompanies(result.data);
          setError("");
        } else setError("Failed to fetch companies");
      } catch (err) {
        setError("Error fetching data: " + err.message);
      } finally {
        setLoading(false);
      }
    };

    const handleToggleGstin = useCallback(async (company) => {
      const newType = company.gstin_type === "1" ? "0" : "1";
      try {
        const fd = new FormData();
        fd.append("id", company.id);
        fd.append("_method", "PUT");
        Object.entries(company).forEach(([k, v]) => {
          if (k !== "company_logo" && k !== "company_qr" && k !== "gstin_type")
            fd.append(k, v ?? "");
        });
        fd.append("gstin_type", newType);
        const res = await fetch(`${API_BASE}/company.php`, {
          method: "POST",
          body: fd,
        });
        const result = await res.json();
        if (result.status === "success") {
          setSuccess(
            newType === "1"
              ? "GST disabled for this company"
              : "GST enabled for this company",
          );
          fetchCompanies();
          window.dispatchEvent(new Event("companyTypeChanged"));
        } else {
          setError(result.message || "Failed to update GST status");
        }
      } catch (err) {
        setError("Error: " + err.message);
      }
    }, []);

    const handleEdit = useCallback(
      (company) => setModalState({ open: true, company }),
      [],
    );
    const handleCloseModal = useCallback(
      () => setModalState({ open: false, company: null }),
      [],
    );
    const handleSave = useCallback(
      (msg) => {
        setSuccess(msg);
        fetchCompanies();
        handleCloseModal();
        window.dispatchEvent(new Event("companyTypeChanged"));
      },
      [handleCloseModal],
    );

    return (
      <div
        className="min-h-screen p-6 transition-colors duration-300"
        style={{ background: p.pageBg }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-3 rounded-2xl ${isLight ? "bg-blue-100" : "bg-blue-500/20"}`}
              >
                <MdBusiness
                  className={`text-2xl ${isLight ? "text-blue-600" : "text-blue-400"}`}
                />
              </div>
              <div>
                <h1 className={`text-3xl font-bold ${p.headerText}`}>
                  Companies
                </h1>
                <p className={`text-sm mt-0.5 ${p.headerSubText}`}>
                  Manage company information and operational details
                </p>
              </div>
            </div>
            <button
              onClick={fetchCompanies}
              className={`p-2.5 rounded-xl border transition-all duration-150 hover:scale-105 ${isLight ? "bg-white border-slate-200 text-slate-500 hover:text-slate-700" : "bg-slate-800/50 border-slate-700 text-slate-400 hover:text-slate-200"}`}
              title="Refresh"
            >
              <FiRefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          {error && (
            <div
              className={`mb-4 p-3 border rounded-xl flex items-center gap-3 ${p.errorBg}`}
            >
              <FiAlertCircle size={16} className="shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}
          {success && (
            <div
              className={`mb-4 p-3 border rounded-xl flex items-center gap-3 ${p.successBg}`}
            >
              <FiCheckCircle size={16} className="shrink-0" />
              <span className="text-sm">{success}</span>
            </div>
          )}

          {modalState.open && (
            <CompanyFormModal
              key={modalState.company?.id ?? "new"}
              initialData={modalState.company}
              editingId={modalState.company?.id ?? null}
              isLight={isLight}
              onClose={handleCloseModal}
              onSave={handleSave}
            />
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <div
                className={`w-10 h-10 rounded-full border-4 animate-spin ${isLight ? "border-blue-200 border-t-blue-500" : "border-slate-700 border-t-blue-500"}`}
              />
              <p className={`mt-4 text-sm font-medium ${p.textMuted}`}>
                Loading companies...
              </p>
            </div>
          ) : companies.length === 0 ? (
            <div
              className={`rounded-2xl border-2 border-dashed p-16 text-center ${isLight ? "border-slate-200 bg-white/40" : "border-slate-700 bg-slate-800/20"}`}
            >
              <MdBusiness
                className={`mx-auto text-5xl mb-3 ${isLight ? "text-slate-300" : "text-slate-600"}`}
              />
              <p className={`text-base font-semibold ${p.textMuted}`}>
                No companies yet
              </p>
              <p className={`text-sm mt-1 ${p.textMuted}`}>
                No company data available
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {companies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  p={p}
                  isLight={isLight}
                  onEdit={handleEdit}
                  onToggleGstin={handleToggleGstin}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
