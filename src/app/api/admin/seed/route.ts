import { NextRequest, NextResponse } from "next/server";
import { isAdminSdkConfigured } from "@/lib/firebase-admin";
import { runFirebaseSeed } from "@/lib/seed-firebase-server";

export const runtime = "nodejs";
export const maxDuration = 300;

function checkSecret(request: NextRequest): boolean {
  const secret = process.env.SETUP_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("x-setup-secret");
  const query = request.nextUrl.searchParams.get("secret");
  return header === secret || query === secret;
}

export async function POST(request: NextRequest) {
  if (!checkSecret(request)) {
    return NextResponse.json(
      { error: "Invalid or missing setup secret. Set SETUP_SECRET in .env.local." },
      { status: 401 },
    );
  }

  if (!isAdminSdkConfigured()) {
    return NextResponse.json(
      {
        error:
          "Firebase Admin SDK not configured. Add FIREBASE_SERVICE_ACCOUNT_JSON to .env.local (see docs/FIREBASE_SETUP.md), or use /admin/setup in the browser.",
      },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { uploadPhotos?: boolean };
    const result = await runFirebaseSeed(body.uploadPhotos !== false);
    return NextResponse.json({
      ok: true,
      message: "Firebase seeded successfully.",
      credentials: {
        admin: { email: "admin@culinarytales.ca", password: "admin123" },
        customers: [
          { email: "amma@example.com", password: "customer123" },
          { email: "senior@example.com", password: "customer123" },
        ],
      },
      result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seed failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
