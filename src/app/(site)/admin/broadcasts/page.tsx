"use client";

import { useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { useAppState } from "@/context/app-state";
import { groupBroadcastsByWeek } from "@/lib/broadcast-merge";
import { weekHeadingFromKey } from "@/lib/flyer-week";
import {
  FLYER_STYLES,
  loadFavoriteFlyerStyle,
  saveFavoriteFlyerStyle,
  type FlyerStyleId,
} from "@/lib/flyer-styles";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    publishWeeklyMenuWithFlyer,
    publishFlashMenuWithFlyer,
    generateLastCallFlyer,
    sendWeeklyMenuBroadcast,
    sendFlashMenuBroadcast,
  } = useAppState();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<FlyerStyleId>("classic");
  const [favoriteStyle, setFavoriteStyle] = useState<FlyerStyleId>("classic");

  useEffect(() => {
    setSelectedStyle(loadFavoriteFlyerStyle());
    setFavoriteStyle(loadFavoriteFlyerStyle());
  }, []);

  const flyerWeeks = useMemo(
    () =>
      groupBroadcastsByWeek(
        broadcasts.filter((b) => b.channel === "generated_flyer" && b.imageUrl),
      ),
    [broadcasts],
  );

  if (!hydrated || !user || user.role !== "admin") return null;

  const run = async (
    key: string,
    fn: () => Promise<{ ok: boolean; message?: string }>,
  ) => {
    setBusy(key);
    setMessage(null);
    const res = await fn();
    setBusy(null);
    setMessage(res.ok ? (res.message ?? "Done.") : (res.message ?? "Failed."));
  };

  const toggleFavorite = (id: FlyerStyleId) => {
    saveFavoriteFlyerStyle(id);
    setFavoriteStyle(id);
    setSelectedStyle(id);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Pick a flyer style, heart your favourite, then generate branded menu images for
        WhatsApp.
      </p>

      <section className="rounded-xl border border-border bg-white p-5">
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
                  "relative cursor-pointer rounded-xl border-2 p-4 text-left transition",
                  selected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/40",
                )}
              >
                <button
                  type="button"
                  aria-label={favorited ? "Remove favourite" : "Set as favourite"}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(style.id);
                  }}
                  className="absolute right-3 top-3 rounded-full p-1 hover:bg-muted"
                >
                  <Heart
                    className={cn(
                      "size-4",
                      favorited ? "fill-red-500 text-red-500" : "text-muted-foreground",
                    )}
                  />
                </button>
                <div
                  className="mb-3 h-10 rounded-md"
                  style={{
                    background: `linear-gradient(135deg, ${style.brandBlue} 60%, ${style.accentRed})`,
                  }}
                />
                <p className="pr-6 text-sm font-semibold text-foreground">{style.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{style.description}</p>
              </div>
            );
          })}
        </div>
        {favoriteStyle ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Favourite:{" "}
            <span className="font-semibold text-foreground">
              {FLYER_STYLES.find((s) => s.id === favoriteStyle)?.label}
            </span>{" "}
            — used by default when you generate.
          </p>
        ) : null}
      </section>

      <div className="flex flex-wrap gap-3">
        <Button
          disabled={busy !== null}
          onClick={() => run("weekly-flyer", () => publishWeeklyMenuWithFlyer(selectedStyle))}
        >
          {busy === "weekly-flyer" ? "Working…" : "Generate weekly menu flyer"}
        </Button>
        <Button
          variant="outline"
          disabled={busy !== null}
          onClick={() => run("flash-flyer", () => publishFlashMenuWithFlyer(selectedStyle))}
        >
          {busy === "flash-flyer" ? "Working…" : "Generate flash menu flyer"}
        </Button>
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run("weekly-last-call", () => generateLastCallFlyer("weekly", selectedStyle))
          }
        >
          {busy === "weekly-last-call" ? "Working…" : "Generate last call flyer (weekly)"}
        </Button>
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run("flash-last-call", () => generateLastCallFlyer("flash", selectedStyle))
          }
        >
          {busy === "flash-last-call" ? "Working…" : "Generate last call flyer (flash)"}
        </Button>
        <Button variant="secondary" disabled={busy !== null} onClick={sendWeeklyMenuBroadcast}>
          Preview weekly message
        </Button>
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={sendFlashMenuBroadcast}
        >
          Preview flash message
        </Button>
        <ButtonLink href="/admin/menu" variant="outline">
          Edit menus
        </ButtonLink>
      </div>
      {message ? <p className="mt-4 text-sm text-primary">{message}</p> : null}

      <div className="mt-10 space-y-8">
        {flyerWeeks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-sm text-muted-foreground">
            No flyers yet — publish a menu to generate the first flyer.
          </p>
        ) : (
          flyerWeeks.map((week) => (
            <section key={week.weekKey} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{weekHeadingFromKey(week.weekKey)}</h2>
                <p className="text-xs text-muted-foreground">
                  {week.items.length} flyer{week.items.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="space-y-4">
                {week.items.map((b) => (
                  <article
                    key={b.id}
                    className="rounded-2xl border border-border bg-card/40 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{kindLabel(b.kind)}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(b.sentAt).toLocaleString()}
                      </p>
                    </div>
                    {b.imageUrl ? (
                      <a href={b.imageUrl} target="_blank" rel="noreferrer" className="mt-4 block">
                        <img
                          src={b.imageUrl}
                          alt="Menu flyer"
                          className="max-h-80 rounded-lg border border-border object-contain"
                        />
                      </a>
                    ) : null}
                    <p className="mt-3 rounded-lg border border-border bg-muted/30 px-3 py-2 font-mono text-xs">
                      {b.preview}
                    </p>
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
