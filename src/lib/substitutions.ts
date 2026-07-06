import type { MenuItem } from "@/lib/types";
import { mealComponentLabel } from "@/lib/meal-components";

export function getSubstitutionOptions(item: MenuItem): string[] {
  if (item.substitutionOptions?.length) {
    return item.substitutionOptions;
  }
  if (item.swapComponentIds?.length) {
    return item.swapComponentIds.map(mealComponentLabel);
  }
  return [];
}
