import type { Order, OrderLine } from "@/lib/types";
import { DISH_PRICE_WEEKLY_CENTS } from "@/lib/constants";
import {
  KITCHEN_CUSTOMIZATIONS,
  KITCHEN_ROUTES,
  zoneIdToRoute,
} from "@/lib/kitchen-lookups";
import { describeSideLine } from "@/lib/sides";
import { orderAmountPaidCents, orderBalanceDueCents } from "@/lib/order-payments";
import { isOrderActiveForKitchen } from "@/lib/order-approval";

export type CountRow = { label: string; count: number };

export type DishByRouteRow = {
  dish: string;
  total: number;
  byRoute: Record<string, number>;
};

export type DishPrepRow = {
  dish: string;
  count: number;
  substitution: string;
};

export type KitchenOrderLineRow = {
  orderId: string;
  orderedAt: string;
  customerName: string;
  route: string;
  address: string;
  dish: string;
  quantity: number;
  substitution: string;
};

function normalizeDish(name: string): string {
  return name.trim();
}

function dishVariantKey(line: Pick<OrderLine, "name" | "sideChoice" | "substituteDetail">): string {
  const dish = normalizeDish(line.name);
  const side = describeSideLine(line);
  const isCustomized = side && side !== "As listed" && side !== "Naan + rice";
  return isCustomized ? `${dish} [${side}]` : dish;
}

function normalizeWeekLabel(label: string): string {
  return label.trim().toUpperCase();
}

export function currentWeekLabel(): string {
  return `WEEK OF ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}`;
}

/** Orders for the active menu week; falls back to the last 7 days if none match. */
export function filterOrdersThisWeek(orders: Order[]): Order[] {
  if (orders.length === 0) return [];

  const active = orders.filter(isOrderActiveForKitchen);
  if (active.length === 0) return [];

  // Prefer the "active week" implied by the most recently ordered record.
  // This makes the UI stable in demo mode where weekLabel might not match "today".
  const latest = active.reduce((acc, o) => {
    const accT = new Date(acc.orderedAt).getTime();
    const oT = new Date(o.orderedAt).getTime();
    return oT > accT ? o : acc;
  }, active[0]);

  const latestWeek = normalizeWeekLabel(latest.weekLabel);
  const matchedByLatestWeek = active.filter(
    (o) => normalizeWeekLabel(o.weekLabel) === latestWeek,
  );
  if (matchedByLatestWeek.length > 0) return matchedByLatestWeek;

  // Fallback: last 7 days (useful if weekLabel is missing or not consistent).
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return active.filter((o) => new Date(o.orderedAt).getTime() >= cutoff);
}

export function formatOrderLinesSummary(order: Order): string {
  return order.lines
    .map((line) => {
      const side = describeSideLine(line);
      const extra =
        side && side !== "As listed" && side !== "Naan + rice" ? ` (${side})` : "";
      return `${line.quantity}× ${line.name}${extra}`;
    })
    .join("; ");
}

export function computeDishCountsByRoute(
  orders: Order[],
  routeLabel: (zoneId: string) => string,
): { routes: string[]; rows: DishByRouteRow[] } {
  const routeSet = new Set<string>();
  const dishMap = new Map<string, Map<string, number>>();

  for (const order of orders) {
    const route = routeLabel(order.zoneId);
    routeSet.add(route);
    for (const line of order.lines) {
      const dish = dishVariantKey(line);
      if (!dishMap.has(dish)) dishMap.set(dish, new Map());
      const counts = dishMap.get(dish)!;
      counts.set(route, (counts.get(route) ?? 0) + line.quantity);
    }
  }

  const routes = [...routeSet].sort((a, b) => a.localeCompare(b));
  const rows = [...dishMap.entries()]
    .map(([dish, routeCounts]) => {
      const byRoute: Record<string, number> = {};
      let total = 0;
      for (const route of routes) {
        const count = routeCounts.get(route) ?? 0;
        byRoute[route] = count;
        total += count;
      }
      return { dish, total, byRoute };
    })
    .sort((a, b) => b.total - a.total);

  return { routes, rows };
}

function substitutionLabel(line: Pick<OrderLine, "sideChoice" | "substituteDetail">): string {
  const side = describeSideLine(line);
  if (!side || side === "As listed" || side === "Naan + rice") return "—";
  return side;
}

/** Kitchen prep: dish totals with substitution column (no regions) */
export function computeDishPrepCounts(orders: Order[]): DishPrepRow[] {
  const counts = new Map<string, { count: number; substitution: string }>();

  for (const order of orders) {
    for (const line of order.lines) {
      const dish = normalizeDish(line.name);
      const sub = substitutionLabel(line);
      const key = sub === "—" ? dish : `${dish}|||${sub}`;
      const existing = counts.get(key);
      if (existing) {
        existing.count += line.quantity;
      } else {
        counts.set(key, { count: line.quantity, substitution: sub });
      }
    }
  }

  return [...counts.entries()]
    .map(([key, { count, substitution }]) => ({
      dish: key.includes("|||") ? key.split("|||")[0]! : key,
      count,
      substitution,
    }))
    .sort((a, b) => b.count - a.count);
}

