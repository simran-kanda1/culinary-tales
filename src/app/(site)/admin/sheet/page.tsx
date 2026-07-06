"use client";

import { useMemo } from "react";
import { useAppState } from "@/context/app-state";
import { ordersToSheetRows } from "@/lib/order-sheet";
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

export default function AdminSheetPage() {
  const { user, hydrated, orders } = useAppState();

  const rows = useMemo(() => ordersToSheetRows(orders), [orders]);

  if (!hydrated || !user || user.role !== "admin") return null;

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <p className="text-sm text-muted-foreground">
        Matches your Excel layout: customer blocks, dish + qty, customization, route, and total
        paid per order.
      </p>

      <Card className="overflow-hidden border-border/80">
        <CardHeader className="border-b border-border/60 bg-primary/10">
          <CardTitle className="text-base">Active orders</CardTitle>
          <CardDescription>{rows.length} line rows from {orders.length} orders</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-primary/15 hover:bg-primary/15">
                  <TableHead className="font-bold text-foreground">Customer</TableHead>
                  <TableHead className="font-bold text-foreground">Dish</TableHead>
                  <TableHead className="w-16 font-bold text-foreground">QTY</TableHead>
                  <TableHead className="font-bold text-foreground">Customization</TableHead>
                  <TableHead className="w-16 font-bold text-foreground">QTY</TableHead>
                  <TableHead className="font-bold text-foreground">Routes</TableHead>
                  <TableHead className="font-bold text-foreground">Total Paid</TableHead>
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
                    <TableRow
                      key={`${row.orderId}-${i}`}
                      className={i % 2 === 0 ? "bg-card/30" : "bg-muted/20"}
                    >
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
                      <TableCell className="text-sm font-semibold">
                        {row.totalPaid || ""}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
