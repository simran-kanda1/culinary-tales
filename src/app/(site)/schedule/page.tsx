import Link from "next/link";
import { DELIVERY_ZONES, SCHEDULE_COPY } from "@/lib/constants";

export default function SchedulePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="ct-menu-banner mb-8 rounded-md">Weekly rhythm</div>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Cutoffs &amp; delivery days
      </h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Plan around the same schedule as your WhatsApp menu blasts, published here for
        customers ordering online.
      </p>

      <ol className="mt-10 space-y-4">
        {[
          {
            title: `${SCHEDULE_COPY.weeklyMenuSent}: weekly menu published`,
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
          <li key={step.title} className="ct-card flex gap-4 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold text-foreground">{step.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14">
        <h2 className="text-xl font-semibold text-primary">Delivery areas</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Your delivery day is set automatically from your address. No zone to pick at checkout.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {DELIVERY_ZONES.map((z) => (
            <div key={z.id} className="ct-card px-4 py-3 text-sm">
              <p className="font-medium text-foreground">{z.label}</p>
              <p className="mt-1 text-muted-foreground">Delivery: {z.deliveryDay}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        <Link href="/menu" className="font-semibold text-primary hover:underline">
          View menu
        </Link>{" "}
        ·{" "}
        <Link href="/order" className="font-semibold text-primary hover:underline">
          Place an order
        </Link>
      </p>
    </div>
  );
}
