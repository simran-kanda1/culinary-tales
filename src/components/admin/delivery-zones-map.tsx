"use client";

import { useEffect, useRef, useState } from "react";
import type { DeliveryZone } from "@/lib/types";
import {
  coordsForCityName,
  UNASSIGNED_ZONE_ID,
} from "@/lib/delivery-zones";
import {
  getGoogleMapsApiKey,
  loadGoogleMapsForZones,
} from "@/lib/google-maps-loader";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

type Props = {
  zones: DeliveryZone[];
  selectedId: string | null;
  onSelectZone: (id: string) => void;
};

const GTA_CENTER = { lat: 43.65, lng: -79.55 };

export function DeliveryZonesMap({ zones, selectedId, onSelectZone }: Props) {
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<google.maps.MVCObject[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const apiKey = getGoogleMapsApiKey();

  useEffect(() => {
    if (!apiKey || !mapHostRef.current) return;
    let cancelled = false;

    void (async () => {
      try {
        await loadGoogleMapsForZones();
        if (cancelled || !mapHostRef.current) return;
        const map = new google.maps.Map(mapHostRef.current, {
          center: GTA_CENTER,
          zoom: 9,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "simplified" }] },
          ],
        });
        mapRef.current = map;
        if (!cancelled) setReady(true);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load map.");
        }
      }
    })();

    return () => {
      cancelled = true;
      overlaysRef.current.forEach((o) => {
        if ("setMap" in o && typeof (o as google.maps.Circle).setMap === "function") {
          (o as google.maps.Circle).setMap(null);
        }
      });
      overlaysRef.current = [];
      mapRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    overlaysRef.current.forEach((o) => {
      if ("setMap" in o && typeof (o as google.maps.Circle).setMap === "function") {
        (o as google.maps.Circle).setMap(null);
      }
    });
    overlaysRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    let hasBounds = false;

    const drawable = zones.filter((z) => z.id !== UNASSIGNED_ZONE_ID && z.enabled !== false);

    for (const zone of drawable) {
      const color = zone.color || "#3B82F6";
      const selected = zone.id === selectedId;

      if (zone.coverageMode === "radius" && zone.center && zone.radiusKm) {
        const circle = new google.maps.Circle({
          map,
          center: zone.center,
          radius: zone.radiusKm * 1000,
          fillColor: color,
          fillOpacity: selected ? 0.35 : 0.2,
          strokeColor: color,
          strokeOpacity: selected ? 1 : 0.7,
          strokeWeight: selected ? 3 : 2,
          clickable: true,
        });
        circle.addListener("click", () => onSelectZone(zone.id));
        overlaysRef.current.push(circle);
        bounds.extend(zone.center);
        hasBounds = true;
        continue;
      }

      if (zone.coverageMode === "polygon" && zone.polygon && zone.polygon.length >= 3) {
        const poly = new google.maps.Polygon({
          map,
          paths: zone.polygon,
          fillColor: color,
          fillOpacity: selected ? 0.35 : 0.2,
          strokeColor: color,
          strokeOpacity: selected ? 1 : 0.75,
          strokeWeight: selected ? 3 : 2,
          clickable: true,
        });
        poly.addListener("click", () => onSelectZone(zone.id));
        overlaysRef.current.push(poly);
        zone.polygon.forEach((p) => {
          bounds.extend(p);
          hasBounds = true;
        });
        continue;
      }

      // cities mode — markers + soft circles per known city
      const cities = (zone.cities ?? []).filter((c) => c.enabled);
      for (const city of cities) {
        const coords = coordsForCityName(city.name);
        if (!coords) continue;
        const marker = new google.maps.Marker({
          map,
          position: coords,
          title: `${city.name} · ${zone.label}`,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: selected ? 9 : 7,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        marker.addListener("click", () => onSelectZone(zone.id));
        overlaysRef.current.push(marker);

        const halo = new google.maps.Circle({
          map,
          center: coords,
          radius: selected ? 6000 : 4500,
          fillColor: color,
          fillOpacity: selected ? 0.22 : 0.12,
          strokeColor: color,
          strokeOpacity: selected ? 0.8 : 0.45,
          strokeWeight: 1.5,
          clickable: true,
        });
        halo.addListener("click", () => onSelectZone(zone.id));
        overlaysRef.current.push(halo);
        bounds.extend(coords);
        hasBounds = true;
      }
    }

    if (hasBounds) {
      map.fitBounds(bounds, 48);
      const z = map.getZoom();
      if (z && z > 11) map.setZoom(11);
    }
  }, [zones, selectedId, ready, onSelectZone]);

  const searchMap = () => {
    const map = mapRef.current;
    const q = query.trim();
    if (!map || !q) return;
    const geocoder = new google.maps.Geocoder();
    void geocoder.geocode({ address: q, componentRestrictions: { country: "CA" } }, (results, status) => {
      if (status !== "OK" || !results?.[0]) return;
      const loc = results[0].geometry.location;
      map.panTo(loc);
      map.setZoom(11);
    });
  };

  if (!apiKey) {
    return (
      <div className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
        Add <code className="mx-1 rounded bg-muted px-1">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to
        show the delivery map.
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-border bg-white">
      <div className="absolute left-3 right-3 top-3 z-10 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                searchMap();
              }
            }}
            placeholder="Search a city, address or postal code…"
            className="h-10 rounded-xl border-border/80 bg-white/95 pl-9 shadow-sm"
          />
        </div>
      </div>

      {error ? (
        <div className="flex h-full items-center justify-center p-6 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <div ref={mapHostRef} className="h-full min-h-[280px] w-full" />
      )}

      <div className="absolute bottom-3 right-3 z-10 max-h-40 overflow-y-auto rounded-lg border border-border bg-white/95 p-2 shadow-sm">
        <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Delivery zones
        </p>
        <ul className="space-y-1">
          {zones
            .filter((z) => z.id !== UNASSIGNED_ZONE_ID)
            .map((z) => (
              <li key={z.id}>
                <button
                  type="button"
                  onClick={() => onSelectZone(z.id)}
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs hover:bg-muted"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: z.color || "#3B82F6" }}
                  />
                  <span className="truncate font-medium">{z.label}</span>
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}
