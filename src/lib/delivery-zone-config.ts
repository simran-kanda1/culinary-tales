import type { DeliveryZone, LatLngPoint, ZoneCoverageMode } from "@/lib/types";
import { cityEntry, normalizeZoneCities } from "@/lib/zone-cities";

/** Flat delivery fee added to every order (fallback when zone fee missing) */
export const DELIVERY_FEE_CENTS = 500;

export const UNASSIGNED_ZONE_ID = "unassigned";

export const ZONE_COLOR_PALETTE = [
  "#3B82F6",
  "#22C55E",
  "#F97316",
  "#A855F7",
  "#EAB308",
  "#06B6D4",
  "#EC4899",
  "#64748B",
] as const;

/** Approximate GTA city centers for map markers (no geocode round-trip) */
export const GTA_CITY_COORDS: Record<string, LatLngPoint> = {
  brampton: { lat: 43.7315, lng: -79.7624 },
  caledon: { lat: 43.8667, lng: -79.8667 },
  bolton: { lat: 43.8803, lng: -79.7378 },
  toronto: { lat: 43.6532, lng: -79.3832 },
  "north york": { lat: 43.7615, lng: -79.4111 },
  scarborough: { lat: 43.7764, lng: -79.2318 },
  etobicoke: { lat: 43.6205, lng: -79.5132 },
  "east york": { lat: 43.6915, lng: -79.3279 },
  york: { lat: 43.6896, lng: -79.4769 },
  mississauga: { lat: 43.589, lng: -79.6441 },
  oakville: { lat: 43.4675, lng: -79.6877 },
  burlington: { lat: 43.3255, lng: -79.799 },
  milton: { lat: 43.5183, lng: -79.8774 },
  "halton hills": { lat: 43.65, lng: -79.95 },
  vaughan: { lat: 43.8361, lng: -79.4983 },
  markham: { lat: 43.8561, lng: -79.337 },
  richmond: { lat: 43.8828, lng: -79.4403 },
  "richmond hill": { lat: 43.8828, lng: -79.4403 },
};

export function coordsForCityName(name: string): LatLngPoint | null {
  const key = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return GTA_CITY_COORDS[key] ?? null;
}

export function zoneColorForIndex(index: number): string {
  return ZONE_COLOR_PALETTE[index % ZONE_COLOR_PALETTE.length]!;
}

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: "peel",
    label: "Peel Region",
    deliveryDay: "Sunday",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    freeDeliveryOverCents: 4000,
    enabled: true,
    color: "#3B82F6",
    coverageMode: "cities",
    cities: ["Brampton", "Caledon", "Bolton"].map((name) => cityEntry(name)),
  },
  {
    id: "toronto",
    label: "Toronto",
    deliveryDay: "Tuesday",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    freeDeliveryOverCents: 4000,
    enabled: true,
    color: "#22C55E",
    coverageMode: "cities",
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
    freeDeliveryOverCents: 4000,
    enabled: true,
    color: "#F97316",
    coverageMode: "cities",
    cities: ["Mississauga", "Oakville", "Burlington", "Milton", "Halton Hills"].map(
      (name) => cityEntry(name),
    ),
  },
  {
    id: UNASSIGNED_ZONE_ID,
    label: "Needs zone review",
    deliveryDay: "TBD",
    deliveryFeeCents: DELIVERY_FEE_CENTS,
    enabled: true,
    color: "#64748B",
    coverageMode: "cities",
    cities: [],
  },
];

export function newRouteId(): string {
  return `route_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeCoverageMode(value: unknown): ZoneCoverageMode {
  if (value === "radius" || value === "polygon" || value === "cities") return value;
  return "cities";
}

function normalizePoint(value: unknown): LatLngPoint | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Partial<LatLngPoint>;
  const lat = Number(row.lat);
  const lng = Number(row.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return { lat, lng };
}

/** Ensure Firestore / localStorage zones have required fields */
export function normalizeDeliveryZones(zones: unknown): DeliveryZone[] {
  if (!Array.isArray(zones) || zones.length === 0) {
    return DEFAULT_DELIVERY_ZONES;
  }

  const normalized: DeliveryZone[] = zones
    .filter((z) => z && typeof z === "object" && "id" in z)
    .map((z, index) => {
      const row = z as Partial<DeliveryZone>;
      const fee =
        typeof row.deliveryFeeCents === "number" && Number.isFinite(row.deliveryFeeCents)
          ? Math.max(0, Math.round(row.deliveryFeeCents))
          : DELIVERY_FEE_CENTS;
      const freeOver =
        typeof row.freeDeliveryOverCents === "number" &&
        Number.isFinite(row.freeDeliveryOverCents)
          ? Math.max(0, Math.round(row.freeDeliveryOverCents))
          : undefined;
      const polygon = Array.isArray(row.polygon)
        ? row.polygon.map(normalizePoint).filter((p): p is LatLngPoint => !!p)
        : undefined;

      return {
        id: String(row.id ?? ""),
        label: String(row.label ?? row.id ?? "Zone"),
        deliveryDay: String(row.deliveryDay ?? "TBD"),
        deliveryFeeCents: fee,
        ...(freeOver !== undefined ? { freeDeliveryOverCents: freeOver } : {}),
        cities: normalizeZoneCities(row.cities),
        enabled: row.enabled !== false,
        color: typeof row.color === "string" && row.color ? row.color : zoneColorForIndex(index),
        coverageMode: normalizeCoverageMode(row.coverageMode),
        center: normalizePoint(row.center),
        radiusKm:
          typeof row.radiusKm === "number" && Number.isFinite(row.radiusKm)
            ? Math.max(0.5, row.radiusKm)
            : undefined,
        polygon: polygon && polygon.length >= 3 ? polygon : undefined,
      } satisfies DeliveryZone;
    })
    .filter((z) => z.id.length > 0);

  if (!normalized.some((z) => z.id === UNASSIGNED_ZONE_ID)) {
    const fallback = DEFAULT_DELIVERY_ZONES.find((z) => z.id === UNASSIGNED_ZONE_ID);
    if (fallback) normalized.push(fallback);
  }

  return normalized.length ? normalized : DEFAULT_DELIVERY_ZONES;
}

export function formatDeliveryFeeSummary(zone: DeliveryZone): string {
  const fee = (zone.deliveryFeeCents / 100).toFixed(2);
  if (zone.freeDeliveryOverCents && zone.freeDeliveryOverCents > 0) {
    const over = (zone.freeDeliveryOverCents / 100).toFixed(0);
    return `Free over $${over} | $${fee} under`;
  }
  return `$${fee} delivery`;
}
