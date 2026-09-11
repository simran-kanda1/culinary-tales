import { randomBytes } from "node:crypto";
import { getAdminDb } from "@/lib/firebase-admin";
import type {
  MessagingContact,
  MessagingMessage,
  MessagingTag,
  WhatsappOrderDraft,
} from "@/lib/messaging/types";
import { normalizePhoneE164 } from "@/lib/messaging/phone";

const CONTACTS = "messagingContacts";
const MESSAGES = "messagingMessages";
const TAGS = "messagingTags";
const DRAFTS = "whatsappOrderDrafts";

export const DEFAULT_MESSAGING_TAGS: Omit<MessagingTag, "createdAt">[] = [
  { id: "senior", label: "Senior", color: "#4a6fa5" },
  { id: "vip", label: "VIP", color: "#c44b4b" },
  { id: "peel", label: "Peel route", color: "#2d6a4f" },
  { id: "weekly", label: "Weekly only", color: "#6b5b95" },
];

function nowIso() {
  return new Date().toISOString();
}

function draftToken() {
  return randomBytes(16).toString("hex");
}

export async function ensureDefaultTags(): Promise<void> {
  const db = getAdminDb();
  for (const tag of DEFAULT_MESSAGING_TAGS) {
    const ref = db.collection(TAGS).doc(tag.id);
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({ ...tag, createdAt: nowIso() });
    }
  }
}

export async function listTags(): Promise<MessagingTag[]> {
  const snap = await getAdminDb().collection(TAGS).orderBy("label").get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingTag);
}

export async function upsertTag(tag: Omit<MessagingTag, "createdAt"> & { createdAt?: string }) {
  const ref = getAdminDb().collection(TAGS).doc(tag.id);
  await ref.set(
    { label: tag.label, color: tag.color, createdAt: tag.createdAt ?? nowIso() },
    { merge: true },
  );
}

export async function listContacts(): Promise<MessagingContact[]> {
  const snap = await getAdminDb()
    .collection(CONTACTS)
    .orderBy("lastMessageAt", "desc")
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingContact);
}

export async function getContactById(id: string): Promise<MessagingContact | null> {
  const snap = await getAdminDb().collection(CONTACTS).doc(id).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...snap.data() } as MessagingContact;
}

export async function getContactByPhone(phoneE164: string): Promise<MessagingContact | null> {
  const normalized = normalizePhoneE164(phoneE164);
  const snap = await getAdminDb()
    .collection(CONTACTS)
    .where("phoneE164", "==", normalized)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0]!;
  return { id: doc.id, ...doc.data() } as MessagingContact;
}

export async function upsertContact(
  input: Partial<MessagingContact> & { phoneE164: string; displayName: string },
): Promise<MessagingContact> {
  const db = getAdminDb();
  const phoneE164 = normalizePhoneE164(input.phoneE164);
  const existing = await getContactByPhone(phoneE164);
  const ts = nowIso();

  const payload: Omit<MessagingContact, "id"> = {
    phoneE164,
    displayName: input.displayName.trim() || phoneE164,
    tags: input.tags ?? existing?.tags ?? [],
    seniorProgram: input.seniorProgram ?? existing?.seniorProgram ?? false,
    optedIn: input.optedIn ?? existing?.optedIn ?? true,
    linkedUserId: input.linkedUserId ?? existing?.linkedUserId,
    savedAddress: input.savedAddress ?? existing?.savedAddress,
    notes: input.notes ?? existing?.notes,
    lastMessageAt: input.lastMessageAt ?? existing?.lastMessageAt,
    lastMessagePreview: input.lastMessagePreview ?? existing?.lastMessagePreview,
    createdAt: existing?.createdAt ?? ts,
    updatedAt: ts,
  };

  if (existing) {
    await db.collection(CONTACTS).doc(existing.id).set(payload, { merge: true });
    return { id: existing.id, ...payload };
  }

  const ref = await db.collection(CONTACTS).add(payload);
  return { id: ref.id, ...payload };
}

export async function updateContact(
  id: string,
  patch: Partial<MessagingContact>,
): Promise<void> {
  await getAdminDb()
    .collection(CONTACTS)
    .doc(id)
    .set({ ...patch, updatedAt: nowIso() }, { merge: true });
}

