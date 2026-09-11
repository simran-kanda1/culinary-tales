"use client";

import { useEffect, useRef, useState } from "react";
import type { DeliveryStop } from "@/lib/driver-routes";
import {
  getGoogleMapsApiKey,
  loadGoogleMapsForRoutes,
} from "@/lib/google-maps-loader";
import { Button } from "@/components/ui/button";
import { LocateFixed, Wand2 } from "lucide-react";

type Props = {
  stops: DeliveryStop[];
  selectedStopNumber?: number | null;
  onSelectStop?: (stopNumber: number) => void;
  className?: string;
  showOptimizeHint?: boolean;
};

const GTA_CENTER = { lat: 43.7, lng: -79.6 };

type LocatedStop = {
  stopNumber: number;
  position: google.maps.LatLngLiteral;
  label: string;
  completed: boolean;
};

export function DeliveryRouteMap({
  stops,
  selectedStopNumber,
  onSelectStop,
  className,
  showOptimizeHint = true,
}: Props) {
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<Array<{ setMap: (map: google.maps.Map | null) => void }>>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [located, setLocated] = useState<LocatedStop[]>([]);
  const apiKey = getGoogleMapsApiKey();

  useEffect(() => {
    if (!apiKey || !mapHostRef.current) return;
    let cancelled = false;

    void (async () => {
      try {
        await loadGoogleMapsForRoutes();
        if (cancelled || !mapHostRef.current) return;
        const map = new google.maps.Map(mapHostRef.current, {
          center: GTA_CENTER,
          zoom: 10,
          mapTypeControl: true,
          mapTypeControlOptions: {
            style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
            position: google.maps.ControlPosition.TOP_LEFT,
          },
          streetViewControl: false,
          fullscreenControl: false,
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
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
      overlaysRef.current.forEach((o) => o.setMap(null));
      overlaysRef.current = [];
      mapRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!ready || !apiKey) return;
    let cancelled = false;

    void (async () => {
      const geocoder = new google.maps.Geocoder();
      const results: LocatedStop[] = [];

      for (const stop of stops) {
        if (!stop.address || stop.address === "—") continue;
        try {
          const res = await new Promise<google.maps.GeocoderResult[] | null>((resolve) => {
            geocoder.geocode(
              { address: stop.address, componentRestrictions: { country: "CA" } },
              (r, status) => {
                resolve(status === "OK" && r ? r : null);
              },
            );
          });
          const loc = res?.[0]?.geometry.location;
          if (!loc) continue;
          results.push({
            stopNumber: stop.stopNumber,
            position: { lat: loc.lat(), lng: loc.lng() },
            label: stop.customerName,
            completed: stop.completed,
          });
        } catch {
          // skip failed geocode
        }
      }

      if (!cancelled) setLocated(results);
    })();

    return () => {
      cancelled = true;
    };
  }, [stops, ready, apiKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    overlaysRef.current.forEach((o) => o.setMap(null));
    overlaysRef.current = [];

    if (located.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    const path: google.maps.LatLngLiteral[] = [];

    for (const point of located) {
      const selected = point.stopNumber === selectedStopNumber;
      const marker = new google.maps.Marker({
        map,
        position: point.position,
        title: `#${point.stopNumber} ${point.label}`,
        label: {
          text: String(point.stopNumber),
          color: "#ffffff",
          fontWeight: "700",
          fontSize: "11px",
        },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: selected ? 16 : 13,
          fillColor: point.completed ? "#22C55E" : selected ? "#002b5b" : "#3B82F6",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
        zIndex: selected ? 100 : point.stopNumber,
      });
      marker.addListener("click", () => onSelectStop?.(point.stopNumber));
      overlaysRef.current.push(marker);
      bounds.extend(point.position);
      path.push(point.position);
    }

    if (path.length >= 2) {
      const line = new google.maps.Polyline({
        map,
        path,
        strokeColor: "#002b5b",
        strokeOpacity: 0.55,
        strokeWeight: 3,
      });
      overlaysRef.current.push(line);
    }

    map.fitBounds(bounds, 56);
  }, [located, selectedStopNumber, ready, onSelectStop]);

  const recenter = () => {
    const map = mapRef.current;
    if (!map || located.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    located.forEach((p) => bounds.extend(p.position));
    map.fitBounds(bounds, 56);
  };

  if (!apiKey) {
    return (
      <div
        className={`flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground ${className ?? ""}`}
      >
        Add a Google Maps API key to show the live route map.
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-border bg-white ${className ?? ""}`}
    >
      {showOptimizeHint ? (
        <div className="absolute right-3 top-3 z-10">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="gap-1.5 rounded-full bg-white/95 shadow-sm"
            onClick={recenter}
          >
            <Wand2 className="size-3.5" />
            Optimize route
          </Button>
        </div>
      ) : null}

      <Button
        type="button"
        size="icon"
        variant="secondary"
        className="absolute bottom-3 right-3 z-10 size-9 rounded-full bg-white/95 shadow-sm"
        onClick={recenter}
        aria-label="Recenter map"
      >
        <LocateFixed className="size-4" />
      </Button>

      {error ? (
        <div className="flex min-h-[220px] items-center justify-center p-4 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <div ref={mapHostRef} className="h-full min-h-[220px] w-full" />
      )}
    </div>
  );
}
