import Link from "next/link";
import { HomeHero } from "@/components/home-hero";
import { DELIVERY_ZONES, SCHEDULE_COPY } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div>
      <HomeHero />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">How it works</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          The same rhythm your kitchen already runs, now on a clean, professional site.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "1",
              title: "Weekly menu drops",
              body: "Seven dishes go live with photos, like your blue weekly flyer.",
            },
            {
              step: "2",
              title: "Build your box",
              body: "Customers order online with route, address, and side choices.",
            },
            {
              step: "3",
              title: "Zone delivery",
              body: "GTA delivery zones. Each area has its own delivery day.",
            },
          ].map((c) => (
            <div key={c.step} className="ct-card p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                {c.step}
              </span>
              <p className="mt-4 text-lg font-semibold">{c.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-brand-blue-light/25">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Delivery zones</h2>
          <p className="mt-2 text-muted-foreground">
            We deliver across the GTA on different days by area. You only enter your address at
            checkout.
          </p>
          <div className="mt-4">
            <Link href="/schedule" className="text-sm font-semibold text-primary hover:underline">
              Full deadline calendar →
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {DELIVERY_ZONES.map((z) => (
              <div key={z.id} className="ct-card p-5">
                <p className="text-lg font-semibold text-primary">{z.label}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Delivery: <span className="font-semibold text-foreground">{z.deliveryDay}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-primary/25 bg-white shadow-sm">
          <div className="ct-menu-banner">Order deadlines</div>
          <div className="px-6 py-8 sm:px-10">
            <ul className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ["Menu published", SCHEDULE_COPY.weeklyMenuSent],
                ["Weekly orders due", SCHEDULE_COPY.weeklyOrderDue],
                ["Flash menu", SCHEDULE_COPY.flashMenuSent],
                ["Flash orders due", SCHEDULE_COPY.flashOrderDue],
              ].map(([label, value]) => (
                <li
                  key={label}
                  className="flex justify-between rounded-lg border border-border bg-secondary/50 px-4 py-3"
                >
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-semibold text-brand-blue-dark">{value}</span>
                </li>
              ))}
            </ul>
            <ButtonLink href="/menu" className="mt-8">
              See full menu with photos
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
