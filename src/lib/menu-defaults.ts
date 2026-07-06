import type { MenuItem } from "./types";
import {
  formatIncludedLabels,
  normalizeComponentIds,
  normalizeSwapIds,
  parseIncludedSidesText,
  mealComponentLabel,
} from "./meal-components";

export const MENU_ITEM_DEFAULTS: Pick<
  MenuItem,
  "imagePrompt" | "includedSides" | "substituteHint"
> = {
  imagePrompt:
    "Indian homestyle curry on a ceramic plate, warm kitchen light, shallow depth of field, editorial food photo, no text",
  includedSides: "naan + rice",
  substituteHint: "Tap Substitute at checkout to pick from the kitchen customization list.",
};

export function enrichMenuItem(raw: MenuItem): MenuItem {
  const includedComponentIds = normalizeComponentIds(
    raw.includedComponentIds?.length
      ? raw.includedComponentIds
      : parseIncludedSidesText(raw.includedSides ?? ""),
  );
  const swapComponentIds = normalizeSwapIds(raw.swapComponentIds, includedComponentIds);
  const includedSides =
    raw.includedSides?.trim() && !raw.includedComponentIds?.length
      ? raw.includedSides.trim()
      : formatIncludedLabels(includedComponentIds);
  const substitutionOptions = swapComponentIds.map(mealComponentLabel);

  return {
    ...MENU_ITEM_DEFAULTS,
    ...raw,
    imagePrompt: raw.imagePrompt?.trim() || MENU_ITEM_DEFAULTS.imagePrompt,
    includedComponentIds,
    swapComponentIds,
    includedSides,
    substituteHint:
      raw.substituteHint?.trim() || MENU_ITEM_DEFAULTS.substituteHint,
    substitutionOptions,
  };
}

export function enrichMenuItems(items: MenuItem[]): MenuItem[] {
  return items.map(enrichMenuItem);
}
