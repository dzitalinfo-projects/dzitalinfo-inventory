import { ADMIN_CONTACT } from "../utils/renewal";

const fmt = (d) => {
  if (!d || String(d).startsWith("0000")) return "-";
  return new Date(d).toLocaleDateString("en-IN");
};

export default function RenewalNotice({ info, company, onClose, closeLabel = "OK" }) {
  if (!info) return null;

  let title = "";
  let message = "";
  let head = "#f59e0b";

  if (info.state === "reminder") {
    title = "Renewal Reminder";
    message =
      info.daysLeft === 0
        ? "Your subscription expires today. Please renew to avoid interruption."
        : `Your subscription expires in ${info.daysLeft} day(s). Please renew soon.`;
  } else if (info.state === "grace") {
    title = "Subscription Expired";
    head = "#ea580c";
    message = `Your subscription expired ${info.expiredDays} day(s) ago. Billing will keep working for ${info.graceLeft} more day(s). Please contact administration to renew.`;
  } else if (info.state === "blocked") {
    title = "Subscription Expired";
    head = "#dc2626";
    message = "Your grace period is over. Billing is disabled. Please contact administration to renew.";
  } else {
    return null;
  }

  const row = { display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", color: "#111", width: "100%", maxWidth: 380, borderRadius: 16, overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,.3)" }}>
        <div style={{ background: head, color: "#fff", padding: "12px 20px", fontWeight: 800, fontSize: 18 }}>{title}</div>
        <div style={{ padding: 20 }}>
          <p style={{ fontSize: 14, marginBottom: 12 }}>{message}</p>
          <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, marginBottom: 12 }}>
            <div style={row}><span style={{ color: "#6b7280" }}>Purchase Date</span><b>{fmt(company?.date_of_purchase)}</b></div>
            <div style={row}><span style={{ color: "#6b7280" }}>Renewal Date</span><b>{fmt(company?.date_of_renewal)}</b></div>
          </div>
          <a href={`tel:+91${ADMIN_CONTACT}`} style={{ display: "block", textAlign: "center", fontWeight: 700, color: "#1d4ed8", marginBottom: 12 }}>
            📞 Contact Administration: +91 {ADMIN_CONTACT}
          </a>
          <button onClick={onClose} style={{ width: "100%", padding: 10, background: "#2563eb", color: "#fff", border: "none", borderRadius: 12, fontWeight: 800, cursor: "pointer" }}>
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}