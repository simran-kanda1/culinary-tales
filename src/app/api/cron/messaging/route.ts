import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import {
  automationKindForToday,
  runMessagingAutomation,
  type AutomationKind,
} from "@/lib/messaging-automation";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = (await request.json().catch(() => ({}))) as { kind?: AutomationKind };
  const kind = body.kind ?? automationKindForToday();

  if (!kind) {
    return NextResponse.json({
      ok: false,
      message: "No automated broadcast scheduled for today. Pass { kind } explicitly.",
    });
  }

  const result = await runMessagingAutomation(kind);
  return NextResponse.json({ ok: true, kind, ...result });
}
