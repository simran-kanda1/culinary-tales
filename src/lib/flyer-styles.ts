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
  /** dark = navy last-call look */
  tone: "light" | "dark";
};

export const FLYER_STYLES: FlyerStyle[] = [
  {
    id: "classic",
    label: "Cream weekly",
    description: "Cream weekly flyer with circular dish photos and ORDER NOW strip.",
    brandBlue: "#002b5b",
    accentRed: "#c45c4a",
    bg: "#faf8f4",
    bannerText: "#ffffff",
    dishText: "#002b5b",
    borderRadius: 999,
    cardBorder: "#e8e4dc",
    tone: "light",
  },
  {
    id: "modern",
    label: "Flash specials",
    description: "Friday flash specials with square thumbs and strikethrough prices.",
    brandBlue: "#002b5b",
    accentRed: "#c45c4a",
    bg: "#f7f5f1",
    bannerText: "#ffffff",
    dishText: "#1a2332",
    borderRadius: 16,
    cardBorder: "#e2e8f0",
    tone: "light",
  },
  {
    id: "bold",
    label: "Last call navy",
    description: "Deep navy last-call reminder with hero photo and ORDER BY CTA.",
    brandBlue: "#002b5b",
    accentRed: "#f0e6d8",
    bg: "#002b5b",
    bannerText: "#faf8f4",
    dishText: "#ffffff",
    borderRadius: 20,
    cardBorder: "rgba(255,255,255,0.2)",
    tone: "dark",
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
