import type { UserRole } from "@/lib/types";

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "admin@culinarytales.ca")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const KITCHEN_EMAILS = (
  process.env.NEXT_PUBLIC_KITCHEN_EMAILS ?? "kitchen@culinarytales.ca"
)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const DRIVER_EMAILS = (
  process.env.NEXT_PUBLIC_DRIVER_EMAILS ??
  "driver-a@culinarytales.ca,driver-b@culinarytales.ca"
)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function resolveRoleForEmail(email: string): UserRole {
  const normalized = email.trim().toLowerCase();
  if (ADMIN_EMAILS.includes(normalized)) return "admin";
  if (KITCHEN_EMAILS.includes(normalized)) return "kitchen";
  if (DRIVER_EMAILS.includes(normalized)) return "driver";
  return "customer";
}

/** Default driver assignment for new driver accounts */
export function defaultDriverAssignment(email: string): {
  assignedDeliveryDay: string;
  driverSlot: "A" | "B";
  assignedZoneId?: string;
} {
  const normalized = email.trim().toLowerCase();
  if (normalized === "driver-b@culinarytales.ca") {
    return { assignedDeliveryDay: "Sunday", driverSlot: "B", assignedZoneId: "peel" };
  }
  if (normalized === "driver-a@culinarytales.ca") {
    return { assignedDeliveryDay: "Sunday", driverSlot: "A", assignedZoneId: "peel" };
  }
  return { assignedDeliveryDay: "Sunday", driverSlot: "A" };
}

export function isAdminRole(role: UserRole | undefined): boolean {
  return role === "admin";
}

export function isKitchenRole(role: UserRole | undefined): boolean {
  return role === "kitchen";
}

export function isDriverRole(role: UserRole | undefined): boolean {
  return role === "driver";
}

export function isStaffRole(role: UserRole | undefined): boolean {
  return role === "admin" || role === "kitchen" || role === "driver";
}

export function staffHomePath(role: UserRole | undefined): string {
  if (role === "kitchen") return "/admin/analytics";
  if (role === "driver") return "/admin/driver";
  if (role === "admin") return "/admin";
  return "/account/orders";
}