/** One row per meal line — easiest for kitchen to scan */
export function expandOrdersToKitchenRows(
  orders: Order[],
  routeLabel: (zoneId: string) => string,
): KitchenOrderLineRow[] {
  const rows: KitchenOrderLineRow[] = [];

  for (const order of [...orders].sort((a, b) =>
    a.orderedAt < b.orderedAt ? -1 : 1,
  )) {
    const route = routeLabel(order.zoneId);
    const customer = order.customerName ?? order.customerId.slice(0, 8);
    const address = order.deliveryAddress ?? "—";

    for (const line of order.lines) {
      rows.push({
        orderId: order.id,
        orderedAt: order.orderedAt,
        customerName: customer,
        route,
        address,
        dish: normalizeDish(line.name),
        quantity: line.quantity,
        substitution: substitutionLabel(line),
      });
    }
  }

  return rows;
}

function customizationKey(line: Pick<OrderLine, "sideChoice" | "substituteDetail">): string {
  const text = describeSideLine(line);
  if (!text || text === "Naan + rice") return "";
  if (text.startsWith("Substitute:")) {
    return text.replace(/^Substitute:\s*/i, "").trim().toLowerCase();
  }
  return text.toLowerCase();
}

export function computeDishCounts(orders: Order[]): CountRow[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    for (const line of order.lines) {
      const key = normalizeDish(line.name);
      counts.set(key, (counts.get(key) ?? 0) + line.quantity);
    }
  }
  const rows = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  return padCountRows(rows, 12);
}

export function computeCustomizationCounts(orders: Order[]): CountRow[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    for (const line of order.lines) {
      const key = customizationKey(line);
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + line.quantity);
    }
  }
  const fromOrders = [...counts.entries()].map(([label, count]) => ({ label, count }));
  const merged = new Map<string, number>();
  for (const opt of KITCHEN_CUSTOMIZATIONS) {
    merged.set(opt, 0);
  }
  for (const row of fromOrders) {
    merged.set(row.label, (merged.get(row.label) ?? 0) + row.count);
  }
  const rows = KITCHEN_CUSTOMIZATIONS.map((label) => ({
    label,
    count: merged.get(label) ?? 0,
  }));
  return rows;
}

export function computeRouteCounts(
  orders: Order[],
  routeLabel: (zoneId: string) => string = zoneIdToRoute,
): CountRow[] {
  const counts = new Map<string, number>();
  for (const order of orders) {
    const route = routeLabel(order.zoneId);
    counts.set(route, (counts.get(route) ?? 0) + 1);
  }
  const fromOrders = [...counts.entries()].map(([label, count]) => ({ label, count }));
  if (routeLabel === zoneIdToRoute) {
    const merged = new Map<string, number>();
    for (const route of KITCHEN_ROUTES) merged.set(route, 0);
    for (const row of fromOrders) merged.set(row.label, row.count);
    return KITCHEN_ROUTES.map((label) => ({
      label,
      count: merged.get(label) ?? 0,
    }));
  }
  return fromOrders.sort((a, b) => b.count - a.count);
}

export type ProfitLossRow = {
  menuItem: string;
  meals: number;
  costPerDish: number;
  totalCost: number;
  sellingPrice: number;
  totalRevenue: number;
  profit: number;
};

export type ProfitLossSummary = {
  rows: ProfitLossRow[];
  weeklyTotalCost: number;
  weeklyTotalRevenue: number;
  otherExpenses: number;
  weeklyTotalProfit: number;
  weeklyTotalPaidFromCustomers: number;
  weeklyRevenue: number;
  actualPlusMinus: number;
};

export function computeProfitLoss(orders: Order[]): ProfitLossSummary {
  const mealsByDish = new Map<string, number>();
  let weeklyTotalPaid = 0;

  for (const order of orders) {
    const paid = orderBalanceDueCents(order) === 0;
    if (paid) weeklyTotalPaid += orderAmountPaidCents(order) || order.totalCents;

    for (const line of order.lines) {
      const key = normalizeDish(line.name);
      mealsByDish.set(key, (mealsByDish.get(key) ?? 0) + line.quantity);
    }
  }

  const sellingPrice = DISH_PRICE_WEEKLY_CENTS / 100;
  const rows: ProfitLossRow[] = [...mealsByDish.entries()]
    .map(([menuItem, meals]) => {
      const costPerDish = 0;
      const totalCost = meals * costPerDish;
      const totalRevenue = meals * sellingPrice;
      return {
        menuItem,
        meals,
        costPerDish,
        totalCost,
        sellingPrice,
        totalRevenue,
        profit: totalRevenue - totalCost,
      };
    })
    .sort((a, b) => b.meals - a.meals);

  const weeklyTotalRevenue = rows.reduce((s, r) => s + r.totalRevenue, 0);
  const weeklyTotalCost = rows.reduce((s, r) => s + r.totalCost, 0);
  const otherExpenses = 0;
  const weeklyTotalProfit = weeklyTotalRevenue - weeklyTotalCost - otherExpenses;

  return {
    rows,
    weeklyTotalCost,
    weeklyTotalRevenue,
    otherExpenses,
    weeklyTotalProfit,
    weeklyTotalPaidFromCustomers: weeklyTotalPaid / 100,
    weeklyRevenue: weeklyTotalRevenue,
    actualPlusMinus: weeklyTotalPaid / 100 - weeklyTotalRevenue,
  };
}

function padCountRows(rows: CountRow[], minRows: number): CountRow[] {
  const out = [...rows];
  while (out.length < minRows) out.push({ label: "", count: 0 });
  return out.slice(0, minRows);
}
