"use client";

import type { MenuItem } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { MealPhoto } from "@/components/meal-photo";
import { ButtonLink } from "@/components/ui/button";
import { getSubstitutionOptions } from "@/lib/substitutions";
import { mealComponentLabel } from "@/lib/meal-components";

type MenuDishCardProps = {
  item: MenuItem;
  priorityImage?: boolean;
  variant?: "weekly" | "flash";
  /** grid = two-column menu cards; list = full-width horizontal row */
  layout?: "grid" | "list";
};

export function MenuDishCard({
  item,
  priorityImage,
  variant = "weekly",
  layout = "list",
}: MenuDishCardProps) {
  const substitutions = variant === "weekly" ? getSubstitutionOptions(item) : [];
  const isGrid = layout === "grid";

  return (
    <article
      className={`overflow-hidden rounded-lg border border-border bg-white shadow-sm transition-shadow hover:shadow-md ${isGrid ? "flex h-full flex-col" : ""}`}
    >
      <div className={isGrid ? "flex h-full flex-col" : "flex flex-col sm:flex-row"}>
        <div
          className={
            isGrid
              ? "relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-brand-blue-light/20"
              : "relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-brand-blue-light/20 sm:aspect-auto sm:h-auto sm:w-44 md:w-52"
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
            <span className="absolute left-2 top-2 rounded bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
              Flash
            </span>
          ) : null}
        </div>

        <div
          className={`flex min-w-0 flex-1 flex-col gap-3 p-4 ${isGrid ? "" : "sm:p-5"}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
            <h3
              className={`font-semibold uppercase leading-snug tracking-wide text-foreground ${isGrid ? "text-sm" : "text-base"}`}
            >
              {item.name}
            </h3>
            <p className={`shrink-0 font-bold text-primary ${isGrid ? "text-base" : "text-lg"}`}>
              {formatMoney(item.priceCents)}
            </p>
          </div>

          <p
            className={`leading-relaxed text-muted-foreground ${isGrid ? "line-clamp-3 text-xs" : "text-sm"}`}
          >
            {item.description}
          </p>

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
            <p className="text-xs font-semibold uppercase text-primary">Included with meal</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {(item.includedComponentIds ?? []).map((id) => (
                <li
                  key={id}
                  className="rounded border border-primary/20 bg-white px-2 py-0.5 text-xs font-medium text-foreground"
                >
                  {mealComponentLabel(id)}
                </li>
              ))}
            </ul>
          </div>

          {variant === "weekly" && substitutions.length > 0 ? (
            <div className="rounded-md border border-primary/25 bg-brand-blue-light/40 px-3 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Swap options at checkout
              </p>
              <ul className={`mt-2 grid gap-1 ${isGrid ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                {substitutions.map((opt) => (
                  <li
                    key={opt}
                    className="text-xs text-foreground before:mr-1 before:text-primary before:content-['•']"
                  >
                    {opt}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs font-medium text-muted-foreground">
              Flash item. Served as listed, no substitutions.
            </p>
          )}

          {item.tags?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((t) => (
                <span
                  key={t}
                  className="rounded border border-primary/20 bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase text-primary"
                >
                  {t}
                </span>
              ))}
            </div>
          ) : null}

          <ButtonLink href={`/order?dish=${item.id}`} size="sm" className="mt-auto w-full">
            Order this dish
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
