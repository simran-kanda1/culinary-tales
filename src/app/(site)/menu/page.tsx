"use client";

import { useState } from "react";
import { useAppState } from "@/context/app-state";
import { MenuDishCard } from "@/components/menu-dish-card";
import { MIN_MEALS_PER_ORDER, DISH_PRICE_LABEL } from "@/lib/constants";
import { FLASH_MENU_VISIBILITY_NOTE } from "@/lib/flash-schedule";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function MenuPage() {
  const { weeklyMenu, flashMenu, visibleFlashMenu, hydrated } = useAppState();
  const [tab, setTab] = useState<"weekly" | "flash">("weekly");

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream/40">
      <div className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            Culinary Tales
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl">
            This week&apos;s menu
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Freshly prepared. Updated every Wednesday. Minimum {MIN_MEALS_PER_ORDER} meals (
            {DISH_PRICE_LABEL}).
          </p>
          <div className="mt-8 flex gap-2">
            <button
              type="button"
              onClick={() => setTab("weekly")}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                tab === "weekly"
                  ? "bg-primary text-primary-foreground"
                  : "bg-white text-muted-foreground ring-1 ring-border hover:text-foreground",
              )}
            >
              Weekly menu
            </button>
            <button
              type="button"
              onClick={() => setTab("flash")}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                tab === "flash"
                  ? "bg-primary text-primary-foreground"
                  : "bg-white text-muted-foreground ring-1 ring-border hover:text-foreground",
              )}
            >
              Flash menu
            </button>
          </div>
          <ButtonLink href="/order" className="mt-6" size="lg">
            Build your order
          </ButtonLink>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6">
        {tab === "weekly" ? (
          <div className="flex flex-col gap-4">
            {weeklyMenu.map((item, i) => (
              <MenuDishCard
                key={item.id}
                item={item}
                priorityImage={i < 2}
                variant="weekly"
                layout="list"
              />
            ))}
          </div>
        ) : visibleFlashMenu.length > 0 ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Priced individually. No substitutions. Available Fridays and Saturdays.
            </p>
            {visibleFlashMenu.map((item, i) => (
              <MenuDishCard key={item.id} item={item} priorityImage={i === 0} variant="flash" />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border bg-white px-4 py-8 text-sm text-muted-foreground">
            {flashMenu.length > 0
              ? FLASH_MENU_VISIBILITY_NOTE
              : "No flash menu published this week."}
          </p>
        )}
      </div>
    </div>
  );
}
