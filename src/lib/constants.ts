import type { DeliveryZone } from "./types";
import { DEFAULT_DELIVERY_ZONES } from "./delivery-zone-config";

/** Default weekly dish price — admin can still price flash items differently */
export const DISH_PRICE_WEEKLY_CENTS = 1300;

/** Marketing copy for weekly dishes */
export const DISH_PRICE_LABEL = "Starting from $13";

/** Typical weekly menu size (kitchen often runs 7) */
export const WEEKLY_MENU_ITEM_COUNT = 7;
export const WEEKLY_MENU_MIN_ITEMS = 1;
export const WEEKLY_MENU_MAX_ITEMS = 14;
export const FLASH_MENU_MIN_ITEMS = 1;
export const FLASH_MENU_MAX_ITEMS = 8;

export const MIN_MEALS_PER_ORDER = 3;

/** Cutoff copy for marketing / admin reference */
export const SCHEDULE_COPY = {
  weeklyMenuSent: "Wednesday",
  weeklyOrderDue: "Thursday end of day",
  weeklyPrep: "Friday",
  flashMenuSent: "Friday",
  flashOrderDue: "Saturday end of day",
} as const;

/** @deprecated Prefer deliveryZones from app state — defaults for marketing pages */
export const DELIVERY_ZONES: DeliveryZone[] = DEFAULT_DELIVERY_ZONES.filter(
  (z) => z.id !== "unassigned",
);
