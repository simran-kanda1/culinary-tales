import type { Order } from "@/lib/types";

export function isDoorOrderPendingApproval(order: Order): boolean {
  if (order.paymentMethod !== "door") return false;
  if (order.doorApprovalStatus === "rejected") return false;
  if (order.status === "cancelled") return false;
  return (
    order.status === "pending_approval" || order.doorApprovalStatus === "pending"
  );
}

export function isDoorOrderRejected(order: Order): boolean {
  return (
    order.paymentMethod === "door" &&
    (order.doorApprovalStatus === "rejected" || order.status === "cancelled")
  );
}

/** Orders that should appear in kitchen prep / analytics counts */
export function isOrderActiveForKitchen(order: Order): boolean {
  if (order.status === "cancelled") return false;
  if (order.status === "pending_approval") return false;
  if (order.paymentMethod === "door") {
    if (order.doorApprovalStatus === "pending" || order.doorApprovalStatus === "rejected") {
      return false;
    }
    // Legacy door orders without doorApprovalStatus
    if (!order.doorApprovalStatus && order.status === "confirmed") return true;
    return order.doorApprovalStatus === "approved";
  }
  return true;
}

export function doorApprovalLabel(order: Order): string {
  if (order.paymentMethod !== "door") return "";
  if (isDoorOrderRejected(order)) return "Rejected";
  if (isDoorOrderPendingApproval(order)) return "Pending approval";
  return "Approved";
}
