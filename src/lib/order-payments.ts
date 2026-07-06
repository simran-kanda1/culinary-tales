import type { Order, User } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { isDoorOrderPendingApproval } from "@/lib/order-approval";

/** Amount collected toward this order (cents) */
export function orderAmountPaidCents(order: Order): number {
  if (isDoorOrderPendingApproval(order)) return 0;
  if (order.paymentMethod === "stripe") {
    return order.stripeStatus === "paid" ? order.totalCents : 0;
  }
  if (typeof order.amountPaidCents === "number") return order.amountPaidCents;
  if (order.doorMarkedPaid) return order.totalCents;
  return 0;
}

export function orderBalanceDueCents(order: Order): number {
  return Math.max(0, order.totalCents - orderAmountPaidCents(order));
}

export function isOrderFullyPaid(order: Order): boolean {
  return orderBalanceDueCents(order) === 0;
}

export type OrderPaymentStatus = {
  label: string;
  tone: "paid" | "door" | "partial" | "pending" | "overdue";
  methodLabel: string;
};

export function orderPaymentStatus(order: Order): OrderPaymentStatus {
  if (isDoorOrderPendingApproval(order)) {
    return {
      label: "Awaiting admin approval — pay at door not confirmed yet",
      tone: "pending",
      methodLabel: "Pay at door",
    };
  }
  if (order.paymentMethod === "door" && order.doorApprovalStatus === "rejected") {
    return {
      label: "Pay at door request declined",
      tone: "overdue",
      methodLabel: "Pay at door",
    };
  }
  if (order.paymentMethod === "stripe") {
    if (order.stripeStatus === "paid") {
      return { label: "Paid online", tone: "paid", methodLabel: "Stripe" };
    }
    return {
      label: "Pay online — not completed",
      tone: "pending",
      methodLabel: "Stripe (pending)",
    };
  }

  const due = orderBalanceDueCents(order);
  const paid = orderAmountPaidCents(order);

  if (due === 0) {
    return { label: "Paid at door", tone: "paid", methodLabel: "Pay at door" };
  }
  if (paid > 0) {
    return {
      label: `Partial — ${formatMoney(due)} still owed`,
      tone: "partial",
      methodLabel: "Pay at door",
    };
  }
  return {
    label: `Collect ${formatMoney(due)} at door`,
    tone: "overdue",
    methodLabel: "Pay at door",
  };
}

export function customerOutstandingCents(orders: Order[], customerId: string): number {
  return orders
    .filter((o) => o.customerId === customerId)
    .reduce((sum, o) => sum + orderBalanceDueCents(o), 0);
}

export type CustomerDeliveryGroup = {
  customerId: string;
  customerName: string;
  phone?: string;
  seniorProgram?: boolean;
  orders: Order[];
  totalOwedCents: number;
  oldestOwedAt: string | null;
};

export function groupOrdersByCustomer(
  orders: Order[],
  customerMeta: Map<string, { name: string; phone?: string; seniorProgram?: boolean }>,
): CustomerDeliveryGroup[] {
  const byCustomer = new Map<string, Order[]>();

  for (const order of orders) {
    const list = byCustomer.get(order.customerId) ?? [];
    list.push(order);
    byCustomer.set(order.customerId, list);
  }

  const groups: CustomerDeliveryGroup[] = [];

  for (const [customerId, customerOrders] of byCustomer) {
    const sorted = [...customerOrders].sort((a, b) =>
      a.orderedAt < b.orderedAt ? -1 : 1,
    );
    const owedOrders = sorted.filter((o) => orderBalanceDueCents(o) > 0);
    const meta = customerMeta.get(customerId);
    groups.push({
      customerId,
      customerName: meta?.name ?? sorted[0]?.customerName ?? customerId,
      phone: meta?.phone,
      seniorProgram: meta?.seniorProgram,
      orders: sorted,
      totalOwedCents: customerOutstandingCents(sorted, customerId),
      oldestOwedAt: owedOrders[0]?.orderedAt ?? null,
    });
  }

  return groups.sort((a, b) => {
    if (b.totalOwedCents !== a.totalOwedCents) return b.totalOwedCents - a.totalOwedCents;
    return a.customerName.localeCompare(b.customerName);
  });
}

export function formatOrderLinesSummary(order: Order): string {
  return order.lines
    .map((l) => `${l.quantity}× ${l.name}`)
    .join(", ");
}

export type CustomerAccountSummary = CustomerDeliveryGroup & {
  email?: string;
};

/** All customer accounts with orders rolled up and outstanding totals */
export function buildCustomerAccountSummaries(
  customers: User[],
  orders: Order[],
): CustomerAccountSummary[] {
  const meta = new Map<
    string,
    { name: string; phone?: string; seniorProgram?: boolean; email?: string }
  >();
  for (const c of customers) {
    if (c.role !== "customer") continue;
    meta.set(c.id, {
      name: c.name,
      phone: c.phone,
      seniorProgram: c.seniorProgram,
      email: c.email,
    });
  }

  const fromOrders = groupOrdersByCustomer(orders, meta);
  const byId = new Map(fromOrders.map((g) => [g.customerId, g]));

  const summaries: CustomerAccountSummary[] = [];

  for (const c of customers) {
    if (c.role !== "customer") continue;
    const group = byId.get(c.id);
    if (group) {
      summaries.push({ ...group, email: c.email });
      byId.delete(c.id);
    } else {
      summaries.push({
        customerId: c.id,
        customerName: c.name,
        email: c.email,
        phone: c.phone,
        seniorProgram: c.seniorProgram,
        orders: [],
        totalOwedCents: 0,
        oldestOwedAt: null,
      });
    }
  }

  for (const group of byId.values()) {
    summaries.push(group);
  }

  return summaries.sort((a, b) => {
    if (b.totalOwedCents !== a.totalOwedCents) return b.totalOwedCents - a.totalOwedCents;
    return a.customerName.localeCompare(b.customerName);
  });
}
