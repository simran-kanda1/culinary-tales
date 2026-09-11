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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Order } from "@/lib/types";

type FilterTab = "all" | "pending" | "preparing" | "delivered" | "cancelled";

function statusPill(o: Order) {
  if (o.status === "pending_approval" || isDoorOrderPendingApproval(o)) {
    return { label: "Pending", className: "ct-status-pending" };
  }
  const paid =
    (o.paymentMethod === "stripe" && o.stripeStatus === "paid") ||
    (o.paymentMethod === "door" && o.doorMarkedPaid);
  if (o.status === "cancelled") return { label: "Cancelled", className: "ct-status-cancel" };
  if (o.status === "delivered") return { label: "Delivered", className: "ct-status-prep" };
  if (o.status === "preparing" || o.status === "confirmed" || o.status === "out_for_delivery") {
    return { label: "Preparing", className: "ct-status-prep" };
  }
  if (paid) return { label: "Paid", className: "ct-status-paid" };
  return { label: "Pending", className: "ct-status-pending" };
}

function matchesTab(o: Order, tab: FilterTab) {
  if (tab === "all") return true;
  if (tab === "pending") {
    return (
      o.status === "pending_approval" ||
      isDoorOrderPendingApproval(o) ||
      orderBalanceDueCents(o) > 0
    );
  }
  if (tab === "preparing") {
    return (
      o.status === "preparing" ||
      o.status === "confirmed" ||
      o.status === "out_for_delivery"
    );
  }
  if (tab === "delivered") return o.status === "delivered";
  if (tab === "cancelled") return o.status === "cancelled";
  return true;
}

export default function AdminOrdersPage() {
  const { user, hydrated, orders, deliveryZones, reviewDoorOrder } = useAppState();
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [tab, setTab] = useState<FilterTab>("all");

  const rows = useMemo(() => {
    return [...orders].sort((a, b) => (a.orderedAt < b.orderedAt ? 1 : -1));
  }, [orders]);

  const filtered = useMemo(() => rows.filter((o) => matchesTab(o, tab)), [rows, tab]);

  const pendingApprovalRows = useMemo(
    () =>
      rows
        .filter((o) => isDoorOrderPendingApproval(o))
        .sort((a, b) => (a.orderedAt < b.orderedAt ? 1 : -1)),
    [rows],
  );

  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: "All Orders" },
    { id: "pending", label: "Pending Payment" },
    { id: "preparing", label: "Preparing" },
    { id: "delivered", label: "Delivered" },
    { id: "cancelled", label: "Cancelled" },
  ];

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
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Newest first. For pay-at-door collections on delivery day, use{" "}
        <Link href="/admin/delivery" className="font-semibold text-primary hover:underline">
          Delivery day
        </Link>
        .
      </p>

      {pendingApprovalRows.length > 0 ? (
        <div className="ct-admin-card overflow-hidden border-amber-200">
          <div className="border-b border-amber-200 bg-amber-50 px-5 py-4">
            <h2 className="font-display text-lg font-medium">Pending pay-at-door approvals</h2>
            <p className="text-xs text-muted-foreground">
              Approve or reject before kitchen prep.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-3 py-3">Items</th>
                  <th className="px-3 py-3">Amount</th>
                  <th className="px-5 py-3 text-right">Decision</th>
                </tr>
              </thead>
              <tbody>
                {pendingApprovalRows.map((o) => (
                  <tr key={o.id} className="border-b border-border/50 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-medium">{o.customerName ?? o.customerId}</p>
                      <p className="text-xs text-muted-foreground">{o.customerPhone ?? "—"}</p>
                    </td>
                    <td className="max-w-[280px] px-3 py-3 text-xs">{formatOrderLinesSummary(o)}</td>
                    <td className="px-3 py-3 font-semibold">{formatMoney(o.totalCents)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={reviewingOrderId === o.id}
                          onClick={() => void onReviewDoorOrder(o.id, "approve")}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewingOrderId === o.id}
                          onClick={() => void onReviewDoorOrder(o.id, "reject")}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="ct-admin-card overflow-hidden">
        <div className="flex flex-wrap gap-1 border-b border-border/70 px-3 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition",
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3">Order</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Items</th>
                <th className="px-3 py-3">Total</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const mealCount = o.lines.reduce((s, l) => s + l.quantity, 0);
                const pill = statusPill(o);
                const pay = orderPaymentStatus(o);
                return (
                  <tr key={o.id} className="border-b border-border/50 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs">{o.id.slice(0, 10)}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {zoneLabelFor(o.zoneId, deliveryZones)}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-medium">{o.customerName ?? "Customer"}</td>
                    <td className="px-3 py-3 text-muted-foreground">{mealCount}</td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{formatMoney(o.totalCents)}</p>
                      <p className="text-[10px] text-muted-foreground">{pay.label}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("ct-status-pill", pill.className)}>{pill.label}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">
                      {new Date(o.orderedAt).toLocaleString("en-CA", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground">
                    No orders in this filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {toast ? (
        <div
          className={`no-print fixed bottom-4 right-4 z-50 rounded-lg border px-4 py-2 text-sm shadow-lg ${
            toast.tone === "ok"
              ? "border-primary/40 bg-primary text-primary-foreground"
              : "border-destructive/40 bg-destructive text-white"
          }`}
          role="status"
        >
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
