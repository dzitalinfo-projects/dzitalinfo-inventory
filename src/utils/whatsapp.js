const WA_API = "https://dzitalinfo-products.com/whatsapp-sms-api/send-sms";

export async function sendWhatsApp({
  action, mobile, name, transactionNumber,
  companyName, companyMobile, balancePay,
}) {
  const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);
  if (cleanMobile.length < 10) {
    return { ok: false, message: "Customer mobile number is missing." };
  }
  if (!transactionNumber) {
    return { ok: false, message: "Transaction number is missing." };
  }

  // client code: login time lo save chesindi
  const clientCode = localStorage.getItem("client_code");
  if (!clientCode) {
    return { ok: false, message: "Client code missing. Please login again." };
  }

  const params = new URLSearchParams({
    customer_mobile: cleanMobile,
    customer_name: name || "Customer",
    transaction_number: String(transactionNumber),
    msg_from: "inventory",
    client_code: clientCode,
    company_name: companyName || "",
    company_mobile: companyMobile || "",
    action,
  });
  if (balancePay !== undefined) params.set("balance_pay", balancePay);

  const url = `${WA_API}?${params.toString()}`;
  console.log("WA URL:", url);

  const parseLoose = (text) => {
    const s = text.indexOf("{"), e = text.lastIndexOf("}");
    if (s === -1 || e <= s) return null;
    const chunk = text.slice(s, e + 1);
    try { return JSON.parse(chunk); } catch {}
    try {
      return JSON.parse(chunk.replace(/\r\n|\n|\r/g, "\\n").replace(/\t/g, "\\t"));
    } catch { return null; }
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const raw = await res.text();
    console.log("WA HTTP:", res.status, "RAW:", raw);

    if (res.ok && !raw.trim()) {
      return {
        ok: false,
        message: "API returned an empty reply, so delivery is not confirmed. Check client code and transaction number.",
      };
    }

    const json = parseLoose(raw);
    let ok = false;
    if (json && json.status === "success") {
      if (json.api_response) {
        const inner = parseLoose(String(json.api_response));
        ok = inner
          ? inner.status === "success"
          : /"status"\s*:\s*"success"/.test(String(json.api_response));
      } else {
        ok = true;
      }
    }

    return {
      ok,
      message: ok
        ? "WhatsApp message sent successfully."
        : json?.message || `WhatsApp failed. Server said: ${raw.slice(0, 200)}`,
    };
  } catch (err) {
    const msg = err.name === "AbortError" ? "Request timed out." : err.message;
    return { ok: false, message: `WhatsApp failed: ${msg} (check CORS / network tab)` };
  }
}