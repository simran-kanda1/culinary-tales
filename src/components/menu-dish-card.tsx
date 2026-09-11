"use client";

import type { MenuItem } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { MealPhoto } from "@/components/meal-photo";
import { ButtonLink } from "@/components/ui/button";
import { mealComponentLabel } from "@/lib/meal-components";

type MenuDishCardProps = {
  item: MenuItem;
  priorityImage?: boolean;
  variant?: "weekly" | "flash";
  layout?: "grid" | "list";
};

export function MenuDishCard({
  item,
  priorityImage,
  variant = "weekly",
  layout = "list",
}: MenuDishCardProps) {
  const includes = (item.includedComponentIds ?? [])
    .map((id) => mealComponentLabel(id))
    .filter(Boolean);
  const isGrid = layout === "grid";

  return (
    <article className="overflow-hidden rounded-xl border border-border/80 bg-white shadow-[0_1px_3px_rgb(0_43_91_/0.04)] transition hover:shadow-[0_4px_16px_rgb(0_43_91_/0.08)]">
      <div className={isGrid ? "flex h-full flex-col" : "flex flex-col sm:flex-row sm:items-center"}>
        <div
          className={
            isGrid
              ? "relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted"
              : "relative aspect-square w-full shrink-0 overflow-hidden bg-muted sm:h-28 sm:w-28 sm:rounded-none md:h-32 md:w-32"
          }
        >
          <MealPhoto
            imagePrompt={item.imagePrompt}
            seedKey={item.id}
            imageUrl={item.imageUrl}
            alt={item.name}
            priority={priorityImage}
            className="object-cover"
          />
          {variant === "flash" ? (
            <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
              Flash
            </span>
          ) : null}
        </div>

        <div
          className={`flex min-w-0 flex-1 flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 ${isGrid ? "" : ""}`}
        >
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-medium leading-snug text-foreground">
              {item.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
            {includes.length > 0 ? (
              <p className="mt-2 inline-flex rounded-md bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Includes: {includes.join(", ")}
              </p>
            ) : variant === "flash" ? (
              <p className="mt-2 text-xs text-muted-foreground">Served as listed · no substitutions</p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
            <p className="text-lg font-semibold text-primary">{formatMoney(item.priceCents)}</p>
            <ButtonLink
              href={`/order?dish=${item.id}`}
              size="sm"
              className="rounded-lg px-3"
            >
              + Add
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  );
}
