"use client";

import { useState } from "react";
import type { Order } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import type { DeliveryZone } from "@/lib/types";
import { zoneLabelFor } from "@/lib/delivery-zones";
import {
  type CustomerAccountSummary,
  orderAmountPaidCents,
  orderBalanceDueCents,
  orderPaymentStatus,
  formatOrderLinesSummary,
} from "@/lib/order-payments";
import { describeSideLine } from "@/lib/sides";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChevronDown } from "lucide-react";

function badgeClass(tone: ReturnType<typeof orderPaymentStatus>["tone"]) {
  switch (tone) {
    case "paid":
      return "border-primary/30 bg-brand-blue-light text-primary";
    case "overdue":
      return "border-amber-400 bg-amber-50 text-amber-950";
    case "partial":
      return "border-amber-300 bg-amber-50/80 text-amber-900";
    case "pending":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-border bg-white text-foreground";
  }
}

type Props = {
  account: CustomerAccountSummary;
  deliveryZones?: DeliveryZone[];
  defaultOpen?: boolean;
  payInputs: Record<string, string>;
  onPayInputChange: (orderId: string, value: string) => void;
  busyOrderId: string | null;
  onRecordPayment: (orderId: string, amountDollars?: number) => void;
};

function OrderPaymentBlock({
  order,
  deliveryZones,
  payInputs,
  onPayInputChange,
  busyOrderId,
  onRecordPayment,
}: {
  order: Order;
  deliveryZones?: DeliveryZone[];
  payInputs: Record<string, string>;
  onPayInputChange: (orderId: string, value: string) => void;
  busyOrderId: string | null;
  onRecordPayment: (orderId: string, amountDollars?: number) => void;
}) {
  const pay = orderPaymentStatus(order);
  const due = orderBalanceDueCents(order);
  const paid = orderAmountPaidCents(order);
  const isDoor = order.paymentMethod === "door";

  return (
    <div className="rounded-lg border border-border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-foreground">{order.weekLabel}</p>
          <p className="text-xs text-muted-foreground">
            Ordered {new Date(order.orderedAt).toLocaleDateString("en-CA")} ·{" "}
            {zoneLabelFor(order.zoneId, deliveryZones)}
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass(pay.tone)}`}
        >
          {pay.label}
        </span>
      </div>

      <p className="mt-2 text-sm font-medium text-foreground">
        {formatOrderLinesSummary(order)}
      </p>
      <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
        {order.lines.map((line) => (
          <li key={line.menuItemId}>
            {line.quantity}× {line.name}
            {describeSideLine(line) !== "As listed"
              ? ` — ${describeSideLine(line)}`
              : ""}
          </li>
        ))}
      </ul>

      {order.deliveryAddress ? (
        <p className="mt-2 text-sm text-foreground">
          <span className="font-semibold">Address:</span> {order.deliveryAddress}
        </p>
      ) : null}

      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Order total</dt>
          <dd className="font-semibold">{formatMoney(order.totalCents)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Received</dt>
          <dd className="font-semibold text-primary">{formatMoney(paid)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Still owed</dt>
          <dd
            className={`font-semibold ${due > 0 ? "text-amber-900" : "text-foreground"}`}
          >
            {formatMoney(due)}
          </dd>
        </div>
      </dl>

      {isDoor && due > 0 ? (
        <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-3">
          <div className="min-w-[140px] flex-1">
            <label
              htmlFor={`pay-${order.id}`}
              className="text-xs font-semibold text-muted-foreground"
            >
              Money received ($)
            </label>
            <Input
              id={`pay-${order.id}`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              placeholder={`Up to ${(due / 100).toFixed(2)}`}
              value={payInputs[order.id] ?? ""}
              onChange={(e) => onPayInputChange(order.id, e.target.value)}
              className="mt-1"
            />
          </div>
          <Button
            type="button"
            size="sm"
            disabled={busyOrderId === order.id}
            onClick={() => onRecordPayment(order.id)}
          >
            {busyOrderId === order.id ? "Saving…" : "Record received"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busyOrderId === order.id}
            onClick={() => onRecordPayment(order.id, due / 100)}
          >
            Paid in full ({formatMoney(due)})
          </Button>
        </div>
      ) : null}

      {!isDoor && due > 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Online order — payment tracked in Stripe, not door collection.
        </p>
      ) : null}
    </div>
  );
}

export function CustomerAccountPanel({
  account,
  deliveryZones,
  defaultOpen = false,
  payInputs,
  onPayInputChange,
  busyOrderId,
  onRecordPayment,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const unpaidCount = account.orders.filter((o) => orderBalanceDueCents(o) > 0).length;

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="border-b border-border/60 bg-muted/20 p-0">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full flex-wrap items-start justify-between gap-3 p-4 text-left hover:bg-muted/30"
        >
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">{account.customerName}</CardTitle>
            <CardDescription className="mt-1">
              {account.email ? (
                <span className="block truncate">{account.email}</span>
              ) : null}
              {account.phone ? `${account.phone} · ` : ""}
              {account.orders.length} order{account.orders.length === 1 ? "" : "s"}
              {unpaidCount > 0
                ? ` · ${unpaidCount} with balance`
                : ""}
              {account.seniorProgram ? " · Senior program" : ""}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {account.totalOwedCents > 0 ? (
              <div className="text-right">
                <p className="text-xs font-semibold uppercase text-amber-800">
                  Account outstanding
                </p>
                <p className="text-2xl font-bold text-amber-900">
                  {formatMoney(account.totalOwedCents)}
                </p>
                {account.oldestOwedAt ? (
                  <p className="text-xs text-muted-foreground">
                    since {new Date(account.oldestOwedAt).toLocaleDateString("en-CA")}
                  </p>
                ) : null}
              </div>
            ) : (
              <Badge className="border-primary/30 bg-brand-blue-light text-primary">
                Paid up
              </Badge>
            )}
            <ChevronDown
              className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden
            />
          </div>
        </button>
      </CardHeader>
      {open ? (
        <CardContent className="space-y-4 p-4">
          {account.orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders on this account yet.</p>
          ) : (
            account.orders.map((order) => (
              <OrderPaymentBlock
                key={order.id}
                order={order}
                payInputs={payInputs}
                onPayInputChange={onPayInputChange}
                busyOrderId={busyOrderId}
              onRecordPayment={onRecordPayment}
              deliveryZones={deliveryZones}
            />
            ))
          )}
        </CardContent>
      ) : null}
    </Card>
  );
}
