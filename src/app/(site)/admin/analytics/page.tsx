"use client";

import { useMemo } from "react";
import { useAppState } from "@/context/app-state";
import {
  computeCustomizationCounts,
  computeDishCounts,
  computeDishPrepCounts,
  computeProfitLoss,
  computeRouteCounts,
  expandOrdersToKitchenRows,
  filterOrdersThisWeek,
} from "@/lib/order-analytics";
import { zoneIdToRoute } from "@/lib/kitchen-lookups";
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
import { Button } from "@/components/ui/button";

function CountTable({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <div className="ct-admin-card overflow-hidden">
      <div className="border-b border-border/70 px-5 py-3">
        <h3 className="font-display text-base font-medium">{title}</h3>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-2.5 font-semibold">Item</th>
            <th className="px-5 py-2.5 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.label}-${i}`} className="border-b border-border/40 last:border-0">
              <td className="px-5 py-2.5">{r.label || "—"}</td>
              <td className="px-5 py-2.5 text-right font-medium">{r.count}</td>
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={2} className="px-5 py-8 text-center text-muted-foreground">
                No data yet
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const { user, hydrated, orders } = useAppState();

  const isAdmin = user?.role === "admin";
  const isKitchen = user?.role === "kitchen";

  const weekOrders = useMemo(() => filterOrdersThisWeek(orders), [orders]);
  const weekLabel = weekOrders[0]?.weekLabel ?? "—";

  const dishPrep = useMemo(() => computeDishPrepCounts(weekOrders), [weekOrders]);
  const kitchenRows = useMemo(
    () => expandOrdersToKitchenRows(weekOrders, zoneIdToRoute),
    [weekOrders],
  );

  const dishCounts = useMemo(() => computeDishCounts(orders), [orders]);
  const customizationCounts = useMemo(() => computeCustomizationCounts(orders), [orders]);
  const routeCounts = useMemo(() => computeRouteCounts(orders), [orders]);
  const pl = useMemo(() => computeProfitLoss(weekOrders), [weekOrders]);

  if (!hydrated || !user || (!isAdmin && !isKitchen)) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm text-muted-foreground">
            Kitchen prep counts and line-by-line order list.
          </p>
          <p className="text-xs text-muted-foreground">Week: {weekLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="no-print"
            onClick={() => window.print()}
          >
            Print
          </Button>
          <ButtonLink href="/admin/sheet" variant="outline" size="sm">
            Order sheet →
          </ButtonLink>
        </div>
      </div>

      {isAdmin ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <CountTable title="Dish count" rows={dishCounts} />
          <CountTable title="Customization count" rows={customizationCounts} />
          <CountTable title="Routes count" rows={routeCounts} />
        </div>
      ) : null}

      <Card className="border-border/80 shadow-none">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="font-display text-lg font-medium">This week&apos;s orders</CardTitle>
          <CardDescription>
            One row per meal line — scan down the list for kitchen prep.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-primary/10">
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="whitespace-nowrap">Route</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Dish</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Substitution</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kitchenRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                      No orders for this week.
                    </TableCell>
                  </TableRow>
                ) : (
                  kitchenRows.map((row, idx) => (
                    <TableRow
                      key={`${row.orderId}-${row.dish}-${idx}`}
                      className={idx % 2 ? "bg-muted/15" : ""}
                    >
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(row.orderedAt).toLocaleDateString("en-CA")}
                      </TableCell>
                      <TableCell className="text-xs font-medium">{row.customerName}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">{row.route}</TableCell>
                      <TableCell className="max-w-[200px] text-xs break-words whitespace-normal">
                        {row.address}
                      </TableCell>
                      <TableCell className="text-xs font-medium">{row.dish}</TableCell>
                      <TableCell className="text-right text-xs font-semibold">{row.quantity}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.substitution}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-none">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="font-display text-lg font-medium">Meals by dish</CardTitle>
          <CardDescription>
            How many of each dish to prep this week. Substitutions show in their own column.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-primary/10">
                <TableHead>Dish</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Substitution / preference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dishPrep.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-10 text-center text-sm text-muted-foreground">
                    No orders match this week yet.
                  </TableCell>
                </TableRow>
              ) : (
                dishPrep.map((row, idx) => (
                  <TableRow key={`${row.dish}-${row.substitution}-${idx}`} className={idx % 2 ? "bg-muted/15" : ""}>
                    <TableCell className="text-sm font-medium">{row.dish}</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{row.count}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{row.substitution}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {isAdmin ? (
        <Card className="mt-10 border-border/80">
          <CardHeader className="border-b border-border/60 bg-primary/10">
            <CardTitle>Profit / loss</CardTitle>
            <CardDescription>
              Cost per dish is editable in a future admin field — currently $0 like your sheet
              template.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-primary/10">
                    <TableHead>Menu item</TableHead>
                    <TableHead className="text-right"># meals</TableHead>
                    <TableHead className="text-right">Cost/dish</TableHead>
                    <TableHead className="text-right">Total cost</TableHead>
                    <TableHead className="text-right">Selling price</TableHead>
                    <TableHead className="text-right">Total revenue</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pl.rows.map((r) => (
                    <TableRow key={r.menuItem}>
                      <TableCell className="font-medium">{r.menuItem}</TableCell>
                      <TableCell className="text-right">{r.meals}</TableCell>
                      <TableCell className="text-right">{r.costPerDish}</TableCell>
                      <TableCell className="text-right">{r.totalCost}</TableCell>
                      <TableCell className="text-right">{r.sellingPrice}</TableCell>
                      <TableCell className="text-right">{r.totalRevenue}</TableCell>
                      <TableCell className="text-right font-semibold">{r.profit}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <dl className="grid gap-3 border-t border-border p-6 sm:grid-cols-2">
              <div className="rounded-lg bg-primary/10 px-4 py-3">
                <dt className="text-xs font-semibold uppercase text-muted-foreground">
                  Weekly total revenue
                </dt>
                <dd className="text-xl font-semibold">${pl.weeklyTotalRevenue.toFixed(2)}</dd>
              </div>
              <div className="rounded-lg bg-primary/10 px-4 py-3">
                <dt className="text-xs font-semibold uppercase text-muted-foreground">
                  Weekly total paid (customers)
                </dt>
                <dd className="text-xl font-semibold">${pl.weeklyTotalPaidFromCustomers.toFixed(2)}</dd>
              </div>
              <div className="rounded-lg border border-border px-4 py-3 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-muted-foreground">
                  Actual +/- this week
                </dt>
                <dd
                  className={`text-2xl font-bold ${
                    pl.actualPlusMinus < 0 ? "text-destructive" : "text-primary"
                  }`}
                >
                  {pl.actualPlusMinus >= 0 ? "+" : ""}
                  {pl.actualPlusMinus.toFixed(2)}
                </dd>
                <p className="mt-1 text-xs text-muted-foreground">
                  Negative means more meals delivered than cash collected (outstanding).
                </p>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
