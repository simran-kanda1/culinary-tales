"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAppState } from "@/context/app-state";
import { ADMIN_NAV } from "@/lib/admin-nav";
import { SCHEDULE_COPY } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { computeProfitLoss } from "@/lib/order-analytics";
import { mealComponentLabel } from "@/lib/meal-components";
import { StatCard } from "@/components/admin/stat-card";
import { ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  UtensilsCrossed,
  Zap,
  ShoppingBag,
  DollarSign,
  Clock,
  ChevronRight,
} from "lucide-react";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { orderBalanceDueCents } from "@/lib/order-payments";
import { groupBroadcastsByWeek } from "@/lib/broadcast-merge";
import type { BroadcastLogEntry } from "@/lib/types";
import { weekHeadingFromKey } from "@/lib/flyer-week";

export default function AdminDashboardPage() {
  const { user, hydrated, weeklyMenu, flashMenu, orders, broadcasts, deliveryZones } =
    useAppState();

  const stats = useMemo(() => {
    const totalCents = orders.reduce((s, o) => s + o.totalCents, 0);
    const pending = orders.filter((o) => orderBalanceDueCents(o) > 0).length;
    const pl = computeProfitLoss(orders);
    const recent = [...orders]
      .sort((a, b) => (a.orderedAt < b.orderedAt ? 1 : -1))
      .slice(0, 6);
    return { totalCents, pending, pl, recent };
  }, [orders]);

  const flyerGroups = useMemo(
    () => groupBroadcastsByWeek(
      broadcasts.filter(
        (b) =>
          !!b.imageUrl &&
          (b.kind === "weekly_menu" || b.kind === "flash_menu" || b.kind === "reminder"),
      ),
    ).slice(0, 6),
    [broadcasts],
  );

  function flyerKindLabel(kind: BroadcastLogEntry["kind"]) {
    if (kind === "weekly_menu") return "Weekly";
    if (kind === "flash_menu") return "Flash";
    if (kind === "reminder") return "Last call";
    return kind;
  }

  if (!hydrated || !user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted-foreground">
          Welcome back, <span className="font-semibold text-foreground">{user.name}</span>.
          Manage menus, orders, kitchen sheet, and flyers from one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Weekly dishes"
          value={String(weeklyMenu.length)}
          hint="Live on customer menu"
          icon={UtensilsCrossed}
        />
        <StatCard
          label="Flash items"
          value={String(flashMenu.length)}
          hint="Shown to customers on Fridays"
          icon={Zap}
        />
        <StatCard
          label="Orders"
          value={String(orders.length)}
          hint={`${stats.pending} awaiting payment`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Order volume"
          value={formatMoney(stats.totalCents)}
          hint={`Paid ~$${stats.pl.weeklyTotalPaidFromCustomers.toFixed(2)} recorded`}
          icon={DollarSign}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 bg-muted/30">
            <div>
              <CardTitle className="text-lg">Quick actions</CardTitle>
              <CardDescription>Jump to the most-used tools</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
            {ADMIN_NAV.filter((n) => n.href !== "/admin").map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-lg border border-border bg-white p-4 transition hover:border-primary/40 hover:shadow-sm"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground group-hover:text-primary">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="border-b border-border/60 bg-primary/10">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="size-5 text-primary" />
              Weekly rhythm
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 text-sm">
            {[
              ["Menu published", SCHEDULE_COPY.weeklyMenuSent],
              ["Weekly orders due", SCHEDULE_COPY.weeklyOrderDue],
              ["Flash menu", SCHEDULE_COPY.flashMenuSent],
              ["Flash orders due", SCHEDULE_COPY.flashOrderDue],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2 border-b border-border/60 pb-2 last:border-0">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold text-foreground">{value}</span>
              </div>
            ))}
            <ButtonLink href="/schedule" variant="outline" size="sm" className="mt-2 w-full">
              Customer deadlines page
            </ButtonLink>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">This week&apos;s menu</CardTitle>
              <CardDescription>Name, price, and included sides</CardDescription>
            </div>
            <ButtonLink href="/admin/menu" size="sm">
              Edit menus
            </ButtonLink>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dish</TableHead>
                  <TableHead>Included</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklyMenu.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name || "—"}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                      {(item.includedComponentIds ?? [])
                        .map(mealComponentLabel)
                        .join(", ") || "—"}
                    </TableCell>
                    <TableCell className="text-right">{formatMoney(item.priceCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Recent orders</CardTitle>
              <CardDescription>Newest first · {broadcasts.length} broadcasts logged</CardDescription>
            </div>
            <ButtonLink href="/admin/orders" size="sm" variant="outline">
              All orders
            </ButtonLink>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {stats.recent.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Zone</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recent.map((order) => {
                    const zoneName = zoneLabelFor(order.zoneId, deliveryZones);
                    const paid =
                      (order.paymentMethod === "stripe" && order.stripeStatus === "paid") ||
                      (order.paymentMethod === "door" && order.doorMarkedPaid);
                    return (
                      <TableRow key={order.id}>
                        <TableCell>
                          <p className="font-medium">{order.customerName ?? "Customer"}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(order.orderedAt).toLocaleDateString("en-CA")}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">{zoneName}</TableCell>
                        <TableCell className="text-right">
                          <p className="font-medium">{formatMoney(order.totalCents)}</p>
                          <Badge variant={paid ? "default" : "secondary"} className="mt-1 text-[10px]">
                            {paid ? "Paid" : "Pending"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="border-b border-border/60 bg-primary/10">
          <CardTitle className="text-lg">Flyer history by week</CardTitle>
          <CardDescription>Weekly, flash, and last-call flyers you generated</CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          {flyerGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">No flyers generated yet.</p>
          ) : (
            <div className="space-y-4">
              {flyerGroups.map((g) => (
                <div
                  key={g.weekKey}
                  className="rounded-xl border border-border/60 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{weekHeadingFromKey(g.weekKey)}</p>
                    <span className="text-xs text-muted-foreground">
                      {g.items.length} flyer{g.items.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {(["weekly_menu", "flash_menu", "reminder"] as const).map((kind) => {
                      const entry = g.items.find((x) => x.kind === kind);
                      if (!entry?.imageUrl) return <div key={kind} />;
                      return (
                        <div key={kind} className="space-y-1">
                          <p className="text-center text-xs font-medium text-muted-foreground">
                            {flyerKindLabel(kind)}
                          </p>
                          <a href={entry.imageUrl} target="_blank" rel="noreferrer">
                            <img
                              src={entry.imageUrl}
                              alt={`${flyerKindLabel(kind)} flyer`}
                              className="h-24 w-full rounded-lg border border-border bg-white object-contain"
                            />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
