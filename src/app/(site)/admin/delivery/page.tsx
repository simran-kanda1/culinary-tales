"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, MapPin } from "lucide-react";
import { useAppState } from "@/context/app-state";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { formatMoney } from "@/lib/money";
import {
  buildCustomerAccountSummaries,
  groupOrdersByCustomer,
  orderBalanceDueCents,
} from "@/lib/order-payments";
import { isOrderActiveForKitchen } from "@/lib/order-approval";
import { splitOrdersForDrivers, driverSlotLabel, type DriverSlot } from "@/lib/route-split";
import {
  buildDeliveryStops,
  formatStopItems,
  stopBalanceDueCents,
} from "@/lib/driver-routes";
import { CustomerAccountPanel } from "@/components/admin/customer-account-panel";
import { DeliveryRouteMap } from "@/components/admin/delivery-route-map";
import { cn } from "@/lib/utils";

export default function AdminDeliveryPage() {
  const { user, hydrated, orders, customers, deliveryZones, recordDoorPayment } =
    useAppState();
  const routeZones = deliveryZones.filter((z) => z.id !== "unassigned");
  const [zoneId, setZoneId] = useState(routeZones[0]?.id ?? "peel");
  const [driverSlot, setDriverSlot] = useState<DriverSlot | "all">("A");
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [payInputs, setPayInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [showAccounts, setShowAccounts] = useState(false);

  const zoneOrders = useMemo(
    () => orders.filter((o) => o.zoneId === zoneId && isOrderActiveForKitchen(o)),
    [orders, zoneId],
  );

  const driverSplit = useMemo(() => splitOrdersForDrivers(zoneOrders), [zoneOrders]);

  const filteredOrders = useMemo(() => {
    if (driverSlot === "all") return zoneOrders;
    return driverSplit[driverSlot];
  }, [driverSlot, zoneOrders, driverSplit]);

  const routeStops = useMemo(() => buildDeliveryStops(filteredOrders), [filteredOrders]);
  const completedCount = routeStops.filter((s) => s.completed).length;
  const progressPct = routeStops.length
    ? Math.round((completedCount / routeStops.length) * 100)
    : 0;

  const customerMeta = useMemo(() => {
    const map = new Map<
      string,
      { name: string; phone?: string; seniorProgram?: boolean }
    >();
    for (const c of customers) {
      map.set(c.id, {
        name: c.name,
        phone: c.phone,
        seniorProgram: c.seniorProgram,
      });
    }
    return map;
  }, [customers]);

  const groups = useMemo(
    () => groupOrdersByCustomer(filteredOrders, customerMeta),
    [filteredOrders, customerMeta],
  );

  const zoneAccounts = useMemo(() => {
    const zoneCustomerIds = new Set(groups.map((g) => g.customerId));
    return buildCustomerAccountSummaries(customers, orders).filter((a) =>
      zoneCustomerIds.has(a.customerId),
    );
  }, [customers, orders, groups]);

  const zoneOwedTotal = useMemo(
    () => filteredOrders.reduce((s, o) => s + orderBalanceDueCents(o), 0),
    [filteredOrders],
  );

  if (!hydrated || !user || user.role !== "admin") return null;

  const zone = routeZones.find((z) => z.id === zoneId);
  const title = `${zone?.label ?? zoneLabelFor(zoneId, deliveryZones)} – ${zone?.deliveryDay ?? ""}`;

  const recordPayment = async (orderId: string, amountDollars?: number) => {
    const raw = amountDollars ?? Number.parseFloat(payInputs[orderId] ?? "0");
    if (!Number.isFinite(raw) || raw < 0) {
      setFlash("Enter a valid dollar amount.");
      return;
    }
    setBusyId(orderId);
    setFlash(null);
    const res = await recordDoorPayment(orderId, Math.round(raw * 100));
    setBusyId(null);
    setFlash(res.message ?? (res.ok ? "Saved." : "Failed."));
    if (res.ok) {
      setPayInputs((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Plan the day&apos;s run, split Driver A/B, and collect pay-at-door. Drivers use{" "}
            <Link href="/admin/driver" className="font-semibold text-primary hover:underline">
              My route
            </Link>{" "}
            on their phones.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="delivery-zone"
              className="text-xs font-semibold uppercase text-muted-foreground"
            >
              Route
            </label>
            <select
              id="delivery-zone"
              value={zoneId}
              onChange={(e) => {
                setZoneId(e.target.value);
                setSelectedStop(null);
              }}
              className="mt-1 block min-w-[200px] rounded-xl border border-input bg-white px-3 py-2 text-sm"
            >
              {routeZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label} — {z.deliveryDay}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Driver</p>
            <div className="mt-1 flex gap-1">
              {(["A", "B", "all"] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setDriverSlot(slot);
                    setSelectedStop(null);
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-sm font-medium transition",
                    driverSlot === slot
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-white hover:bg-muted",
                  )}
                >
                  {slot === "all" ? "All" : driverSlotLabel(slot)}
                  {slot !== "all" ? (
                    <span className="ml-1 text-xs opacity-80">({driverSplit[slot].length})</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {flash ? (
        <p className="rounded-xl border border-primary/30 bg-brand-blue-light/50 px-3 py-2 text-sm">
          {flash}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(280px,380px)_minmax(0,1fr)] lg:items-start">
        {/* Stop list */}
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div className="border-b border-border px-4 py-4 sm:px-5">
            <h2 className="font-display text-xl font-medium">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {routeStops.length} stops
              {zoneOwedTotal > 0 ? (
                <>
                  {" "}
                  · <span className="font-semibold text-amber-900">{formatMoney(zoneOwedTotal)} to collect</span>
                </>
              ) : null}
            </p>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>
                  {completedCount} of {routeStops.length} completed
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

          {routeStops.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No active orders for this route yet.
            </p>
          ) : (
            <ol className="max-h-[min(70vh,640px)] space-y-2 overflow-y-auto p-3">
              {routeStops.map((stop) => {
                const active = selectedStop === stop.stopNumber;
                const due = stopBalanceDueCents(stop);
                return (
                  <li key={stop.customerId}>
                    <button
                      type="button"
                      onClick={() => setSelectedStop(stop.stopNumber)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition",
                        active
                          ? "border-primary/40 bg-brand-blue-light/50"
                          : "border-border/80 bg-white hover:border-primary/25",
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
                        <p className="mt-0.5 flex items-start gap-1 text-xs text-muted-foreground">
                          <MapPin className="mt-0.5 size-3 shrink-0" />
                          <span className="line-clamp-2">{stop.address}</span>
                        </p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {stop.orders.map(formatStopItems).join(" · ")}
                        </p>
                        {due > 0 ? (
                          <p className="mt-1 text-xs font-semibold text-amber-800">
                            Collect {formatMoney(due)}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Map + notes + accounts */}
        <div className="space-y-4">
          <DeliveryRouteMap
            stops={routeStops}
            selectedStopNumber={selectedStop}
            onSelectStop={setSelectedStop}
            className="h-[min(42vh,380px)] min-h-[260px]"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <p className="font-semibold">Route summary</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                <li>{routeStops.length} stops</li>
                <li>
                  {driverSlot === "all"
                    ? "All drivers"
                    : `${driverSlotLabel(driverSlot)} · postal-sorted`}
                </li>
                <li>{formatMoney(zoneOwedTotal)} outstanding on this run</li>
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Optimized for a simple north-to-south postal run.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <p className="font-semibold">Notes for today</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">
                <li>Some orders are cash — collect before leaving.</li>
                <li>Leave at door if no answer (photo when possible).</li>
                <li>Contact dispatch for any issues.</li>
                <li>
                  Drivers confirm drop-offs in{" "}
                  <span className="font-medium text-foreground">My route</span>.
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setShowAccounts((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left sm:px-5"
            >
              <div>
                <p className="font-semibold">Pay-at-door collections</p>
                <p className="text-xs text-muted-foreground">
                  Record cash received for this route
                </p>
              </div>
              <ChevronRight
                className={cn(
                  "size-4 text-muted-foreground transition",
                  showAccounts && "rotate-90",
                )}
              />
            </button>
            {showAccounts ? (
              <div className="space-y-4 border-t border-border p-4 sm:p-5">
                {zoneAccounts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No accounts on this run.</p>
                ) : (
                  zoneAccounts.map((account) => (
                    <CustomerAccountPanel
                      key={account.customerId}
                      account={{
                        ...account,
                        orders: account.orders.filter((o) =>
                          filteredOrders.some((fo) => fo.id === o.id),
                        ),
                        totalOwedCents: account.orders
                          .filter((o) => filteredOrders.some((fo) => fo.id === o.id))
                          .reduce((s, o) => s + orderBalanceDueCents(o), 0),
                      }}
                      defaultOpen={account.orders.some(
                        (o) =>
                          filteredOrders.some((fo) => fo.id === o.id) &&
                          orderBalanceDueCents(o) > 0,
                      )}
                      payInputs={payInputs}
                      onPayInputChange={(orderId, value) =>
                        setPayInputs((prev) => ({ ...prev, [orderId]: value }))
                      }
                      busyOrderId={busyId}
                      onRecordPayment={recordPayment}
                      deliveryZones={deliveryZones}
                    />
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
