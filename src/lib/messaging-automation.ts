import { enrichMenuItems } from "@/lib/menu-defaults";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendWhatsAppMessage } from "@/lib/twilio-whatsapp";
import {
  appendMessage,
  listOptedInContacts,
  ensureDefaultTags,
} from "@/lib/messaging-server-db";
import type { MessagingMessage } from "@/lib/messaging/types";

export type AutomationKind =
  | "weekly_menu"
  | "weekly_reminder"
  | "flash_menu"
  | "flash_reminder";

export function automationKindForToday(date = new Date()): AutomationKind | null {
  const day = date.getDay();
  if (day === 3) return "weekly_menu";
  if (day === 4) return "weekly_reminder";
  if (day === 5) return "flash_menu";
  return null;
}

async function latestFlyerUrl(
  kind: "weekly_menu" | "flash_menu" | "reminder",
  menuKind: "weekly" | "flash",
): Promise<string | null> {
  const db = getAdminDb();
  const snap = await db
    .collection("broadcasts")
    .where("channel", "==", "generated_flyer")
    .orderBy("sentAt", "desc")
    .limit(20)
    .get();

  for (const doc of snap.docs) {
    const data = doc.data();
    if (kind === "reminder" && data.kind === "reminder" && data.imageUrl) {
      const preview = String(data.preview ?? "").toLowerCase();
      if (menuKind === "weekly" && preview.includes("weekly")) return data.imageUrl as string;
      if (menuKind === "flash" && preview.includes("flash")) return data.imageUrl as string;
    }
    if (kind === "weekly_menu" && data.kind === "weekly_menu" && data.imageUrl) {
      return data.imageUrl as string;
    }
    if (kind === "flash_menu" && data.kind === "flash_menu" && data.imageUrl) {
      return data.imageUrl as string;
    }
  }
  return null;
}

function automationCopy(kind: AutomationKind): { body: string; flyerKind: "weekly_menu" | "flash_menu" | "reminder"; menuKind: "weekly" | "flash" } {
  switch (kind) {
    case "weekly_menu":
      return {
        body: "This week's tiffin menu is live! Reply ORDER to build your box or tap the menu image.",
        flyerKind: "weekly_menu",
        menuKind: "weekly",
      };
    case "weekly_reminder":
      return {
        body: "Last call for weekly orders — deadline is Thursday 9 PM. Reply ORDER to place yours.",
        flyerKind: "reminder",
        menuKind: "weekly",
      };
    case "flash_menu":
      return {
        body: "Friday flash add-ons are here! Reply ORDER to add them to your delivery.",
        flyerKind: "flash_menu",
        menuKind: "flash",
      };
    case "flash_reminder":
      return {
        body: "Flash orders close Saturday end of day. Reply ORDER if you still want add-ons.",
        flyerKind: "reminder",
        menuKind: "flash",
      };
  }
}

export async function runMessagingAutomation(
  kind: AutomationKind,
): Promise<{ sent: number; failed: number; skipped: number }> {
  await ensureDefaultTags();
  const contacts = await listOptedInContacts();
  const copy = automationCopy(kind);
  const imageUrl = await latestFlyerUrl(copy.flyerKind, copy.menuKind);

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const contact of contacts) {
    if (!contact.optedIn) {
      skipped += 1;
      continue;
    }

    const result = await sendWhatsAppMessage({
      toPhoneE164: contact.phoneE164,
      body: copy.body,
      mediaUrl: imageUrl ?? undefined,
      contentSid: imageUrl ? undefined : process.env.TWILIO_CONTENT_SID_MENU,
    });

    const msg: Omit<MessagingMessage, "id" | "createdAt"> = {
      contactId: contact.id,
      direction: "outbound",
      sender: "system",
      body: copy.body,
      mediaUrl: imageUrl ?? undefined,
      twilioSid: result.ok ? result.sid : undefined,
      status: result.ok ? "sent" : "failed",
      automationKind: kind,
    };
    await appendMessage(msg);

    if (result.ok) sent += 1;
    else failed += 1;
  }

  return { sent, failed, skipped };
}

export async function fetchMenusForAgent() {
  const db = getAdminDb();
  const [weeklySnap, flashSnap] = await Promise.all([
    db.collection("menus").doc("weekly").get(),
    db.collection("menus").doc("flash").get(),
  ]);
  const weeklyMenu = enrichMenuItems((weeklySnap.data()?.items as []) ?? []);
  const flashMenu = enrichMenuItems((flashSnap.data()?.items as []) ?? []);
  return { weeklyMenu, flashMenu };
}
