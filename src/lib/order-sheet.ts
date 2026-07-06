import type { Order, OrderLine } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { zoneIdToRoute } from "@/lib/kitchen-lookups";
import { describeSideLine } from "@/lib/sides";
import { orderAmountPaidCents, orderBalanceDueCents } from "@/lib/order-payments";

export type OrderSheetRow = {
  orderId: string;
  customer: string;
  customerSubline?: string;
  dish: string;
  dishQty: number;
  customization: string;
  customizationQty: number | "";
  route: string;
  /** Shown once per customer group (last row of order) */
  totalPaid: string;
  isFirstRowOfCustomer: boolean;
  isLastRowOfCustomer: boolean;
  rowSpanCustomer: number;
};

function formatTotalPaidCell(order: Order): string {
  const paid = orderAmountPaidCents(order);
  const due = orderBalanceDueCents(order);
  if (paid > 0 && due > 0) {
    return `${formatMoney(paid)} paid · OWES ${formatMoney(due)}`;
  }
  if (due > 0) return `OWES ${formatMoney(due)}`;
  if (paid > 0) return formatMoney(paid);
  return "";
}

function customizationForLine(line: OrderLine): string {
  const text = describeSideLine(line);
  if (text === "Naan + rice" || text.startsWith("Default")) return "";
  if (text.startsWith("Substitute:")) {
    return text.replace(/^Substitute:\s*/i, "").trim();
  }
  return text.toLowerCase();
}

export function ordersToSheetRows(orders: Order[]): OrderSheetRow[] {
  const rows: OrderSheetRow[] = [];

  for (const order of orders) {
    const paidCell = formatTotalPaidCell(order);
    const customerName = order.customerName ?? order.customerId;
    const subline = order.deliveryAddress?.trim();
    const route = zoneIdToRoute(order.zoneId);
    const lineCount = order.lines.length;

    order.lines.forEach((line, idx) => {
      rows.push({
        orderId: order.id,
        customer: customerName,
        customerSubline: idx === 0 ? subline : undefined,
        dish: line.name,
        dishQty: line.quantity,
        customization: customizationForLine(line),
        customizationQty: "",
        route,
        totalPaid: idx === lineCount - 1 ? paidCell : "",
        isFirstRowOfCustomer: idx === 0,
        isLastRowOfCustomer: idx === lineCount - 1,
        rowSpanCustomer: lineCount,
      });
    });
  }

  return rows;
}
