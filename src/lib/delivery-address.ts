import type { SavedDeliveryAddress } from "@/lib/types";

export type DeliveryAddressFields = {
  line1: string;
  line2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
};

export const emptyDeliveryAddress = (): DeliveryAddressFields => ({
  line1: "",
  line2: "",
  city: "",
  province: "",
  postalCode: "",
  country: "Canada",
});

export function formatDeliveryAddress(f: DeliveryAddressFields): string {
  const parts = [
    [f.line1, f.line2].filter(Boolean).join(", "),
    f.city,
    [f.province, f.postalCode].filter(Boolean).join(" ").trim(),
    f.country,
  ].filter((p) => p && p.length > 0);
  return parts.join(", ");
}

export function isDeliveryAddressComplete(f: DeliveryAddressFields): boolean {
  return (
    f.line1.trim().length >= 3 &&
    f.city.trim().length >= 2 &&
    f.province.trim().length >= 2 &&
    f.postalCode.trim().length >= 3
  );
}

function normalizeProvinceKey(province: string): string {
  return province
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ");
}

/** Service area — Ontario only for now (configurable later). */
export function isServiceableRegion(fields: Pick<DeliveryAddressFields, "province" | "country">): boolean {
  const country = fields.country.trim().toLowerCase();
  if (country && country !== "canada" && country !== "ca") return false;
  const key = normalizeProvinceKey(fields.province);
  return key === "on" || key === "ontario";
}

export function serviceAreaMessage(): string {
  return "We currently deliver within Ontario only. Please use an Ontario delivery address or contact us about catering outside the GTA.";
}

/** Parse address components from PlaceAutocompleteElement / Place.fetchFields */
export function fieldsFromAddressComponents(
  components: google.maps.places.AddressComponent[] | null | undefined,
): DeliveryAddressFields | null {
  if (!components?.length) return null;

  const get = (type: string, useShort = false) => {
    const hit = components.find((c) => c.types.includes(type));
    return useShort ? hit?.shortText ?? "" : hit?.longText ?? "";
  };

  let line1 = "";
  for (const component of components) {
    if (component.types.includes("street_number")) {
      line1 = `${component.longText ?? ""} ${line1}`.trim();
    }
    if (component.types.includes("route")) {
      line1 = `${line1}${component.shortText ?? component.longText ?? ""}`.trim();
    }
    if (component.types.includes("street_address") && !line1) {
      line1 = component.longText ?? "";
    }
  }

  const city =
    get("locality") ||
    get("postal_town") ||
    get("sublocality") ||
    get("administrative_area_level_3");

  let postalCode = "";
  for (const component of components) {
    if (component.types.includes("postal_code")) {
      postalCode = `${component.longText ?? ""}${postalCode}`;
    }
    if (component.types.includes("postal_code_suffix")) {
      postalCode = `${postalCode}-${component.longText ?? ""}`;
    }
  }

  return {
    line1,
    line2: "",
    city,
    province: get("administrative_area_level_1", true),
    postalCode: postalCode.toUpperCase(),
    country: get("country") || "Canada",
  };
}

export function deliveryFieldsFromSaved(saved: SavedDeliveryAddress): DeliveryAddressFields {
  return {
    line1: saved.line1,
    line2: saved.line2,
    city: saved.city,
    province: saved.province,
    postalCode: saved.postalCode,
    country: saved.country || "Canada",
  };
}

export function addressFingerprint(f: DeliveryAddressFields): string {
  return [
    f.line1,
    f.line2,
    f.city,
    f.province,
    f.postalCode,
    f.country,
  ]
    .map((s) => s.trim().toLowerCase())
    .join("|");
}

export function addressesMatch(a: DeliveryAddressFields, b: DeliveryAddressFields): boolean {
  return addressFingerprint(a) === addressFingerprint(b);
}

export function addressShortLabel(f: DeliveryAddressFields): string {
  const street = [f.line1, f.line2].filter(Boolean).join(", ");
  return [street, f.city, f.province].filter(Boolean).join(" · ");
}
