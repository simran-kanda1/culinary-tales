import { NextRequest } from "next/server";
import { getAdminAuth, getAdminDb, isAdminSdkConfigured } from "@/lib/firebase-admin";

export type AdminAuthResult =
  | { ok: true; uid: string }
  | { ok: false; status: number; error: string };

export async function verifyAdminRequest(request: NextRequest): Promise<AdminAuthResult> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const headerSecret = request.headers.get("x-cron-secret");
  if (cronSecret && headerSecret === cronSecret) {
    return { ok: true, uid: "cron" };
  }

  const setupSecret = process.env.SETUP_SECRET?.trim();
  const setupHeader = request.headers.get("x-setup-secret");
  if (setupSecret && setupHeader === setupSecret) {
    return { ok: true, uid: "setup" };
  }

  if (!isAdminSdkConfigured()) {
    return { ok: false, status: 503, error: "Firebase Admin SDK not configured." };
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Missing admin authorization token." };
  }

  try {
    const token = authHeader.slice(7);
    const decoded = await getAdminAuth().verifyIdToken(token);
    const profile = await getAdminDb().collection("users").doc(decoded.uid).get();
    if (profile.data()?.role !== "admin") {
      return { ok: false, status: 403, error: "Admin role required." };
    }
    return { ok: true, uid: decoded.uid };
  } catch {
    return { ok: false, status: 401, error: "Invalid authorization token." };
  }
}

export function siteOrigin(request?: NextRequest): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (env) return env.replace(/\/$/, "");
  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    if (host) return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}
