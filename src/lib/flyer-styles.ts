export type FlyerStyleId = "classic" | "modern" | "bold";

export type FlyerStyle = {
  id: FlyerStyleId;
  label: string;
  description: string;
  brandBlue: string;
  accentRed: string;
  bg: string;
  bannerText: string;
  dishText: string;
  borderRadius: number;
  cardBorder: string;
};

export const FLYER_STYLES: FlyerStyle[] = [
  {
    id: "classic",
    label: "Classic blue",
    description: "Original Culinary Tales flyer — soft cream background, blue banner.",
    brandBlue: "#4a6fa5",
    accentRed: "#c44b4b",
    bg: "#f4f2ee",
    bannerText: "#ffffff",
    dishText: "#4a6fa5",
    borderRadius: 0,
    cardBorder: "transparent",
  },
  {
    id: "modern",
    label: "Modern clean",
    description: "White cards on light grey — crisp and minimal for Instagram.",
    brandBlue: "#2c5282",
    accentRed: "#e53e3e",
    bg: "#f7fafc",
    bannerText: "#ffffff",
    dishText: "#2d3748",
    borderRadius: 16,
    cardBorder: "#e2e8f0",
  },
  {
    id: "bold",
    label: "Bold warm",
    description: "Warm terracotta accents — stands out in group chats.",
    brandBlue: "#9b4d32",
    accentRed: "#c05621",
    bg: "#faf6f2",
    bannerText: "#fff8f0",
    dishText: "#7b341e",
    borderRadius: 12,
    cardBorder: "#e8d5c4",
  },
];

export const FLYER_FAVORITE_KEY = "culinary_tales_flyer_favorite";

export function getFlyerStyle(id: FlyerStyleId): FlyerStyle {
  return FLYER_STYLES.find((s) => s.id === id) ?? FLYER_STYLES[0]!;
}

export function loadFavoriteFlyerStyle(): FlyerStyleId {
  if (typeof window === "undefined") return "classic";
  try {
    const raw = window.localStorage.getItem(FLYER_FAVORITE_KEY);
    if (raw && FLYER_STYLES.some((s) => s.id === raw)) return raw as FlyerStyleId;
  } catch {
    /* ignore */
  }
  return "classic";
}

export function saveFavoriteFlyerStyle(id: FlyerStyleId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FLYER_FAVORITE_KEY, id);
  } catch {
    /* ignore */
  }
}
