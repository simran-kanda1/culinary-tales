import type { DeliveryAddressFields } from "@/lib/delivery-address";
import type { DeliveryZone } from "@/lib/types";
import {
  DEFAULT_DELIVERY_ZONES,
  DELIVERY_FEE_CENTS,
  UNASSIGNED_ZONE_ID,
  normalizeDeliveryZones,
} from "@/lib/delivery-zone-config";
import { enabledCityNames } from "@/lib/zone-cities";

export {
  DEFAULT_DELIVERY_ZONES,
  DELIVERY_FEE_CENTS,
  UNASSIGNED_ZONE_ID,
  normalizeDeliveryZones,
  newRouteId,
  formatDeliveryFeeSummary,
  coordsForCityName,
  zoneColorForIndex,
  ZONE_COLOR_PALETTE,
  GTA_CITY_COORDS,
} from "@/lib/delivery-zone-config";

export function normalizeCityKey(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function resolveZoneForCity(
  city: string,
  zones: DeliveryZone[] = DEFAULT_DELIVERY_ZONES,
): DeliveryZone {
  const key = normalizeCityKey(city);
  if (!key) {
    return zones.find((z) => z.id === UNASSIGNED_ZONE_ID) ?? zones[0];
  }

  for (const zone of zones) {
    if (zone.id === UNASSIGNED_ZONE_ID) continue;
    if (zone.enabled === false) continue;
    for (const name of enabledCityNames(zone.cities ?? [])) {
      const cityKey = normalizeCityKey(name);
      if (key === cityKey || key.includes(cityKey) || cityKey.includes(key)) {
        return zone;
      }
    }
  }

  return (
    zones.find((z) => z.id === UNASSIGNED_ZONE_ID) ??
    zones[0] ??
    DEFAULT_DELIVERY_ZONES[0]
  );
}

export function resolveZoneForAddress(
  fields: Pick<DeliveryAddressFields, "city">,
  zones: DeliveryZone[] = DEFAULT_DELIVERY_ZONES,
): DeliveryZone {
  return resolveZoneForCity(fields.city, zones);
}

export function zoneLabelFor(
  zoneId: string,
  zones: DeliveryZone[] = DEFAULT_DELIVERY_ZONES,
): string {
  return zones.find((z) => z.id === zoneId)?.label ?? zoneId;
}
