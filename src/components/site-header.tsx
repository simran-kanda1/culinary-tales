"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/context/app-state";
import { BrandLogo } from "@/components/brand-logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/order", label: "Tiffin" },
  { href: "/catering", label: "Catering" },
  { href: "/schedule", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, logout, hydrated } = useAppState();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/95 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:h-[4.5rem] sm:px-6 md:grid-cols-[1fr_auto_1fr]">
        <BrandLogo />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active =
              l.href === "/"
                ? pathname === "/"
                : pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "px-3 py-2 text-sm font-medium transition",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-end gap-2">
          {!hydrated ? (
            <span className="h-10 w-28 animate-pulse rounded-xl bg-muted" />
          ) : user?.role === "admin" || user?.role === "kitchen" || user?.role === "driver" ? (
            <>
              <ButtonLink href="/admin" size="sm" variant="outline">
                Console
              </ButtonLink>
              <Button type="button" size="sm" variant="ghost" onClick={() => logout()}>
                Log out
              </Button>
            </>
          ) : user?.role === "customer" ? (
            <>
              <ButtonLink href="/account/orders" size="sm" variant="ghost" className="hidden sm:inline-flex">
                My orders
              </ButtonLink>
              <ButtonLink href="/order" size="lg" className="h-10 px-5 text-sm">
                Order Now
              </ButtonLink>
            </>
          ) : (
            <>
              <ButtonLink href="/login" size="sm" variant="ghost" className="hidden sm:inline-flex">
                Log in
              </ButtonLink>
              <ButtonLink href="/order" size="lg" className="h-10 px-5 text-sm">
                Order Now
              </ButtonLink>
            </>
          )}
        </div>
      </div>
      <div className="flex border-t border-border/60 bg-brand-cream/80 px-3 py-2 md:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-brand-navy hover:bg-white"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
