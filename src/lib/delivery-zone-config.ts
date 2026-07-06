import type { DeliveryZone } from "@/lib/types";
import { cityEntry, normalizeZoneCities } from "@/lib/zone-cities";

/** Flat delivery fee added to every order */
export const DELIVERY_FEE_CENTS = 500;

export const UNASSIGNED_ZONE_ID = "unassigned";

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: "peel",
    label: "Peel Region",
    deliveryDay: "Sunday",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    cities: ["Brampton", "Caledon", "Bolton"].map((name) => cityEntry(name)),
  },
  {
    id: "toronto",
    label: "Toronto",
    deliveryDay: "Tuesday",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    cities: [
      "Toronto",
      "North York",
      "Scarborough",
      "Etobicoke",
      "East York",
      "York",
    ].map((name) => cityEntry(name)),
  },
  {
    id: "mississauga",
    label: "Mississauga / West GTA",
    deliveryDay: "Monday",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    cities: ["Mississauga", "Oakville", "Burlington", "Milton", "Halton Hills"].map(
      (name) => cityEntry(name),
    ),
  },
  {
    id: UNASSIGNED_ZONE_ID,
    label: "Needs zone review",
    deliveryDay: "TBD",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    cities: [],
  },
];

export function newRouteId(): string {
  return `route_${Math.random().toString(36).slice(2, 9)}`;
}

/** Ensure Firestore / localStorage zones have required fields */
export function normalizeDeliveryZones(zones: unknown): DeliveryZone[] {
  if (!Array.isArray(zones) || zones.length === 0) {
    return DEFAULT_DELIVERY_ZONES;
  }

  const normalized = zones
    .filter((z) => z && typeof z === "object" && "id" in z)
    .map((z) => {
      const row = z as Partial<DeliveryZone>;
      return {
        id: String(row.id ?? ""),
        label: String(row.label ?? row.id ?? "Zone"),
        deliveryDay: String(row.deliveryDay ?? "TBD"),
        deliveryFeeCents: DELIVERY_FEE_CENTS,
        cities: normalizeZoneCities(row.cities),
      };
    })
    .filter((z) => z.id.length > 0);

  if (!normalized.some((z) => z.id === UNASSIGNED_ZONE_ID)) {
    const fallback = DEFAULT_DELIVERY_ZONES.find((z) => z.id === UNASSIGNED_ZONE_ID);
    if (fallback) normalized.push(fallback);
  }

  return normalized.length ? normalized : DEFAULT_DELIVERY_ZONES;
}
