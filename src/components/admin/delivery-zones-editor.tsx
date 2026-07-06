"use client";

import { useEffect, useMemo, useState } from "react";
import type { DeliveryZone } from "@/lib/types";
import {
  DEFAULT_DELIVERY_ZONES,
  newRouteId,
  UNASSIGNED_ZONE_ID,
} from "@/lib/delivery-zone-config";
import { ZoneCityPicker } from "@/components/admin/zone-city-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

const fieldClass =
  "mt-1.5 w-full rounded-md border border-input bg-white px-3 py-2 text-sm";

type Props = {
  deliveryZones: DeliveryZone[];
  onSave: (zones: DeliveryZone[]) => void;
};

export function DeliveryZonesEditor({ deliveryZones, onSave }: Props) {
  const [draft, setDraft] = useState<DeliveryZone[]>(deliveryZones);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(deliveryZones);
  }, [deliveryZones]);

  const editable = useMemo(
    () => draft.filter((z) => z.id !== UNASSIGNED_ZONE_ID),
    [draft],
  );

  const unassigned = useMemo(
    () =>
      draft.find((z) => z.id === UNASSIGNED_ZONE_ID) ??
      DEFAULT_DELIVERY_ZONES.find((z) => z.id === UNASSIGNED_ZONE_ID),
    [draft],
  );

  const patchZone = (id: string, patch: Partial<DeliveryZone>) => {
    setDraft((zones) => zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
    setSaved(false);
  };

  const addRoute = () => {
    const id = newRouteId();
    setDraft((zones) => [
      ...zones.filter((z) => z.id !== UNASSIGNED_ZONE_ID),
      {
        id,
        label: "New route",
        deliveryDay: "TBD",
        deliveryFeeCents: 0,
        cities: [],
      },
      ...(unassigned ? [unassigned] : []),
    ]);
    setSaved(false);
  };

  const removeRoute = (id: string) => {
    if (!window.confirm("Remove this route? Cities on it will be deleted.")) return;
    setDraft((zones) => zones.filter((z) => z.id !== id));
    setSaved(false);
  };

  const save = () => {
    const routes = draft.filter((z) => z.id !== UNASSIGNED_ZONE_ID);
    const withUnassigned = [
      ...routes,
      unassigned ?? {
        id: UNASSIGNED_ZONE_ID,
        label: "Needs zone review",
        deliveryDay: "TBD",
        deliveryFeeCents: 0,
        cities: [],
      },
    ];
    onSave(withUnassigned);
    setDraft(withUnassigned);
    setSaved(true);
  };

  const reset = () => {
    if (!window.confirm("Reset all routes and cities to defaults?")) return;
    setDraft(DEFAULT_DELIVERY_ZONES);
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Add delivery routes and assign cities from Google Maps. Only{" "}
        <span className="font-semibold text-primary">active</span> cities match checkout
        addresses. Customers never pick a zone — assignment is automatic.
      </p>

      <Button type="button" variant="outline" onClick={addRoute} className="gap-2">
        <Plus className="size-4" />
        Add route
      </Button>

      <div className="space-y-4">
        {editable.map((zone) => (
          <Card key={zone.id} className="border-border/80 shadow-sm">
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-lg">Route</CardTitle>
                <CardDescription>
                  Id: <span className="font-mono">{zone.id}</span>
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => removeRoute(zone.id)}
                aria-label="Remove route"
              >
                <Trash2 className="size-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Route title
                </label>
                <Input
                  value={zone.label}
                  onChange={(e) => patchZone(zone.id, { label: e.target.value })}
                  placeholder="e.g. Peel Region"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Delivery day
                </label>
                <Input
                  value={zone.deliveryDay}
                  onChange={(e) => patchZone(zone.id, { deliveryDay: e.target.value })}
                  placeholder="Sunday"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Cities on this route
                </label>
                <div className="mt-1.5 rounded-lg border border-border bg-muted/20 p-3">
                  <ZoneCityPicker
                    cities={zone.cities ?? []}
                    onChange={(cities) => patchZone(zone.id, { cities })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editable.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No routes yet — click <span className="font-semibold">Add route</span> to create one.
        </p>
      ) : null}

      {unassigned ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Checkout addresses that don&apos;t match an{" "}
          <span className="font-semibold">active</span> city go to{" "}
          <span className="font-semibold">{unassigned.label}</span>.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={save}>
          Save zones
        </Button>
        <Button type="button" variant="outline" onClick={reset}>
          Reset to defaults
        </Button>
        {saved ? (
          <span className="self-center text-sm text-primary">Saved.</span>
        ) : null}
      </div>
    </div>
  );
}
