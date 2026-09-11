import { NextRequest, NextResponse } from "next/server";
import { getOrderDraftByToken } from "@/lib/messaging-server-db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "token required." }, { status: 400 });
  }

  const draft = await getOrderDraftByToken(token);
  if (!draft) {
    return NextResponse.json({ error: "Draft not found or expired." }, { status: 404 });
  }

  if (new Date(draft.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "Draft expired." }, { status: 410 });
  }

  if (draft.status === "senior_submitted" || draft.status === "placed") {
    return NextResponse.json({ error: "This order was already submitted." }, { status: 409 });
  }

  return NextResponse.json({
    lines: draft.lines,
    paymentMethod: draft.paymentMethod,
    deliveryAddress: draft.deliveryAddress,
    deliveryCity: draft.deliveryCity,
    deliveryProvince: draft.deliveryProvince,
    deliveryCountry: draft.deliveryCountry,
    notes: draft.notes,
    phoneE164: draft.phoneE164,
  });
}
