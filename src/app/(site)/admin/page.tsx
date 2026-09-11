"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAppState } from "@/context/app-state";
import { formatMoney } from "@/lib/money";
import { computeProfitLoss } from "@/lib/order-analytics";
import { mealComponentLabel } from "@/lib/meal-components";
import { StatCard } from "@/components/admin/stat-card";
import { ButtonLink } from "@/components/ui/button";
import { MealPhoto } from "@/components/meal-photo";
import { orderBalanceDueCents } from "@/lib/order-payments";
import {
  UtensilsCrossed,
  ShoppingBag,
  DollarSign,
  Users,
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

function statusPill(order: {
  paymentMethod: string;
  stripeStatus?: string;
  doorMarkedPaid?: boolean;
  status: string;
}) {
  if (order.status === "pending_approval") {
    return { label: "Pending", className: "ct-status-pending" };
  }
  const paid =
    (order.paymentMethod === "stripe" && order.stripeStatus === "paid") ||
    (order.paymentMethod === "door" && order.doorMarkedPaid);
  if (paid) return { label: "Paid", className: "ct-status-paid" };
  if (order.status === "preparing" || order.status === "confirmed") {
    return { label: "Preparing", className: "ct-status-prep" };
  }
  if (order.status === "delivered") {
    return { label: "Delivered", className: "ct-status-prep" };
  }
  if (order.status === "cancelled") {
    return { label: "Cancelled", className: "ct-status-cancel" };
  }
  return { label: "Pending", className: "ct-status-pending" };
}

export default function AdminDashboardPage() {
  const { user, hydrated, weeklyMenu, flashMenu, orders } = useAppState();

  const stats = useMemo(() => {
    const totalCents = orders.reduce((s, o) => s + o.totalCents, 0);
    const pending = orders.filter((o) => orderBalanceDueCents(o) > 0).length;
    const pl = computeProfitLoss(orders);
    const customers = new Set(
      orders.map((o) => o.customerId || o.customerPhone || o.customerName).filter(Boolean),
    ).size;
    const recent = [...orders]
      .sort((a, b) => (a.orderedAt < b.orderedAt ? 1 : -1))
      .slice(0, 8);
    return { totalCents, pending, pl, customers, recent };
  }, [orders]);

  const featuredDish = weeklyMenu[0];

  if (!hydrated || !user || user.role !== "admin") {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Weekly dishes"
          value={String(weeklyMenu.length)}
          hint={`${flashMenu.length} flash items`}
          icon={UtensilsCrossed}
        />
        <StatCard
          label="Total orders"
          value={String(orders.length)}
          hint={`${stats.pending} awaiting payment`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Order volume"
          value={formatMoney(stats.totalCents)}
          hint={`Paid ~$${stats.pl.weeklyTotalPaidFromCustomers.toFixed(2)}`}
          icon={DollarSign}
        />
        <StatCard
          label="Active customers"
          value={String(stats.customers)}
          hint="From recent orders"
          icon={Users}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="ct-admin-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-medium">Recent orders</h2>
              <p className="text-xs text-muted-foreground">Newest first</p>
            </div>
            <ButtonLink href="/admin/orders" size="sm" variant="outline">
              All orders
            </ButtonLink>
          </div>
          {stats.recent.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">Items</th>
                    <th className="px-3 py-3 font-semibold">Total</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">When</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((order) => {
                    const pill = statusPill(order);
                    const itemCount = order.lines?.reduce((s, l) => s + l.quantity, 0) ?? 0;
                    return (
                      <tr key={order.id} className="border-b border-border/50 last:border-0">
                        <td className="px-5 py-3">
                          <p className="font-medium">{order.customerName ?? "Customer"}</p>
                          <p className="text-xs text-muted-foreground">{order.id.slice(0, 8)}</p>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{itemCount}</td>
                        <td className="px-3 py-3 font-medium">{formatMoney(order.totalCents)}</td>
                        <td className="px-3 py-3">
                          <span className={cn("ct-status-pill", pill.className)}>{pill.label}</span>
                        </td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">
                          {new Date(order.orderedAt).toLocaleString("en-CA", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="ct-admin-card overflow-hidden">
            <div className="border-b border-border/70 px-5 py-4">
              <h2 className="font-display text-lg font-medium">This week&apos;s menu</h2>
            </div>
            {featuredDish ? (
              <div className="relative aspect-[16/10] bg-muted">
                <MealPhoto
                  imagePrompt={featuredDish.imagePrompt}
                  seedKey={featuredDish.id}
                  imageUrl={featuredDish.imageUrl}
                  alt={featuredDish.name}
                />
              </div>
            ) : null}
            <div className="space-y-2 px-5 py-4">
              {weeklyMenu.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {formatMoney(item.priceCents)}
                  </span>
                </div>
              ))}
              {weeklyMenu.length === 0 ? (
                <p className="text-sm text-muted-foreground">No dishes published yet.</p>
              ) : null}
              <ButtonLink href="/admin/menu" size="sm" className="mt-3 w-full">
                Edit menu
              </ButtonLink>
            </div>
          </div>

          <Link
            href="/admin/broadcasts"
            className="flex items-start gap-3 rounded-xl bg-primary px-5 py-5 text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <MessageCircle className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
            <div>
              <p className="font-semibold">Send this week&apos;s menu to customers</p>
              <p className="mt-1 text-sm text-white/75">
                Generate a flyer and broadcast on WhatsApp.
              </p>
            </div>
          </Link>
        </div>
      </div>

      {weeklyMenu.length > 0 ? (
        <div className="ct-admin-card px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Included sides snapshot
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {weeklyMenu
              .slice(0, 3)
              .map(
                (item) =>
                  `${item.name}: ${(item.includedComponentIds ?? []).map(mealComponentLabel).join(", ") || "as listed"}`,
              )
              .join(" · ")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
