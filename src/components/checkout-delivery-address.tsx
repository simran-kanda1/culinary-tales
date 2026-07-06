"use client";

import { useEffect, useMemo, useState } from "react";
import type { User } from "@/lib/types";
import {
  emptyDeliveryAddress,
  formatDeliveryAddress,
  isDeliveryAddressComplete,
  type DeliveryAddressFields,
} from "@/lib/delivery-address";
import { getSavedAddressesForUser, savedToFields } from "@/lib/saved-delivery-addresses";
import { DeliveryAddressForm } from "@/components/delivery-address-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  user: User | null;
  value: DeliveryAddressFields;
  onChange: (fields: DeliveryAddressFields, formatted: string) => void;
  saveForNextTime: boolean;
  onSaveForNextTimeChange: (checked: boolean) => void;
  onSaveAddress?: (fields: DeliveryAddressFields) => Promise<{ ok: boolean; message?: string }>;
  onRemoveAddress?: (addressId: string) => Promise<{ ok: boolean; message?: string }>;
};

export function CheckoutDeliveryAddress({
  user,
  value,
  onChange,
  saveForNextTime,
  onSaveForNextTimeChange,
  onSaveAddress,
  onRemoveAddress,
}: Props) {
  const saved = useMemo(() => getSavedAddressesForUser(user), [user]);
  const [selection, setSelection] = useState<string>("new");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setSelection("new");
      return;
    }
    if (saved.length === 0) {
      setSelection("new");
      return;
    }
    const def = saved.find((a) => a.isDefault) ?? saved[0];
    setSelection(def.id);
    const fields = savedToFields(def);
    onChange(fields, formatDeliveryAddress(fields));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init default when account loads
  }, [user?.id, saved.length]);

  const selectSaved = (id: string) => {
    setSelection(id);
    setSaveNote(null);
    if (id === "new") {
      const empty = emptyDeliveryAddress();
      onChange(empty, "");
      onSaveForNextTimeChange(true);
      return;
    }
    const hit = saved.find((a) => a.id === id);
    if (!hit) return;
    const fields = savedToFields(hit);
    onChange(fields, formatDeliveryAddress(fields));
    onSaveForNextTimeChange(false);
  };

  const handleSaveNow = async () => {
    if (!onSaveAddress || !isDeliveryAddressComplete(value)) {
      setSaveNote("Complete the street address, city, province, and postal code first.");
      return;
    }
    setSaveBusy(true);
    setSaveNote(null);
    const res = await onSaveAddress(value);
    setSaveBusy(false);
    setSaveNote(res.message ?? (res.ok ? "Address saved to your account." : "Could not save."));
    if (res.ok) {
      onSaveForNextTimeChange(false);
    }
  };

  const handleRemove = async (id: string) => {
    if (!onRemoveAddress) return;
    const res = await onRemoveAddress(id);
    setSaveNote(res.message ?? (res.ok ? "Address removed." : "Could not remove."));
    if (res.ok) {
      if (saved.length <= 1) selectSaved("new");
    }
  };

  if (!user || user.role !== "customer") {
    return (
      <DeliveryAddressForm
        value={value}
        onChange={onChange}
        idPrefix="checkout"
      />
    );
  }

  return (
    <div className="space-y-4">
      {saved.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-[11px] font-semibold uppercase text-muted-foreground">
            Your saved addresses
          </legend>
          <div className="space-y-2">
            {saved.map((addr) => {
              const fields = savedToFields(addr);
              const label =
                addr.label ??
                [addr.line1, addr.line2].filter(Boolean).join(", ");
              return (
                <div
                  key={addr.id}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                    selection === addr.id
                      ? "border-primary bg-brand-blue-light/40"
                      : "border-border bg-white hover:bg-muted/30"
                  }`}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer gap-2">
                    <input
                      type="radio"
                      name="saved-address"
                      className="mt-1"
                      checked={selection === addr.id}
                      onChange={() => selectSaved(addr.id)}
                    />
                    <span className="text-sm">
                      <span className="font-semibold text-foreground">{label}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {fields.city}, {fields.province} {fields.postalCode}
                        {addr.isDefault ? " · Default" : ""}
                      </span>
                    </span>
                  </label>
                  {onRemoveAddress && saved.length > 1 ? (
                    <button
                      type="button"
                      className="shrink-0 text-xs font-medium text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemove(addr.id)}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              );
            })}
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 ${
                selection === "new"
                  ? "border-primary bg-brand-blue-light/40"
                  : "border-border bg-white hover:bg-muted/30"
              }`}
            >
              <input
                type="radio"
                name="saved-address"
                checked={selection === "new"}
                onChange={() => selectSaved("new")}
              />
              <span className="text-sm font-semibold text-foreground">
                Add new delivery address
              </span>
            </label>
          </div>
        </fieldset>
      ) : null}

      {selection === "new" || saved.length === 0 ? (
        <>
          <DeliveryAddressForm
            value={value}
            onChange={onChange}
            idPrefix="checkout"
          />
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={saveForNextTime}
              onChange={(e) => onSaveForNextTimeChange(e.target.checked)}
            />
            <span className="text-foreground">
              Save this address to my account for next time
            </span>
          </label>
          {onSaveAddress ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saveBusy || !isDeliveryAddressComplete(value)}
                onClick={handleSaveNow}
              >
                {saveBusy ? "Saving…" : "Save address now"}
              </Button>
              {saveNote ? (
                <p className="text-xs text-muted-foreground">{saveNote}</p>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <div className="space-y-3 rounded-lg border border-border bg-muted/20 px-3 py-3 text-sm">
          <div>
            <p className="font-semibold text-foreground">Delivering to</p>
            <p className="mt-1 text-muted-foreground">
              {value.line1}, {value.city}, {value.province} {value.postalCode}
            </p>
          </div>
          <div>
            <Label
              htmlFor="checkout-unit-override"
              className="text-[11px] font-semibold uppercase text-muted-foreground"
            >
              Unit / buzzer (optional)
            </Label>
            <Input
              id="checkout-unit-override"
              value={value.line2}
              onChange={(e) => {
                const next = { ...value, line2: e.target.value };
                onChange(next, formatDeliveryAddress(next));
              }}
              placeholder="Apt 4, side door, buzzer 123…"
              className="mt-1.5"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Full delivery: {formatDeliveryAddress(value)}
            </p>
          </div>
          <button
            type="button"
            className="text-xs font-semibold text-primary hover:underline"
            onClick={() => selectSaved("new")}
          >
            Use a different address
          </button>
        </div>
      )}
    </div>
  );
}
