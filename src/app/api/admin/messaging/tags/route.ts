import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { ensureDefaultTags, listTags, upsertTag } from "@/lib/messaging-server-db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  await ensureDefaultTags();
  const tags = await listTags();
  return NextResponse.json({ tags });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = (await request.json()) as { id: string; label: string; color?: string };
  if (!body.id?.trim() || !body.label?.trim()) {
    return NextResponse.json({ error: "id and label required." }, { status: 400 });
  }

  await upsertTag({
    id: body.id.trim().toLowerCase().replace(/\s+/g, "_"),
    label: body.label.trim(),
    color: body.color ?? "#4a6fa5",
  });

  return NextResponse.json({ ok: true });
}
