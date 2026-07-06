"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fieldsFromAddressComponents,
  formatDeliveryAddress,
  isDeliveryAddressComplete,
  type DeliveryAddressFields,
} from "@/lib/delivery-address";
import {
  createPlaceAutocompleteElement,
  getGoogleMapsApiKey,
  loadGoogleMapsPlaces,
} from "@/lib/google-maps-loader";

type DeliveryAddressFormProps = {
  value: DeliveryAddressFields;
  onChange: (fields: DeliveryAddressFields, formatted: string) => void;
  idPrefix?: string;
};

const fieldClass =
  "mt-1.5 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30";

export function DeliveryAddressForm({
  value,
  onChange,
  idPrefix = "delivery",
}: DeliveryAddressFormProps) {
  const autocompleteHostRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<google.maps.places.PlaceAutocompleteElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const line2Ref = useRef(value.line2);
  line2Ref.current = value.line2;
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const apiKey = getGoogleMapsApiKey();

  useEffect(() => {
    if (!apiKey) return;

    let cancelled = false;
    let widget: google.maps.places.PlaceAutocompleteElement | null = null;

    const onSelect = async (event: google.maps.places.PlacePredictionSelectEvent) => {
      const place = event.placePrediction.toPlace();
      await place.fetchFields({ fields: ["addressComponents"] });
      const parsed = fieldsFromAddressComponents(place.addressComponents);
      if (!parsed || !widget) return;
      const next = { ...parsed, line2: line2Ref.current };
      widget.value = next.line1;
      onChangeRef.current(next, formatDeliveryAddress(next));
    };

    void (async () => {
      try {
        await loadGoogleMapsPlaces();
        if (cancelled || !autocompleteHostRef.current || widgetRef.current) return;

        widget = await createPlaceAutocompleteElement({
          includedPrimaryTypes: ["street_address"],
          includedRegionCodes: ["ca"],
          placeholder: "Start typing your street address…",
        });
        widget.className = "place-autocomplete-host";
        widget.addEventListener("gmp-select", onSelect as unknown as EventListener);
        autocompleteHostRef.current.appendChild(widget as unknown as Node);
        widgetRef.current = widget;
        if (!cancelled) setMapsReady(true);
      } catch (e) {
        if (!cancelled) {
          setMapsError(
            e instanceof Error ? e.message : "Could not load address search.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      if (widget) {
        widget.removeEventListener("gmp-select", onSelect as unknown as EventListener);
        widget.remove();
      }
      widgetRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    if (widgetRef.current && value.line1 !== widgetRef.current.value) {
      widgetRef.current.value = value.line1;
    }
  }, [value.line1]);

  const patch = (patch: Partial<DeliveryAddressFields>) => {
    const next = { ...value, ...patch };
    onChange(next, formatDeliveryAddress(next));
  };

  const complete = isDeliveryAddressComplete(value);

  return (
    <div className="space-y-3">
      {apiKey ? (
        <div>
          <Label
            htmlFor={`${idPrefix}-search`}
            className="text-[11px] font-semibold uppercase text-muted-foreground"
          >
            Find street address
          </Label>
          <div
            ref={autocompleteHostRef}
            id={`${idPrefix}-search`}
            className={`place-autocomplete-wrapper ${!mapsReady && !mapsError ? "opacity-60" : ""}`}
            aria-busy={!mapsReady && !mapsError}
          />
          {mapsError ? (
            <p className="mt-1 text-xs text-destructive">
              {mapsError} Fill in the fields below manually.
            </p>
          ) : mapsReady ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Google fills street, city, province, and postal code. Add your unit or buzzer below.
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">Loading address search…</p>
          )}
        </div>
      ) : (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Add <span className="font-mono text-foreground">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</span> to
          enable Google address autocomplete, or enter your address manually below.
        </p>
      )}

      <div>
        <Label htmlFor={`${idPrefix}-line1`} className="text-[11px] font-semibold uppercase text-muted-foreground">
          Street address
        </Label>
        <Input
          id={`${idPrefix}-line1`}
          value={value.line1}
          onChange={(e) => patch({ line1: e.target.value })}
          required
          placeholder="123 Main Street"
          className={fieldClass}
        />
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-line2`} className="text-[11px] font-semibold uppercase text-muted-foreground">
          Unit / buzzer (optional)
        </Label>
        <Input
          id={`${idPrefix}-line2`}
          value={value.line2}
          onChange={(e) => patch({ line2: e.target.value })}
          placeholder="Apt 4, side door, etc."
          className={fieldClass}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${idPrefix}-city`} className="text-[11px] font-semibold uppercase text-muted-foreground">
            City
          </Label>
          <Input
            id={`${idPrefix}-city`}
            value={value.city}
            onChange={(e) => patch({ city: e.target.value })}
            required
            placeholder="Mississauga"
            className={fieldClass}
          />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-province`} className="text-[11px] font-semibold uppercase text-muted-foreground">
            Province
          </Label>
          <Input
            id={`${idPrefix}-province`}
            value={value.province}
            onChange={(e) => patch({ province: e.target.value })}
            required
            placeholder="ON"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${idPrefix}-postal`} className="text-[11px] font-semibold uppercase text-muted-foreground">
            Postal code
          </Label>
          <Input
            id={`${idPrefix}-postal`}
            value={value.postalCode}
            onChange={(e) => patch({ postalCode: e.target.value.toUpperCase() })}
            required
            placeholder="L5B 1A1"
            className={fieldClass}
          />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-country`} className="text-[11px] font-semibold uppercase text-muted-foreground">
            Country
          </Label>
          <Input
            id={`${idPrefix}-country`}
            value={value.country}
            onChange={(e) => patch({ country: e.target.value })}
            required
            className={fieldClass}
          />
        </div>
      </div>

      {complete ? (
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Delivery to:</span>{" "}
          {formatDeliveryAddress(value)}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Complete all required fields for delivery.</p>
      )}
    </div>
  );
}
