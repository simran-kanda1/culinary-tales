import type { ZoneCity } from "@/lib/types";

export function newZoneCityId(): string {
  return `city_${Math.random().toString(36).slice(2, 9)}`;
}

export function cityEntry(name: string, enabled = true, placeId?: string): ZoneCity {
  return {
    id: newZoneCityId(),
    name: name.trim(),
    enabled,
    ...(placeId ? { placeId } : {}),
  };
}

/** Migrate legacy string[] or partial objects from Firestore */
export function normalizeZoneCities(cities: unknown): ZoneCity[] {
  if (!Array.isArray(cities)) return [];

  return cities
    .map((c) => {
      if (typeof c === "string") {
        const name = c.trim();
        return name ? cityEntry(name, true) : null;
      }
      if (c && typeof c === "object" && "name" in c) {
        const row = c as Partial<ZoneCity>;
        const name = String(row.name ?? "").trim();
        if (!name) return null;
        return {
          id: String(row.id ?? newZoneCityId()),
          name,
          enabled: row.enabled !== false,
          ...(row.placeId ? { placeId: String(row.placeId) } : {}),
        };
      }
      return null;
    })
    .filter((c): c is ZoneCity => c !== null);
}

export function enabledCityNames(cities: ZoneCity[]): string[] {
  return cities.filter((c) => c.enabled).map((c) => c.name);
}

export function findCityByName(cities: ZoneCity[], name: string): ZoneCity | undefined {
  const key = name.trim().toLowerCase();
  return cities.find((c) => c.name.trim().toLowerCase() === key);
}

export function cityNameFromPlaceComponents(
  components: google.maps.places.AddressComponent[] | undefined,
): string | null {
  if (!components?.length) return null;

  const pick = (type: string) => {
    const hit = components.find((c) => c.types.includes(type));
    return hit?.longText?.trim() ?? null;
  };

  return (
    pick("locality") ||
    pick("postal_town") ||
    pick("sublocality") ||
    pick("administrative_area_level_3") ||
    pick("neighborhood")
  );
}

export async function cityNameFromPlacePrediction(
  placePrediction: google.maps.places.PlacePrediction,
): Promise<string | null> {
  const place = placePrediction.toPlace();
  await place.fetchFields({ fields: ["addressComponents", "displayName"] });
  const fromComponents = cityNameFromPlaceComponents(place.addressComponents);
  if (fromComponents) return fromComponents;
  const display = (place as { displayName?: string }).displayName;
  return display?.trim() ?? null;
}
