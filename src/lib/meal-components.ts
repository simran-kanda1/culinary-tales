/** Itemized sides & swaps — matches kitchen Excel customization list */

import { KITCHEN_CUSTOMIZATIONS } from "@/lib/kitchen-lookups";

export type MealComponent = {
  id: string;
  label: string;
  group: "rice" | "bread" | "mani" | "protein" | "other";
};

function customizationId(label: string): string {
  return label
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[()]/g, "")
    .replace(/_+/g, "_");
}

const GROUP_BY_LABEL: Record<string, MealComponent["group"]> = {
  rice: "rice",
  "brown rice": "rice",
  naan: "bread",
  rotla: "bread",
  paratha: "bread",
  bread: "bread",
  mani: "mani",
  "3pc mani": "mani",
  "15pc extra mani": "mani",
  "white meat": "protein",
  "dark (leg)": "protein",
  mild: "other",
};

export const MEAL_COMPONENTS: MealComponent[] = KITCHEN_CUSTOMIZATIONS.map((label) => ({
  id: customizationId(label),
  label,
  group: GROUP_BY_LABEL[label] ?? "other",
}));

const byId = new Map(MEAL_COMPONENTS.map((c) => [c.id, c]));

export function mealComponentLabel(id: string): string {
  return byId.get(id)?.label ?? id.replace(/_/g, " ");
}

export function formatIncludedLabels(ids: string[]): string {
  if (!ids.length) return "";
  return ids.map(mealComponentLabel).join(" + ");
}

/** Default included when admin has not picked any yet */
export const DEFAULT_INCLUDED_IDS = ["naan", "rice"] as const;

export function normalizeComponentIds(ids: string[] | undefined): string[] {
  if (!ids?.length) return [...DEFAULT_INCLUDED_IDS];
  const valid = ids.filter((id) => byId.has(id));
  return valid.length ? valid : [...DEFAULT_INCLUDED_IDS];
}

export function normalizeSwapIds(
  swapIds: string[] | undefined,
  includedIds: string[],
): string[] {
  if (swapIds?.length) {
    return swapIds.filter((id) => byId.has(id) && !includedIds.includes(id));
  }
  return MEAL_COMPONENTS.map((c) => c.id).filter((id) => !includedIds.includes(id));
}

/** Guess component ids from legacy free-text includedSides */
export function parseIncludedSidesText(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  if (/\bnaan\b/.test(lower)) found.push("naan");
  if (/\brice\b/.test(lower)) found.push("rice");
  if (/\bbrown\s*rice\b/.test(lower) && !found.includes("brown_rice")) {
    found.push(customizationId("brown rice"));
  }
  if (/\broti\b|\brotla\b/.test(lower)) found.push("rotla");
  if (/\bparatha\b/.test(lower)) found.push("paratha");
  return found.length ? found : [...DEFAULT_INCLUDED_IDS];
}