export async function listMessagesForContact(
  contactId: string,
  limit = 200,
): Promise<MessagingMessage[]> {
  const snap = await getAdminDb()
    .collection(MESSAGES)
    .where("contactId", "==", contactId)
    .orderBy("createdAt", "asc")
    .limit(limit)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingMessage);
}

export async function appendMessage(
  input: Omit<MessagingMessage, "id" | "createdAt"> & { createdAt?: string },
): Promise<MessagingMessage> {
  const db = getAdminDb();
  const createdAt = input.createdAt ?? nowIso();
  const ref = await db.collection(MESSAGES).add({ ...input, createdAt });

  await db
    .collection(CONTACTS)
    .doc(input.contactId)
    .set(
      {
        lastMessageAt: createdAt,
        lastMessagePreview: input.body.slice(0, 120),
        updatedAt: createdAt,
      },
      { merge: true },
    );

  return { id: ref.id, ...input, createdAt };
}

export async function getContactsByTag(tagId: string): Promise<MessagingContact[]> {
  const snap = await getAdminDb()
    .collection(CONTACTS)
    .where("tags", "array-contains", tagId)
    .where("optedIn", "==", true)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingContact);
}

export async function listOptedInContacts(): Promise<MessagingContact[]> {
  const snap = await getAdminDb()
    .collection(CONTACTS)
    .where("optedIn", "==", true)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingContact);
}

export async function saveOrderDraft(
  input: Omit<WhatsappOrderDraft, "id" | "token" | "createdAt" | "expiresAt" | "status"> & {
    status?: WhatsappOrderDraft["status"];
    token?: string;
  },
): Promise<WhatsappOrderDraft> {
  const db = getAdminDb();
  const createdAt = nowIso();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const draft: Omit<WhatsappOrderDraft, "id"> = {
    contactId: input.contactId,
    phoneE164: normalizePhoneE164(input.phoneE164),
    lines: input.lines,
    paymentMethod: input.paymentMethod,
    deliveryAddress: input.deliveryAddress,
    deliveryCity: input.deliveryCity,
    deliveryProvince: input.deliveryProvince,
    deliveryCountry: input.deliveryCountry,
    notes: input.notes,
    status: input.status ?? "draft",
    token: input.token ?? draftToken(),
    createdAt,
    expiresAt,
  };
  const ref = await db.collection(DRAFTS).add(draft);
  return { id: ref.id, ...draft };
}

export async function getOrderDraftByToken(token: string): Promise<WhatsappOrderDraft | null> {
  const snap = await getAdminDb()
    .collection(DRAFTS)
    .where("token", "==", token)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0]!;
  return { id: doc.id, ...doc.data() } as WhatsappOrderDraft;
}

export async function updateOrderDraft(
  id: string,
  patch: Partial<WhatsappOrderDraft>,
): Promise<void> {
  await getAdminDb().collection(DRAFTS).doc(id).set(patch, { merge: true });
}

export async function getOrCreateDraftForContact(
  contact: MessagingContact,
): Promise<WhatsappOrderDraft> {
  const snap = await getAdminDb()
    .collection(DRAFTS)
    .where("contactId", "==", contact.id)
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();

  if (!snap.empty) {
    const doc = snap.docs[0]!;
    const draft = { id: doc.id, ...doc.data() } as WhatsappOrderDraft;
    if (draft.status === "draft" || draft.status === "link_sent") return draft;
  }

  return saveOrderDraft({
    contactId: contact.id,
    phoneE164: contact.phoneE164,
    lines: [],
  });
}

export async function syncContactsFromUsers(
  users: { id: string; name: string; phone?: string; seniorProgram?: boolean }[],
): Promise<number> {
  let count = 0;
  for (const u of users) {
    if (!u.phone?.trim()) continue;
    await upsertContact({
      phoneE164: u.phone,
      displayName: u.name,
      linkedUserId: u.id,
      seniorProgram: u.seniorProgram,
      tags: u.seniorProgram ? ["senior"] : [],
    });
    count += 1;
  }
  return count;
}
