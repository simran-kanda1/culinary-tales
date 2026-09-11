import { getFirebaseAuth } from "@/lib/firebase";
import type { SendMessageTarget } from "@/lib/messaging/types";

async function adminAuthHeaders(): Promise<HeadersInit> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Log in as admin to use messaging.");
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export async function fetchMessagingContacts() {
  const res = await fetch("/api/admin/messaging/contacts", {
    headers: await adminAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not load contacts.");
  return data as { contacts: import("@/lib/messaging/types").MessagingContact[]; tags: import("@/lib/messaging/types").MessagingTag[] };
}

export async function syncMessagingContactsFromUsers() {
  const res = await fetch("/api/admin/messaging/contacts", {
    method: "POST",
    headers: await adminAuthHeaders(),
    body: JSON.stringify({ action: "sync_users" }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Sync failed.");
  return data as { synced: number };
}

export async function updateMessagingContact(input: {
  contactId: string;
  displayName?: string;
  tags?: string[];
  seniorProgram?: boolean;
  optedIn?: boolean;
  notes?: string;
}) {
  const res = await fetch("/api/admin/messaging/contacts", {
    method: "POST",
    headers: await adminAuthHeaders(),
    body: JSON.stringify({ action: "update", ...input }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Update failed.");
  return data;
}

export async function createMessagingContact(input: {
  phoneE164: string;
  displayName: string;
  tags?: string[];
  seniorProgram?: boolean;
}) {
  const res = await fetch("/api/admin/messaging/contacts", {
    method: "POST",
    headers: await adminAuthHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not create contact.");
  return data;
}

export async function sendAdminMessage(input: {
  target: SendMessageTarget;
  body: string;
  mediaUrl?: string;
}) {
  const res = await fetch("/api/admin/messaging/send", {
    method: "POST",
    headers: await adminAuthHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Send failed.");
  return data as { sent: number; failed: number; total: number };
}

export async function runMessagingAutomation(kind?: string) {
  const res = await fetch("/api/cron/messaging", {
    method: "POST",
    headers: await adminAuthHeaders(),
    body: JSON.stringify(kind ? { kind } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? data.message ?? "Automation failed.");
  return data;
}

export async function fetchRetellAgentConfig() {
  const res = await fetch("/api/messaging/retell/webhook", {
    headers: await adminAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not load agent config.");
  return data;
}
