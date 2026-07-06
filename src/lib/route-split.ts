import type { Order } from "@/lib/types";

export type DriverSlot = "A" | "B";

/** Extract postal code or fall back to full address for geographic sort */
export function routeSortKey(address?: string): string {
  if (!address?.trim()) return "ZZZZZZ";
  const postal = address.match(/[A-Z]\d[A-Z]\s?\d[A-Z]\d/i)?.[0];
  if (postal) return postal.replace(/\s/g, "").toUpperCase();
  return address.trim().toUpperCase();
}

/** Split stops evenly by postal-code order — simple north-to-south style routing */
export function splitByDriverSlot<T extends { deliveryAddress?: string }>(
  items: T[],
): Record<DriverSlot, T[]> {
  const sorted = [...items].sort((a, b) =>
    routeSortKey(a.deliveryAddress).localeCompare(routeSortKey(b.deliveryAddress)),
  );
  const mid = Math.ceil(sorted.length / 2);
  return { A: sorted.slice(0, mid), B: sorted.slice(mid) };
}

export function splitOrdersForDrivers(orders: Order[]): Record<DriverSlot, Order[]> {
  return splitByDriverSlot(orders);
}

export function driverSlotLabel(slot: DriverSlot): string {
  return slot === "A" ? "Driver A" : "Driver B";
}
