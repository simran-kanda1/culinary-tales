export type UserRole = "admin" | "kitchen" | "driver" | "customer";

/** Saved delivery location on a customer account */
export type SavedDeliveryAddress = {
  id: string;
  label?: string;
  line1: string;
  line2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  /** CRM-style flag for seniors / assisted ordering */
  seniorProgram?: boolean;
  /** Outstanding balance in CAD dollars (informal door tracking + Stripe catch-up) */
  balanceOwed: number;
  /** Default formatted address (kept in sync when saving addresses) */
  deliveryAddress?: string;
  savedAddresses?: SavedDeliveryAddress[];
  phone?: string;
  /** Driver: which delivery day they run (e.g. Sunday) */
  assignedDeliveryDay?: string;
  /** Driver: A or B split on that day */
  driverSlot?: "A" | "B";
  /** Driver: optional single zone; omit to cover all zones on that day */
  assignedZoneId?: string;
};

/** Customer selection for what ships with each meal */
export type SideChoice = "naan_and_rice" | "rice_only" | "naan_only" | "substitute";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  /** Optional “was” price for flash specials (strikethrough on flyers) */
  compareAtCents?: number;
  tags?: string[];
  /** Prompt for generated food photo */
  imagePrompt: string;
  /** Public URL after upload to Firebase Storage */
  imageUrl?: string;
  storagePath?: string;
  /** Display string — auto-built from includedComponentIds */
  includedSides: string;
  /** Admin-selected defaults (garlic naan, rice, etc.) */
  includedComponentIds?: string[];
  /** What customers can swap to at checkout */
  swapComponentIds?: string[];
  /** Kitchen copy for how substitutions work */
  substituteHint: string;
  /** Pick-list labels — auto-built from swapComponentIds */
  substitutionOptions?: string[];
};

export type ZoneCity = {
  id: string;
  name: string;
  /** When off, city stays listed but won't match new checkout orders */
  enabled: boolean;
  placeId?: string;
};

export type ZoneCoverageMode = "cities" | "radius" | "polygon";

export type LatLngPoint = {
  lat: number;
  lng: number;
};

export type DeliveryZone = {
  id: string;
  label: string;
  deliveryDay: string;
  deliveryFeeCents: number;
  /** Free delivery when order subtotal is at or above this (optional) */
  freeDeliveryOverCents?: number;
  /** Cities matched from checkout address for auto zone assignment */
  cities: ZoneCity[];
  /** Zone-level pause — when false, no cities on this route match */
  enabled?: boolean;
  /** Map / list accent color */
  color?: string;
  coverageMode?: ZoneCoverageMode;
  /** For radius coverage */
  center?: LatLngPoint;
  radiusKm?: number;
  /** For custom polygon coverage */
  polygon?: LatLngPoint[];
};

export type PaymentMethod = "stripe" | "door";

export type DoorApprovalStatus = "pending" | "approved" | "rejected";

export type OrderStatus =
  | "pending_approval"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type OrderLine = {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  sideChoice?: SideChoice;
  substituteDetail?: string;
};

export type Order = {
  id: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  weekLabel: string;
  lines: OrderLine[];
  zoneId: string;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  stripeStatus?: "paid" | "pending" | "failed";
  doorMarkedPaid?: boolean;
  /** Pay-at-door orders need admin approval before kitchen prep */
  doorApprovalStatus?: DoorApprovalStatus;
  /** Cents collected at the door (partial or full) */
  amountPaidCents?: number;
  /** When payment was last recorded */
  paidAt?: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  totalCents: number;
  status: OrderStatus;
  orderedAt: string;
  notes?: string;
  /** Driver confirmed all items dropped off */
  allItemsDroppedOff?: boolean;
  deliveryConfirmedAt?: string;
  deliveryConfirmedBy?: string;
};

export type BroadcastLogEntry = {
  id: string;
  kind: "weekly_menu" | "flash_menu" | "reminder";
  sentAt: string;
  /** Monday date key (YYYY-MM-DD) for grouping flyers by week */
  weekKey?: string;
  channel: "sms_whatsapp_stub" | "generated_flyer";
  recipientCount: number;
  preview: string;
  imageUrl?: string;
  storagePath?: string;
};

/** Cart line passed into checkout */
export type OrderCartLine = {
  menuItemId: string;
  quantity: number;
  sideChoice: SideChoice;
  substituteDetail?: string;
};
