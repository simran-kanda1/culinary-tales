import type { DeliveryAddressFields } from "@/lib/delivery-address";
import {
  addressFingerprint,
  addressShortLabel,
  formatDeliveryAddress,
} from "@/lib/delivery-address";
import type { SavedDeliveryAddress, User } from "@/lib/types";

function newAddressId(): string {
  return `addr_${Math.random().toString(36).slice(2, 10)}`;
}

export function getSavedAddressesForUser(user: User | null): SavedDeliveryAddress[] {
  if (!user?.savedAddresses?.length) return [];
  return [...user.savedAddresses].sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return (a.label ?? a.line1).localeCompare(b.label ?? b.line1);
  });
}

export function savedToFields(saved: SavedDeliveryAddress): DeliveryAddressFields {
  return {
    line1: saved.line1,
    line2: saved.line2,
    city: saved.city,
    province: saved.province,
    postalCode: saved.postalCode,
    country: saved.country || "Canada",
  };
}

export function fieldsToSaved(
  fields: DeliveryAddressFields,
  existing?: SavedDeliveryAddress,
): SavedDeliveryAddress {
  return {
    id: existing?.id ?? newAddressId(),
    label: existing?.label ?? addressShortLabel(fields),
    line1: fields.line1.trim(),
    line2: fields.line2.trim(),
    city: fields.city.trim(),
    province: fields.province.trim(),
    postalCode: fields.postalCode.trim(),
    country: fields.country.trim() || "Canada",
    isDefault: existing?.isDefault ?? true,
  };
}

export function upsertSavedAddress(
  list: SavedDeliveryAddress[],
  fields: DeliveryAddressFields,
  options?: { setDefault?: boolean },
): SavedDeliveryAddress[] {
  const fp = addressFingerprint(fields);
  const hit = list.find((a) => addressFingerprint(savedToFields(a)) === fp);
  const makeDefault = options?.setDefault !== false;
  const entry = fieldsToSaved(fields, hit);
  entry.isDefault = makeDefault;

  let next = hit
    ? list.map((a) => (a.id === entry.id ? entry : a))
    : [...list, entry];

  if (makeDefault) {
    next = next.map((a) => ({ ...a, isDefault: a.id === entry.id }));
  } else if (!next.some((a) => a.isDefault)) {
    next = next.map((a, i) => ({ ...a, isDefault: i === 0 }));
  }

  return next;
}

export function removeSavedAddress(
  list: SavedDeliveryAddress[],
  addressId: string,
): SavedDeliveryAddress[] {
  const next = list.filter((a) => a.id !== addressId);
  if (next.length && !next.some((a) => a.isDefault)) {
    next[0] = { ...next[0], isDefault: true };
  }
  return next;
}

export function defaultFormattedAddress(user: User | null): string | undefined {
  const saved = getSavedAddressesForUser(user);
  const def = saved.find((a) => a.isDefault) ?? saved[0];
  if (def) return formatDeliveryAddress(savedToFields(def));
  return user?.deliveryAddress?.trim() || undefined;
}
