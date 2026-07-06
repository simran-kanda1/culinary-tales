"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/context/app-state";
import { BrandLogo } from "@/components/brand-logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/menu", label: "Menu" },
  { href: "/order", label: "Order" },
  { href: "/catering", label: "Catering" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/schedule", label: "Deadlines" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, logout, hydrated } = useAppState();

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="bg-primary px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-primary-foreground">
        Halal weekly tiffin · GTA · Starting from $13/meal
      </div>
      <div className="border-b border-border">
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo />
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((l) => {
              const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-md px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-accent text-primary"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-primary",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            {!hydrated ? (
              <span className="h-9 w-20 animate-pulse rounded-md bg-muted" />
            ) : user?.role === "admin" ? (
              <>
                <ButtonLink href="/admin" size="sm" variant="secondary">
                  Admin
                </ButtonLink>
                <Button type="button" size="sm" variant="outline" onClick={() => logout()}>
                  Log out
                </Button>
              </>
            ) : user?.role === "customer" ? (
              <>
                <ButtonLink href="/account/orders" size="sm" variant="outline">
                  My orders
                </ButtonLink>
                <Button type="button" size="sm" onClick={() => logout()}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <ButtonLink href="/login" size="sm" variant="outline">
                  Log in
                </ButtonLink>
                <ButtonLink href="/login?mode=register" size="sm">
                  Sign up
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex border-b border-border bg-brand-blue-light/40 px-4 py-2 lg:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-2 gap-y-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-2 py-1 text-xs font-medium text-brand-blue-dark hover:bg-white/60"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
