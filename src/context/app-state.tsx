"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/context/auth-provider";
import type {
  BroadcastLogEntry,
  DeliveryZone,
  MenuItem,
  Order,
  OrderCartLine,
  OrderLine,
  User,
} from "@/lib/types";
import { SCHEDULE_COPY } from "@/lib/constants";
import { DEFAULT_DELIVERY_ZONES, normalizeDeliveryZones } from "@/lib/delivery-zone-config";
import { resolveZoneForCity } from "@/lib/delivery-zones";
import { isServiceableRegion, serviceAreaMessage } from "@/lib/delivery-address";
import { enrichMenuItems } from "@/lib/menu-defaults";
import { computeOrderTotals, deliveryFeeForZone } from "@/lib/order-totals";
import {
  SEED_FLASH_MENU,
  SEED_ORDERS,
  SEED_WEEKLY_MENU,
  SEED_USERS,
  DEMO_PASSWORDS,
} from "@/lib/seed-data";
import {
  addBroadcast,
  fetchBroadcasts,
  fetchFlyerArchive,
  fetchMenus,
  saveFlashMenu,
  saveOrder,
  saveWeeklyMenu,
  updateOrder,
  updateUserProfile,
  fetchCustomerUsers,
  fetchDeliveryZones,
  saveDeliveryZones,
  subscribeMenus,
  subscribeOrders,
  subscribeCustomerOrders,
  subscribeBroadcasts,
} from "@/lib/firestore-db";
import {
  customerOutstandingCents,
  orderAmountPaidCents,
} from "@/lib/order-payments";
import { isFirebaseConfigured } from "@/lib/firebase";
import { generateAndStoreMenuFlyer } from "@/lib/menu-flyer-client";
import { isFlashMenuDay } from "@/lib/flash-schedule";
import { validateOrderPlacement } from "@/lib/order-schedule";
import { ordersForDriver } from "@/lib/driver-routes";
import { mergeBroadcasts } from "@/lib/broadcast-merge";
import {
  fridayFlashLabel,
  thursdayDeadlineLabel,
  weekKeyFromDate,
  weekLabelFromDate,
} from "@/lib/flyer-week";
import type { DeliveryAddressFields } from "@/lib/delivery-address";
import { formatDeliveryAddress } from "@/lib/delivery-address";
import {
  getSavedAddressesForUser,
  removeSavedAddress,
  savedToFields,
  upsertSavedAddress,
} from "@/lib/saved-delivery-addresses";
import type { SavedDeliveryAddress } from "@/lib/types";

const STORAGE_KEY = "culinary_tales_app_v1";
const SESSION_KEY = "culinary_tales_session_v1";

type Persisted = {
  weeklyMenu: MenuItem[];
  flashMenu: MenuItem[];
  orders: Order[];
  broadcasts: BroadcastLogEntry[];
  deliveryZones: DeliveryZone[];
  /** Demo-mode saved addresses keyed by user id */
  demoAddressBook?: Record<string, SavedDeliveryAddress[]>;
};

const defaultPersisted = (): Persisted => ({
  weeklyMenu: enrichMenuItems(SEED_WEEKLY_MENU),
  flashMenu: enrichMenuItems(SEED_FLASH_MENU),
  orders: SEED_ORDERS,
  broadcasts: [],
  deliveryZones: DEFAULT_DELIVERY_ZONES,
});

function loadPersisted(): Persisted {
  if (typeof window === "undefined") return defaultPersisted();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPersisted();
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    const weeklySrc =
      parsed.weeklyMenu && parsed.weeklyMenu.length > 0
        ? (parsed.weeklyMenu as MenuItem[])
        : SEED_WEEKLY_MENU;
    const flashSrc =
      parsed.flashMenu && parsed.flashMenu.length > 0
        ? (parsed.flashMenu as MenuItem[])
        : SEED_FLASH_MENU;
    return {
      weeklyMenu: enrichMenuItems(weeklySrc),
      flashMenu: enrichMenuItems(flashSrc),
      orders: parsed.orders?.length ? parsed.orders : SEED_ORDERS,
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
      deliveryZones: normalizeDeliveryZones(parsed.deliveryZones),
      demoAddressBook:
        parsed.demoAddressBook && typeof parsed.demoAddressBook === "object"
          ? parsed.demoAddressBook
          : undefined,
    };
  } catch {
    return defaultPersisted();
  }
}

function loadSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

type AppStateContextValue = {
  hydrated: boolean;
  user: User | null;
  weeklyMenu: MenuItem[];
  flashMenu: MenuItem[];
  visibleFlashMenu: MenuItem[];
  isFlashMenuVisible: boolean;
  orders: Order[];
  broadcasts: BroadcastLogEntry[];
  deliveryZones: DeliveryZone[];
  setDeliveryZones: (zones: DeliveryZone[]) => void;
  /** Demo-only login when Firebase env is missing */
  demoLogin: (email: string, password: string) => { ok: boolean; message?: string };
  logout: () => void;
  setWeeklyMenu: (items: MenuItem[]) => void;
  setFlashMenu: (items: MenuItem[]) => void;
  sendWeeklyMenuBroadcast: () => void;
  sendFlashMenuBroadcast: () => void;
  publishWeeklyMenuWithFlyer: (style?: import("@/lib/flyer-styles").FlyerStyleId) => Promise<{
    ok: boolean;
    message?: string;
    imageUrl?: string;
  }>;
  publishFlashMenuWithFlyer: (style?: import("@/lib/flyer-styles").FlyerStyleId) => Promise<{
    ok: boolean;
    message?: string;
    imageUrl?: string;
  }>;
  generateLastCallFlyer: (
    kind: "weekly" | "flash",
    style?: import("@/lib/flyer-styles").FlyerStyleId,
  ) => Promise<{ ok: boolean; message?: string; imageUrl?: string }>;
  placeOrder: (input: {
    lines: OrderCartLine[];
    deliveryAddress: string;
    deliveryCity: string;
    deliveryProvince?: string;
    deliveryCountry?: string;
    paymentMethod: Order["paymentMethod"];
    weekLabel?: string;
    notes?: string;
  }) => Promise<{ ok: boolean; message?: string; orderId?: string }>;
  myOrders: Order[];
  /** Customer profiles for admin delivery / balances */
  customers: User[];
  recordDoorPayment: (
    orderId: string,
    amountPaidCents: number,
  ) => Promise<{ ok: boolean; message?: string }>;
  reviewDoorOrder: (
    orderId: string,
    decision: "approve" | "reject",
  ) => Promise<{ ok: boolean; message?: string }>;
  confirmDelivery: (orderId: string) => Promise<{ ok: boolean; message?: string }>;
  saveDeliveryAddress: (
    fields: DeliveryAddressFields,
  ) => Promise<{ ok: boolean; message?: string }>;
  removeSavedDeliveryAddress: (
    addressId: string,
  ) => Promise<{ ok: boolean; message?: string }>;
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function broadcastWeekKey() {
  return weekKeyFromDate();
}

function buildLines(
  lines: OrderCartLine[],
  catalog: MenuItem[],
  flashIds: Set<string>,
): { lines: OrderLine[]; subtotalCents: number } | { error: string } {
  const orderLines: OrderLine[] = [];
  let subtotalCents = 0;
  for (const cl of lines) {
    if (cl.quantity <= 0) continue;
    const item = catalog.find((m) => m.id === cl.menuItemId);
    if (!item) return { error: "One or more dishes are no longer on the menu." };
    const isFlash = flashIds.has(item.id);
    if (!isFlash && cl.sideChoice === "substitute") {
      const detail = cl.substituteDetail?.trim() ?? "";
      if (!detail || detail === "__other__" || detail.length < 2) {
        return {
          error:
            "Pick a substitution option for each meal marked “Substitute” (or describe under Other).",
        };
      }
    }
    orderLines.push({
      menuItemId: item.id,
      name: item.name,
      quantity: cl.quantity,
      unitPriceCents: item.priceCents,
      sideChoice: isFlash ? "naan_and_rice" : cl.sideChoice,
      ...(!isFlash && cl.sideChoice === "substitute"
        ? { substituteDetail: cl.substituteDetail?.trim() }
        : {}),
    });
    subtotalCents += item.priceCents * cl.quantity;
  }
  if (!orderLines.length) return { error: "Your cart is empty." };
  return { lines: orderLines, subtotalCents };
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const { profile, authLoading, logout: authLogout, firebaseReady, refreshProfile } =
    useAuth();
  const [hydrated, setHydrated] = useState(false);
  const [demoUserId, setDemoUserId] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<Persisted>(defaultPersisted);
  const [customers, setCustomers] = useState<User[]>(
    SEED_USERS.filter((u) => u.role === "customer"),
  );

  const useFirebase = firebaseReady && isFirebaseConfigured();

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!useFirebase) {
        setPersisted(loadPersisted());
        setDemoUserId(loadSessionUserId());
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [useFirebase]);

  useEffect(() => {
    if (!hydrated || !useFirebase || authLoading) return;

    let cancelled = false;
    const role = profile?.role;

    (async () => {
      try {
        const [menus, zones] = await Promise.all([fetchMenus(), fetchDeliveryZones()]);
        if (cancelled) return;
        const [remoteBroadcasts, flyerArchive] =
          role === "admin"
            ? await Promise.all([fetchBroadcasts(), fetchFlyerArchive()])
            : [[], []];
        const customerList = role === "admin" ? await fetchCustomerUsers() : [];
        if (customerList.length) setCustomers(customerList);
        setPersisted((p) => ({
          ...p,
          weeklyMenu: menus.weeklyMenu,
          flashMenu: menus.flashMenu,
          deliveryZones: normalizeDeliveryZones(zones),
          broadcasts:
            role === "admin"
              ? mergeBroadcasts(
                  mergeBroadcasts(remoteBroadcasts, flyerArchive),
                  p.broadcasts,
                )
              : p.broadcasts,
        }));
      } catch {
        /* fall back to seed data already in state */
      }
    })();

    const unsubMenus = subscribeMenus((menus) => {
      setPersisted((p) => ({
        ...p,
        weeklyMenu: menus.weeklyMenu,
        flashMenu: menus.flashMenu,
      }));
    });

    let unsubOrders: (() => void) | undefined;
    let unsubBroadcasts: (() => void) | undefined;
    if (role === "admin" || role === "kitchen" || role === "driver") {
      unsubOrders = subscribeOrders(
        (orders) => setPersisted((p) => ({ ...p, orders })),
        () => {
          /* permission denied — keep local/seed orders */
        },
      );
    } else if (role === "customer" && profile?.id) {
      unsubOrders = subscribeCustomerOrders(
        profile.id,
        (orders) => setPersisted((p) => ({ ...p, orders })),
        () => {
          /* keep existing */
        },
      );
    }

    if (role === "admin") {
      unsubBroadcasts = subscribeBroadcasts(
        (remote) => {
          setPersisted((p) => ({
            ...p,
            broadcasts: mergeBroadcasts(remote, p.broadcasts),
          }));
        },
        () => {
          /* keep local archive */
        },
      );
    }

    return () => {
      cancelled = true;
      unsubMenus();
      unsubOrders?.();
      unsubBroadcasts?.();
    };
  }, [hydrated, useFirebase, authLoading, profile?.id, profile?.role]);

  useEffect(() => {
    if (!hydrated || useFirebase) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  }, [hydrated, persisted, useFirebase]);

  const user = useMemo(() => {
    let base: User | null = null;
    if (useFirebase) base = profile;
    else if (demoUserId) base = SEED_USERS.find((u) => u.id === demoUserId) ?? null;
    if (!base) return null;
    const book = persisted.demoAddressBook?.[base.id];
    if (book?.length) {
      const def = book.find((a) => a.isDefault) ?? book[0];
      return {
        ...base,
        savedAddresses: book,
        deliveryAddress: formatDeliveryAddress(savedToFields(def)),
      };
    }
    return base;
  }, [useFirebase, profile, demoUserId, persisted.demoAddressBook]);

  const [isFlashMenuVisible, setIsFlashMenuVisible] = useState(() =>
    typeof window !== "undefined" ? isFlashMenuDay() : false,
  );

  useEffect(() => {
    const refresh = () => setIsFlashMenuVisible(isFlashMenuDay());
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const visibleFlashMenu = useMemo(
    () => (isFlashMenuVisible ? persisted.flashMenu : []),
    [isFlashMenuVisible, persisted.flashMenu],
  );

  const flashIds = useMemo(
    () => new Set(visibleFlashMenu.map((m) => m.id)),
    [visibleFlashMenu],
  );

  const myOrders = useMemo(() => {
    if (!user || user.role !== "customer") return [];
    return persisted.orders
      .filter((o) => o.customerId === user.id)
      .sort((a, b) => (a.orderedAt < b.orderedAt ? 1 : -1));
  }, [persisted.orders, user]);

  const demoLogin = useCallback((email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const found = SEED_USERS.find((u) => u.email.toLowerCase() === normalized);
    if (!found) return { ok: false, message: "No account found for that email." };
    const expected = DEMO_PASSWORDS[found.email.toLowerCase()];
    if (!expected || password !== expected) {
      return {
        ok: false,
        message: "Incorrect password (demo credentials are on the login page).",
      };
    }
    setDemoUserId(found.id);
    try {
      window.sessionStorage.setItem(SESSION_KEY, found.id);
    } catch {
      /* ignore */
    }
    return { ok: true as const };
  }, []);

  const logout = useCallback(() => {
    if (useFirebase) {
      void authLogout();
    } else {
      setDemoUserId(null);
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [useFirebase, authLogout]);

  const setWeeklyMenu = useCallback(
    (items: MenuItem[]) => {
      const next = enrichMenuItems(items);
      setPersisted((p) => ({ ...p, weeklyMenu: next }));
      if (useFirebase) void saveWeeklyMenu(next);
    },
    [useFirebase],
  );

  const setDeliveryZones = useCallback(
    (zones: DeliveryZone[]) => {
      const normalized = normalizeDeliveryZones(zones);
      setPersisted((p) => ({ ...p, deliveryZones: normalized }));
      if (useFirebase) void saveDeliveryZones(normalized);
    },
    [useFirebase],
  );

  const setFlashMenu = useCallback(
    (items: MenuItem[]) => {
      const next = enrichMenuItems(items);
      setPersisted((p) => ({ ...p, flashMenu: next }));
      if (useFirebase) void saveFlashMenu(next);
    },
    [useFirebase],
  );

  const sendWeeklyMenuBroadcast = useCallback(() => {
    const titles = persisted.weeklyMenu.map((m) => m.name).join(" • ");
    const entry: BroadcastLogEntry = {
      id: uid("bc"),
      kind: "weekly_menu",
      sentAt: new Date().toISOString(),
      channel: "sms_whatsapp_stub",
      recipientCount: 128,
      preview: `Weekly Tiffin — starting from $13/dish. This week: ${titles.slice(0, 220)}${titles.length > 220 ? "…" : ""}`,
    };
    setPersisted((p) => ({ ...p, broadcasts: [entry, ...p.broadcasts] }));
    if (useFirebase) {
      const { id, ...rest } = entry;
      void addBroadcast(rest);
    }
  }, [persisted.weeklyMenu, useFirebase]);

  const sendFlashMenuBroadcast = useCallback(() => {
    const titles = persisted.flashMenu
      .map((m) => `${m.name} ($${(m.priceCents / 100).toFixed(2)})`)
      .join(" | ");
    const entry: BroadcastLogEntry = {
      id: uid("bc"),
      kind: "flash_menu",
      sentAt: new Date().toISOString(),
      channel: "sms_whatsapp_stub",
      recipientCount: 94,
      preview: `Flash menu (limited, no substitutions): ${titles}`,
    };
    setPersisted((p) => ({ ...p, broadcasts: [entry, ...p.broadcasts] }));
    if (useFirebase) {
      const { id, ...rest } = entry;
      void addBroadcast(rest);
    }
  }, [persisted.flashMenu, useFirebase]);

  const publishWeeklyMenuWithFlyer = useCallback(async (style?: import("@/lib/flyer-styles").FlyerStyleId) => {
    if (useFirebase) {
      try {
        await saveWeeklyMenu(persisted.weeklyMenu);
      } catch {
        return { ok: false as const, message: "Could not save menu to Firestore." };
      }
    }
    const weekLabel = weekLabelFromDate();
    const gen = await generateAndStoreMenuFlyer("weekly", persisted.weeklyMenu, {
      variant: "menu",
      weekLabel: weekLabel.toUpperCase(),
      orderDeadline: `${thursdayDeadlineLabel()}, 9:00 PM`,
      deliveryDates: "Peel Sun · Toronto Tue · West GTA Mon",
      style,
    });
    if (!gen.ok) {
      return {
        ok: true as const,
        message: `Menu is live. Flyer skipped: ${gen.message ?? "generator unavailable"}`,
      };
    }

    const entry: BroadcastLogEntry = {
      id: uid("bc"),
      kind: "weekly_menu",
      sentAt: new Date().toISOString(),
      weekKey: broadcastWeekKey(),
      channel: "generated_flyer",
      recipientCount: 0,
      preview: `Weekly flyer generated — ${persisted.weeklyMenu.map((m) => m.name).join(", ")}`,
      imageUrl: gen.downloadUrl,
      storagePath: gen.storagePath,
    };
    setPersisted((p) => ({ ...p, broadcasts: [entry, ...p.broadcasts] }));
    if (useFirebase) {
      const { id, ...rest } = entry;
      void addBroadcast(rest);
    }
    return {
      ok: true as const,
      imageUrl: gen.downloadUrl ?? gen.previewUrl,
      message: gen.message,
    };
  }, [persisted.weeklyMenu, useFirebase]);

  const publishFlashMenuWithFlyer = useCallback(async (style?: import("@/lib/flyer-styles").FlyerStyleId) => {
    if (useFirebase) {
      try {
        await saveFlashMenu(persisted.flashMenu);
      } catch {
        return { ok: false as const, message: "Could not save flash menu to Firestore." };
      }
    }
    const gen = await generateAndStoreMenuFlyer("flash", persisted.flashMenu, {
      variant: "menu",
      weekLabel: weekLabelFromDate(),
      flashBannerLabel: `FLASH MENU · ${fridayFlashLabel()}`,
      orderDeadline: `${thursdayDeadlineLabel()}, 9:00 PM`,
      style,
    });
    if (!gen.ok) {
      return {
        ok: true as const,
        message: `Flash menu is live. Flyer skipped: ${gen.message ?? "generator unavailable"}`,
      };
    }

    const entry: BroadcastLogEntry = {
      id: uid("bc"),
      kind: "flash_menu",
      sentAt: new Date().toISOString(),
      weekKey: broadcastWeekKey(),
      channel: "generated_flyer",
      recipientCount: 0,
      preview: `Flash flyer — ${persisted.flashMenu.map((m) => m.name).join(", ")}`,
      imageUrl: gen.downloadUrl,
      storagePath: gen.storagePath,
    };
    setPersisted((p) => ({ ...p, broadcasts: [entry, ...p.broadcasts] }));
    if (useFirebase) {
      const { id, ...rest } = entry;
      void addBroadcast(rest);
    }
    return {
      ok: true as const,
      imageUrl: gen.downloadUrl ?? gen.previewUrl,
      message: gen.message,
    };
  }, [persisted.flashMenu, useFirebase]);

  const generateLastCallFlyer = useCallback(
    async (kind: "weekly" | "flash", style?: import("@/lib/flyer-styles").FlyerStyleId) => {
      const items = kind === "weekly" ? persisted.weeklyMenu : persisted.flashMenu;
      const gen = await generateAndStoreMenuFlyer(kind, items, {
        variant: "last_call",
        weekLabel: weekLabelFromDate(),
        flashBannerLabel: `FLASH MENU · ${fridayFlashLabel()}`,
        orderDeadline: `${thursdayDeadlineLabel()}, 9:00 PM`,
        deliveryDates: "Peel Sun · Toronto Tue · West GTA Mon",
        style,
      });
      if (!gen.ok) {
        return { ok: false as const, message: gen.message ?? "Could not generate flyer." };
      }
      const label = kind === "weekly" ? "weekly" : "flash";
      const entry: BroadcastLogEntry = {
        id: uid("bc"),
        kind: "reminder",
        sentAt: new Date().toISOString(),
        weekKey: broadcastWeekKey(),
        channel: "generated_flyer",
        recipientCount: 0,
        preview: `Last call reminder (${label}) — order deadline ${thursdayDeadlineLabel()}, 9:00 PM`,
        imageUrl: gen.downloadUrl,
        storagePath: gen.storagePath,
      };
      setPersisted((p) => ({ ...p, broadcasts: [entry, ...p.broadcasts] }));
      if (useFirebase) {
        const { id, ...rest } = entry;
        void addBroadcast(rest);
      }
      return {
        ok: true as const,
        imageUrl: gen.downloadUrl ?? gen.previewUrl,
        message: gen.message ?? "Last call flyer generated.",
      };
    },
    [persisted.weeklyMenu, persisted.flashMenu, useFirebase],
  );

  const placeOrder = useCallback(
    async (input: {
      lines: OrderCartLine[];
      deliveryAddress: string;
      deliveryCity: string;
      deliveryProvince?: string;
      deliveryCountry?: string;
      paymentMethod: Order["paymentMethod"];
      weekLabel?: string;
      notes?: string;
    }) => {
      if (!user || user.role !== "customer") {
        return { ok: false, message: "Please log in as a customer to place an order." };
      }
      const address = input.deliveryAddress.trim();
      if (address.length < 8) {
        return { ok: false, message: "Enter your full delivery address (street, city, postal code)." };
      }
      if (
        !isServiceableRegion({
          province: input.deliveryProvince ?? "",
          country: input.deliveryCountry ?? "Canada",
        })
      ) {
        return { ok: false, message: serviceAreaMessage() };
      }
      const totalQty = input.lines.reduce((s, l) => s + l.quantity, 0);
      if (totalQty < 3) {
        return {
          ok: false,
          message: "Minimum 3 meals per delivery (you can mix dishes).",
        };
      }

      const allFlashIds = new Set(persisted.flashMenu.map((m) => m.id));
      const placement = validateOrderPlacement(input.lines, allFlashIds);
      if (!placement.ok) return { ok: false, message: placement.message };

      const zone = resolveZoneForCity(input.deliveryCity, persisted.deliveryZones);

      const catalog = [...persisted.weeklyMenu, ...visibleFlashMenu];
      const built = buildLines(input.lines, catalog, flashIds);
      if ("error" in built) return { ok: false, message: built.error };

      const hiddenFlashLine = input.lines.some(
        (l) =>
          l.quantity > 0 &&
          persisted.flashMenu.some((m) => m.id === l.menuItemId) &&
          !flashIds.has(l.menuItemId),
      );
      if (hiddenFlashLine) {
        return {
          ok: false,
          message: `Flash add-ons are only available ${SCHEDULE_COPY.flashMenuSent} through ${SCHEDULE_COPY.flashOrderDue}.`,
        };
      }

      const weekLabel =
        input.weekLabel ??
        `Week of ${new Date().toLocaleDateString("en-CA", { month: "short", day: "numeric" })}`;

      const overdueCents = Math.round((user.balanceOwed ?? 0) * 100);
      const noteParts = [
        input.notes?.trim(),
        input.paymentMethod === "door"
          ? "Pay-at-door requires admin approval before your order is confirmed."
          : "",
        overdueCents > 0
          ? `Includes $${(overdueCents / 100).toFixed(2)} overdue balance.`
          : "",
      ].filter(Boolean);
      const notesJoined = noteParts.length ? noteParts.join(" ") : undefined;
      const zoneFee = deliveryFeeForZone(zone, built.subtotalCents);
      const totals = computeOrderTotals(built.subtotalCents, overdueCents, zoneFee);

      const order: Order = {
        id: uid("ord"),
        customerId: user.id,
        customerName: user.name,
        customerPhone: user.phone,
        weekLabel,
        zoneId: zone.id,
        deliveryAddress: address,
        paymentMethod: input.paymentMethod,
        ...(input.paymentMethod === "stripe" ? { stripeStatus: "pending" as const } : {}),
        ...(input.paymentMethod === "door"
          ? { doorMarkedPaid: false, amountPaidCents: 0, doorApprovalStatus: "pending" as const }
          : {}),
        subtotalCents: totals.subtotalCents,
        deliveryFeeCents: totals.deliveryFeeCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        status: input.paymentMethod === "door" ? "pending_approval" : "confirmed",
        orderedAt: new Date().toISOString(),
        lines: built.lines,
        ...(notesJoined ? { notes: notesJoined } : {}),
      };

      setPersisted((p) => ({ ...p, orders: [order, ...p.orders] }));
      if (useFirebase) await saveOrder(order);
      return { ok: true as const, orderId: order.id };
    },
    [
      persisted.flashMenu,
      persisted.weeklyMenu,
      persisted.deliveryZones,
      visibleFlashMenu,
      user,
      flashIds,
      useFirebase,
    ],
  );

  const recordDoorPayment = useCallback(
    async (orderId: string, additionalPaidCents: number) => {
      if (!user || (user.role !== "admin" && user.role !== "driver")) {
        return { ok: false, message: "Not authorized to record payments." };
      }
      const order = persisted.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: "Order not found." };
      if (order.paymentMethod !== "door") {
        return { ok: false, message: "Only pay-at-door orders can be updated here." };
      }
      if (order.doorApprovalStatus === "pending" || order.status === "pending_approval") {
        return {
          ok: false,
          message: "This pay-at-door order is still awaiting admin approval.",
        };
      }
      if (user.role === "driver") {
        const onRoute = ordersForDriver(
          persisted.orders,
          persisted.deliveryZones,
          user,
        ).some((o) => o.id === orderId);
        if (!onRoute) {
          return { ok: false, message: "This stop is not on your route." };
        }
      }

      const existing = orderAmountPaidCents(order);
      const paid = Math.min(
        existing + Math.max(0, Math.round(additionalPaidCents)),
        order.totalCents,
      );
      const fullyPaid = paid >= order.totalCents;
      const patch: Partial<Order> = {
        amountPaidCents: paid,
        doorMarkedPaid: fullyPaid,
        paidAt: new Date().toISOString(),
        ...(fullyPaid
          ? {
              status: "delivered" as const,
              allItemsDroppedOff: true,
              deliveryConfirmedAt: new Date().toISOString(),
              deliveryConfirmedBy: user.id,
            }
          : {}),
      };

      const nextOrders = persisted.orders.map((o) =>
        o.id === orderId ? { ...o, ...patch } : o,
      );
      setPersisted((p) => ({ ...p, orders: nextOrders }));

      if (useFirebase) {
        try {
          await updateOrder(orderId, patch);
          const owedDollars =
            customerOutstandingCents(nextOrders, order.customerId) / 100;
          await updateUserProfile(order.customerId, { balanceOwed: owedDollars });
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === order.customerId ? { ...c, balanceOwed: owedDollars } : c,
            ),
          );
        } catch {
          return { ok: false, message: "Could not save payment to the database." };
        }
      } else {
        const owedDollars = customerOutstandingCents(nextOrders, order.customerId) / 100;
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === order.customerId ? { ...c, balanceOwed: owedDollars } : c,
          ),
        );
      }

      const added = paid - existing;
      const stillDue = order.totalCents - paid;
      return {
        ok: true as const,
        message: fullyPaid
          ? `Collected $${(added / 100).toFixed(2)} — order paid in full.`
          : `Collected $${(added / 100).toFixed(2)} — $${(stillDue / 100).toFixed(2)} still owed on this order.`,
      };
    },
    [persisted.orders, persisted.deliveryZones, user, useFirebase],
  );

  const reviewDoorOrder = useCallback(
    async (orderId: string, decision: "approve" | "reject") => {
      const order = persisted.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: "Order not found." };
      if (order.paymentMethod !== "door") {
        return { ok: false, message: "Only pay-at-door orders can be reviewed." };
      }

      const patch: Partial<Order> =
        decision === "approve"
          ? { doorApprovalStatus: "approved", status: "confirmed" }
          : { doorApprovalStatus: "rejected", status: "cancelled" };

      setPersisted((p) => ({
        ...p,
        orders: p.orders.map((o) => (o.id === orderId ? { ...o, ...patch } : o)),
      }));

      if (useFirebase) {
        try {
          await updateOrder(orderId, patch);
        } catch {
          return { ok: false, message: "Could not save approval decision." };
        }
      }

      return {
        ok: true as const,
        message:
          decision === "approve"
            ? "Pay-at-door order approved."
            : "Pay-at-door order rejected.",
      };
    },
    [persisted.orders, useFirebase],
  );

  const confirmDelivery = useCallback(
    async (orderId: string) => {
      if (!user || (user.role !== "driver" && user.role !== "admin")) {
        return { ok: false, message: "Not authorized to confirm deliveries." };
      }
      const order = persisted.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: "Order not found." };

      if (user.role === "driver") {
        const onRoute = ordersForDriver(
          persisted.orders,
          persisted.deliveryZones,
          user,
        ).some((o) => o.id === orderId);
        if (!onRoute) {
          return { ok: false, message: "This stop is not on your route." };
        }
      }

      const patch: Partial<Order> = {
        status: "delivered",
        allItemsDroppedOff: true,
        deliveryConfirmedAt: new Date().toISOString(),
        deliveryConfirmedBy: user.id,
      };

      setPersisted((p) => ({
        ...p,
        orders: p.orders.map((o) => (o.id === orderId ? { ...o, ...patch } : o)),
      }));

      if (useFirebase) {
        try {
          await updateOrder(orderId, patch);
        } catch {
          return { ok: false, message: "Could not save delivery confirmation." };
        }
      }

      return { ok: true as const, message: "Delivery confirmed — all items dropped off." };
    },
    [persisted.orders, persisted.deliveryZones, user, useFirebase],
  );

  const saveDeliveryAddress = useCallback(
    async (fields: DeliveryAddressFields) => {
      if (!user || user.role !== "customer") {
        return { ok: false, message: "Log in as a customer to save addresses." };
      }
      const formatted = formatDeliveryAddress(fields);
      const current = getSavedAddressesForUser(user);
      const next = upsertSavedAddress(current, fields, { setDefault: true });

      if (useFirebase) {
        try {
          await updateUserProfile(user.id, {
            savedAddresses: next,
            deliveryAddress: formatted,
          });
          await refreshProfile();
        } catch {
          return { ok: false, message: "Could not save address to your account." };
        }
      } else {
        setPersisted((p) => ({
          ...p,
          demoAddressBook: { ...p.demoAddressBook, [user.id]: next },
        }));
      }

      return { ok: true as const, message: "Address saved to your account." };
    },
    [user, useFirebase, refreshProfile],
  );

  const removeSavedDeliveryAddress = useCallback(
    async (addressId: string) => {
      if (!user || user.role !== "customer") {
        return { ok: false, message: "Log in to manage addresses." };
      }
      const current = getSavedAddressesForUser(user);
      const next = removeSavedAddress(current, addressId);
      const def = next.find((a) => a.isDefault) ?? next[0];
      const formatted = def ? formatDeliveryAddress(savedToFields(def)) : "";

      if (useFirebase) {
        try {
          await updateUserProfile(user.id, {
            savedAddresses: next,
            ...(formatted ? { deliveryAddress: formatted } : { deliveryAddress: "" }),
          });
          await refreshProfile();
        } catch {
          return { ok: false, message: "Could not remove address." };
        }
      } else {
        setPersisted((p) => ({
          ...p,
          demoAddressBook: { ...p.demoAddressBook, [user.id]: next },
        }));
      }

      return { ok: true as const, message: "Address removed." };
    },
    [user, useFirebase, refreshProfile],
  );

  const value = useMemo<AppStateContextValue>(
    () => ({
      hydrated: hydrated && !authLoading,
      user,
      weeklyMenu: persisted.weeklyMenu,
      flashMenu: persisted.flashMenu,
      visibleFlashMenu,
      isFlashMenuVisible,
      orders: persisted.orders,
      broadcasts: persisted.broadcasts,
      deliveryZones: persisted.deliveryZones,
      setDeliveryZones,
      demoLogin,
      logout,
      setWeeklyMenu,
      setFlashMenu,
      sendWeeklyMenuBroadcast,
      sendFlashMenuBroadcast,
      publishWeeklyMenuWithFlyer,
      publishFlashMenuWithFlyer,
      generateLastCallFlyer,
      placeOrder,
      myOrders,
      customers,
      recordDoorPayment,
      reviewDoorOrder,
      confirmDelivery,
      saveDeliveryAddress,
      removeSavedDeliveryAddress,
    }),
    [
      hydrated,
      authLoading,
      user,
      persisted.weeklyMenu,
      persisted.flashMenu,
      visibleFlashMenu,
      isFlashMenuVisible,
      persisted.orders,
      persisted.broadcasts,
      persisted.deliveryZones,
      setDeliveryZones,
      demoLogin,
      logout,
      setWeeklyMenu,
      setFlashMenu,
      sendWeeklyMenuBroadcast,
      sendFlashMenuBroadcast,
      publishWeeklyMenuWithFlyer,
      publishFlashMenuWithFlyer,
      generateLastCallFlyer,
      placeOrder,
      myOrders,
      customers,
      recordDoorPayment,
      reviewDoorOrder,
      confirmDelivery,
      saveDeliveryAddress,
      removeSavedDeliveryAddress,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
