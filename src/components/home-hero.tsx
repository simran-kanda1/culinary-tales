"use client";

import Link from "next/link";
import Image from "next/image";
import { useAppState } from "@/context/app-state";
import { DISH_PRICE_LABEL, MIN_MEALS_PER_ORDER } from "@/lib/constants";
import { MealPhoto } from "@/components/meal-photo";
import { ButtonLink } from "@/components/ui/button";

export function HomeHero() {
  const { weeklyMenu, hydrated, user } = useAppState();
  const featured = weeklyMenu.slice(0, 3);

  return (
    <section className="ct-marble-section border-b border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-16">
        <div>
          <div className="ct-menu-banner mb-6 rounded-md">
            This week&apos;s tiffin menu
          </div>
          <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
            Weekly meals,
            <span className="text-primary"> delivered fresh.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Seven rotating dishes at{" "}
            <strong className="font-semibold text-brand-blue-dark">{DISH_PRICE_LABEL}</strong>
            , with naan &amp; rice included. Order online, pick your route, and we prep
            fresh for delivery day. Minimum {MIN_MEALS_PER_ORDER} meals per box.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {hydrated && user?.role === "customer" ? (
              <>
                <ButtonLink href="/order" size="lg">
                  Order now
                </ButtonLink>
                <ButtonLink href="/account/orders" size="lg" variant="outline">
                  My orders
                </ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink href="/login" size="lg">
                  Log in
                </ButtonLink>
                <ButtonLink href="/login?mode=register" size="lg" variant="outline">
                  Sign up
                </ButtonLink>
                <ButtonLink href="/menu" size="lg" variant="ghost">
                  View menu
                </ButtonLink>
              </>
            )}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            GTA{" "}
            <Link
              href="/schedule"
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              delivery deadlines
            </Link>
          </p>
        </div>

        <div className="relative">
          <div className="absolute -right-2 -top-4 z-10 sm:-right-4 sm:-top-6">
            <Image
              src="/halal-logo.png"
              alt="Halal certified"
              width={96}
              height={96}
              className="h-20 w-20 rounded-full border-4 border-white bg-white object-contain shadow-lg sm:h-24 sm:w-24"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {hydrated && featured.length > 0 ? (
              <>
                <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-xl border border-border shadow-md ring-1 ring-primary/10">
                  <MealPhoto
                    imagePrompt={featured[0]!.imagePrompt}
                    seedKey={featured[0]!.id}
                    imageUrl={featured[0]!.imageUrl}
                    alt={featured[0]!.name}
                    priority
                  />
                </div>
                {featured.slice(1).map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-xl border border-border shadow-sm ring-1 ring-primary/5"
                  >
                    <MealPhoto
                      imagePrompt={item.imagePrompt}
                      seedKey={item.id}
                      imageUrl={item.imageUrl}
                      alt={item.name}
                    />
                  </div>
                ))}
              </>
            ) : (
              <div className="col-span-2 grid gap-3 sm:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="aspect-square animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
