"use client";

import {
  MEAL_COMPONENTS,
  type MealComponent,
} from "@/lib/meal-components";

type Props = {
  title: string;
  hint?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  /** Hide options already in the other list */
  excludeIds?: string[];
};

function groupComponents(list: MealComponent[]) {
  const groups: Record<string, MealComponent[]> = {};
  for (const c of list) {
    (groups[c.group] ??= []).push(c);
  }
  return groups;
}

export function MealComponentCheckboxes({
  title,
  hint,
  selectedIds,
  onChange,
  excludeIds = [],
}: Props) {
  const available = MEAL_COMPONENTS.filter((c) => !excludeIds.includes(c.id));
  const grouped = groupComponents(available);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const groupLabel: Record<string, string> = {
    bread: "Bread",
    rice: "Rice",
    mani: "Mani",
    protein: "Protein",
    other: "Other",
  };

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase text-muted-foreground">{title}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
        {Object.entries(grouped).map(([group, items]) => (
          <div key={group}>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">
              {groupLabel[group] ?? group}
            </p>
            <div className="flex flex-wrap gap-2">
              {items.map((c) => {
                const on = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(c.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-white text-foreground hover:border-primary/50"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
