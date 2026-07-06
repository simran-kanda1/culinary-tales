"use client";

import { useEffect, useState } from "react";
import { mealComponentLabel } from "@/lib/meal-components";
import { MealComponentCheckboxes } from "@/components/meal-component-checkboxes";
import { Button } from "@/components/ui/button";

type Props = {
  label: string;
  hint?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  excludeIds?: string[];
  readOnly?: boolean;
};

function summarizeSelection(ids: string[]): string {
  if (!ids.length) return "None selected";
  return ids.map((id) => mealComponentLabel(id)).join(", ");
}

export function MealComponentPickerField({
  label,
  hint,
  selectedIds,
  onChange,
  excludeIds = [],
  readOnly = false,
}: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerIds, setPickerIds] = useState(selectedIds);

  useEffect(() => {
    if (pickerOpen) setPickerIds(selectedIds);
  }, [pickerOpen, selectedIds]);

  const openPicker = () => {
    if (readOnly) return;
    setPickerOpen(true);
  };

  const closePicker = () => setPickerOpen(false);

  const savePicker = () => {
    onChange(pickerIds);
    closePicker();
  };

  return (
    <>
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase text-muted-foreground">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        {readOnly ? (
          <div className="rounded-md border border-border bg-muted/20 px-3 py-2.5 text-sm text-foreground">
            {summarizeSelection(selectedIds)}
          </div>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="w-full rounded-md border border-input bg-white px-3 py-2.5 text-left text-sm transition hover:border-primary/50 hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <span className={selectedIds.length ? "text-foreground" : "text-muted-foreground"}>
              {summarizeSelection(selectedIds)}
            </span>
            <span className="mt-1 block text-[11px] text-primary">Click to edit selections</span>
          </button>
        )}
      </div>

      {pickerOpen ? (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/45 p-4 sm:items-center">
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl border border-border bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h4 className="text-base font-semibold text-foreground">{label}</h4>
              <Button type="button" variant="outline" size="sm" onClick={closePicker}>
                Close
              </Button>
            </div>
            <div className="space-y-4 px-5 py-5">
              <MealComponentCheckboxes
                title="Select options"
                hint="Tap to multi-select. Selected items are highlighted."
                selectedIds={pickerIds}
                excludeIds={excludeIds}
                onChange={setPickerIds}
              />
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={closePicker}>
                  Cancel
                </Button>
                <Button type="button" onClick={savePicker}>
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
