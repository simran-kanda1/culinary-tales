import { DELIVERY_FEE_CENTS } from "@/lib/delivery-zone-config";
import type { DeliveryZone } from "@/lib/types";

/** Ontario HST */
export const HST_RATE = 0.13;

export type OrderTotals = {
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  overdueCents: number;
  totalCents: number;
};

export function deliveryFeeForZone(
  zone: Pick<DeliveryZone, "deliveryFeeCents" | "freeDeliveryOverCents"> | null | undefined,
  subtotalCents: number,
  fallbackCents = DELIVERY_FEE_CENTS,
): number {
  const base =
    typeof zone?.deliveryFeeCents === "number" && Number.isFinite(zone.deliveryFeeCents)
      ? Math.max(0, Math.round(zone.deliveryFeeCents))
      : fallbackCents;
  const freeOver = zone?.freeDeliveryOverCents;
  if (
    typeof freeOver === "number" &&
    freeOver > 0 &&
    subtotalCents >= freeOver
  ) {
    return 0;
  }
  return base;
}

export function computeOrderTotals(
  subtotalCents: number,
  overdueCents = 0,
  deliveryFeeCents: number = DELIVERY_FEE_CENTS,
): OrderTotals {
  const fee = Math.max(0, Math.round(deliveryFeeCents));
  const taxableCents = subtotalCents + fee;
  const taxCents = Math.round(taxableCents * HST_RATE);
  const totalCents = taxableCents + taxCents + Math.max(0, overdueCents);
  return {
    subtotalCents,
    deliveryFeeCents: fee,
    taxCents,
    overdueCents: Math.max(0, overdueCents),
    totalCents,
  };
}
