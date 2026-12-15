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
} from "react-icons/fi";
import {
  MdBusiness,
  MdPhone,
  MdLocationOn,
  MdCardGiftcard,
  MdWork,
  MdPerson,
  MdLocationCity,
} from "react-icons/md";

// ─── Logo Image Component with Error Handling ────────────────────────────
const LogoImage = memo(({ src, alt, className, fallback = null }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(!!src);

  const handleError = () => {
    console.warn("Logo failed to load:", src);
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
  drug_license: "",
  food_license: "",
  company_code: "",
  academic_start: "",
  academic_end: "",
  status: "",
  terms_and_conditions: "",
  is_it_inventory_pharmacy: "0",
  show_logo: "1",
  age_baby_min: "0.00",
  age_children_min: "1.00",
  age_adult_min: "12.10",
  // Sale field visibility
  show_refer_by: "1",
  show_route: "1",
  show_gender: "1",
  show_age: "1",
  show_vehicle_number: "1",
  show_billing_address: "1",
  show_shipping_address: "1",
  invoice_prefix: "SAL",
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
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${checked ? "bg-blue-500" : isLight ? "bg-slate-200" : "bg-slate-700"}`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`}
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
              className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex items-center justify-center ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"}`}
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
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${isLight ? "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200" : "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"}`}
                >
                  <FiUpload size={11} /> Change
                </button>
                <button
                  type="button"
                  onClick={onLogoRemove}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${isLight ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" : "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30"}`}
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

// ─── Sale Field Toggle Row ────────────────────────────────────────────────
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
          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none`}
          style={{
            background: checked ? accentColor : isLight ? "#e2e8f0" : "#334155",
          }}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`}
          />
        </button>
      </div>
    );
  },
);
SaleFieldToggleRow.displayName = "SaleFieldToggleRow";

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
    const [submitting, setSubmitting] = useState(false);
    const [localError, setLocalError] = useState("");
    const [activeTab, setActiveTab] = useState("basic");

    const handleChange = useCallback((e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
    }, []);

    // Generic field setter used by sale-fields toggles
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

        if (logoFile) {
          fd.append("company_logo", logoFile);
        } else if (logoRemoved) {
          fd.append("remove_logo", "1");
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
      { id: "logo", label: "Logo", icon: <FiImage size={13} /> },
      { id: "agelimit", label: "Age Limit", icon: <MdPerson size={14} /> },
      {
        id: "salefields",
        label: "Sale Fields",
        icon: <FiToggleLeft size={14} />,
      },
    ];

    // Sale field definitions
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
    ];

    const enabledCount = saleFieldDefs.filter(
      (f) => formData[f.key] === "1",
    ).length;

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
                    className={`w-10 h-10 rounded-xl overflow-hidden border flex items-center justify-center ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"}`}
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
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${formData.status === "Active" ? p.badgeActive : p.badgeInactive}`}
                  >
                    {formData.status}
                  </span>
                )}
                <button
                  onClick={onClose}
                  className={`p-2 rounded-lg transition-colors ${isLight ? "text-slate-400 hover:bg-slate-100 hover:text-slate-600" : "text-slate-500 hover:bg-slate-700 hover:text-slate-300"}`}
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
                  {tab.id === "logo" && logoPreview && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ml-0.5" />
                  )}
                  {tab.id === "salefields" && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isLight
                          ? "bg-blue-100 text-blue-600"
                          : "bg-blue-500/20 text-blue-400"
                      }`}
                    >
                      {enabledCount}/{saleFieldDefs.length}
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
                      <Field label="Has GSTIN?">
                        <select
                          name="gstin_type"
                          value={formData.gstin_type}
                          onChange={handleChange}
                          className={selectCls}
                          style={{ colorScheme: isLight ? "light" : "dark" }}
                        >
                          <option value="0">Yes</option>
                          <option value="1">No</option>
                        </select>
                      </Field>
                    </div>
                  </Section>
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
                            style={{
                              colorScheme: isLight ? "light" : "dark",
                            }}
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

                {/* ── LOGO TAB ── */}
                {activeTab === "logo" && (
                  <div className="flex flex-col gap-4">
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
                        className={`rounded-xl p-3 border text-xs ${
                          isLight
                            ? "bg-slate-50 border-slate-200 text-slate-600"
                            : "bg-slate-800/40 border-slate-700 text-slate-400"
                        }`}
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

                {/* ── SALE FIELDS TAB ── */}
                {activeTab === "salefields" && (
                  <div className="flex flex-col gap-4">
                    <Section
                      icon={<FiToggleLeft />}
                      iconColor="#3b82f6"
                      title="Sale Form Field Visibility"
                      p={p}
                    >
                      {/* Info banner */}
                      <div
                        className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${
                          isLight
                            ? "bg-blue-50 border border-blue-200 text-blue-700"
                            : "bg-blue-500/10 border border-blue-500/30 text-blue-300"
                        }`}
                      >
                        <FiEye size={13} className="shrink-0 mt-0.5" />
                        <span>
                          Toggle which fields appear on the Sale entry form.
                          Hidden fields are completely removed from the form —
                          this keeps it clean for your workflow.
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

                      {/* Summary footer */}
                      <div
                        className={`mt-4 pt-3 border-t flex items-center justify-between ${
                          isLight ? "border-slate-200" : "border-slate-700"
                        }`}
                      >
                        <span
                          className={`text-xs ${isLight ? "text-slate-400" : "text-slate-500"}`}
                        >
                          {enabledCount} of {saleFieldDefs.length} fields
                          visible
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const all = {};
                              saleFieldDefs.forEach((f) => {
                                all[f.key] = "1";
                              });
                              setFormData((prev) => ({ ...prev, ...all }));
                            }}
                            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition ${
                              isLight
                                ? "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                                : "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"
                            }`}
                          >
                            Show All
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const none = {};
                              saleFieldDefs.forEach((f) => {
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
                    className={`rounded-full transition-all duration-200 ${activeTab === tab.id ? "w-6 h-2 bg-blue-500" : isLight ? "w-2 h-2 bg-slate-200 hover:bg-slate-300" : "w-2 h-2 bg-slate-700 hover:bg-slate-600"}`}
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
const CompanyCard = memo(({ company, p, isLight, onEdit }) => (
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
      {company.company_logo ? (
        <div
          className={`w-11 h-11 rounded-xl overflow-hidden border ml-3 shrink-0 flex items-center justify-center ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"}`}
        >
          <LogoImage
            src={company.company_logo}
            alt="logo"
            className="w-full h-full object-contain p-0.5"
          />
        </div>
      ) : (
        <div
          className={`p-2 rounded-lg ml-3 shrink-0 ${isLight ? "bg-blue-50" : "bg-blue-500/10"}`}
        >
          <MdBusiness
            className={`text-lg ${isLight ? "text-blue-600" : "text-blue-400"}`}
          />
        </div>
      )}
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
          <span className={`text-xs font-mono ${p.cardStrong}`}>
            {company.gstin_number.substring(0, 8)}•••
          </span>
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
        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
          company.show_logo === "1"
            ? isLight
              ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-300"
              : "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/50"
            : isLight
              ? "bg-slate-100 text-slate-500 ring-1 ring-slate-300"
              : "bg-slate-700/50 text-slate-400 ring-1 ring-slate-600"
        }`}
      >
        {company.show_logo === "1" ? <FiEye size={9} /> : <FiEyeOff size={9} />}
        Logo {company.show_logo === "1" ? "On" : "Off"}
      </span>
      {/* Sale fields count badge */}
      {(() => {
        const keys = [
          "show_refer_by",
          "show_route",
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
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
              isLight
                ? "bg-blue-100 text-blue-700 ring-1 ring-blue-300"
                : "bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/50"
            }`}
          >
            <FiToggleLeft size={9} />
            {on}/{keys.length} fields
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
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
