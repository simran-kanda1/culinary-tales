"use client";

import { useMemo, useState } from "react";
import { useAppState } from "@/context/app-state";
import { formatMoney } from "@/lib/money";
import {
  buildCustomerAccountSummaries,
  orderBalanceDueCents,
} from "@/lib/order-payments";
import { CustomerAccountPanel } from "@/components/admin/customer-account-panel";
import { Input } from "@/components/ui/input";

type Filter = "all" | "owed" | "paid";

export default function AdminAccountsPage() {
  const { user, hydrated, orders, customers, deliveryZones, recordDoorPayment } =
    useAppState();
  const [filter, setFilter] = useState<Filter>("owed");
  const [query, setQuery] = useState("");
  const [payInputs, setPayInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const accounts = useMemo(
    () => buildCustomerAccountSummaries(customers, orders),
    [customers, orders],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((a) => {
      if (filter === "owed" && a.totalOwedCents === 0) return false;
      if (filter === "paid" && a.totalOwedCents > 0) return false;
      if (!q) return true;
      return (
        a.customerName.toLowerCase().includes(q) ||
        (a.email?.toLowerCase().includes(q) ?? false) ||
        (a.phone?.includes(q) ?? false)
      );
    });
  }, [accounts, filter, query]);

  const totalOutstanding = useMemo(
    () => accounts.reduce((s, a) => s + a.totalOwedCents, 0),
    [accounts],
  );

  const accountsWithBalance = useMemo(
    () => accounts.filter((a) => a.totalOwedCents > 0).length,
    [accounts],
  );

  if (!hydrated || !user || user.role !== "admin") return null;

  const recordPayment = async (orderId: string, amountDollars?: number) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const raw = amountDollars ?? Number.parseFloat(payInputs[orderId] ?? "0");
    if (!Number.isFinite(raw) || raw < 0) {
      setFlash("Enter a valid dollar amount.");
      return;
    }
    setBusyId(orderId);
    setFlash(null);
    const res = await recordDoorPayment(orderId, Math.round(raw * 100));
    setBusyId(null);
    setFlash(res.message ?? (res.ok ? "Saved." : "Failed."));
    if (res.ok) {
      setPayInputs((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <p className="text-sm text-muted-foreground">
        One row per customer account. Open an account to see each order, what they still owe,
        and record money received (pay-at-door). The account outstanding total updates
        automatically.
      </p>

      <div className="grid gap-4 rounded-lg border border-border bg-white p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            Total outstanding
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-900">
            {formatMoney(totalOutstanding)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            Accounts with balance
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">{accountsWithBalance}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            Customer accounts
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">{accounts.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex rounded-lg border border-border p-0.5">
          {(
            [
              ["owed", "Has balance"],
              ["all", "All accounts"],
              ["paid", "Paid up"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                filter === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="min-w-[200px] flex-1">
          <label htmlFor="account-search" className="sr-only">
            Search accounts
          </label>
          <Input
            id="account-search"
            type="search"
            placeholder="Search name, email, or phone…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {flash ? (
        <p className="rounded-md border border-primary/30 bg-brand-blue-light/50 px-3 py-2 text-sm text-foreground">
          {flash}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <p className="text-muted-foreground">
          {filter === "owed"
            ? "No accounts with an outstanding balance."
            : "No accounts match your search."}
        </p>
      ) : (
        <div className="space-y-4">
          {filtered.map((account) => (
            <CustomerAccountPanel
              key={account.customerId}
              account={account}
              defaultOpen={
                filter === "owed" &&
                account.totalOwedCents > 0 &&
                account.orders.some((o) => orderBalanceDueCents(o) > 0)
              }
              payInputs={payInputs}
              onPayInputChange={(orderId, value) =>
                setPayInputs((prev) => ({ ...prev, [orderId]: value }))
              }
              busyOrderId={busyId}
              onRecordPayment={recordPayment}
              deliveryZones={deliveryZones}
            />
          ))}
        </div>
      )}
    </div>
  );
}
