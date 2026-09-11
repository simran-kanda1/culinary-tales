import Link from "next/link";
import { DELIVERY_ZONES, SCHEDULE_COPY } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/button";

export default function SchedulePage() {
  return (
    <div className="ct-marble-section min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          How it works
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
          Cutoffs &amp; delivery days
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Plan around the same schedule as your WhatsApp menu blasts, published here for
          customers ordering online.
        </p>

        <ol className="mt-12 space-y-6">
          {[
            {
              title: "Sunday – Tuesday: orders closed",
              detail:
                "No new orders until the weekly menu drops on Wednesday. Prep and delivery still run for earlier orders.",
            },
            {
              title: `${SCHEDULE_COPY.weeklyMenuSent}: weekly menu drops`,
              detail: "Seven dishes with photos. Order online or reply on WhatsApp.",
            },
            {
              title: `${SCHEDULE_COPY.weeklyOrderDue}: weekly orders close`,
              detail: "Lock in by Thursday night for Friday prep.",
            },
            {
              title: `${SCHEDULE_COPY.flashMenuSent}: flash menu goes out`,
              detail: "Two to four add-ons at different prices. No substitutions.",
            },
            {
              title: `${SCHEDULE_COPY.flashOrderDue}: flash orders close`,
              detail: "Saturday end of day before zone delivery runs.",
            },
          ].map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <p className="font-display text-xl font-medium text-foreground">{step.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <section className="mt-16 rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10">
          <h2 className="font-display text-2xl font-medium">Delivery areas</h2>
          <p className="mt-2 text-sm text-white/75">
            Your delivery day is set automatically from your address.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {DELIVERY_ZONES.map((z) => (
              <div
                key={z.id}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm"
              >
                <p className="font-medium">{z.label}</p>
                <p className="mt-1 text-white/70">Delivery: {z.deliveryDay}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/menu" size="lg">
            View menu
          </ButtonLink>
          <ButtonLink href="/order" size="lg" variant="outline">
            Place an order
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
