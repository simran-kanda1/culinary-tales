import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  addDoc,
  serverTimestamp,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase";
import type {
  BroadcastLogEntry,
  DeliveryZone,
  MenuItem,
  Order,
  SavedDeliveryAddress,
  User,
  UserRole,
} from "@/lib/types";
import {
  DEFAULT_DELIVERY_ZONES,
  normalizeDeliveryZones,
} from "@/lib/delivery-zone-config";
import { enrichMenuItems } from "@/lib/menu-defaults";
import { resolveRoleForEmail, defaultDriverAssignment } from "@/lib/roles";
import { mergeBroadcasts } from "@/lib/broadcast-merge";
import { SEED_FLASH_MENU, SEED_ORDERS, SEED_WEEKLY_MENU } from "@/lib/seed-data";

export { resolveRoleForEmail } from "@/lib/roles";

/** Firestore rejects undefined field values (including nested order lines) */
function stripUndefinedDeep<T>(value: T): T {
  if (value === undefined) return value;
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (val === undefined) continue;
    out[key] = stripUndefinedDeep(val);
  }
  return out as T;
}

export type UserProfileDoc = {
  email: string;
  name: string;
  role: UserRole;
  seniorProgram?: boolean;
  balanceOwed: number;
  deliveryAddress?: string;
  savedAddresses?: SavedDeliveryAddress[];
  phone?: string;
  assignedDeliveryDay?: string;
  driverSlot?: "A" | "B";
  assignedZoneId?: string;
};

function usersRef() {
  return collection(getFirestoreDb(), "users");
}

function userDoc(uid: string) {
  return doc(getFirestoreDb(), "users", uid);
}

function weeklyMenuDoc() {
  return doc(getFirestoreDb(), "menus", "weekly");
}

function flashMenuDoc() {
  return doc(getFirestoreDb(), "menus", "flash");
}

function deliveryZonesDoc() {
  return doc(getFirestoreDb(), "settings", "deliveryZones");
}


export async function fetchUserProfile(uid: string): Promise<User | null> {
  if (!isFirebaseConfigured()) return null;
  const snap = await getDoc(userDoc(uid));
  if (!snap.exists()) return null;
  const data = snap.data() as UserProfileDoc;
  return {
    id: uid,
    email: data.email,
    name: data.name,
    role: data.role,
    seniorProgram: data.seniorProgram,
    balanceOwed: data.balanceOwed ?? 0,
    deliveryAddress: data.deliveryAddress,
    savedAddresses: data.savedAddresses,
    phone: data.phone,
    assignedDeliveryDay: data.assignedDeliveryDay,
    driverSlot: data.driverSlot,
    assignedZoneId: data.assignedZoneId,
  };
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName?: string | null,
  options?: { phone?: string },
): Promise<User> {
  const existing = await fetchUserProfile(uid);
  if (existing) return existing;

  const role = resolveRoleForEmail(email);
  const phone = options?.phone?.trim();
  const driverFields =
    role === "driver" ? defaultDriverAssignment(email) : {};
  const profile: UserProfileDoc = {
    email: email.trim().toLowerCase(),
    name: displayName?.trim() || email.split("@")[0] || "Guest",
    role,
    balanceOwed: 0,
    seniorProgram: false,
    ...(phone ? { phone } : {}),
    ...driverFields,
  };
  await setDoc(userDoc(uid), profile);
  return { id: uid, ...profile };
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<UserProfileDoc>,
): Promise<void> {
  await setDoc(userDoc(uid), patch, { merge: true });
}

/** Force admin profile (first-time setup page) */
export async function setAdminProfile(
  uid: string,
  email: string,
  name: string,
): Promise<User> {
  const doc: UserProfileDoc = {
    email: email.trim().toLowerCase(),
    name,
    role: "admin",
    balanceOwed: 0,
    seniorProgram: false,
  };
  await setDoc(userDoc(uid), doc, { merge: true });
  return { id: uid, ...doc };
}

export async function fetchMenus(): Promise<{
  weeklyMenu: MenuItem[];
  flashMenu: MenuItem[];
}> {
  if (!isFirebaseConfigured()) {
    return { weeklyMenu: SEED_WEEKLY_MENU, flashMenu: SEED_FLASH_MENU };
  }
  const [weeklySnap, flashSnap] = await Promise.all([
    getDoc(weeklyMenuDoc()),
    getDoc(flashMenuDoc()),
  ]);
  const weeklyRaw = weeklySnap.exists()
    ? (weeklySnap.data().items as MenuItem[])
    : SEED_WEEKLY_MENU;
  const flashRaw = flashSnap.exists()
    ? (flashSnap.data().items as MenuItem[])
    : SEED_FLASH_MENU;
  return {
    weeklyMenu: enrichMenuItems(weeklyRaw),
    flashMenu: enrichMenuItems(flashRaw),
  };
}

export async function saveWeeklyMenu(items: MenuItem[]): Promise<void> {
  await setDoc(weeklyMenuDoc(), { items, updatedAt: serverTimestamp() });
}

export async function saveFlashMenu(items: MenuItem[]): Promise<void> {
  await setDoc(flashMenuDoc(), { items, updatedAt: serverTimestamp() });
}

