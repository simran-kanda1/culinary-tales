import type { MenuItem, OrderLine, SideChoice } from "./types";
import { mealComponentLabel } from "./meal-components";

export const SIDE_CHOICE_OPTIONS: {
  value: SideChoice;
  label: string;
  description: string;
}[] = [
  {
    value: "naan_and_rice",
    label: "As listed",
    description: "Everything included with the meal.",
  },
  {
    value: "rice_only",
    label: "Rice only",
    description: "Skip bread; keep rice.",
  },
  {
    value: "naan_only",
    label: "Bread only",
    description: "Skip rice; keep naan/roti.",
  },
  {
    value: "substitute",
    label: "Substitute",
    description: "Swap an included item for another option.",
  },
];

function hasBread(ids: string[]): boolean {
  return ids.some((id) => ["naan", "rotla", "paratha", "bread"].includes(id));
}

function hasRice(ids: string[]): boolean {
  return ids.some((id) => id === "rice" || id === "brown_rice");
}

/** Side choices that make sense for this dish’s included components */
export function getSideChoiceOptionsForItem(item: MenuItem) {
  const included = item.includedComponentIds ?? [];
  const bread = hasBread(included);
  const rice = hasRice(included);

  return SIDE_CHOICE_OPTIONS.filter((opt) => {
    if (opt.value === "substitute") return true;
    if (opt.value === "naan_and_rice") return bread && rice;
    if (opt.value === "rice_only") return rice && bread;
    if (opt.value === "naan_only") return bread && rice;
    return true;
  });
}

export function describeSideLine(line: Pick<OrderLine, "sideChoice" | "substituteDetail">): string {
  const choice = line.sideChoice ?? "naan_and_rice";
  if (choice === "substitute") {
    const detail = line.substituteDetail?.trim();
    return detail ? `Substitute: ${detail}` : "Substitute (details pending)";
  }
  const found = SIDE_CHOICE_OPTIONS.find((o) => o.value === choice);
  return found?.label ?? "As listed";
}
