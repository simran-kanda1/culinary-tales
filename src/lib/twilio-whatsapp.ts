import { phoneToWhatsAppAddress, normalizePhoneE164 } from "@/lib/messaging/phone";

export type TwilioSendOptions = {
  toPhoneE164: string;
  body?: string;
  mediaUrl?: string;
  contentSid?: string;
  contentVariables?: Record<string, string>;
};

export function isTwilioConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_FROM?.trim(),
  );
}

function twilioFrom(): string {
  const from = process.env.TWILIO_WHATSAPP_FROM!.trim();
  return from.startsWith("whatsapp:") ? from : `whatsapp:${normalizePhoneE164(from)}`;
}

export async function sendWhatsAppMessage(
  options: TwilioSendOptions,
): Promise<{ ok: true; sid: string } | { ok: false; error: string }> {
  if (!isTwilioConfigured()) {
    return { ok: false, error: "Twilio is not configured. Set TWILIO_* env vars." };
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID!.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN!.trim();
  const to = phoneToWhatsAppAddress(options.toPhoneE164);

  const params = new URLSearchParams();
  params.set("To", to);
  params.set("From", twilioFrom());

  if (options.contentSid) {
    params.set("ContentSid", options.contentSid);
    if (options.contentVariables) {
      params.set("ContentVariables", JSON.stringify(options.contentVariables));
    }
  } else {
    if (options.body) params.set("Body", options.body);
    if (options.mediaUrl) params.set("MediaUrl", options.mediaUrl);
  }

  if (!options.contentSid && !options.body && !options.mediaUrl) {
    return { ok: false, error: "Message body, media, or ContentSid required." };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = (await res.json().catch(() => ({}))) as {
      sid?: string;
      message?: string;
    };

    if (!res.ok) {
      return { ok: false, error: data.message ?? `Twilio error ${res.status}` };
    }

    return { ok: true, sid: data.sid ?? "" };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Twilio request failed",
    };
  }
}
