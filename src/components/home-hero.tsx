"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Leaf,
  MapPin,
  Truck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useAppState } from "@/context/app-state";
import { MIN_MEALS_PER_ORDER, DELIVERY_ZONES } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/button";

export function HomeHero() {
  const { hydrated, user } = useAppState();

  return (
    <>
      {/* Hero — local food photo (instant) + soft navy fade */}
      <section className="relative isolate min-h-[min(82vh,700px)] overflow-hidden bg-[#1a2332]">
        <div className="absolute inset-0">
          <Image
            src="/hero-spread.png"
            alt="Homestyle Indian meal with curry, rice, and naan"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 bg-black/25" aria-hidden />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#001a38]/70 via-[#001a38]/25 to-transparent"
          aria-hidden
        />
        <div
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/40 to-transparent"
          aria-hidden
        />

        <div className="relative mx-auto flex min-h-[min(82vh,700px)] max-w-6xl flex-col px-4 pt-24 sm:px-6 lg:pt-28">
          <div className="ct-hero-fade my-auto max-w-xl py-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/90">
              Homemade · Halal · GTA delivery
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] text-white sm:text-5xl lg:text-[3.6rem]">
              Food that feels like home.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              Freshly prepared tiffin meals and catering made with the flavours you grew
              up with.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/menu" size="lg" className="bg-primary text-white hover:bg-primary/90">
                Explore This Week&apos;s Menu
                <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink
                href="/catering"
                size="lg"
                className="border border-white/70 bg-transparent text-white hover:bg-white/10"
              >
                Catering Inquiries
              </ButtonLink>
            </div>
            {hydrated && user?.role === "customer" ? (
              <p className="mt-4 text-sm text-white/75">
                Ready to order?{" "}
                <Link href="/order" className="font-semibold underline-offset-4 hover:underline">
                  Build your box →
                </Link>
              </p>
            ) : null}
          </div>

          <div className="mb-6 grid gap-4 rounded-2xl border border-white/15 bg-black/25 px-4 py-4 backdrop-blur-[2px] sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {[
              { icon: UtensilsCrossed, label: "From $13 / meal" },
              { icon: Leaf, label: "Naan & rice included" },
              { icon: Users, label: `Minimum ${MIN_MEALS_PER_ORDER} meals` },
              { icon: Truck, label: "Serving across the GTA" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-white">
                <item.icon className="size-5 shrink-0 opacity-90" strokeWidth={1.5} />
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-cream/80">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="ct-section-title text-center text-foreground">
            Made for your week.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-muted-foreground">
            Weekly tiffin for busy days, or catering when you&apos;re feeding a crowd.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <Link
              href="/menu"
              className="group overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[16/10] bg-primary/80">
                <Image
                  src="/card-tiffin.png"
                  alt="Weekly tiffin meals in containers"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="px-6 py-6">
                <p className="font-display text-2xl font-medium">Tiffin Service</p>
                <p className="mt-2 text-sm text-white/75">
                  Fresh weekly meals, starting at $13.
                </p>
                <p className="mt-4 text-sm font-semibold text-white group-hover:underline">
                  View Weekly Menu →
                </p>
              </div>
            </Link>

            <Link
              href="/catering"
              className="group overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[16/10] bg-primary/80">
                <Image
                  src="/card-catering.png"
                  alt="Catering buffet spread"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="px-6 py-6">
                <p className="font-display text-2xl font-medium">Catering</p>
                <p className="mt-2 text-sm text-white/75">
                  Food for gatherings, offices, and celebrations.
                </p>
                <p className="mt-4 text-sm font-semibold text-white group-hover:underline">
                  Get a Catering Quote →
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="ct-section-title text-center text-foreground">
            The same weekly kitchen rhythm — now online.
          </h2>
          <div className="relative mt-14 grid gap-10 md:grid-cols-3">
            <div
              className="pointer-events-none absolute left-[16%] right-[16%] top-5 hidden h-px bg-border md:block"
              aria-hidden
            />
            {[
              {
                step: "1",
                title: "Weekly menu drops",
                body: "Seven dishes go live every Wednesday with photos.",
              },
              {
                step: "2",
                title: "Build your box",
                body: "Pick dishes, sides, and your delivery address online.",
              },
              {
                step: "3",
                title: "We deliver",
                body: "Fresh meals arrive on your zone’s delivery day.",
              },
            ].map((c) => (
              <div key={c.step} className="relative text-center">
                <span className="relative z-10 mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
                  {c.step}
                </span>
                <p className="mt-5 font-display text-xl font-medium text-foreground">{c.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-cream/70">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="ct-section-title text-foreground">Serving across the GTA</h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              Your delivery day is set automatically from your address at checkout — no
              zone to pick.
            </p>
            <Link
              href="/schedule"
              className="mt-6 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Full order deadlines →
            </Link>
          </div>
          <div className="grid gap-3">
            {DELIVERY_ZONES.map((z) => (
              <div
                key={z.id}
                className="flex items-center gap-4 rounded-xl border border-border/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgb(0_43_91_/0.04)]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="size-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-display text-lg font-medium text-foreground">{z.label}</p>
                  <p className="text-sm text-muted-foreground">Delivery {z.deliveryDay}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-brand-cream/50 shadow-[0_1px_3px_rgb(0_43_91_/0.04)] lg:grid lg:grid-cols-2">
            <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[380px]">
              <Image
                src="/card-tiffin.png"
                alt="Culinary Tales meal containers ready for the week"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center px-8 py-10 sm:px-10 lg:px-12">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Why Culinary Tales
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium text-foreground sm:text-4xl">
                Meals you can feel good about.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Homestyle cooking, packed for busy weeks — the same care as your kitchen table.
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {[
                  "Homemade recipes",
                  "Halal ingredients",
                  "Naan & rice included",
                  "Reliable GTA delivery",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 rounded-xl border border-border/60 bg-white px-3.5 py-3 text-sm font-medium text-foreground"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="size-3.5" strokeWidth={2.5} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/order" size="lg" className="mt-8 w-fit">
                Order Now
                <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
