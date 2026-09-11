import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const sid = form.get("MessageSid");
  const status = form.get("MessageStatus");

  if (typeof sid === "string" && typeof status === "string") {
    const snap = await getAdminDb()
      .collection("messagingMessages")
      .where("twilioSid", "==", sid)
      .limit(1)
      .get();
    if (!snap.empty) {
      await snap.docs[0]!.ref.set({ status }, { merge: true });
    }
  }

  return new NextResponse("<Response></Response>", {
    headers: { "Content-Type": "text/xml" },
  });
}
