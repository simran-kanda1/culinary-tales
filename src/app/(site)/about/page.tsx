import { ButtonLink } from "@/components/ui/button";
import { Leaf, Heart, Sparkles } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="ct-marble-section min-h-screen">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">About</p>
        <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">culinary tales</h1>
        <p className="ct-brand-sub mt-2">&amp; catering</p>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          We prepare fresh, lovingly made plates for weekly tiffin routes across Peel and
          the GTA — the same care you get at a family table, with the blue-menu tradition
          your neighbours already know.
        </p>

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {[
            { icon: Sparkles, title: "Fresh Ingredients", body: "Cooked weekly for delivery day." },
            { icon: Leaf, title: "Authentic Flavors", body: "Homemade recipes, halal kitchen." },
            { icon: Heart, title: "Community Focused", body: "Families and seniors welcome." },
          ].map((v) => (
            <div key={v.title} className="text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <v.icon className="size-5" strokeWidth={1.6} />
              </span>
              <p className="mt-3 font-display text-lg font-medium">{v.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{v.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 space-y-6 border-t border-border pt-10">
          <div>
            <h2 className="font-display text-2xl font-medium">What we do</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Wednesday we publish the weekly menu with photos. Customers order by
              Thursday, we prep Friday, and deliver on zone days. Flash menus are shorter:
              two to four items, no substitutions.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-medium">How we price</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Weekly dishes start from $13 each with naan and rice included. Flash items
              are priced individually.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/order" size="lg">
            Place a tiffin order
          </ButtonLink>
          <ButtonLink href="/catering" size="lg" variant="outline">
            Catering inquiry
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
