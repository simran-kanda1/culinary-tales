import type { MenuItem, OrderCartLine } from "@/lib/types";
import { MIN_MEALS_PER_ORDER, SCHEDULE_COPY } from "@/lib/constants";
import { describeSideLine } from "@/lib/sides";
import {
  betweenMenusMessage,
  isBetweenMenusClosure,
  isFlashOrderWindowOpen,
  isWeeklyOrderWindowOpen,
  validateOrderPlacement,
} from "@/lib/order-schedule";
import type { MessagingContact, WhatsappOrderDraft } from "@/lib/messaging/types";
import {
  getOrCreateDraftForContact,
  saveOrderDraft,
  updateContact,
  updateOrderDraft,
} from "@/lib/messaging-server-db";
import { siteOrigin } from "@/lib/admin-auth";
import { sendWhatsAppMessage } from "@/lib/twilio-whatsapp";
import { phoneToCustomerId } from "@/lib/messaging/phone";
import { getAdminDb } from "@/lib/firebase-admin";
import { resolveZoneForCity } from "@/lib/delivery-zones";
import { computeOrderTotals, deliveryFeeForZone } from "@/lib/order-totals";
import { DEFAULT_DELIVERY_ZONES } from "@/lib/delivery-zone-config";
import type { Order } from "@/lib/types";

export type AgentMenuContext = {
  weeklyMenu: MenuItem[];
  flashMenu: MenuItem[];
  orderWindows: string;
  scheduleCopy: typeof SCHEDULE_COPY;
};

export function buildMenuContext(
  weeklyMenu: MenuItem[],
  flashMenu: MenuItem[],
): AgentMenuContext {
  const lines: string[] = [];
  if (isBetweenMenusClosure()) lines.push(betweenMenusMessage());
  if (isWeeklyOrderWindowOpen()) lines.push("Weekly orders are open now.");
  if (isFlashOrderWindowOpen()) lines.push("Flash add-ons are open now.");

  return {
    weeklyMenu,
    flashMenu,
    orderWindows: lines.join(" ") || "Check schedule for order windows.",
    scheduleCopy: SCHEDULE_COPY,
  };
}

export function formatMenuForAgent(ctx: AgentMenuContext): string {
  const weekly = ctx.weeklyMenu
    .map((m) => `• ${m.name} — $${(m.priceCents / 100).toFixed(2)}`)
    .join("\n");
  const flash = ctx.flashMenu
    .map((m) => `• ${m.name} — $${(m.priceCents / 100).toFixed(2)} (flash)`)
    .join("\n");
  return [
    `WEEKLY MENU (${SCHEDULE_COPY.weeklyMenuSent}–${SCHEDULE_COPY.weeklyOrderDue}):`,
    weekly || "(not published)",
    "",
    `FLASH MENU (${SCHEDULE_COPY.flashMenuSent}–${SCHEDULE_COPY.flashOrderDue}):`,
    flash || "(not published)",
    "",
    ctx.orderWindows,
    `Minimum ${MIN_MEALS_PER_ORDER} meals per order.`,
  ].join("\n");
}

export function findMenuItemByName(
  name: string,
  weeklyMenu: MenuItem[],
  flashMenu: MenuItem[],
): MenuItem | null {
  const needle = name.trim().toLowerCase();
  const all = [...weeklyMenu, ...flashMenu];
  return (
    all.find((m) => m.name.toLowerCase() === needle) ??
    all.find((m) => m.name.toLowerCase().includes(needle)) ??
    null
  );
}

export async function updateContactDraftLines(
  contact: MessagingContact,
  lines: OrderCartLine[],
): Promise<WhatsappOrderDraft> {
  const draft = await getOrCreateDraftForContact(contact);
  await updateOrderDraft(draft.id, { lines, status: "draft" });
  return { ...draft, lines, status: "draft" };
}

export function buildOrderPrefillUrl(draft: WhatsappOrderDraft, origin: string): string {
  return `${origin}/order?draft=${encodeURIComponent(draft.token)}`;
}

