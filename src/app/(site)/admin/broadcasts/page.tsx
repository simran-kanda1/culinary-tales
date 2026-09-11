"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Calendar,
  Check,
  Heart,
  Megaphone,
  Send,
  Zap,
} from "lucide-react";
import { useAppState } from "@/context/app-state";
import { groupBroadcastsByWeek } from "@/lib/broadcast-merge";
import { weekHeadingFromKey, weekLabelFromDate } from "@/lib/flyer-week";
import {
  FLYER_STYLES,
  loadFavoriteFlyerStyle,
  saveFavoriteFlyerStyle,
  type FlyerStyleId,
} from "@/lib/flyer-styles";
import { sendAdminMessage, fetchMessagingContacts } from "@/lib/messaging-admin-api";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type BroadcastTypeId = "wed_weekly" | "thu_last_call" | "fri_flash" | "sat_flash_last";
type WizardStep = 1 | 2 | 3 | 4;

const BROADCAST_TYPES: {
  id: BroadcastTypeId;
  title: string;
  subtitle: string;
  icon: typeof Calendar;
  kind: "weekly" | "flash";
  variant: "menu" | "last_call";
  defaultStyle: FlyerStyleId;
}[] = [
  {
    id: "wed_weekly",
    title: "Wednesday — Weekly menu",
    subtitle: "Full menu (7 dishes), sent every Wednesday.",
    icon: Calendar,
    kind: "weekly",
    variant: "menu",
    defaultStyle: "classic",
  },
  {
    id: "thu_last_call",
    title: "Thursday — Last call",
    subtitle: "Reminder to order weekly menu before tonight.",
    icon: Bell,
    kind: "weekly",
    variant: "last_call",
    defaultStyle: "bold",
  },
  {
    id: "fri_flash",
    title: "Friday — Flash menu",
    subtitle: "2–4 add-ons at special prices.",
    icon: Zap,
    kind: "flash",
    variant: "menu",
    defaultStyle: "modern",
  },
  {
    id: "sat_flash_last",
    title: "Saturday — Flash last call",
    subtitle: "Final reminder for flash specials.",
    icon: Megaphone,
    kind: "flash",
    variant: "last_call",
    defaultStyle: "modern",
  },
];

const STEPS = [
  { n: 1 as const, label: "Generate" },
  { n: 2 as const, label: "Customize" },
  { n: 3 as const, label: "Preview" },
  { n: 4 as const, label: "Send" },
];

const DRAFT_KEY = "culinary_tales_broadcast_draft";

type Draft = {
  typeId: BroadcastTypeId;
  heading: string;
  intro: string;
  notes: string;
  style: FlyerStyleId;
  imageUrl?: string;
  scheduledAt?: string;
};

function kindLabel(kind: string) {
  if (kind === "weekly_menu") return "Weekly menu";
  if (kind === "flash_menu") return "Flash menu";
  if (kind === "reminder") return "Last call reminder";
  return kind;
}

