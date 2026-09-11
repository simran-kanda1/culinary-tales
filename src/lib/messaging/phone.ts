/** Normalize to E.164 for Canada/US (+1…) */
export function normalizePhoneE164(input: string, defaultCountry = "1"): string {
  const digits = input.replace(/\D/g, "");
  if (!digits) return "";
  if (input.trim().startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+${defaultCountry}${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
}

export function phoneToWhatsAppAddress(phoneE164: string): string {
  const normalized = normalizePhoneE164(phoneE164);
  return `whatsapp:${normalized}`;
}

export function whatsAppAddressToPhone(address: string): string {
  return normalizePhoneE164(address.replace(/^whatsapp:/i, ""));
}

export function phoneToCustomerId(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, "");
  return `cust_phone_${digits}`;
}
