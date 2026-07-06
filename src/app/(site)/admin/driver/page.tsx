"use client";

import { useMemo, useState } from "react";
import { Check, Copy, MapPin } from "lucide-react";
import { useAppState } from "@/context/app-state";
import {
  buildDeliveryStops,
  buildDriverRouteMessage,
  driverPlatformUrl,
  formatStopItems,
  isDeliveryDayToday,
  ordersForDriver,
} from "@/lib/driver-routes";
import { driverSlotLabel } from "@/lib/route-split";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function DriverRoutePage() {
  const { user, hydrated, orders, deliveryZones, confirmDelivery } = useAppState();
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const driverOrders = useMemo(() => {
    if (!user || user.role !== "driver") return [];
    return ordersForDriver(orders, deliveryZones, user);
  }, [orders, deliveryZones, user]);

  const stops = useMemo(() => buildDeliveryStops(driverOrders), [driverOrders]);

  const isToday = user?.assignedDeliveryDay
    ? isDeliveryDayToday(user.assignedDeliveryDay)
    : false;

  const routeMessage = useMemo(() => {
    if (!user || user.role !== "driver") return "";
    return buildDriverRouteMessage(user, stops, deliveryZones, driverPlatformUrl());
  }, [user, stops, deliveryZones]);

  if (!hydrated || !user || user.role !== "driver") return null;

  const completedCount = stops.filter((s) => s.completed).length;
  const zoneLabel = user.assignedZoneId
    ? zoneLabelFor(user.assignedZoneId, deliveryZones)
    : user.assignedDeliveryDay ?? "—";

  const handleConfirm = async (orderId: string) => {
    setBusyOrderId(orderId);
    setFlash(null);
    const res = await confirmDelivery(orderId);
    setBusyOrderId(null);
    setFlash(res.message ?? (res.ok ? "Delivery confirmed." : "Could not confirm."));
  };

  const copyRoute = async () => {
    try {
      await navigator.clipboard.writeText(routeMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFlash("Could not copy — select and copy the message below.");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-primary/30 bg-brand-blue-light/40 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Your route
        </p>
        <h2 className="mt-1 text-xl font-semibold text-foreground">
          {user.assignedDeliveryDay} · {driverSlotLabel(user.driverSlot ?? "A")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{zoneLabel}</p>
        <p className="mt-3 text-sm">
          <span className="font-semibold text-foreground">{completedCount}</span> of{" "}
          <span className="font-semibold text-foreground">{stops.length}</span> stops complete
        </p>
      </div>

      {isToday ? (
        <div className="rounded-xl border-2 border-primary bg-white p-5 shadow-sm">
          <p className="font-semibold text-foreground">Today is your delivery day</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Copy your route message to send via text, or share the link below with yourself.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={copyRoute}>
              {copied ? (
                <>
                  <Check className="mr-1.5 size-4" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 size-4" /> Copy route message
                </>
              )}
            </Button>
            <ButtonLink href={driverPlatformUrl()} variant="outline" size="sm" target="_blank">
              Open route link
            </ButtonLink>
          </div>
          <pre className="mt-4 max-h-48 overflow-auto rounded-lg border border-border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
            {routeMessage}
          </pre>
        </div>
      ) : (
        <p className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Your next delivery is on <strong className="text-foreground">{user.assignedDeliveryDay}</strong>.
          On delivery day you&apos;ll see your full route message here.
        </p>
      )}

      {flash ? (
        <p className="rounded-md border border-primary/30 bg-brand-blue-light/50 px-3 py-2 text-sm">
          {flash}
        </p>
      ) : null}

      {stops.length === 0 ? (
        <p className="text-muted-foreground">No deliveries assigned for this run yet.</p>
      ) : (
        <ol className="space-y-4">
          {stops.map((stop) => (
            <li
              key={stop.customerId}
              className={cn(
                "rounded-xl border bg-white p-5 shadow-sm",
                stop.completed ? "border-primary/40 bg-primary/5" : "border-border",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    stop.completed
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground",
                  )}
                >
                  {stop.completed ? <Check className="size-4" /> : stop.stopNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">
                    {stop.customerName}
                    {stop.seniorProgram ? (
                      <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                        Senior
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" />
                    {stop.address}
                  </p>
                  {stop.phone ? (
                    <p className="mt-1 text-xs text-muted-foreground">{stop.phone}</p>
                  ) : null}

                  <ul className="mt-4 space-y-3 border-t border-border pt-4">
                    {stop.orders.map((order) => {
                      const done = order.status === "delivered" && order.allItemsDroppedOff;
                      return (
                        <li key={order.id} className="space-y-2">
                          <p className="text-sm font-medium text-foreground">
                            {formatStopItems(order)}
                          </p>
                          {order.notes ? (
                            <p className="text-xs text-muted-foreground">Note: {order.notes}</p>
                          ) : null}
                          {done ? (
                            <p className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                              <Check className="size-3.5" /> All items dropped off
                            </p>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busyOrderId === order.id}
                              onClick={() => handleConfirm(order.id)}
                            >
                              {busyOrderId === order.id
                                ? "Saving…"
                                : "Confirm all items dropped off"}
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
