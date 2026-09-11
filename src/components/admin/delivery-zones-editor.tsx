"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DeliveryZone, ZoneCoverageMode } from "@/lib/types";
import {
  DEFAULT_DELIVERY_ZONES,
  DELIVERY_FEE_CENTS,
  formatDeliveryFeeSummary,
  newRouteId,
  UNASSIGNED_ZONE_ID,
  zoneColorForIndex,
  ZONE_COLOR_PALETTE,
} from "@/lib/delivery-zone-config";
import { DeliveryZonesMap } from "@/components/admin/delivery-zones-map";
import { ZoneCityPicker } from "@/components/admin/zone-city-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  ChevronRight,
  CircleDot,
  MapPinned,
  Plus,
  Trash2,
  Truck,
} from "lucide-react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type DetailTab = "coverage" | "delivery" | "schedule" | "advanced";

type Props = {
  deliveryZones: DeliveryZone[];
  onSave: (zones: DeliveryZone[]) => void;
};

function parseDays(deliveryDay: string): string[] {
  const raw = deliveryDay
    .split(/[,/|]+/)
    .map((d) => d.trim())
    .filter(Boolean);
  if (raw.length === 0) return [];
  return raw.map((d) => {
    const lower = d.toLowerCase();
    if (lower.startsWith("sun")) return "Sun";
    if (lower.startsWith("mon")) return "Mon";
    if (lower.startsWith("tue")) return "Tue";
    if (lower.startsWith("wed")) return "Wed";
    if (lower.startsWith("thu")) return "Thu";
    if (lower.startsWith("fri")) return "Fri";
    if (lower.startsWith("sat")) return "Sat";
    return d.slice(0, 3);
  });
}

function formatDays(days: string[]): string {
  if (days.length === 0) return "TBD";
  return days.join(", ");
}

