/** Kitchen route labels — matches the Excel “Routes” dropdown */
export const KITCHEN_ROUTES = [
  "Downtown",
  "Peel",
  "Rhill",
  "Mummy",
  "East",
  "Ict",
  "Home",
  "?",
] as const;

export type KitchenRoute = (typeof KITCHEN_ROUTES)[number];

/** Customization options from the Excel lookup sheet */
export const KITCHEN_CUSTOMIZATIONS = [
  "rice",
  "naan",
  "mani",
  "3pc mani",
  "rotla",
  "paratha",
  "bread",
  "white meat",
  "brown rice",
  "mild",
  "dark (leg)",
  "15pc extra mani",
] as const;

export type KitchenCustomization = (typeof KITCHEN_CUSTOMIZATIONS)[number];

/** Map site delivery zone ids → kitchen route label */
export const ZONE_TO_ROUTE: Record<string, KitchenRoute> = {
  peel: "Peel",
  toronto: "Downtown",
  mississauga: "Rhill",
};

export function zoneIdToRoute(zoneId: string): KitchenRoute {
  return ZONE_TO_ROUTE[zoneId] ?? "?";
}
