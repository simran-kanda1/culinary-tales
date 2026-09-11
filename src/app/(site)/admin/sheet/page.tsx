"use client";

import { useMemo } from "react";
import { useAppState } from "@/context/app-state";
import { ordersToSheetRows } from "@/lib/order-sheet";
import { ButtonLink } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminSheetPage() {
  const { user, hydrated, orders } = useAppState();

  const rows = useMemo(() => ordersToSheetRows(orders), [orders]);

  if (!hydrated || !user || user.role !== "admin") return null;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Matches your Excel layout for kitchen prep — customer, dish, qty, customization, route.
      </p>

      <div className="ct-admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-medium">Active orders</h2>
            <p className="text-xs text-muted-foreground">
              {rows.length} line rows from {orders.length} orders
            </p>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/admin/analytics" variant="outline" size="sm" className="no-print">
              Analytics
            </ButtonLink>
            <button
              type="button"
              className="no-print inline-flex h-8 items-center rounded-lg border border-primary/25 bg-white px-3 text-sm font-medium text-primary hover:bg-primary/5"
              onClick={() => window.print()}
            >
              Print
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-semibold text-foreground">Customer</TableHead>
                <TableHead className="font-semibold text-foreground">Dish</TableHead>
                <TableHead className="w-16 font-semibold text-foreground">Qty</TableHead>
                <TableHead className="font-semibold text-foreground">Customization</TableHead>
                <TableHead className="w-16 font-semibold text-foreground">Qty</TableHead>
                <TableHead className="font-semibold text-foreground">Route</TableHead>
                <TableHead className="font-semibold text-foreground">Total Paid</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                    No orders yet — customer checkouts and phone orders will appear here.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, i) => (
                  <TableRow key={`${row.orderId}-${i}`}>
                    <TableCell className="align-top text-sm">
                      {row.isFirstRowOfCustomer ? (
                        <div>
                          <span className="font-semibold">{row.customer}</span>
                          {row.customerSubline ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {row.customerSubline}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{row.dish}</TableCell>
                    <TableCell className="text-center text-sm">{row.dishQty}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {row.customization || "—"}
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {row.customizationQty || ""}
                    </TableCell>
                    <TableCell className="text-sm">{row.route}</TableCell>
                    <TableCell className="text-sm font-semibold">{row.totalPaid || ""}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