export function summarizeDraft(draft: WhatsappOrderDraft, catalog: MenuItem[]): string {
  if (!draft.lines.length) return "Your cart is empty.";
  return draft.lines
    .map((line) => {
      const item = catalog.find((m) => m.id === line.menuItemId);
      const side = describeSideLine(line);
      return `${line.quantity}× ${item?.name ?? line.menuItemId}${side !== "Naan + rice" && side !== "As listed" ? ` (${side})` : ""}`;
    })
    .join("\n");
}

export async function sendOrderLinkMessage(
  contact: MessagingContact,
  draft: WhatsappOrderDraft,
  catalog: MenuItem[],
  origin: string,
  paymentNote?: string,
): Promise<string> {
  const url = buildOrderPrefillUrl(draft, origin);
  await updateOrderDraft(draft.id, { status: "link_sent" });

  const summary = summarizeDraft(draft, catalog);
  const payLine = paymentNote
    ? paymentNote
    : "Pay online is fastest — or choose Pay at door on checkout (requires admin approval).";

  const body = [
    `Here's your order summary:`,
    summary,
    "",
    `Complete checkout here: ${url}`,
    "",
    payLine,
  ].join("\n");

  const sent = await sendWhatsAppMessage({ toPhoneE164: contact.phoneE164, body });
  if (!sent.ok) return `Could not send link: ${sent.error}`;
  return body;
}

export async function submitSeniorWhatsappOrder(
  contact: MessagingContact,
  draft: WhatsappOrderDraft,
  weeklyMenu: MenuItem[],
  flashMenu: MenuItem[],
  zones = DEFAULT_DELIVERY_ZONES,
): Promise<{ ok: true; orderId: string } | { ok: false; message: string }> {
  if (!contact.seniorProgram && !contact.tags.includes("senior")) {
    return { ok: false, message: "Senior WhatsApp ordering is only for senior-tagged contacts." };
  }
  if (!draft.deliveryAddress || !draft.deliveryCity) {
    return { ok: false, message: "Delivery address and city are required." };
  }

  const flashIds = new Set(flashMenu.map((m) => m.id));
  const placement = validateOrderPlacement(draft.lines, flashIds);
  if (!placement.ok) return { ok: false, message: placement.message };

  const built = buildOrderLines(draft.lines, [...weeklyMenu, ...flashMenu], flashIds);
  if ("error" in built) return { ok: false, message: built.error };

  const zone = resolveZoneForCity(draft.deliveryCity, zones);
  const totals = computeOrderTotals(
    built.subtotalCents,
    0,
    deliveryFeeForZone(zone, built.subtotalCents),
  );
  const customerId = contact.linkedUserId ?? phoneToCustomerId(contact.phoneE164);
  const paymentMethod = draft.paymentMethod ?? "door";

  const order: Order = {
    id: `ord_wa_${Date.now()}`,
    customerId,
    customerName: contact.displayName,
    customerPhone: contact.phoneE164,
    weekLabel: `Week of ${new Date().toLocaleDateString("en-CA", { month: "short", day: "numeric" })}`,
    lines: built.lines,
    zoneId: zone.id,
    deliveryAddress: draft.deliveryAddress,
    paymentMethod,
    ...(paymentMethod === "door"
      ? { doorMarkedPaid: false, amountPaidCents: 0, doorApprovalStatus: "pending" as const }
      : { stripeStatus: "pending" as const }),
    subtotalCents: totals.subtotalCents,
    deliveryFeeCents: totals.deliveryFeeCents,
    taxCents: totals.taxCents,
    totalCents: totals.totalCents,
    status: paymentMethod === "door" ? "pending_approval" : "confirmed",
    orderedAt: new Date().toISOString(),
    notes: draft.notes ? `WhatsApp senior order. ${draft.notes}` : "WhatsApp senior order.",
  };

  await getAdminDb().collection("orders").doc(order.id).set(order);
  await updateOrderDraft(draft.id, { status: "senior_submitted" });

  if (contact.savedAddress && draft.deliveryAddress) {
    await updateContact(contact.id, { savedAddress: contact.savedAddress });
  }

  return { ok: true, orderId: order.id };
}

