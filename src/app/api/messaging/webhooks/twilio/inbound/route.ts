import { NextRequest, NextResponse } from "next/server";
import {
  appendMessage,
  getContactByPhone,
  upsertContact,
} from "@/lib/messaging-server-db";
import { whatsAppAddressToPhone } from "@/lib/messaging/phone";
import {
  buildMenuContext,
  processInboundWhatsAppMessage,
} from "@/lib/messaging/agent-tools";
import { fetchMenusForAgent } from "@/lib/messaging-automation";
import { sendWhatsAppMessage } from "@/lib/twilio-whatsapp";
import { siteOrigin } from "@/lib/admin-auth";

export const runtime = "nodejs";

function formValue(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const from = formValue(form, "From");
  const body = formValue(form, "Body");
  const numMedia = Number.parseInt(formValue(form, "NumMedia") || "0", 10);
  const mediaUrl = numMedia > 0 ? formValue(form, "MediaUrl0") : "";
  const profileName = formValue(form, "ProfileName");

  const phoneE164 = whatsAppAddressToPhone(from);
  if (!phoneE164) {
    return new NextResponse("<Response></Response>", {
      headers: { "Content-Type": "text/xml" },
    });
  }

  let contact = await getContactByPhone(phoneE164);
  if (!contact) {
    contact = await upsertContact({
      phoneE164,
      displayName: profileName || phoneE164,
      optedIn: true,
    });
  }

  await appendMessage({
    contactId: contact.id,
    direction: "inbound",
    sender: "contact",
    body: body || (mediaUrl ? "[image]" : ""),
    mediaUrl: mediaUrl || undefined,
    status: "received",
    automationKind: "agent",
  });

  try {
    const { weeklyMenu, flashMenu } = await fetchMenusForAgent();
    const ctx = buildMenuContext(weeklyMenu, flashMenu);
    const reply = await processInboundWhatsAppMessage(
      contact,
      body,
      ctx,
      siteOrigin(request),
    );

    if (reply) {
      const sent = await sendWhatsAppMessage({ toPhoneE164: phoneE164, body: reply });
      await appendMessage({
        contactId: contact.id,
        direction: "outbound",
        sender: "retell",
        body: reply,
        twilioSid: sent.ok ? sent.sid : undefined,
        status: sent.ok ? "sent" : "failed",
        automationKind: "agent",
      });
    }
  } catch {
    /* logged server-side in production */
  }

  return new NextResponse("<Response></Response>", {
    headers: { "Content-Type": "text/xml" },
  });
}
