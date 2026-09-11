import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest, siteOrigin } from "@/lib/admin-auth";
import {
  appendMessage,
  getContactById,
  getContactsByTag,
  listOptedInContacts,
  listMessagesForContact,
} from "@/lib/messaging-server-db";
import { sendWhatsAppMessage } from "@/lib/twilio-whatsapp";
import type { SendMessageTarget } from "@/lib/messaging/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const contactId = request.nextUrl.searchParams.get("contactId");
  if (!contactId) {
    return NextResponse.json({ error: "contactId required." }, { status: 400 });
  }

  const messages = await listMessagesForContact(contactId);
  return NextResponse.json({ messages });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = (await request.json()) as {
    target: SendMessageTarget;
    body: string;
    mediaUrl?: string;
  };

  if (!body.body?.trim()) {
    return NextResponse.json({ error: "Message body required." }, { status: 400 });
  }

  let recipients: { id: string; phoneE164: string }[] = [];

  if (body.target.type === "contact") {
    const c = await getContactById(body.target.contactId);
    if (!c) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    recipients = [{ id: c.id, phoneE164: c.phoneE164 }];
  } else if (body.target.type === "tag") {
    const list = await getContactsByTag(body.target.tagId);
    recipients = list.map((c) => ({ id: c.id, phoneE164: c.phoneE164 }));
  } else {
    const list = await listOptedInContacts();
    recipients = list.map((c) => ({ id: c.id, phoneE164: c.phoneE164 }));
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const r of recipients) {
    const result = await sendWhatsAppMessage({
      toPhoneE164: r.phoneE164,
      body: body.body,
      mediaUrl: body.mediaUrl,
    });

    await appendMessage({
      contactId: r.id,
      direction: "outbound",
      sender: "admin",
      body: body.body,
      mediaUrl: body.mediaUrl,
      twilioSid: result.ok ? result.sid : undefined,
      status: result.ok ? "sent" : "failed",
      automationKind: "manual",
    });

    if (result.ok) sent += 1;
    else {
      failed += 1;
      errors.push(result.error);
    }
  }

  return NextResponse.json({
    ok: failed === 0,
    sent,
    failed,
    total: recipients.length,
    origin: siteOrigin(request),
    errors: errors.slice(0, 3),
  });
}
