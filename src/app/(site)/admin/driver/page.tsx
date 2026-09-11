"use client";

import { useMemo, useState } from "react";
import {
  Camera,
  Check,
  ChevronRight,
  Coins,
  Map as MapIcon,
  Navigation,
  Phone,
} from "lucide-react";
import { useAppState } from "@/context/app-state";
import {
  buildDeliveryStops,
  formatStopItems,
  isDeliveryDayToday,
  mapsNavigateUrl,
  nextIncompleteStop,
  ordersForDriver,
  stopBalanceDueCents,
  stopDeliveryNotes,
  stopHasCashAtDoor,
  type DeliveryStop,
} from "@/lib/driver-routes";
import { driverSlotLabel } from "@/lib/route-split";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { orderBalanceDueCents } from "@/lib/order-payments";
import { formatMoney } from "@/lib/money";
import { DeliveryRouteMap } from "@/components/admin/delivery-route-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function DriverRoutePage() {
  const {
    user,
    hydrated,
    orders,
    deliveryZones,
    confirmDelivery,
    recordDoorPayment,
  } = useAppState();
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showAllStops, setShowAllStops] = useState(false);
  const [selectedStopNumber, setSelectedStopNumber] = useState<number | null>(null);

  const driverOrders = useMemo(() => {
    if (!user || user.role !== "driver") return [];
    return ordersForDriver(orders, deliveryZones, user);
  }, [orders, deliveryZones, user]);

  const stops = useMemo(() => buildDeliveryStops(driverOrders), [driverOrders]);
  const nextStop = useMemo(() => nextIncompleteStop(stops), [stops]);
  const activeStop =
    stops.find((s) => s.stopNumber === selectedStopNumber) ?? nextStop ?? stops[0] ?? null;

  const isToday = user?.assignedDeliveryDay
    ? isDeliveryDayToday(user.assignedDeliveryDay)
    : false;

  if (!hydrated || !user || user.role !== "driver") return null;

  const completedCount = stops.filter((s) => s.completed).length;
  const progressPct = stops.length ? Math.round((completedCount / stops.length) * 100) : 0;
  const zoneLabel = user.assignedZoneId
    ? zoneLabelFor(user.assignedZoneId, deliveryZones)
    : user.assignedDeliveryDay ?? "—";
  const routeTitle = `${zoneLabel} – ${user.assignedDeliveryDay ?? "Route"}`;

  const confirmStopDelivered = async (stop: DeliveryStop, alsoPaid: boolean) => {
    setBusy(true);
    setFlash(null);
    try {
      for (const order of stop.orders) {
        if (alsoPaid && order.paymentMethod === "door") {
          const due = orderBalanceDueCents(order);
          if (due > 0) {
            const pay = await recordDoorPayment(order.id, due);
            if (!pay.ok) {
              setFlash(pay.message ?? "Could not record payment.");
              return;
            }
            continue;
          }
        }
        if (!(order.status === "delivered" && order.allItemsDroppedOff)) {
          const res = await confirmDelivery(order.id);
          if (!res.ok) {
            setFlash(res.message ?? "Could not confirm delivery.");
            return;
          }
        }
      }
      setFlash(
        alsoPaid
          ? "Marked paid & delivered."
          : "Marked as delivered.",
      );
      setNote("");
      setSelectedStopNumber(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-4 md:pb-0">
      {/* Progress */}
      <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Today&apos;s route
            </p>
            <h2 className="mt-0.5 font-display text-xl font-medium sm:text-2xl">
              {routeTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Driver {user.driverSlot ?? "A"} · {driverSlotLabel(user.driverSlot ?? "A")}
            </p>
          </div>
          {!isToday ? (
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
              Next run: {user.assignedDeliveryDay}
            </span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Delivery day
            </span>
          )}
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
            <span>
              {completedCount} of {stops.length} completed
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {flash ? (
        <p className="rounded-xl border border-primary/25 bg-brand-blue-light/50 px-3 py-2 text-sm">
          {flash}
        </p>
      ) : null}

      {stops.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-white px-4 py-10 text-center text-sm text-muted-foreground">
          No deliveries assigned for this run yet.
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,380px)]">
          <div className="space-y-4">
            {activeStop ? (
              <ActiveStopCard
                stop={activeStop}
                totalStops={stops.length}
                note={note}
                onNoteChange={setNote}
                busy={busy}
                onNavigate={() => {
                  window.open(mapsNavigateUrl(activeStop.address), "_blank", "noopener");
                }}
                onDelivered={() => void confirmStopDelivered(activeStop, false)}
                onPaidAndDelivered={() => void confirmStopDelivered(activeStop, true)}
              />
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-8 text-center">
                <Check className="mx-auto size-8 text-emerald-600" />
                <p className="mt-3 font-display text-xl font-medium text-emerald-900">
                  All stops complete
                </p>
                <p className="mt-1 text-sm text-emerald-800/80">
                  Great work — route finished for today.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowAllStops((v) => !v)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-sm font-medium text-primary shadow-sm lg:hidden"
            >
              <MapIcon className="size-4" />
              {showAllStops ? "Hide full route" : "View full route"}
            </button>

            <div className={cn("space-y-2", !showAllStops && "hidden lg:block")}>
              <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Full route · {stops.length} stops
              </p>
              <ol className="space-y-2">
                {stops.map((stop) => {
                  const active = activeStop?.stopNumber === stop.stopNumber;
                  return (
                    <li key={stop.customerId}>
                      <button
                        type="button"
                        onClick={() => setSelectedStopNumber(stop.stopNumber)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition",
                          active
                            ? "border-primary/40 bg-brand-blue-light/50 shadow-sm"
                            : stop.completed
                              ? "border-border/60 bg-muted/30 opacity-70"
                              : "border-border bg-white hover:border-primary/30",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                            stop.completed
                              ? "bg-emerald-500 text-white"
                              : "bg-primary text-primary-foreground",
                          )}
                        >
                          {stop.completed ? <Check className="size-3.5" /> : stop.stopNumber}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium">{stop.customerName}</p>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                                stop.completed
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {stop.completed ? "Done" : "Pending"}
                            </span>
                            <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {stop.address}
                          </p>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {stop.orders.map(formatStopItems).join(" · ")}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <aside className="hidden space-y-4 lg:block">
            <DeliveryRouteMap
              stops={stops}
              selectedStopNumber={activeStop?.stopNumber ?? null}
              onSelectStop={setSelectedStopNumber}
              className="h-[360px]"
            />
            <div className="rounded-xl border border-border bg-white p-4 text-sm shadow-sm">
              <p className="font-semibold">Route summary</p>
              <p className="mt-1 text-muted-foreground">
                {stops.length} stops · sorted for a simple postal run ·{" "}
                {completedCount} done
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                <li>Some orders are cash at door — collect before leaving.</li>
                <li>Leave at door if no answer (take a photo when you can).</li>
                <li>Contact dispatch for any issues.</li>
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ActiveStopCard({
  stop,
  totalStops,
  note,
  onNoteChange,
  busy,
  onNavigate,
  onDelivered,
  onPaidAndDelivered,
}: {
  stop: DeliveryStop;
  totalStops: number;
  note: string;
  onNoteChange: (v: string) => void;
  busy: boolean;
  onNavigate: () => void;
  onDelivered: () => void;
  onPaidAndDelivered: () => void;
}) {
  const due = stopBalanceDueCents(stop);
  const cash = stopHasCashAtDoor(stop);
  const instructions = stopDeliveryNotes(stop);
  const done = stop.completed;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          {done
            ? `Stop ${stop.stopNumber} of ${totalStops}`
            : `Next stop (${stop.stopNumber} of ${totalStops})`}
        </span>
        <Button
          type="button"
          size="sm"
          onClick={onNavigate}
          className="gap-1.5 rounded-full"
        >
          <Navigation className="size-3.5" />
          Navigate
        </Button>
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <div>
          <h3 className="font-display text-2xl font-medium leading-tight">
            {stop.customerName}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{stop.address}</p>
          {stop.phone ? (
            <a
              href={`tel:${stop.phone}`}
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary"
            >
              <Phone className="size-3.5" />
              {stop.phone}
            </a>
          ) : null}
        </div>

        {instructions ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-950">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              Special instructions
            </p>
            <p className="mt-1">{instructions}</p>
          </div>
        ) : null}

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Order
          </p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {stop.orders.map((order) => (
              <li key={order.id} className="text-foreground">
                {formatStopItems(order)}
              </li>
            ))}
          </ul>
        </div>

        {cash && due > 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Coins className="size-4 text-amber-700" />
              <span className="font-medium text-amber-950">Payment: Cash at door</span>
            </div>
            <p className="text-base font-bold text-amber-950">Collect {formatMoney(due)}</p>
          </div>
        ) : due === 0 ? (
          <p className="text-sm font-medium text-emerald-700">Payment settled</p>
        ) : null}

        {!done ? (
          <div className="space-y-2.5 pt-1">
            <Button
              type="button"
              className="h-12 w-full rounded-xl text-base"
              disabled={busy}
              onClick={onDelivered}
            >
              {busy ? "Saving…" : "Mark as delivered"}
            </Button>
            {cash && due > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full rounded-xl border-primary text-base text-primary"
                disabled={busy}
                onClick={onPaidAndDelivered}
              >
                Mark as paid &amp; delivered
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <Check className="size-4" /> Delivered
          </p>
        )}

        <div className="space-y-2 border-t border-border pt-4">
          <Input
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Add a note (optional)"
            className="h-11 rounded-xl"
          />
          <button
            type="button"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
            disabled
            title="Coming soon"
          >
            <Camera className="size-4" />
            Add photo
          </button>
        </div>
      </div>
    </section>
  );
}
