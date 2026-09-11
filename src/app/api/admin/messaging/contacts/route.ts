import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import {
  ensureDefaultTags,
  listContacts,
  listTags,
  syncContactsFromUsers,
  upsertContact,
  updateContact,
} from "@/lib/messaging-server-db";
import { getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  await ensureDefaultTags();
  const [contacts, tags] = await Promise.all([listContacts(), listTags()]);
  return NextResponse.json({ contacts, tags });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = (await request.json()) as {
    action?: string;
    phoneE164?: string;
    displayName?: string;
    tags?: string[];
    seniorProgram?: boolean;
    optedIn?: boolean;
    notes?: string;
    contactId?: string;
  };

  if (body.action === "sync_users") {
    const snap = await getAdminDb().collection("users").where("role", "==", "customer").get();
    const users = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ""),
        phone: data.phone as string | undefined,
        seniorProgram: data.seniorProgram as boolean | undefined,
      };
    });
    const count = await syncContactsFromUsers(users);
    return NextResponse.json({ ok: true, synced: count });
  }

  if (body.action === "update" && body.contactId) {
    await updateContact(body.contactId, {
      displayName: body.displayName,
      tags: body.tags,
      seniorProgram: body.seniorProgram,
      optedIn: body.optedIn,
      notes: body.notes,
    });
    return NextResponse.json({ ok: true });
  }

  if (!body.phoneE164 || !body.displayName) {
    return NextResponse.json({ error: "phoneE164 and displayName required." }, { status: 400 });
  }

  const contact = await upsertContact({
    phoneE164: body.phoneE164,
    displayName: body.displayName,
    tags: body.tags ?? [],
    seniorProgram: body.seniorProgram,
    optedIn: body.optedIn ?? true,
    notes: body.notes,
  });

  return NextResponse.json({ ok: true, contact });
}
