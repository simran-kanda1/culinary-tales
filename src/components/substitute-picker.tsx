"use client";

import type { MenuItem } from "@/lib/types";
import { getSubstitutionOptions } from "@/lib/substitutions";
import { mealComponentLabel } from "@/lib/meal-components";

export const SUBSTITUTE_OTHER = "__other__";

type SubstitutePickerProps = {
  item: MenuItem;
  value: string;
  onChange: (detail: string) => void;
};

export function SubstitutePicker({ item, value, onChange }: SubstitutePickerProps) {
  const options = getSubstitutionOptions(item);
  const isPreset = options.some((o) => o.toLowerCase() === value.toLowerCase());
  const isOther = value === SUBSTITUTE_OTHER || (value.length > 0 && !isPreset);

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-primary/30 bg-brand-blue-light/50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        Substitute sides for {item.name}
      </p>

      <div className="rounded-md border border-border bg-white px-3 py-2">
        <p className="text-xs font-semibold text-primary">Included with this meal</p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {(item.includedComponentIds ?? []).map((id) => (
            <li
              key={id}
              className="rounded border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium"
            >
              {mealComponentLabel(id)}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-foreground">Choose a swap:</p>
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(opt)}
                className={`rounded-md border px-3 py-1.5 text-left text-xs font-medium transition ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-white text-foreground hover:border-primary/50 hover:bg-accent"
                }`}
              >
                {opt}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onChange(SUBSTITUTE_OTHER)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
              value === SUBSTITUTE_OTHER || isOther
                ? "border-primary bg-accent text-primary"
                : "border-border bg-white text-foreground hover:border-primary/50"
            }`}
          >
            Other (describe)
          </button>
        </div>
      </div>

      {value === SUBSTITUTE_OTHER || isOther ? (
        <div>
          <label
            htmlFor={`sub-other-${item.id}`}
            className="text-xs font-semibold text-muted-foreground"
          >
            Describe your substitution
          </label>
          <textarea
            id={`sub-other-${item.id}`}
            value={value === SUBSTITUTE_OTHER ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            rows={2}
            placeholder="e.g. brown rice, paratha, 3pc mani…"
            className="mt-1.5 w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground outline-none ring-ring/50 focus:ring-2 focus:ring-primary/30"
          />
        </div>
      ) : null}

      {isPreset ? (
        <p className="text-xs font-medium text-primary">
          Selected: <span className="text-foreground">{value}</span>
        </p>
      ) : null}
    </div>
  );
}
