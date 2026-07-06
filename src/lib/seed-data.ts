import type { MenuItem, Order, User } from "./types";
import { enrichMenuItems } from "./menu-defaults";
import { DISH_PRICE_WEEKLY_CENTS } from "./constants";

export const SEED_USERS: User[] = [
  {
    id: "u-admin",
    email: "admin@culinarytales.ca",
    name: "Kitchen Admin",
    role: "admin",
    balanceOwed: 0,
  },
  {
    id: "u-kitchen",
    email: "kitchen@culinarytales.ca",
    name: "Kitchen Staff",
    role: "kitchen",
    balanceOwed: 0,
  },
  {
    id: "u-driver-a",
    email: "driver-a@culinarytales.ca",
    name: "Driver A (Peel)",
    role: "driver",
    balanceOwed: 0,
    phone: "647-555-0101",
    assignedDeliveryDay: "Sunday",
    driverSlot: "A",
    assignedZoneId: "peel",
  },
  {
    id: "u-driver-b",
    email: "driver-b@culinarytales.ca",
    name: "Driver B (Peel)",
    role: "driver",
    balanceOwed: 0,
    phone: "647-555-0102",
    assignedDeliveryDay: "Sunday",
    driverSlot: "B",
    assignedZoneId: "peel",
  },
  {
    id: "u-1",
    email: "amma@example.com",
    name: "Amma K.",
    role: "customer",
    balanceOwed: 26,
    seniorProgram: false,
    deliveryAddress: "42 Lakeshore Blvd, Unit 12, Mississauga, ON L5H 2N8, Canada",
    savedAddresses: [
      {
        id: "addr-home",
        label: "Home — Lakeshore",
        line1: "42 Lakeshore Blvd",
        line2: "Unit 12",
        city: "Mississauga",
        province: "ON",
        postalCode: "L5H 2N8",
        country: "Canada",
        isDefault: true,
      },
    ],
  },
  {
    id: "u-2",
    email: "senior@example.com",
    name: "Harjit Singh",
    role: "customer",
    seniorProgram: true,
    balanceOwed: 0,
  },
];

const RAW_WEEKLY: MenuItem[] = [
  {
    id: "m1",
    name: "Butter Chicken & Jeera Rice",
    description: "Tomato-butter gravy, tender chicken, fragrant cumin rice.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: ["Chef pick"],
    imagePrompt:
      "Butter chicken curry in a copper bowl, jeera rice, naan on wooden board, restaurant lighting",
    includedSides: "Garlic naan + jeera rice included",
    substituteHint:
      "Swap naan for butter roti, extra rice, or a cucumber salad — note below.",
  },
  {
    id: "m2",
    name: "Chana Masala Bowl",
    description: "Slow-cooked chickpeas, ginger, and kasuri methi.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: ["Vegetarian"],
    imagePrompt:
      "Chana masala chickpea curry, bowl, cilantro garnish, Indian homestyle, steam",
    includedSides: "Garlic naan + basmati rice included",
    substituteHint:
      "Roti instead of naan, double rice, or extra pickle — tell us what you prefer.",
  },
  {
    id: "m3",
    name: "Saag Paneer",
    description: "Mustard greens, spinach, and house paneer.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: ["Vegetarian"],
    imagePrompt:
      "Saag paneer with cubes of paneer, creamy green spinach curry, naan side",
    includedSides: "Garlic naan + jeera rice included",
    substituteHint:
      "Gluten-free rice only, or swap paneer for tofu — mention in substitute notes.",
  },
  {
    id: "m4",
    name: "Beef Keema Matar",
    description: "Spiced minced beef with peas — homestyle finish.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    imagePrompt:
      "Keema matar minced beef curry with peas, Indian spices, bowl, naan",
    includedSides: "Garlic naan + jeera rice included",
    substituteHint:
      "Extra veg, roti trio, or skip rice for extra naan — we’ll pack what you pick.",
  },
  {
    id: "m5",
    name: "Tandoori Salmon + Salad",
    description: "Yogurt-marinated salmon, cucumber-dill salad.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: ["Pescatarian"],
    imagePrompt:
      "Tandoori salmon fillet, char marks, yogurt marinade, fresh salad, platter",
    includedSides: "Garlic naan + jeera rice included",
    substituteHint:
      "Salad-forward box, extra greens instead of rice, or rice-only — specify below.",
  },
  {
    id: "m6",
    name: "Dal Makhani",
    description: "Creamy black lentils, overnight simmer.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: ["Vegetarian"],
    imagePrompt:
      "Dal makhani creamy black lentils in black bowl, butter swirl, naan",
    includedSides: "Garlic naan + jeera rice included",
    substituteHint:
      "Need mild? Extra raita instead of naan? Write it in substitute notes.",
  },
  {
    id: "m7",
    name: "Chicken Biryani (Single)",
    description: "Layered basmati, raita on the side.",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    imagePrompt:
      "Hyderabadi chicken biryani in clay pot, fried onion, raita bowl, saffron rice",
    includedSides: "Raita + naan included (biryani is rice-forward)",
    substituteHint:
      "Extra raita, skip naan for salad, or double naan — tell us your combo.",
  },
];