export default function AdminBroadcastsPage() {
  const {
    user,
    hydrated,
    broadcasts,
    weeklyMenu,
    flashMenu,
    publishWeeklyMenuWithFlyer,
    publishFlashMenuWithFlyer,
    generateLastCallFlyer,
  } = useAppState();

  const [step, setStep] = useState<WizardStep>(1);
  const [typeId, setTypeId] = useState<BroadcastTypeId>("wed_weekly");
  const [selectedStyle, setSelectedStyle] = useState<FlyerStyleId>("classic");
  const [favoriteStyle, setFavoriteStyle] = useState<FlyerStyleId>("classic");
  const [heading, setHeading] = useState(weekLabelFromDate());
  const [intro, setIntro] = useState(
    "This week's homemade meals are ready to order. Naan & rice included.",
  );
  const [notes, setNotes] = useState(
    "Delivery: Peel (Sun) · Toronto (Tue) · West GTA (Mon). Questions? Message 647-614-2945.",
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [messageBody, setMessageBody] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [contactCount, setContactCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const selectedType = BROADCAST_TYPES.find((t) => t.id === typeId)!;

  useEffect(() => {
    const fav = loadFavoriteFlyerStyle();
    setFavoriteStyle(fav);
    setSelectedStyle(fav);
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Draft;
        if (d.typeId) setTypeId(d.typeId);
        if (d.heading) setHeading(d.heading);
        if (d.intro) setIntro(d.intro);
        if (d.notes) setNotes(d.notes);
        if (d.style) setSelectedStyle(d.style);
        if (d.imageUrl) setPreviewUrl(d.imageUrl);
        if (d.scheduledAt) setScheduledAt(d.scheduledAt);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void fetchMessagingContacts()
      .then((d) => setContactCount(d.contacts.filter((c) => c.optedIn).length))
      .catch(() => setContactCount(null));
  }, []);

  const flyerWeeks = useMemo(
    () =>
      groupBroadcastsByWeek(
        broadcasts.filter((b) => b.channel === "generated_flyer" && b.imageUrl),
      ),
    [broadcasts],
  );

  const menuCount =
    selectedType.kind === "weekly" ? weeklyMenu.length : flashMenu.length;

  if (!hydrated || !user || user.role !== "admin") return null;

  const saveDraft = () => {
    const draft: Draft = {
      typeId,
      heading,
      intro,
      notes,
      style: selectedStyle,
      imageUrl: previewUrl ?? undefined,
      scheduledAt: scheduledAt || undefined,
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    setMessage("Draft saved on this device.");
  };

  const toggleFavorite = (id: FlyerStyleId) => {
    saveFavoriteFlyerStyle(id);
    setFavoriteStyle(id);
    setSelectedStyle(id);
  };

  const generateFlyer = async () => {
    setBusy("generate");
    setMessage(null);
    try {
      let res: { ok: boolean; message?: string; imageUrl?: string };
      if (selectedType.variant === "last_call") {
        res = await generateLastCallFlyer(selectedType.kind, selectedStyle);
      } else if (selectedType.kind === "flash") {
        res = await publishFlashMenuWithFlyer(selectedStyle);
      } else {
        res = await publishWeeklyMenuWithFlyer(selectedStyle);
      }
      if (res.ok && res.imageUrl) {
        setPreviewUrl(res.imageUrl);
        setMessageBody(
          [heading, intro, notes].filter(Boolean).join("\n\n"),
        );
        setStep(3);
        setMessage(res.message ?? "Flyer generated.");
      } else {
        setMessage(res.message ?? "Could not generate flyer.");
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Generate failed.");
    } finally {
      setBusy(null);
    }
  };

  const sendNow = async () => {
    setBusy("send");
    setMessage(null);
    try {
      const body =
        messageBody.trim() ||
        [heading, intro, notes].filter(Boolean).join("\n\n");
      const result = await sendAdminMessage({
        target: { type: "all" },
        body,
        mediaUrl: previewUrl ?? undefined,
      });
      setMessage(
        `Sent to ${result.sent} of ${result.total} contacts${result.failed ? ` (${result.failed} failed)` : ""}.`,
      );
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Send failed. Check Twilio + service account env.",
      );
    } finally {
      setBusy(null);
    }
  };

  const scheduleLater = () => {
    if (!scheduledAt) {
      setMessage("Pick a date and time to schedule.");
      return;
    }
    saveDraft();
    setMessage(
      `Scheduled locally for ${new Date(scheduledAt).toLocaleString()}. Use Messages → automations / cron for live WhatsApp sends.`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          Create and send menu flyers to your customers.
        </p>
        <ButtonLink href="/admin/menu" variant="outline" size="sm">
          Edit menus
        </ButtonLink>
      </div>

      {/* Stepper */}
      <div className="ct-admin-card flex flex-wrap items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        {STEPS.map((s, i) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition",
              step === s.n ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                step === s.n
                  ? "bg-primary text-primary-foreground"
                  : step > s.n
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {step > s.n ? <Check className="size-3.5" /> : s.n}
            </span>
            {s.label}
            {i < STEPS.length - 1 ? (
              <span className="ml-2 hidden h-px w-8 bg-border sm:block" />
            ) : null}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px_280px]">
        <div className="space-y-6">
          {step === 1 ? (
            <section className="ct-admin-card p-5">
              <h2 className="font-display text-lg font-medium">Create a new broadcast</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose the flyer type for this week&apos;s send.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {BROADCAST_TYPES.map((t) => {
                  const Icon = t.icon;
                  const active = typeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTypeId(t.id);
                        setSelectedStyle(t.defaultStyle);
                      }}
                      className={cn(
                        "relative rounded-xl border-2 p-4 text-left transition",
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      {active ? (
                        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3" />
                        </span>
                      ) : null}
                      <Icon className="size-5 text-primary" strokeWidth={1.75} />
                      <p className="mt-3 pr-6 text-sm font-semibold">{t.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{t.subtitle}</p>
                    </button>
                  );
                })}
              </div>
              <Button
                className="mt-5"
                size="lg"
                disabled={busy !== null || menuCount === 0}
                onClick={() => setStep(2)}
              >
                Continue to customize
              </Button>
              {menuCount === 0 ? (
                <p className="mt-2 text-xs text-destructive">
                  Publish menu items first — this type has 0 dishes.
                </p>
              ) : null}
            </section>
          ) : null}

          {step === 2 ? (
            <section className="ct-admin-card p-5">
              <div className="flex gap-2 border-b border-border pb-3 text-sm font-medium">
                {["Content", "Style"].map((tab, i) => (
                  <span
                    key={tab}
                    className={cn(
                      "rounded-lg px-3 py-1.5",
                      i === 0 ? "bg-primary/10 text-primary" : "text-muted-foreground",
                    )}
                  >
                    {tab}
                  </span>
                ))}
              </div>

              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="heading">Heading</Label>
                  <Input
                    id="heading"
                    value={heading}
                    onChange={(e) => setHeading(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intro">Intro message</Label>
                  <Textarea
                    id="intro"
                    rows={3}
                    value={intro}
                    onChange={(e) => setIntro(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Additional notes</Label>
                  <Textarea
                    id="notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Menu items: pulling {menuCount} from current{" "}
                  {selectedType.kind === "weekly" ? "weekly" : "flash"} menu.
                </p>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Flyer style
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {FLYER_STYLES.map((style) => {
                    const selected = selectedStyle === style.id;
                    const favorited = favoriteStyle === style.id;
                    return (
                      <div
                        key={style.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedStyle(style.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") setSelectedStyle(style.id);
                        }}
                        className={cn(
                          "relative cursor-pointer rounded-xl border-2 p-3 text-left transition",
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/40",
                        )}
                      >
                        <button
                          type="button"
                          aria-label="Favourite"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(style.id);
                          }}
                          className="absolute right-2 top-2 rounded-full p-1 hover:bg-muted"
                        >
                          <Heart
                            className={cn(
                              "size-3.5",
                              favorited ? "fill-red-500 text-red-500" : "text-muted-foreground",
                            )}
                          />
                        </button>
                        <div
                          className="mb-2 h-8 rounded-md"
                          style={{
                            background: `linear-gradient(135deg, ${style.brandBlue} 60%, ${style.accentRed})`,
                          }}
                        />
                        <p className="pr-5 text-xs font-semibold">{style.label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button disabled={busy !== null} onClick={() => void generateFlyer()}>
                  {busy === "generate" ? "Generating…" : "Generate & preview"}
                </Button>
              </div>
            </section>
          ) : null}

          {step >= 3 ? (
            <section className="ct-admin-card p-5">
              <h2 className="font-display text-lg font-medium">
                {step === 3 ? "Preview" : "Ready to send"}
              </h2>
              <div className="mt-4 space-y-2">
                <Label htmlFor="body">WhatsApp message</Label>
                <Textarea
                  id="body"
                  rows={5}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back to customize
                </Button>
                {step === 3 ? (
                  <Button onClick={() => setStep(4)}>Continue to send</Button>
                ) : null}
                <Button variant="outline" onClick={() => void generateFlyer()} disabled={busy !== null}>
                  Regenerate flyer
                </Button>
              </div>
            </section>
          ) : null}

          {message ? (
            <p className="rounded-xl border border-border bg-white px-4 py-3 text-sm text-primary">
              {message}
            </p>
          ) : null}
        </div>

        {/* Phone preview */}
        <div className="ct-admin-card flex flex-col items-center p-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            WhatsApp preview
          </p>
          <div className="relative w-[240px] rounded-[2rem] border-[10px] border-[#1a2332] bg-[#1a2332] p-2 shadow-xl">
            <div className="overflow-hidden rounded-[1.4rem] bg-[#ece5dd]">
              <div className="bg-[#075e54] px-3 py-2 text-center text-[10px] font-semibold text-white">
                Culinary Tales
              </div>
              <div className="flex min-h-[420px] flex-col gap-2 p-3">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Flyer preview"
                    className="w-full rounded-lg border border-black/5 object-contain"
                  />
                ) : (
                  <div className="flex flex-1 items-center justify-center rounded-lg bg-white/80 p-4 text-center text-xs text-muted-foreground">
                    Generate a flyer to preview it here
                  </div>
                )}
                {messageBody ? (
                  <div className="rounded-lg bg-white px-2.5 py-2 text-[10px] leading-relaxed text-foreground shadow-sm">
                    {messageBody.slice(0, 180)}
                    {messageBody.length > 180 ? "…" : ""}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Details + actions */}
        <div className="space-y-4">
          <div className="ct-admin-card p-5">
            <h3 className="text-sm font-semibold">Broadcast details</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Type</dt>
                <dd className="text-right font-medium">{selectedType.title.split("—")[1]?.trim()}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Menu items</dt>
                <dd className="font-medium">{menuCount} dishes</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Recipients</dt>
                <dd className="font-medium">
                  {contactCount != null ? `All opted-in (${contactCount})` : "All customers"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Style</dt>
                <dd className="font-medium">
                  {FLYER_STYLES.find((s) => s.id === selectedStyle)?.label}
                </dd>
              </div>
            </dl>
          </div>

          <div className="ct-admin-card space-y-2 p-5">
            <Button
              className="w-full"
              size="lg"
              disabled={busy !== null || !previewUrl}
              onClick={() => {
                setStep(4);
                void sendNow();
              }}
            >
              <Send className="size-4" />
              {busy === "send" ? "Sending…" : "Send to all customers"}
            </Button>
            <div className="space-y-2 pt-1">
              <Label htmlFor="sched" className="text-xs">
                Schedule for later
              </Label>
              <Input
                id="sched"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
              <Button
                variant="outline"
                className="w-full"
                disabled={busy !== null}
                onClick={scheduleLater}
              >
                Schedule for later
              </Button>
            </div>
            <Button variant="outline" className="w-full" onClick={saveDraft}>
              Save as draft
            </Button>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="space-y-4 pt-4">
        <h2 className="font-display text-xl font-medium">Past broadcasts</h2>
        {flyerWeeks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-white px-4 py-8 text-sm text-muted-foreground">
            No flyers yet — generate one above.
          </p>
        ) : (
          flyerWeeks.map((week) => (
            <section key={week.weekKey} className="ct-admin-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{weekHeadingFromKey(week.weekKey)}</h3>
                <p className="text-xs text-muted-foreground">
                  {week.items.length} flyer{week.items.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {week.items.map((b) => (
                  <article key={b.id} className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {kindLabel(b.kind)} · {new Date(b.sentAt).toLocaleDateString()}
                    </p>
                    {b.imageUrl ? (
                      <a href={b.imageUrl} target="_blank" rel="noreferrer">
                        <img
                          src={b.imageUrl}
                          alt="Menu flyer"
                          className="h-40 w-full rounded-lg border border-border object-contain"
                        />
                      </a>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
