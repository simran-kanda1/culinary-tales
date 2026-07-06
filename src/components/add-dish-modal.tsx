"use client";

import type { MenuItem, SideChoice } from "@/lib/types";
import { getSideChoiceOptionsForItem } from "@/lib/sides";
import { SubstitutePicker } from "@/components/substitute-picker";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

type Props = {
  item: MenuItem;
  open: boolean;
  sideChoice: SideChoice;
  substituteDetail: string;
  quantity: number;
  onSideChoiceChange: (choice: SideChoice) => void;
  onSubstituteDetailChange: (detail: string) => void;
  onQuantityChange: (qty: number) => void;
  onConfirm: () => void;
  onClose: () => void;
};

export function AddDishModal({
  item,
  open,
  sideChoice,
  substituteDetail,
  quantity,
  onSideChoiceChange,
  onSubstituteDetailChange,
  onQuantityChange,
  onConfirm,
  onClose,
}: Props) {
  if (!open) return null;

  const canConfirm =
    sideChoice !== "substitute" ||
    (substituteDetail.trim().length >= 2 && substituteDetail !== "__other__");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-white shadow-xl">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-lg font-semibold text-foreground">Add to order</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.name} · {formatMoney(item.priceCents)}
          </p>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Meal preference
            </p>
            <div className="mt-2 space-y-2">
              {getSideChoiceOptionsForItem(item).map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                    sideChoice === opt.value
                      ? "border-primary bg-accent"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <input
                    type="radio"
                    className="mt-1 border-input text-primary focus:ring-primary/30"
                    checked={sideChoice === opt.value}
                    onChange={() => {
                      onSideChoiceChange(opt.value);
                      if (opt.value !== "substitute") onSubstituteDetailChange("");
                    }}
                  />
                  <span>
                    <span className="font-semibold text-foreground">{opt.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {opt.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {sideChoice === "substitute" ? (
            <SubstitutePicker
              item={item}
              value={substituteDetail}
              onChange={onSubstituteDetailChange}
            />
          ) : null}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Quantity
            </p>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-lg hover:bg-muted"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => onQuantityChange(quantity + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-lg text-primary-foreground hover:opacity-90"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={!canConfirm}>
            Add to order
          </Button>
        </div>
      </div>
    </div>
  );
}
