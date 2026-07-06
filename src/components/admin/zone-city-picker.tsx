"use client";

import { useEffect, useRef, useState } from "react";
import type { ZoneCity } from "@/lib/types";
import {
  cityNameFromPlacePrediction,
  findCityByName,
  cityEntry,
} from "@/lib/zone-cities";
import {
  createPlaceAutocompleteElement,
  getGoogleMapsApiKey,
  loadGoogleMapsPlaces,
} from "@/lib/google-maps-loader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

type Props = {
  cities: ZoneCity[];
  onChange: (cities: ZoneCity[]) => void;
};

export function ZoneCityPicker({ cities, onChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [manualCity, setManualCity] = useState("");
  const [pickError, setPickError] = useState<string | null>(null);
  const apiKey = getGoogleMapsApiKey();
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const citiesRef = useRef(cities);
  citiesRef.current = cities;

  const addCity = (name: string, placeId?: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (findCityByName(citiesRef.current, trimmed)) {
      setPickError(`“${trimmed}” is already on this route.`);
      return;
    }
    setPickError(null);
    onChangeRef.current([...citiesRef.current, cityEntry(trimmed, true, placeId)]);
    setManualCity("");
  };

  useEffect(() => {
    if (!apiKey) return;

    let cancelled = false;
    let widget: google.maps.places.PlaceAutocompleteElement | null = null;

    const onSelect = async (event: google.maps.places.PlacePredictionSelectEvent) => {
      try {
        const name = await cityNameFromPlacePrediction(event.placePrediction);
        if (!name) {
          setPickError("Could not read city name from that place.");
          return;
        }
        addCity(name);
        if (widget) widget.value = "";
      } catch {
        setPickError("Could not load place details.");
      }
    };

    void (async () => {
      try {
        await loadGoogleMapsPlaces();
        if (cancelled || !hostRef.current) return;

        widget = await createPlaceAutocompleteElement({
          includedPrimaryTypes: [
            "locality",
            "sublocality",
            "postal_town",
            "administrative_area_level_3",
          ],
          includedRegionCodes: ["ca"],
          placeholder: "Search city or area (Google Maps)…",
        });
        widget.className = "place-autocomplete-host";
        widget.addEventListener("gmp-select", onSelect as unknown as EventListener);
        hostRef.current.appendChild(widget as unknown as Node);
        if (!cancelled) setMapsReady(true);
      } catch (e) {
        if (!cancelled) {
          setMapsError(e instanceof Error ? e.message : "Maps unavailable");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (widget) {
        widget.removeEventListener("gmp-select", onSelect as unknown as EventListener);
        widget.remove();
      }
    };
  }, [apiKey]);

  const toggle = (id: string) => {
    onChange(
      cities.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    );
  };

  const remove = (id: string) => {
    onChange(cities.filter((c) => c.id !== id));
  };

  const enabledCount = cities.filter((c) => c.enabled).length;

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase text-muted-foreground">
          Add city from Google Maps
        </p>
        {apiKey ? (
          <>
            <div
              ref={hostRef}
              className={`place-autocomplete-wrapper mt-1.5 ${!mapsReady && !mapsError ? "opacity-60" : ""}`}
            />
            {mapsError ? (
              <p className="mt-1 text-xs text-destructive">{mapsError}</p>
            ) : null}
          </>
        ) : (
          <p className="mt-1 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
            Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to enable Google city search.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          value={manualCity}
          onChange={(e) => setManualCity(e.target.value)}
          placeholder="Or type a city name"
          className="min-w-[160px] flex-1 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCity(manualCity);
            }
          }}
        />
        <Button type="button" size="sm" variant="outline" onClick={() => addCity(manualCity)}>
          Add city
        </Button>
      </div>

      {pickError ? (
        <p className="text-xs text-destructive">{pickError}</p>
      ) : null}

      {cities.length === 0 ? (
        <p className="text-xs text-muted-foreground">No cities on this route yet.</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {enabledCount} of {cities.length} active for matching checkout addresses. Click a
            city to turn matching on or off.
          </p>
          <ul className="flex flex-wrap gap-2">
            {cities.map((city) => (
              <li
                key={city.id}
                className="inline-flex items-center gap-0.5 rounded-full border border-border bg-white pr-1"
              >
                <button
                  type="button"
                  onClick={() => toggle(city.id)}
                  className="rounded-full px-1 py-0.5"
                  title={
                    city.enabled
                      ? "Active — matches checkout. Click to pause."
                      : "Paused — won't match checkout. Click to enable."
                  }
                >
                  <Badge
                    variant="outline"
                    className={
                      city.enabled
                        ? "border-primary/40 bg-brand-blue-light text-primary"
                        : "border-border bg-muted text-muted-foreground line-through"
                    }
                  >
                    {city.name}
                  </Badge>
                </button>
                <button
                  type="button"
                  className="rounded-full p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => remove(city.id)}
                  aria-label={`Remove ${city.name}`}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
