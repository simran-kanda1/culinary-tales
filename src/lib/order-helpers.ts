import type { DeliveryZone, Order } from "@/lib/types";
import { DEFAULT_DELIVERY_ZONES, zoneLabelFor } from "@/lib/delivery-zones";
import { isOrderFullyPaid, orderPaymentStatus } from "@/lib/order-payments";

export function paymentSummary(order: Order): { label: string; tone: "ok" | "warn" | "muted" } {
  const s = orderPaymentStatus(order);
  if (s.tone === "paid") return { label: s.label, tone: "ok" };
  if (s.tone === "partial" || s.tone === "overdue") return { label: s.label, tone: "warn" };
  return { label: s.label, tone: "warn" };
}

export function zoneLabel(zoneId: string, zones: DeliveryZone[] = DEFAULT_DELIVERY_ZONES) {
  return zoneLabelFor(zoneId, zones);
}

export { isOrderFullyPaid };
