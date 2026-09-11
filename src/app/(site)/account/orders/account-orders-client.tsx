"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAppState } from "@/context/app-state";
import { formatMoney } from "@/lib/money";
import { paymentSummary } from "@/lib/order-helpers";
import {
  orderAmountPaidCents,
  orderBalanceDueCents,
} from "@/lib/order-payments";
import { describeSideLine } from "@/lib/sides";
import { ButtonLink } from "@/components/ui/button";

export function AccountOrdersClient() {
  const searchParams = useSearchParams();
  const placedId = searchParams.get("placed");
  const { user, myOrders, hydrated } = useAppState();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (!user || user.role !== "customer") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-semibold text-foreground">Customer orders</h1>
        <p className="mt-4 text-muted-foreground">
          Log in with a customer account to see deliveries, payment state, and any balance
          we&apos;re tracking for pay-at-door orders.
        </p>
        <ButtonLink href="/login" className="mt-6">
          Go to login
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Account
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-foreground">Your orders</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user.name}</span> ·{" "}
            {user.email}
          </p>
          {user.seniorProgram ? (
            <p className="mt-2 inline-flex rounded-full border border-primary/30 bg-brand-blue-light/50 px-3 py-1 text-xs font-semibold text-primary">
              Senior program
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
          >
            Print
          </button>
          <ButtonLink href="/order">New order</ButtonLink>
        </div>
      </div>

      {user.balanceOwed > 0 ? (
        <div className="mt-6 rounded-lg border border-primary/30 bg-brand-blue-light/50 px-4 py-3 text-sm">
          <p className="font-semibold text-foreground">Overdue on your account</p>
          <p className="mt-1 text-muted-foreground">
            <span className="font-semibold text-foreground">
              {formatMoney(Math.round(user.balanceOwed * 100))}
            </span>{" "}
            will be added to your next online payment once Stripe is live (current order + balance).
          </p>
        </div>
      ) : null}

      {placedId ? (
        <div className="mt-6 rounded-lg border border-primary/25 bg-brand-blue-light/40 px-4 py-3 text-sm text-foreground">
          {(() => {
            const justPlaced = myOrders.find((o) => o.id === placedId);
            const awaiting =
              justPlaced?.paymentMethod === "door" &&
              (justPlaced.status === "pending_approval" ||
                justPlaced.doorApprovalStatus === "pending");
            return awaiting ? (
              <>
                Order{" "}
                <span className="font-mono font-semibold text-primary">{placedId}</span> submitted
                for admin approval. You won&apos;t be charged until it&apos;s confirmed.
              </>
            ) : (
              <>
                Order{" "}
                <span className="font-mono font-semibold text-primary">{placedId}</span> placed
                successfully.
              </>
            );
          })()}
        </div>
      ) : null}

      <div className="mt-10 space-y-5">
        {myOrders.length === 0 ? (
          <p className="text-muted-foreground">
            No orders yet.{" "}
            <Link href="/menu" className="font-semibold text-primary hover:underline">
              browse the menu
            </Link>
            .
          </p>
        ) : (
          myOrders.map((order) => {
            const pay = paymentSummary(order);
            const paid = orderAmountPaidCents(order);
            const due = orderBalanceDueCents(order);
            const isDoor = order.paymentMethod === "door";
            return (
              <article
                key={order.id}
                className="order-print-card rounded-xl border border-border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {order.weekLabel}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{order.id}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      pay.tone === "ok"
                        ? "border border-primary/30 bg-brand-blue-light text-primary"
                        : pay.tone === "warn"
                          ? "border border-amber-300 bg-amber-50 text-amber-900"
                          : "border border-border bg-muted text-foreground"
                    }`}
                  >
                    {pay.label}
                  </span>
                </div>

                <ul className="mt-4 space-y-3 text-sm">
                  {order.lines.map((line) => (
                    <li
                      key={`${order.id}-${line.menuItemId}`}
                      className="flex justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-foreground">
                          {line.quantity}× {line.name}
                        </span>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {describeSideLine(line)}
                        </p>
                      </div>
                      <span className="shrink-0 font-medium text-foreground">
                        {formatMoney(line.unitPriceCents * line.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Kitchen status
                    </dt>
                    <dd className="mt-0.5 font-medium capitalize text-foreground">
                      {order.status.replaceAll("_", " ")}
                    </dd>
                  </div>
                  {order.deliveryAddress ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase text-muted-foreground">
                        Address
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {order.deliveryAddress}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Ordered
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {new Date(order.orderedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase text-muted-foreground">
                      Total
                    </dt>
                    <dd className="mt-0.5 text-lg font-semibold text-primary">
                      {formatMoney(order.totalCents)}
                    </dd>
                  </div>
                  {isDoor ? (
                    <>
                      <div>
                        <dt className="text-xs font-semibold uppercase text-muted-foreground">
                          Paid so far
                        </dt>
                        <dd className="mt-0.5 font-medium text-primary">
                          {formatMoney(paid)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase text-muted-foreground">
                          {due > 0 ? "Still owed" : "Balance"}
                        </dt>
                        <dd
                          className={`mt-0.5 font-medium ${due > 0 ? "text-amber-900" : "text-foreground"}`}
                        >
                          {due > 0 ? formatMoney(due) : "None"}
                        </dd>
                      </div>
                    </>
                  ) : null}
                </dl>

                {order.notes ? (
                  <p className="mt-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
                    <span className="font-semibold">Notes:</span> {order.notes}
                  </p>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
