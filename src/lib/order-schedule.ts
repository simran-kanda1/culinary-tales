import { SCHEDULE_COPY } from "@/lib/constants";

/** Sunday = 0 … Saturday = 6 (local timezone) */
export function isSaturday(date = new Date()): boolean {
  return date.getDay() === 6;
}

/** Weekly menu orders: Wednesday through Thursday */
export function isWeeklyOrderWindowOpen(date = new Date()): boolean {
  const day = date.getDay();
  return day === 3 || day === 4;
}

/** Flash add-on orders: Friday through Saturday */
export function isFlashOrderWindowOpen(date = new Date()): boolean {
  const day = date.getDay();
  return day === 5 || day === 6;
}

/** Sunday through Tuesday — between weekly menus */
export function isBetweenMenusClosure(date = new Date()): boolean {
  const day = date.getDay();
  return day === 0 || day === 1 || day === 2;
}

export function weeklyOrderClosedMessage(): string {
  return `Weekly orders open ${SCHEDULE_COPY.weeklyMenuSent} through ${SCHEDULE_COPY.weeklyOrderDue}.`;
}

export function betweenMenusMessage(): string {
  return `Orders are closed until the weekly menu drops on ${SCHEDULE_COPY.weeklyMenuSent}.`;
}

export function flashOrderClosedMessage(): string {
  return `Flash add-ons are available ${SCHEDULE_COPY.flashMenuSent} through ${SCHEDULE_COPY.flashOrderDue}.`;
}

export function validateOrderPlacement(
  lines: { menuItemId: string; quantity: number }[],
  flashMenuIds: Set<string>,
  date = new Date(),
): { ok: true } | { ok: false; message: string } {
  const active = lines.filter((l) => l.quantity > 0);
  if (!active.length) return { ok: false, message: "Your cart is empty." };

  if (isBetweenMenusClosure(date)) {
    return { ok: false, message: betweenMenusMessage() };
  }

  const hasWeekly = active.some((l) => !flashMenuIds.has(l.menuItemId));
  const hasFlash = active.some((l) => flashMenuIds.has(l.menuItemId));

  if (hasWeekly && !isWeeklyOrderWindowOpen(date)) {
    return { ok: false, message: weeklyOrderClosedMessage() };
  }
  if (hasFlash && !isFlashOrderWindowOpen(date)) {
    return { ok: false, message: flashOrderClosedMessage() };
  }

  return { ok: true };
}