export async function fetchDeliveryZones(): Promise<DeliveryZone[]> {
  if (!isFirebaseConfigured()) return DEFAULT_DELIVERY_ZONES;
  const snap = await getDoc(deliveryZonesDoc());
  if (!snap.exists()) return DEFAULT_DELIVERY_ZONES;
  return normalizeDeliveryZones(snap.data().zones);
}

export async function saveDeliveryZones(zones: DeliveryZone[]): Promise<void> {
  await setDoc(deliveryZonesDoc(), { zones, updatedAt: serverTimestamp() });
}

export async function fetchAllOrders(): Promise<Order[]> {
  if (!isFirebaseConfigured()) return SEED_ORDERS;
  const q = query(collection(getFirestoreDb(), "orders"), orderBy("orderedAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
}

export async function saveOrder(order: Order): Promise<void> {
  const { id, ...rest } = order;
  await setDoc(doc(getFirestoreDb(), "orders", id), stripUndefinedDeep(rest));
}

export async function updateOrder(orderId: string, patch: Partial<Order>): Promise<void> {
  await setDoc(doc(getFirestoreDb(), "orders", orderId), stripUndefinedDeep(patch), {
    merge: true,
  });
}

export async function fetchCustomerUsers(): Promise<User[]> {
  if (!isFirebaseConfigured()) {
    const { SEED_USERS } = await import("@/lib/seed-data");
    return SEED_USERS.filter((u) => u.role === "customer");
  }
  const snap = await getDocs(usersRef());
  return snap.docs
    .map((d) => {
      const data = d.data() as UserProfileDoc;
      return {
        id: d.id,
        email: data.email,
        name: data.name,
        role: data.role,
        balanceOwed: data.balanceOwed ?? 0,
        seniorProgram: data.seniorProgram,
        deliveryAddress: data.deliveryAddress,
        savedAddresses: data.savedAddresses,
        phone: data.phone,
      } satisfies User;
    })
    .filter((u) => u.role === "customer");
}

export async function fetchBroadcasts(): Promise<BroadcastLogEntry[]> {
  if (!isFirebaseConfigured()) return [];
  try {
    const q = query(
      collection(getFirestoreDb(), "broadcasts"),
      orderBy("sentAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BroadcastLogEntry);
  } catch {
    return [];
  }
}

export function subscribeBroadcasts(
  onData: (broadcasts: BroadcastLogEntry[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(getFirestoreDb(), "broadcasts"),
    orderBy("sentAt", "desc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BroadcastLogEntry));
    },
    (err) => onError?.(err),
  );
}

export async function fetchFlyerArchive(): Promise<BroadcastLogEntry[]> {
  if (!isFirebaseConfigured()) return [];
  try {
    const q = query(
      collection(getFirestoreDb(), "flyerArchive"),
      orderBy("sentAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const kind = data.kind as string;
      const variant = data.variant as string;
      return {
        id: d.id,
        kind:
          variant === "last_call"
            ? "reminder"
            : kind === "flash"
              ? "flash_menu"
              : "weekly_menu",
        sentAt: (data.sentAt as string) ?? new Date().toISOString(),
        weekKey: data.weekKey as string | undefined,
        channel: "generated_flyer" as const,
        recipientCount: 0,
        preview: `${kind} flyer (${variant})`,
        imageUrl: data.downloadUrl as string | undefined,
        storagePath: data.storagePath as string | undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function addBroadcast(entry: Omit<BroadcastLogEntry, "id">): Promise<string> {
  const ref = await addDoc(collection(getFirestoreDb(), "broadcasts"), entry);
  return ref.id;
}

export async function submitCateringInquiry(data: {
  name: string;
  email: string;
  phone: string;
  eventDate: string;
  guestCount: string;
  details: string;
}): Promise<void> {
  await addDoc(collection(getFirestoreDb(), "cateringInquiries"), {
    ...data,
    createdAt: serverTimestamp(),
    status: "new",
  });
}

export function subscribeOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(getFirestoreDb(), "orders"), orderBy("orderedAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
    },
    (err) => onError?.(err),
  );
}

export function subscribeCustomerOrders(
  customerId: string,
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(getFirestoreDb(), "orders"),
    where("customerId", "==", customerId),
    orderBy("orderedAt", "desc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order));
    },
    (err) => onError?.(err),
  );
}

export function subscribeMenus(
  onData: (menus: { weeklyMenu: MenuItem[]; flashMenu: MenuItem[] }) => void,
): Unsubscribe {
  const weeklyRef = weeklyMenuDoc();
  const flashRef = flashMenuDoc();
  let weekly: MenuItem[] = SEED_WEEKLY_MENU;
  let flash: MenuItem[] = SEED_FLASH_MENU;

  const emit = () =>
    onData({ weeklyMenu: enrichMenuItems(weekly), flashMenu: enrichMenuItems(flash) });

  const unsubWeekly = onSnapshot(weeklyRef, (snap) => {
    if (snap.exists()) weekly = snap.data().items as MenuItem[];
    emit();
  });
  const unsubFlash = onSnapshot(flashRef, (snap) => {
    if (snap.exists()) flash = snap.data().items as MenuItem[];
    emit();
  });

  return () => {
    unsubWeekly();
    unsubFlash();
  };
}
