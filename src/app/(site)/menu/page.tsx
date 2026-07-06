"use client";

import { useAppState } from "@/context/app-state";
import { MenuDishCard } from "@/components/menu-dish-card";
import { MIN_MEALS_PER_ORDER, DISH_PRICE_LABEL } from "@/lib/constants";
import { FLASH_MENU_VISIBILITY_NOTE } from "@/lib/flash-schedule";
import { ButtonLink } from "@/components/ui/button";

export default function MenuPage() {
  const { weeklyMenu, flashMenu, visibleFlashMenu, hydrated } = useAppState();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  const weekLabel = `Week of ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}`;

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-primary/20 bg-brand-blue-light/30">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="ct-menu-banner rounded-md">{weekLabel}</div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Weekly tiffin menu
          </h1>
          <p className="mt-3 max-w-none text-sm leading-relaxed text-muted-foreground sm:text-base">
            Each dish lists the <strong className="text-foreground">name</strong>,{" "}
            <strong className="text-foreground">description</strong>,{" "}
            <strong className="text-foreground">price</strong>, what&apos;s included, and{" "}
            <strong className="text-foreground">substitution options</strong>, the same info
            you put on the blue menu flyer. Minimum {MIN_MEALS_PER_ORDER} meals per delivery (
            {DISH_PRICE_LABEL} on weekly plates).
          </p>
          <ButtonLink href="/order" className="mt-6" size="lg">
            Build your order
          </ButtonLink>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
            Weekly dishes · {weeklyMenu.length}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {weeklyMenu.map((item, i) => (
              <MenuDishCard
                key={item.id}
                item={item}
                priorityImage={i < 2}
                variant="weekly"
                layout="grid"
              />
            ))}
          </div>
        </section>

        {visibleFlashMenu.length > 0 ? (
          <section className="border-t border-border pt-10">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
              Flash add-ons · {visibleFlashMenu.length}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Priced individually. No substitutions on flash items. Available Fridays and Saturdays.
            </p>
            <div className="mt-4 flex flex-col gap-4">
              {visibleFlashMenu.map((item, i) => (
                <MenuDishCard key={item.id} item={item} priorityImage={i === 0} variant="flash" />
              ))}
            </div>
          </section>
        ) : flashMenu.length > 0 ? (
          <p className="border-t border-border pt-10 text-sm text-muted-foreground">
            {FLASH_MENU_VISIBILITY_NOTE}
          </p>
        ) : null}
      </div>
    </div>
  );
}
