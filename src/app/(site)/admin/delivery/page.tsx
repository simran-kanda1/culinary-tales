"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
import { buildDeliveryStops } from "@/lib/driver-routes";
import { CustomerAccountPanel } from "@/components/admin/customer-account-panel";
import { cn } from "@/lib/utils";

export default function AdminDeliveryPage() {
  const { user, hydrated, orders, customers, deliveryZones, recordDoorPayment } =
    useAppState();
  const routeZones = deliveryZones.filter((z) => z.id !== "unassigned");
  const [zoneId, setZoneId] = useState(routeZones[0]?.id ?? "peel");
  const [driverSlot, setDriverSlot] = useState<DriverSlot | "all">("all");
  const [payInputs, setPayInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const zoneOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.zoneId === zoneId && isOrderActiveForKitchen(o),
      ),
    [orders, zoneId],
  );

  const driverSplit = useMemo(() => splitOrdersForDrivers(zoneOrders), [zoneOrders]);

  const filteredOrders = useMemo(() => {
    if (driverSlot === "all") return zoneOrders;
    return driverSplit[driverSlot];
  }, [driverSlot, zoneOrders, driverSplit]);

  const routeStops = useMemo(() => buildDeliveryStops(filteredOrders), [filteredOrders]);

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
    <div className="mx-auto max-w-5xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Split each route between two drivers — stops are sorted by postal code for a simple
        north-to-south run. Same accounts as{" "}
        <Link href="/admin/accounts" className="font-semibold text-primary hover:underline">
          Accounts
        </Link>
        .
      </p>

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-white p-4">
        <div>
          <label
            htmlFor="delivery-zone"
            className="text-xs font-semibold uppercase text-muted-foreground"
          >
            Delivery route
          </label>
          <select
            id="delivery-zone"
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="mt-1 block min-w-[220px] rounded-md border border-input bg-white px-3 py-2 text-sm"
          >
            {routeZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label} — {z.deliveryDay}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Driver split</p>
          <div className="mt-1 flex gap-1">
            {(["all", "A", "B"] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setDriverSlot(slot)}
                className={cn(
                  "rounded-md border px-3 py-2 text-sm font-medium transition",
                  driverSlot === slot
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-white hover:bg-muted",
                )}
              >
                {slot === "all" ? "All stops" : driverSlotLabel(slot)}
                {slot !== "all" ? (
                  <span className="ml-1 text-xs opacity-80">
                    ({driverSplit[slot].length})
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
        <div className="text-sm">
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">{zone?.deliveryDay}</span> ·{" "}
            {routeStops.length} stop{routeStops.length === 1 ? "" : "s"}
          </p>
          <p className="mt-1 font-semibold text-amber-900">
            {formatMoney(zoneOwedTotal)} to collect on this run
          </p>
        </div>
      </div>

      {driverSlot !== "all" && routeStops.length > 0 ? (
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Optimized stop order — {driverSlotLabel(driverSlot)}
          </p>
          <ol className="mt-3 space-y-2">
            {routeStops.map((stop) => (
              <li
                key={stop.customerId}
                className="flex gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2 text-sm"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {stop.stopNumber}
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{stop.customerName}</p>
                  <p className="text-xs text-muted-foreground">{stop.address}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {flash ? (
        <p className="rounded-md border border-primary/30 bg-brand-blue-light/50 px-3 py-2 text-sm text-foreground">
          {flash}
        </p>
      ) : null}

      {zoneAccounts.length === 0 ? (
        <p className="text-muted-foreground">No active orders for this route yet.</p>
      ) : (
        <div className="space-y-4">
          {zoneAccounts.map((account) => (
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
          ))}
        </div>
      )}
    </div>
  );
}
