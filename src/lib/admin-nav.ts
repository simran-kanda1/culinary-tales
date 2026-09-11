import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  Users,
  Table2,
  BarChart3,
  Megaphone,
  Truck,
  MapPin,
  ExternalLink,
  Route,
  MessageCircle,
} from "lucide-react";
import type { UserRole } from "@/lib/types";

export type AdminNavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  exact?: boolean;
};

export const ADMIN_NAV: AdminNavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    description: "Overview, stats, and quick actions",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/menu",
    label: "Menus",
    description: "Weekly tiffin & flash items",
    icon: UtensilsCrossed,
  },
  {
    href: "/admin/orders",
    label: "Orders",
    description: "All customer orders & payment status",
    icon: ShoppingBag,
  },
  {
    href: "/admin/accounts",
    label: "Accounts",
    description: "Outstanding balances & record payments",
    icon: Users,
  },
  {
    href: "/admin/delivery-zones",
    label: "Delivery zones",
    description: "Manage areas, fees, days & map coverage",
    icon: MapPin,
  },
  {
    href: "/admin/delivery",
    label: "Delivery day",
    description: "Route map, A/B split & pay-at-door",
    icon: Truck,
  },
  {
    href: "/admin/sheet",
    label: "Order sheet",
    description: "Excel-style kitchen export",
    icon: Table2,
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    description: "Dish counts, customizations, P/L",
    icon: BarChart3,
  },
  {
    href: "/admin/broadcasts",
    label: "Broadcasts",
    description: "SMS previews & menu flyers",
    icon: Megaphone,
  },
  {
    href: "/admin/messages",
    label: "Messages",
    description: "WhatsApp inbox, tags & automations",
    icon: MessageCircle,
  },
];

export const KITCHEN_NAV: AdminNavItem[] = [
  {
    href: "/admin/analytics",
    label: "Analytics",
    description: "Meals by dish & this week's orders",
    icon: BarChart3,
    exact: true,
  },
];

export const DRIVER_NAV: AdminNavItem[] = [
  {
    href: "/admin/driver",
    label: "My route",
    description: "Next stop, navigate & mark delivered",
    icon: Route,
    exact: true,
  },
];

export const ADMIN_SITE_LINK = {
  href: "/menu",
  label: "View customer site",
  icon: ExternalLink,
};

export function navForRole(role: UserRole | undefined): AdminNavItem[] {
  if (role === "kitchen") return KITCHEN_NAV;
  if (role === "driver") return DRIVER_NAV;
  return ADMIN_NAV;
}

export function adminNavActive(pathname: string, item: AdminNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function adminPageTitle(pathname: string, role?: UserRole): string {
  const items = navForRole(role);
  const item = items.find((n) => adminNavActive(pathname, n));
  if (item) return item.label;
  if (role === "kitchen") return "Kitchen";
  if (role === "driver") return "Driver";
  return "Admin";
}