export const SEED_WEEKLY_MENU: MenuItem[] = enrichMenuItems(RAW_WEEKLY);

const RAW_FLASH: MenuItem[] = [
  {
    id: "f1",
    name: "Flash: Paneer Tikka Wrap",
    description: "Two wraps, mint chutney, pickled onion.",
    priceCents: 1100,
    tags: ["Flash"],
    imagePrompt:
      "Paneer tikka wrap, grilled paneer, mint chutney, foil wrap, street food style",
    includedSides: "Wraps include chutney + pickled onion (no separate naan/rice tray)",
    substituteHint:
      "Want it mild or extra spicy? Extra chutney? Note below — we’ll adjust.",
  },
  {
    id: "f2",
    name: "Flash: Lamb Curry (Pint)",
    description: "Rich onion-tomato curry, enough for two modest meals.",
    priceCents: 1800,
    tags: ["Flash"],
    imagePrompt:
      "Lamb curry rich gravy, copper bowl, cilantro, homestyle Indian",
    includedSides: "Garlic naan + jeera rice included (pint of curry)",
    substituteHint:
      "Roti pack instead of naan, or rice-only — kitchen packs to your note.",
  },
];

export const SEED_FLASH_MENU: MenuItem[] = enrichMenuItems(RAW_FLASH);

export const SEED_ORDERS: Order[] = [
  {
    id: "ord-101",
    customerId: "u-1",
    weekLabel: "Week of May 12",
    zoneId: "peel",
    paymentMethod: "door",
    doorApprovalStatus: "approved",
    doorMarkedPaid: false,
    amountPaidCents: 0,
    subtotalCents: DISH_PRICE_WEEKLY_CENTS * 4,
    deliveryFeeCents: 500,
    taxCents: 741,
    totalCents: DISH_PRICE_WEEKLY_CENTS * 4 + 500 + 741,
    status: "delivered",
    orderedAt: "2026-05-10T16:22:00.000Z",
    lines: [
      {
        menuItemId: "m1",
        name: "Butter Chicken & Jeera Rice",
        quantity: 2,
        unitPriceCents: DISH_PRICE_WEEKLY_CENTS,
        sideChoice: "naan_and_rice",
      },
      {
        menuItemId: "m2",
        name: "Chana Masala Bowl",
        quantity: 2,
        unitPriceCents: DISH_PRICE_WEEKLY_CENTS,
        sideChoice: "rice_only",
      },
    ],
    notes: "Ring doorbell twice.",
  },
  {
    id: "ord-102",
    customerId: "u-1",
    weekLabel: "Week of May 19",
    zoneId: "peel",
    paymentMethod: "stripe",
    stripeStatus: "pending",
    subtotalCents: DISH_PRICE_WEEKLY_CENTS * 3,
    deliveryFeeCents: 500,
    taxCents: 572,
    totalCents: DISH_PRICE_WEEKLY_CENTS * 3 + 500 + 572,
    status: "confirmed",
    orderedAt: "2026-05-13T19:05:00.000Z",
    lines: [
      {
        menuItemId: "m3",
        name: "Saag Paneer",
        quantity: 3,
        unitPriceCents: DISH_PRICE_WEEKLY_CENTS,
        sideChoice: "substitute",
        substituteDetail: "Extra salad instead of naan",
      },
    ],
  },
  {
    id: "ord-201",
    customerId: "u-2",
    weekLabel: "Week of May 12",
    zoneId: "toronto",
    paymentMethod: "door",
    doorApprovalStatus: "approved",
    doorMarkedPaid: true,
    subtotalCents: DISH_PRICE_WEEKLY_CENTS * 3,
    deliveryFeeCents: 500,
    taxCents: 572,
    totalCents: DISH_PRICE_WEEKLY_CENTS * 3 + 500 + 572,
    status: "delivered",
    orderedAt: "2026-05-09T14:40:00.000Z",
    lines: [
      {
        menuItemId: "m6",
        name: "Dal Makhani",
        quantity: 3,
        unitPriceCents: DISH_PRICE_WEEKLY_CENTS,
        sideChoice: "naan_only",
      },
    ],
    notes: "Senior program — gentle knock.",
  },
];

export const DEMO_PASSWORDS: Record<string, string> = {
  "admin@culinarytales.ca": "admin123",
  "kitchen@culinarytales.ca": "kitchen123",
  "driver-a@culinarytales.ca": "driver123",
  "driver-b@culinarytales.ca": "driver123",
  "amma@example.com": "customer123",
  "senior@example.com": "senior123",
};
