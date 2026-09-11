import type { OrderCartLine, PaymentMethod, SavedDeliveryAddress } from "@/lib/types";

export type MessagingTag = {
  id: string;
  label: string;
  color: string;
  createdAt: string;
};

export type MessagingContact = {
  id: string;
  phoneE164: string;
  displayName: string;
  tags: string[];
  seniorProgram?: boolean;
  optedIn: boolean;
  linkedUserId?: string;
  savedAddress?: SavedDeliveryAddress;
  notes?: string;
  lastMessageAt?: string;
  lastMessagePreview?: string;
  createdAt: string;
  updatedAt: string;
};

export type MessageDirection = "inbound" | "outbound";
export type MessageSender = "admin" | "system" | "retell" | "contact";

export type MessagingMessage = {
  id: string;
  contactId: string;
  direction: MessageDirection;
  sender: MessageSender;
  body: string;
  mediaUrl?: string;
  twilioSid?: string;
  status?: "queued" | "sent" | "delivered" | "failed" | "received";
  automationKind?:
    | "weekly_menu"
    | "flash_menu"
    | "weekly_reminder"
    | "flash_reminder"
    | "manual"
    | "agent";
  createdAt: string;
};

export type WhatsappOrderDraft = {
  id: string;
  contactId: string;
  phoneE164: string;
  lines: OrderCartLine[];
  paymentMethod?: PaymentMethod;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryProvince?: string;
  deliveryCountry?: string;
  notes?: string;
  status: "draft" | "link_sent" | "placed" | "senior_submitted";
  token: string;
  createdAt: string;
  expiresAt: string;
};

export type SendMessageTarget =
  | { type: "contact"; contactId: string }
  | { type: "tag"; tagId: string }
  | { type: "all" };
