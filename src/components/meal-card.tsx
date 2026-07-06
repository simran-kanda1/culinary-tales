"use client";

import type { MenuItem } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { MealPhoto } from "@/components/meal-photo";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MealCardProps = {
  item: MenuItem;
  priorityImage?: boolean;
  variant?: "weekly" | "flash";
};

export function MealCard({ item, priorityImage, variant = "weekly" }: MealCardProps) {
  return (
    <article
      className={cn(
        "ct-card group flex flex-col overflow-hidden",
        variant === "flash" && "ring-1 ring-primary/15",
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-blue-light/30">
        <MealPhoto
          imagePrompt={item.imagePrompt}
          seedKey={item.id}
          imageUrl={item.imageUrl}
          alt={item.name}
          priority={priorityImage}
        />
        {variant === "flash" ? (
          <span className="absolute left-3 top-3 rounded bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
            Flash
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t border-border p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold uppercase leading-snug tracking-wide text-foreground">
            {item.name}
          </h3>
          <span className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-sm font-bold text-primary-foreground">
            {formatMoney(item.priceCents)}
          </span>
        </div>
        <p className="text-sm font-medium text-primary">{item.description}</p>
        <div className="rounded-lg bg-secondary/80 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>
            <span className="font-semibold text-brand-blue-dark">Includes:</span>{" "}
            {item.includedSides}
          </p>
          {variant === "weekly" ? (
            <p className="mt-1.5">{item.substituteHint}</p>
          ) : (
            <p className="mt-1.5 text-brand-blue-dark">No substitutions on flash items.</p>
          )}
        </div>
        {item.tags?.length ? (
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <span
                key={t}
                className="rounded border border-border bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        ) : null}
        <ButtonLink href={`/order?dish=${item.id}`} variant="outline" size="sm" className="mt-auto w-full">
          Add to order
        </ButtonLink>
      </div>
    </article>
  );
}
