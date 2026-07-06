import { DELIVERY_FEE_CENTS } from "@/lib/delivery-zone-config";

/** Ontario HST */
export const HST_RATE = 0.13;

export type OrderTotals = {
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  overdueCents: number;
  totalCents: number;
};

export function computeOrderTotals(
  subtotalCents: number,
  overdueCents = 0,
): OrderTotals {
  const deliveryFeeCents = DELIVERY_FEE_CENTS;
  const taxableCents = subtotalCents + deliveryFeeCents;
  const taxCents = Math.round(taxableCents * HST_RATE);
  const totalCents = taxableCents + taxCents + Math.max(0, overdueCents);
  return {
    subtotalCents,
    deliveryFeeCents,
    taxCents,
    overdueCents: Math.max(0, overdueCents),
    totalCents,
  };
}
