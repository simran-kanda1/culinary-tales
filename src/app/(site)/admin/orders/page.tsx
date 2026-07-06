"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAppState } from "@/context/app-state";
import { formatMoney } from "@/lib/money";
import { zoneLabelFor } from "@/lib/delivery-zones";
import { isDoorOrderPendingApproval } from "@/lib/order-approval";
import { formatOrderLinesSummary } from "@/lib/order-payments";
import {
  orderAmountPaidCents,
  orderBalanceDueCents,
  orderPaymentStatus,
} from "@/lib/order-payments";
import { Badge } from "@/components/ui/badge";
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

export default function AdminOrdersPage() {
  const { user, hydrated, orders, deliveryZones, reviewDoorOrder } = useAppState();
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const rows = useMemo(() => {
    return [...orders].sort((a, b) =>
      a.orderedAt < b.orderedAt ? 1 : -1,
    );
  }, [orders]);

  const pendingApprovalRows = useMemo(
    () =>
      rows.filter((o) => isDoorOrderPendingApproval(o)).sort((a, b) =>
        a.orderedAt < b.orderedAt ? 1 : -1,
      ),
    [rows],
  );

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const onReviewDoorOrder = async (orderId: string, decision: "approve" | "reject") => {
    setReviewingOrderId(orderId);
    const res = await reviewDoorOrder(orderId, decision);
    setReviewingOrderId(null);
    if (res.ok) {
      setToast({
        tone: "ok",
        text: res.message ?? (decision === "approve" ? "Order approved." : "Order rejected."),
      });
    } else {
      setToast({ tone: "error", text: res.message ?? "Could not save decision." });
    }
  };

  if (!hydrated || !user || user.role !== "admin") return null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Live from Firestore when connected — sorted newest first. For pay-at-door
        collections on delivery day, use{" "}
        <Link href="/admin/delivery" className="font-semibold text-primary hover:underline">
          Delivery day
        </Link>
        .
      </p>

      <Card className="mt-8 border-amber-300/80">
        <CardHeader>
          <CardTitle className="text-lg">Pending pay-at-door approvals</CardTitle>
          <CardDescription>
            Approve or reject before these door-payment orders are accepted for kitchen prep.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 pb-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="text-right">Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingApprovalRows.map((o) => (
                <TableRow key={`pending-${o.id}`}>
                  <TableCell className="whitespace-nowrap text-xs">
                    {new Date(o.orderedAt).toLocaleDateString("en-CA")}
                  </TableCell>
                  <TableCell className="text-xs">{o.customerName ?? o.customerId}</TableCell>
                  <TableCell className="max-w-[220px] text-xs whitespace-normal break-words">
                    {o.deliveryAddress ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs">{o.customerPhone ?? "—"}</TableCell>
                  <TableCell className="max-w-[320px] text-xs whitespace-normal break-words">
                    {formatOrderLinesSummary(o)}
                  </TableCell>
                  <TableCell className="text-xs font-semibold">{formatMoney(o.totalCents)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        className="rounded-md border border-primary bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:opacity-90"
                        onClick={() => void onReviewDoorOrder(o.id, "approve")}
                        disabled={reviewingOrderId === o.id}
                      >
                        {reviewingOrderId === o.id ? "Saving..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        className="rounded-md border border-destructive/50 bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20"
                        onClick={() => void onReviewDoorOrder(o.id, "reject")}
                        disabled={reviewingOrderId === o.id}
                      >
                        Reject
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {pendingApprovalRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                    No pending pay-at-door approvals.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mt-8 border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">All orders</CardTitle>
          <CardDescription>{rows.length} records</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 pb-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Week</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Meals</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Delivery</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Paid / owed</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => {
                const zoneLabel = zoneLabelFor(o.zoneId, deliveryZones);
                const mealCount = o.lines.reduce((s, l) => s + l.quantity, 0);
                const pay = orderPaymentStatus(o);
                const paid = orderAmountPaidCents(o);
                const due = orderBalanceDueCents(o);
                return (
                  <TableRow key={o.id}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {new Date(o.orderedAt).toLocaleDateString("en-CA")}
                    </TableCell>
                    <TableCell className="text-xs">
                      {o.customerName ?? o.customerId.slice(0, 8)}
                    </TableCell>
                    <TableCell className="text-xs">{o.weekLabel}</TableCell>
                    <TableCell className="text-xs">{zoneLabel}</TableCell>
                    <TableCell className="max-w-[140px] truncate text-xs">
                      {o.deliveryAddress ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs">{mealCount}</TableCell>
                    <TableCell className="text-xs">{formatMoney(o.subtotalCents)}</TableCell>
                    <TableCell className="text-xs">
                      {formatMoney(o.deliveryFeeCents)}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {formatMoney(o.totalCents)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-medium">{pay.methodLabel}</span>
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">
                        {pay.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="text-primary">{formatMoney(paid)}</span>
                      {due > 0 ? (
                        <span className="mt-0.5 block font-medium text-amber-900">
                          owes {formatMoney(due)}
                        </span>
                      ) : (
                        <span className="mt-0.5 block text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge>{o.status}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {toast ? (
        <div
          className={`no-print fixed bottom-4 right-4 z-50 rounded-lg border px-4 py-2 text-sm shadow-lg ${
            toast.tone === "ok"
              ? "border-primary/40 bg-primary text-primary-foreground"
              : "border-destructive/40 bg-destructive text-white"
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
