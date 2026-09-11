import type { DeliveryZone, Order, User } from "@/lib/types";
import { isOrderActiveForKitchen } from "@/lib/order-approval";
import { orderBalanceDueCents } from "@/lib/order-payments";
import { splitOrdersForDrivers, routeSortKey } from "@/lib/route-split";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { describeSideLine } from "@/lib/sides";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export function todayDeliveryDayName(date = new Date()): string {
  return DAY_NAMES[date.getDay()]!;
}

export function isDeliveryDayToday(deliveryDay: string, date = new Date()): boolean {
  return deliveryDay.trim().toLowerCase() === todayDeliveryDayName(date).toLowerCase();
}

export function zonesForDeliveryDay(
  zones: DeliveryZone[],
  deliveryDay: string,
): DeliveryZone[] {
  return zones.filter(
    (z) =>
      z.id !== "unassigned" &&
      z.deliveryDay.trim().toLowerCase() === deliveryDay.trim().toLowerCase(),
  );
}

export function activeOrdersForZones(orders: Order[], zoneIds: Set<string>): Order[] {
  return orders.filter((o) => zoneIds.has(o.zoneId) && isOrderActiveForKitchen(o));
}

/** Orders assigned to a driver by delivery day, optional zone, and A/B slot */
export function ordersForDriver(
  orders: Order[],
  zones: DeliveryZone[],
  driver: Pick<User, "assignedDeliveryDay" | "driverSlot" | "assignedZoneId">,
): Order[] {
  if (!driver.assignedDeliveryDay || !driver.driverSlot) return [];

  const dayZones = zonesForDeliveryDay(zones, driver.assignedDeliveryDay);
  const scoped = driver.assignedZoneId
    ? dayZones.filter((z) => z.id === driver.assignedZoneId)
    : dayZones;
  const zoneIds = new Set(scoped.map((z) => z.id));
  const dayOrders = activeOrdersForZones(orders, zoneIds);
  const split = splitOrdersForDrivers(dayOrders);
  return split[driver.driverSlot];
}

export type DeliveryStop = {
  stopNumber: number;
  customerId: string;
  customerName: string;
  phone?: string;
  address: string;
  seniorProgram?: boolean;
  orders: Order[];
  completed: boolean;
};

export function buildDeliveryStops(orders: Order[]): DeliveryStop[] {
  const byCustomer = new Map<string, Order[]>();
  for (const order of orders) {
    const list = byCustomer.get(order.customerId) ?? [];
    list.push(order);
    byCustomer.set(order.customerId, list);
  }

  const sorted = [...orders].sort((a, b) =>
    routeSortKey(a.deliveryAddress).localeCompare(routeSortKey(b.deliveryAddress)),
  );
  const seen = new Set<string>();
  const stops: DeliveryStop[] = [];

  for (const order of sorted) {
    if (seen.has(order.customerId)) continue;
    seen.add(order.customerId);
    const customerOrders = byCustomer.get(order.customerId) ?? [order];
    const allDone = customerOrders.every(
      (o) => o.status === "delivered" && o.allItemsDroppedOff,
    );
    stops.push({
      stopNumber: stops.length + 1,
      customerId: order.customerId,
      customerName: order.customerName ?? order.customerId.slice(0, 8),
      phone: order.customerPhone,
      address: order.deliveryAddress ?? "—",
      orders: customerOrders,
      completed: allDone,
    });
  }

  return stops;
}

export function formatStopItems(order: Order): string {
  return order.lines
    .map((line) => {
      const side = describeSideLine(line);
      const sub =
        side && side !== "As listed" && side !== "Naan + rice" ? ` (${side})` : "";
      return `${line.quantity}× ${line.name}${sub}`;
    })
    .join(", ");
}

export function buildDriverRouteMessage(
  driver: User,
  stops: DeliveryStop[],
  zones: DeliveryZone[],
  platformUrl: string,
): string {
  const day = driver.assignedDeliveryDay ?? "today";
  const slot = driver.driverSlot ?? "?";
  const zoneNote = driver.assignedZoneId
    ? zoneLabelFor(driver.assignedZoneId, zones)
    : zonesForDeliveryDay(zones, day)
        .map((z) => z.label)
        .join(", ");

  const stopLines = stops.map(
    (s) =>
      `${s.stopNumber}. ${s.customerName} — ${s.address}\n   ${s.orders.map(formatStopItems).join("; ")}`,
  );

  return [
    `Good morning ${driver.name}!`,
    ``,
    `Your ${day} delivery route (Driver ${slot}) — ${zoneNote}`,
    `${stops.length} stop${stops.length === 1 ? "" : "s"}:`,
    ``,
    ...stopLines,
    ``,
    `Open your route checklist: ${platformUrl}`,
  ].join("\n");
}

export function driverPlatformUrl(path = "/admin/driver"): string {
  if (typeof window !== "undefined") return `${window.location.origin}${path}`;
  return path;
}

/** Google Maps directions deep link for a stop address */
export function mapsNavigateUrl(address: string): string {
  const q = encodeURIComponent(address.trim());
  return `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`;
}

export function stopBalanceDueCents(stop: DeliveryStop): number {
  return stop.orders.reduce((sum, o) => sum + orderBalanceDueCents(o), 0);
}

export function stopHasCashAtDoor(stop: DeliveryStop): boolean {
  return stop.orders.some(
    (o) => o.paymentMethod === "door" && orderBalanceDueCents(o) > 0,
  );
}

export function stopDeliveryNotes(stop: DeliveryStop): string | null {
  const notes = stop.orders
    .map((o) => o.notes?.trim())
    .filter((n): n is string => !!n && n.length > 0);
  if (notes.length === 0) return null;
  return notes.join(" · ");
}

export function nextIncompleteStop(stops: DeliveryStop[]): DeliveryStop | null {
  return stops.find((s) => !s.completed) ?? null;
}