function buildOrderLines(
  lines: OrderCartLine[],
  catalog: MenuItem[],
  flashIds: Set<string>,
): { lines: Order["lines"]; subtotalCents: number } | { error: string } {
  let subtotalCents = 0;
  const orderLines: Order["lines"] = [];
  for (const cl of lines) {
    const item = catalog.find((m) => m.id === cl.menuItemId);
    if (!item) return { error: `Unknown dish in cart.` };
    orderLines.push({
      menuItemId: cl.menuItemId,
      name: item.name,
      quantity: cl.quantity,
      unitPriceCents: item.priceCents,
      sideChoice: cl.sideChoice,
      ...(cl.sideChoice === "substitute" && cl.substituteDetail
        ? { substituteDetail: cl.substituteDetail }
        : {}),
    });
    subtotalCents += item.priceCents * cl.quantity;
  }
  if (!orderLines.length) return { error: "Cart is empty." };
  return { lines: orderLines, subtotalCents };
}

export async function processInboundWhatsAppMessage(
  contact: MessagingContact,
  body: string,
  ctx: AgentMenuContext,
  origin: string,
): Promise<string | null> {
  const text = body.trim().toLowerCase();
  if (!text) return null;

  if (/^(menu|what.?s on|weekly|dishes)\b/.test(text)) {
    return formatMenuForAgent(ctx);
  }

  if (/^(hours|deadline|when can i order|schedule)\b/.test(text)) {
    return [
      `Schedule:`,
      `• Menu drops ${SCHEDULE_COPY.weeklyMenuSent}`,
      `• Weekly orders due ${SCHEDULE_COPY.weeklyOrderDue}`,
      `• Flash menu ${SCHEDULE_COPY.flashMenuSent}`,
      `• Flash orders due ${SCHEDULE_COPY.flashOrderDue}`,
      "",
      ctx.orderWindows,
    ].join("\n");
  }

  if (/^(order|i want to order|place an order)\b/.test(text)) {
    const draft = await getOrCreateDraftForContact(contact);
    if (contact.seniorProgram || contact.tags.includes("senior")) {
      return [
        `I'd love to help you order, ${contact.displayName.split(" ")[0] ?? "there"}!`,
        "Tell me which dishes and how many (minimum 3 meals), any substitutions, and your delivery address.",
        "I can place the order for you right here on WhatsApp.",
        "",
        formatMenuForAgent(ctx),
      ].join("\n\n");
    }
    return [
      "Great — let's build your order!",
      formatMenuForAgent(ctx),
      "",
      "Reply with dishes & quantities (e.g. 2 butter chicken, 1 chana masala rice only).",
      "When ready I'll send a link to finish checkout on the website.",
    ].join("\n\n");
  }

  if (/pay.*(door|person|cash)|in person/.test(text)) {
    const draft = await getOrCreateDraftForContact(contact);
    await updateOrderDraft(draft.id, { paymentMethod: "door" });
    return [
      "You can choose Pay at door on the website — it requires admin approval before we confirm.",
      "Paying online is faster when available.",
      buildOrderPrefillUrl(draft, origin),
    ].join("\n\n");
  }

  return null;
}

export function buildRetellAgentPrompt(ctx: AgentMenuContext): string {
  return [
    "You are the Culinary Tales WhatsApp ordering assistant for a weekly tiffin delivery kitchen in the GTA.",
    "Be warm, concise, and helpful. Menu and deadlines are below.",
    "",
    formatMenuForAgent(ctx),
    "",
    "RULES:",
    `- Minimum ${MIN_MEALS_PER_ORDER} meals per order.`,
    "- Weekly orders only Wed–Thu; flash Fri–Sat; closed Sun–Tue.",
    "- Flash items: no substitutions.",
    "- For non-senior customers: build the cart then send the website checkout link.",
    "- For senior-tagged customers: collect full address, dishes, substitutions, payment preference and place the order via submit_senior_order.",
    "- Encourage pay online; pay-at-door needs admin approval.",
    "- If they shared a flyer image, dishes are shown there too.",
  ].join("\n");
}