function citySummary(zone: DeliveryZone): string {
  const names = (zone.cities ?? []).filter((c) => c.enabled).map((c) => c.name);
  if (names.length === 0) {
    if (zone.coverageMode === "radius") {
      return zone.radiusKm
        ? `~${zone.radiusKm} km radius`
        : "Radius coverage";
    }
    if (zone.coverageMode === "polygon") return "Custom boundary";
    return "No cities yet";
  }
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} +${names.length - 3}`;
}

function scopeSummary(zone: DeliveryZone): string {
  const cityCount = (zone.cities ?? []).filter((c) => c.enabled).length;
  if (zone.coverageMode === "radius" && zone.radiusKm) {
    return `~${zone.radiusKm} km radius`;
  }
  if (zone.coverageMode === "polygon" && zone.polygon?.length) {
    return `${zone.polygon.length} points`;
  }
  if (cityCount === 0) return "No coverage";
  return `${cityCount} ${cityCount === 1 ? "city" : "cities"}`;
}

export function DeliveryZonesEditor({ deliveryZones, onSave }: Props) {
  const [draft, setDraft] = useState<DeliveryZone[]>(deliveryZones);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>("coverage");
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(deliveryZones);
    setDirty(false);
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

  useEffect(() => {
    if (selectedId && editable.some((z) => z.id === selectedId)) return;
    setSelectedId(editable[0]?.id ?? null);
  }, [editable, selectedId]);

  const selected = editable.find((z) => z.id === selectedId) ?? null;

  const markDirty = () => {
    setDirty(true);
    setSaved(false);
  };

  const patchZone = useCallback((id: string, patch: Partial<DeliveryZone>) => {
    setDraft((zones) => zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
    setDirty(true);
    setSaved(false);
  }, []);

  const selectZone = useCallback((id: string) => {
    setSelectedId(id);
    setTab("coverage");
  }, []);

  const addZone = () => {
    const id = newRouteId();
    const color = zoneColorForIndex(editable.length);
    const next: DeliveryZone = {
      id,
      label: "New zone",
      deliveryDay: "Sun",
      deliveryFeeCents: DELIVERY_FEE_CENTS,
      freeDeliveryOverCents: 4000,
      cities: [],
      enabled: true,
      color,
      coverageMode: "cities",
    };
    setDraft((zones) => [
      ...zones.filter((z) => z.id !== UNASSIGNED_ZONE_ID),
      next,
      ...(unassigned ? [unassigned] : []),
    ]);
    setSelectedId(id);
    setTab("coverage");
    markDirty();
  };

  const removeZone = (id: string) => {
    if (!window.confirm("Delete this zone? Coverage cities will be removed.")) return;
    setDraft((zones) => zones.filter((z) => z.id !== id));
    if (selectedId === id) setSelectedId(null);
    markDirty();
  };

  const save = () => {
    const routes = draft.filter((z) => z.id !== UNASSIGNED_ZONE_ID);
    const withUnassigned = [
      ...routes,
      unassigned ?? {
        id: UNASSIGNED_ZONE_ID,
        label: "Needs zone review",
        deliveryDay: "TBD",
        deliveryFeeCents: DELIVERY_FEE_CENTS,
        cities: [],
        enabled: true,
        color: "#64748B",
        coverageMode: "cities" as const,
      },
    ];
    onSave(withUnassigned);
    setDraft(withUnassigned);
    setDirty(false);
    setSaved(true);
  };

  const reset = () => {
    if (!window.confirm("Reset all zones to defaults?")) return;
    setDraft(DEFAULT_DELIVERY_ZONES);
    setSelectedId(DEFAULT_DELIVERY_ZONES[0]?.id ?? null);
    markDirty();
  };

  const selectedDays = selected ? parseDays(selected.deliveryDay) : [];

  const setCoverageMode = (mode: ZoneCoverageMode) => {
    if (!selected) return;
    const patch: Partial<DeliveryZone> = { coverageMode: mode };
    if (mode === "radius" && !selected.center) {
      patch.center = { lat: 43.65, lng: -79.55 };
      patch.radiusKm = selected.radiusKm ?? 15;
    }
    patchZone(selected.id, patch);
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm text-muted-foreground">
            Manage your delivery areas, set boundaries, and customize delivery days, fees
            and minimum order amounts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Reset defaults
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={save}
            disabled={!dirty}
          >
            {saved && !dirty ? "Saved" : "Save changes"}
          </Button>
          <Button type="button" onClick={addZone} className="gap-2">
            <Plus className="size-4" />
            Add zone
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)] lg:items-start">
        {/* Zone list */}
        <aside className="flex max-h-[min(70vh,720px)] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="shrink-0 border-b border-border px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Zones ({editable.length})
            </p>
          </div>
          <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {editable.map((zone) => {
              const active = zone.id === selectedId;
              const isOn = zone.enabled !== false;
              return (
                <li key={zone.id}>
                  <button
                    type="button"
                    onClick={() => selectZone(zone.id)}
                    className={cn(
                      "w-full rounded-xl border px-3.5 py-3 text-left transition",
                      active
                        ? "border-primary/40 bg-brand-blue-light/60 shadow-sm"
                        : "border-border/80 bg-white hover:border-primary/25 hover:bg-muted/30",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: zone.color || "#3B82F6" }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-display text-base font-medium">
                            {zone.label || "Untitled"}
                          </p>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                              isOn
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {isOn ? "Active" : "Paused"}
                          </span>
                          <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {citySummary(zone)}
                        </p>
                        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                          <p className="flex items-center gap-1.5">
                            <Truck className="size-3 shrink-0" />
                            <span className="truncate">{formatDeliveryFeeSummary(zone)}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <CalendarDays className="size-3 shrink-0" />
                            <span className="truncate">{zone.deliveryDay || "TBD"}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPinned className="size-3 shrink-0" />
                            <span className="truncate">{scopeSummary(zone)}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
            {editable.length === 0 ? (
              <li className="px-2 py-8 text-center text-sm text-muted-foreground">
                No zones yet. Click Add zone to create one.
              </li>
            ) : null}
          </ul>
        </aside>

        {/* Map + detail */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="h-[min(42vh,380px)] min-h-[260px]">
            <DeliveryZonesMap
              zones={draft}
              selectedId={selectedId}
              onSelectZone={selectZone}
            />
          </div>

          {selected ? (
            <section className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: selected.color || "#3B82F6" }}
                  />
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-medium">
                      {selected.label || "Untitled zone"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Id: <span className="font-mono">{selected.id}</span>
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      selected.enabled !== false
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {selected.enabled !== false ? "Active" : "Paused"}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => removeZone(selected.id)}
                >
                  <Trash2 className="mr-1.5 size-4" />
                  Delete zone
                </Button>
              </div>

              <div className="flex gap-1 overflow-x-auto border-b border-border px-3">
                {(
                  [
                    ["coverage", "Coverage"],
                    ["delivery", "Delivery settings"],
                    ["schedule", "Schedule"],
                    ["advanced", "Advanced"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={cn(
                      "shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition",
                      tab === id
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_220px]">
                <div className="min-w-0 space-y-5">
                  {tab === "coverage" ? (
                    <>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Coverage type
                        </p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-3">
                          {(
                            [
                              {
                                mode: "cities" as const,
                                title: "Specific cities",
                                blurb: "Select individual cities or areas",
                                icon: MapPinned,
                              },
                              {
                                mode: "radius" as const,
                                title: "Radius from a point",
                                blurb: "Set a distance (km) from a location",
                                icon: CircleDot,
                              },
                              {
                                mode: "polygon" as const,
                                title: "Custom area",
                                blurb: "Draw a custom boundary on the map",
                                icon: MapPinned,
                              },
                            ] as const
                          ).map((opt) => {
                            const on = (selected.coverageMode ?? "cities") === opt.mode;
                            const Icon = opt.icon;
                            return (
                              <button
                                key={opt.mode}
                                type="button"
                                onClick={() => setCoverageMode(opt.mode)}
                                className={cn(
                                  "rounded-xl border p-3 text-left transition",
                                  on
                                    ? "border-primary bg-brand-blue-light/50 ring-1 ring-primary/30"
                                    : "border-border hover:border-primary/30",
                                )}
                              >
                                <Icon
                                  className={cn(
                                    "mb-2 size-4",
                                    on ? "text-primary" : "text-muted-foreground",
                                  )}
                                />
                                <p className="text-sm font-semibold">{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {opt.blurb}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {(selected.coverageMode ?? "cities") === "cities" ? (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Select cities
                          </p>
                          <div className="mt-2 rounded-xl border border-border bg-muted/20 p-3">
                            <ZoneCityPicker
                              cities={selected.cities ?? []}
                              onChange={(cities) => patchZone(selected.id, { cities })}
                            />
                          </div>
                        </div>
                      ) : null}

                      {selected.coverageMode === "radius" ? (
                        <div className="space-y-3">
                          <p className="text-xs text-muted-foreground">
                            Set a center point and radius. City matching still uses the
                            cities list below for checkout until address geocoding is
                            added.
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="text-xs font-semibold uppercase text-muted-foreground">
                                Center lat
                              </label>
                              <Input
                                type="number"
                                step="0.0001"
                                value={selected.center?.lat ?? ""}
                                onChange={(e) =>
                                  patchZone(selected.id, {
                                    center: {
                                      lat: Number(e.target.value) || 0,
                                      lng: selected.center?.lng ?? -79.55,
                                    },
                                  })
                                }
                                className="mt-1.5"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold uppercase text-muted-foreground">
                                Center lng
                              </label>
                              <Input
                                type="number"
                                step="0.0001"
                                value={selected.center?.lng ?? ""}
                                onChange={(e) =>
                                  patchZone(selected.id, {
                                    center: {
                                      lat: selected.center?.lat ?? 43.65,
                                      lng: Number(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="mt-1.5"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-semibold uppercase text-muted-foreground">
                              Radius (km): {selected.radiusKm ?? 15}
                            </label>
                            <input
                              type="range"
                              min={2}
                              max={60}
                              step={1}
                              value={selected.radiusKm ?? 15}
                              onChange={(e) =>
                                patchZone(selected.id, {
                                  radiusKm: Number(e.target.value),
                                })
                              }
                              className="mt-2 w-full accent-primary"
                            />
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted-foreground">
                              Cities (for checkout matching)
                            </p>
                            <div className="mt-2 rounded-xl border border-border bg-muted/20 p-3">
                              <ZoneCityPicker
                                cities={selected.cities ?? []}
                                onChange={(cities) => patchZone(selected.id, { cities })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {selected.coverageMode === "polygon" ? (
                        <div className="space-y-3">
                          <p className="text-sm text-muted-foreground">
                            Enter polygon points as{" "}
                            <code className="rounded bg-muted px-1 text-xs">
                              lat,lng
                            </code>{" "}
                            one per line (at least 3). They draw on the map above.
                          </p>
                          <textarea
                            className="min-h-[140px] w-full rounded-xl border border-input bg-white px-3 py-2 font-mono text-xs"
                            placeholder={"43.65,-79.55\n43.70,-79.40\n43.60,-79.40"}
                            value={(selected.polygon ?? [])
                              .map((p) => `${p.lat},${p.lng}`)
                              .join("\n")}
                            onChange={(e) => {
                              const polygon = e.target.value
                                .split("\n")
                                .map((line) => {
                                  const [a, b] = line.split(",").map((s) => s.trim());
                                  const lat = Number(a);
                                  const lng = Number(b);
                                  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
                                    return null;
                                  }
                                  return { lat, lng };
                                })
                                .filter(
                                  (p): p is { lat: number; lng: number } => p !== null,
                                );
                              patchZone(selected.id, {
                                polygon: polygon.length >= 3 ? polygon : polygon,
                              });
                            }}
                          />
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted-foreground">
                              Cities (for checkout matching)
                            </p>
                            <div className="mt-2 rounded-xl border border-border bg-muted/20 p-3">
                              <ZoneCityPicker
                                cities={selected.cities ?? []}
                                onChange={(cities) => patchZone(selected.id, { cities })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  {tab === "delivery" ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Delivery fee ($)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          step={0.01}
                          value={(selected.deliveryFeeCents / 100).toFixed(2)}
                          onChange={(e) =>
                            patchZone(selected.id, {
                              deliveryFeeCents: Math.max(
                                0,
                                Math.round(Number(e.target.value) * 100) || 0,
                              ),
                            })
                          }
                          className="mt-1.5 max-w-xs"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Free delivery over ($)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          step={1}
                          value={
                            selected.freeDeliveryOverCents
                              ? (selected.freeDeliveryOverCents / 100).toFixed(0)
                              : ""
                          }
                          placeholder="e.g. 40"
                          onChange={(e) => {
                            const v = e.target.value.trim();
                            patchZone(selected.id, {
                              freeDeliveryOverCents: v
                                ? Math.max(0, Math.round(Number(v) * 100) || 0)
                                : undefined,
                            });
                          }}
                          className="mt-1.5 max-w-xs"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Leave blank for no free-delivery threshold.
                        </p>
                      </div>
                      <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
                        Preview:{" "}
                        <span className="font-medium">
                          {formatDeliveryFeeSummary(selected)}
                        </span>
                      </p>
                    </div>
                  ) : null}

                  {tab === "schedule" ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground">
                          Delivery days
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {DAYS.map((day) => {
                            const on = selectedDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => {
                                  const next = on
                                    ? selectedDays.filter((d) => d !== day)
                                    : [...selectedDays, day];
                                  const ordered = DAYS.filter((d) => next.includes(d));
                                  patchZone(selected.id, {
                                    deliveryDay: formatDays([...ordered]),
                                  });
                                }}
                                className={cn(
                                  "rounded-full border px-3 py-1.5 text-sm font-medium transition",
                                  on
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-white text-muted-foreground hover:border-primary/40",
                                )}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Label (optional free text)
                        </label>
                        <Input
                          value={selected.deliveryDay}
                          onChange={(e) =>
                            patchZone(selected.id, { deliveryDay: e.target.value })
                          }
                          placeholder="Sun, Wed"
                          className="mt-1.5 max-w-md"
                        />
                      </div>
                    </div>
                  ) : null}

                  {tab === "advanced" ? (
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Zone name
                        </label>
                        <Input
                          value={selected.label}
                          onChange={(e) =>
                            patchZone(selected.id, { label: e.target.value })
                          }
                          className="mt-1.5 max-w-md"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground">
                          Color
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {ZONE_COLOR_PALETTE.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => patchZone(selected.id, { color: c })}
                              className={cn(
                                "h-8 w-8 rounded-full border-2 transition",
                                selected.color === c
                                  ? "border-foreground scale-110"
                                  : "border-transparent",
                              )}
                              style={{ background: c }}
                              aria-label={`Color ${c}`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                        <div>
                          <p className="text-sm font-medium">Zone status</p>
                          <p className="text-xs text-muted-foreground">
                            Paused zones won&apos;t match checkout addresses.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            patchZone(selected.id, {
                              enabled: selected.enabled === false,
                            })
                          }
                          className={cn(
                            "rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition",
                            selected.enabled !== false
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {selected.enabled !== false ? "Active" : "Paused"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>

                <aside className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      selected.enabled !== false
                        ? "text-emerald-700"
                        : "text-muted-foreground",
                    )}
                  >
                    {selected.enabled !== false
                      ? "This zone is active"
                      : "This zone is paused"}
                  </p>
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex gap-2">
                      <MapPinned className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block font-medium text-foreground">
                          {scopeSummary(selected)}
                        </span>
                        Coverage
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <Truck className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block font-medium text-foreground">
                          {formatDeliveryFeeSummary(selected)}
                        </span>
                        Fees
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block font-medium text-foreground">
                          {selected.deliveryDay || "TBD"}
                        </span>
                        Delivery days
                      </span>
                    </li>
                  </ul>
                </aside>
              </div>
            </section>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-white px-6 py-12 text-center text-sm text-muted-foreground">
              Select a zone from the list, or add a new one.
            </div>
          )}

          {unassigned ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              Addresses that don&apos;t match an active city go to{" "}
              <span className="font-semibold">{unassigned.label}</span>.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
