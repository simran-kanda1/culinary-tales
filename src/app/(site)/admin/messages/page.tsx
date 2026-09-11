"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, RefreshCw, Send, Tag, Users } from "lucide-react";
import { useAuth } from "@/context/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { MessagingContact, MessagingMessage, MessagingTag } from "@/lib/messaging/types";
import {
  createMessagingContact,
  fetchMessagingContacts,
  runMessagingAutomation,
  sendAdminMessage,
  syncMessagingContactsFromUsers,
  updateMessagingContact,
} from "@/lib/messaging-admin-api";
import {
  messagingClientReady,
  subscribeContactMessages,
  subscribeMessagingContacts,
  subscribeMessagingTags,
} from "@/lib/messaging-client-db";

export default function AdminMessagesPage() {
  const { profile, firebaseUser } = useAuth();
  const [contacts, setContacts] = useState<MessagingContact[]>([]);
  const [tags, setTags] = useState<MessagingTag[]>([]);
  const [messages, setMessages] = useState<MessagingMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState<string | "all">("all");
  const [search, setSearch] = useState("");
  const [compose, setCompose] = useState("");
  const [sendTarget, setSendTarget] = useState<"contact" | "tag" | "all">("contact");
  const [sendTagId, setSendTagId] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newName, setNewName] = useState("");

  const selected = contacts.find((c) => c.id === selectedId) ?? null;

  const loadContacts = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      const data = await fetchMessagingContacts();
      setContacts(data.contacts);
      setTags(data.tags);
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Could not load contacts.");
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (!profile || profile.role !== "admin") return;
    if (messagingClientReady()) {
      const unsubC = subscribeMessagingContacts(setContacts);
      const unsubT = subscribeMessagingTags(setTags);
      return () => {
        unsubC();
        unsubT();
      };
    }
    void loadContacts();
  }, [profile, loadContacts]);

  useEffect(() => {
    if (!selectedId || !messagingClientReady()) {
      setMessages([]);
      return;
    }
    return subscribeContactMessages(selectedId, setMessages);
  }, [selectedId]);

  const filtered = useMemo(() => {
    return contacts.filter((c) => {
      if (tagFilter !== "all" && !c.tags.includes(tagFilter)) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.phoneE164.includes(q) ||
        (c.lastMessagePreview ?? "").toLowerCase().includes(q)
      );
    });
  }, [contacts, tagFilter, search]);

  const handleSend = async () => {
    if (!compose.trim()) return;
    setBusy(true);
    setFlash(null);
    try {
      const target =
        sendTarget === "contact" && selected
          ? { type: "contact" as const, contactId: selected.id }
          : sendTarget === "tag" && sendTagId
            ? { type: "tag" as const, tagId: sendTagId }
            : { type: "all" as const };

      const res = await sendAdminMessage({ target, body: compose.trim() });
      setCompose("");
      setFlash(`Sent to ${res.sent} contact${res.sent === 1 ? "" : "s"}${res.failed ? ` (${res.failed} failed)` : ""}.`);
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Send failed.");
    } finally {
      setBusy(false);
    }
  };

  const toggleTagOnContact = async (tagId: string) => {
    if (!selected) return;
    const has = selected.tags.includes(tagId);
    const next = has ? selected.tags.filter((t) => t !== tagId) : [...selected.tags, tagId];
    try {
      await updateMessagingContact({ contactId: selected.id, tags: next });
      setFlash(has ? `Removed tag` : `Added tag`);
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Could not update tags.");
    }
  };

  const toggleSenior = async () => {
    if (!selected) return;
    const next = !selected.seniorProgram;
    const tags = next && !selected.tags.includes("senior")
      ? [...selected.tags, "senior"]
      : selected.tags;
    try {
      await updateMessagingContact({
        contactId: selected.id,
        seniorProgram: next,
        tags,
      });
    } catch (e) {
      setFlash(e instanceof Error ? e.message : "Could not update senior flag.");
    }
  };

  if (!profile || profile.role !== "admin") return null;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            WhatsApp inbox — Twilio + Retell. Auto menu blasts Wed–Fri.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await syncMessagingContactsFromUsers();
                setFlash(`Synced ${r.synced} customer phone numbers.`);
              } catch (e) {
                setFlash(e instanceof Error ? e.message : "Sync failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <RefreshCw className="mr-1.5 size-4" /> Sync from customers
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await runMessagingAutomation("weekly_menu");
                setFlash(`Automation: ${r.sent} sent, ${r.failed} failed.`);
              } catch (e) {
                setFlash(e instanceof Error ? e.message : "Automation failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Run today&apos;s blast
          </Button>
        </div>
      </div>

      {flash ? (
        <p className="rounded-lg border border-primary/30 bg-brand-blue-light/40 px-3 py-2 text-sm">
          {flash}
        </p>
      ) : null}

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[280px_1fr_300px]">
        {/* Contacts */}
        <aside className="ct-admin-card flex min-h-0 flex-col overflow-hidden">
          <div className="border-b border-border p-3 space-y-2">
            <Input
              placeholder="Search contacts…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="w-full rounded-md border border-input bg-white px-2 py-1.5 text-sm"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
            >
              <option value="all">All tags</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto divide-y divide-border">
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={cn(
                    "w-full px-3 py-3 text-left hover:bg-muted/40",
                    selectedId === c.id && "bg-primary/10",
                  )}
                >
                  <p className="text-sm font-medium text-foreground">{c.displayName}</p>
                  <p className="text-xs text-muted-foreground">{c.phoneE164}</p>
                  {c.lastMessagePreview ? (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {c.lastMessagePreview}
                    </p>
                  ) : null}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {c.seniorProgram ? (
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        Senior
                      </span>
                    ) : null}
                    {c.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {tags.find((x) => x.id === t)?.label ?? t}
                      </span>
                    ))}
                  </div>
                </button>
              </li>
            ))}
            {!filtered.length ? (
              <li className="p-4 text-sm text-muted-foreground">No contacts yet.</li>
            ) : null}
          </ul>
          <div className="border-t border-border p-3 space-y-2">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Add contact</p>
            <Input placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <Input
              placeholder="+1 phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              className="w-full"
              disabled={!newPhone.trim()}
              onClick={async () => {
                try {
                  await createMessagingContact({
                    phoneE164: newPhone,
                    displayName: newName || newPhone,
                  });
                  setNewPhone("");
                  setNewName("");
                  setFlash("Contact added.");
                } catch (e) {
                  setFlash(e instanceof Error ? e.message : "Could not add contact.");
                }
              }}
            >
              Add
            </Button>
          </div>
        </aside>

        {/* Thread */}
        <section className="ct-admin-card flex min-h-0 flex-col overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="font-semibold text-foreground">
              {selected ? selected.displayName : "Select a contact"}
            </p>
            {selected ? (
              <p className="text-xs text-muted-foreground">{selected.phoneE164}</p>
            ) : null}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
            {!selected ? (
              <p className="text-sm text-muted-foreground">
                Choose a contact to view the message chain.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                    m.direction === "outbound"
                      ? "ml-auto bg-primary text-primary-foreground"
                      : "bg-muted text-foreground",
                  )}
                >
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  {m.mediaUrl ? (
                    <a
                      href={m.mediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block text-xs underline"
                    >
                      View image
                    </a>
                  ) : null}
                  <p className="mt-1 text-[10px] opacity-70">
                    {new Date(m.createdAt).toLocaleString()} · {m.sender}
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-border p-3 space-y-2">
            <div className="flex gap-2 text-xs">
              {(["contact", "tag", "all"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSendTarget(t)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 font-medium",
                    sendTarget === t
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {t === "contact" ? "This contact" : t === "tag" ? "Tag group" : "All contacts"}
                </button>
              ))}
            </div>
            {sendTarget === "tag" ? (
              <select
                className="w-full rounded-md border border-input px-2 py-1.5 text-sm"
                value={sendTagId}
                onChange={(e) => setSendTagId(e.target.value)}
              >
                <option value="">Select tag…</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            ) : null}
            <Textarea
              rows={3}
              placeholder="Type a WhatsApp message…"
              value={compose}
              onChange={(e) => setCompose(e.target.value)}
            />
            <Button
              type="button"
              className="w-full"
              disabled={busy || !compose.trim() || (sendTarget === "contact" && !selected)}
              onClick={handleSend}
            >
              <Send className="mr-1.5 size-4" /> Send via WhatsApp
            </Button>
          </div>
        </section>

        {/* Contact details */}
        <aside className="ct-admin-card space-y-4 overflow-y-auto p-4">
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Tags</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={!selected}
                  onClick={() => toggleTagOnContact(t.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium",
                    selected?.tags.includes(t.id)
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground",
                  )}
                >
                  <Tag className="size-3" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">Senior program</p>
            <Button
              type="button"
              size="sm"
              variant={selected?.seniorProgram ? "default" : "outline"}
              className="mt-2"
              disabled={!selected}
              onClick={toggleSenior}
            >
              <Heart className="mr-1.5 size-4" />
              {selected?.seniorProgram ? "Senior — can order on WhatsApp" : "Mark as senior"}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Senior contacts can complete orders in WhatsApp without visiting the website.
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3 text-xs text-muted-foreground space-y-2">
            <p className="font-semibold text-foreground flex items-center gap-1">
              <MessageCircle className="size-3.5" /> Automation schedule
            </p>
            <ul className="space-y-1">
              <li>Wed — weekly menu + image</li>
              <li>Thu — weekly last-call reminder</li>
              <li>Fri — flash menu + image</li>
            </ul>
            <p className="flex items-center gap-1">
              <Users className="size-3.5" /> Opted-in contacts only
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
