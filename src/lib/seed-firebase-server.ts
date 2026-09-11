import type { MenuItem, Order } from "@/lib/types";
import { enrichMenuItems } from "@/lib/menu-defaults";
import { generateMealImageWithGemini, pollinationsMealImageUrl } from "@/lib/meal-image";
import { SEED_FLASH_MENU, SEED_ORDERS, SEED_WEEKLY_MENU } from "@/lib/seed-data";
import { getAdminAuth, getAdminBucket, getAdminDb } from "@/lib/firebase-admin";

export const DEFAULT_ADMIN = {
  email: "admin@culinarytales.ca",
  password: "admin123",
  name: "Kitchen Admin",
};

export const DEFAULT_CUSTOMERS = [
  { email: "amma@example.com", password: "customer123", name: "Amma K.", balanceOwed: 26 },
  {
    email: "senior@example.com",
    password: "customer123",
    name: "Harjit Singh",
    balanceOwed: 0,
    seniorProgram: true,
  },
] as const;

async function uploadMealPhoto(item: MenuItem): Promise<MenuItem> {
  const bucket = getAdminBucket();
  const path = `menu/meals/${item.id}.jpg`;
  const file = bucket.file(path);

  let buffer: Buffer | null = null;
  let contentType = "image/jpeg";

  const gemini = await generateMealImageWithGemini(item.imagePrompt);
  if (gemini) {
    buffer = gemini.bytes;
    contentType = gemini.contentType;
  } else {
    const upstream = pollinationsMealImageUrl(item.imagePrompt, item.id);
    const res = await fetch(upstream, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) return item;
    buffer = Buffer.from(await res.arrayBuffer());
    contentType = res.headers.get("content-type") ?? "image/jpeg";
  }

  await file.save(buffer, {
    metadata: { contentType, cacheControl: "public, max-age=31536000" },
  });

  const [imageUrl] = await file.getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + 1000 * 60 * 60 * 24 * 365 * 5,
  });
  return { ...item, imageUrl, storagePath: path };
}

async function ensureAuthUser(
  email: string,
  password: string,
  displayName: string,
): Promise<string> {
  const auth = getAdminAuth();
  try {
    const existing = await auth.getUserByEmail(email);
    await auth.updateUser(existing.uid, { password, displayName });
    return existing.uid;
  } catch {
    const created = await auth.createUser({ email, password, displayName });
    return created.uid;
  }
}

export type SeedResult = {
  adminUid: string;
  customerUids: Record<string, string>;
  weeklyCount: number;
  flashCount: number;
  orderCount: number;
  photosUploaded: number;
};

export async function runFirebaseSeed(uploadPhotos = true): Promise<SeedResult> {
  const db = getAdminDb();
  const auth = getAdminAuth();

  const adminUid = await ensureAuthUser(
    DEFAULT_ADMIN.email,
    DEFAULT_ADMIN.password,
    DEFAULT_ADMIN.name,
  );
  await db.doc(`users/${adminUid}`).set({
    email: DEFAULT_ADMIN.email,
    name: DEFAULT_ADMIN.name,
    role: "admin",
    balanceOwed: 0,
    seniorProgram: false,
  });

  const customerUids: Record<string, string> = {};
  for (const c of DEFAULT_CUSTOMERS) {
    const uid = await ensureAuthUser(c.email, c.password, c.name);
    customerUids[c.email] = uid;
    await db.doc(`users/${uid}`).set({
      email: c.email,
      name: c.name,
      role: "customer",
      balanceOwed: c.balanceOwed,
      seniorProgram: "seniorProgram" in c ? c.seniorProgram : false,
    });
  }

  let weekly = enrichMenuItems(SEED_WEEKLY_MENU);
  let flash = enrichMenuItems(SEED_FLASH_MENU);
  let photosUploaded = 0;

  if (uploadPhotos) {
    weekly = await Promise.all(
      weekly.map(async (item) => {
        const next = await uploadMealPhoto(item);
        if (next.imageUrl) photosUploaded += 1;
        return next;
      }),
    );
    flash = await Promise.all(
      flash.map(async (item) => {
        const next = await uploadMealPhoto(item);
        if (next.imageUrl) photosUploaded += 1;
        return next;
      }),
    );
  }

  await db.doc("menus/weekly").set({
    items: weekly,
    updatedAt: new Date().toISOString(),
  });
  await db.doc("menus/flash").set({
    items: flash,
    updatedAt: new Date().toISOString(),
  });

  const emailToUid = customerUids;
  const legacyMap: Record<string, string> = {
    "u-1": emailToUid["amma@example.com"] ?? "",
    "u-2": emailToUid["senior@example.com"] ?? "",
  };

  let orderCount = 0;
  for (const order of SEED_ORDERS) {
    const customerId = legacyMap[order.customerId];
    if (!customerId) continue;
    const { id, ...rest } = order;
    await db.doc(`orders/${id}`).set({
      ...rest,
      customerId,
      customerName:
        order.customerId === "u-1"
          ? "Amma K."
          : order.customerId === "u-2"
            ? "Harjit Singh"
            : rest.customerName,
    });
    orderCount += 1;
  }

  return {
    adminUid,
    customerUids,
    weeklyCount: weekly.length,
    flashCount: flash.length,
    orderCount,
    photosUploaded,
  };
}
