"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LogOut, Search } from "lucide-react";
import { useAppState } from "@/context/app-state";
import { AdminGate } from "@/components/admin/admin-gate";
import {
  ADMIN_SITE_LINK,
  adminNavActive,
  adminPageTitle,
  navForRole,
} from "@/lib/admin-nav";
import { isDriverRole, isKitchenRole, isStaffRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated, logout, orders } = useAppState();
  const [query, setQuery] = useState("");

  const isKitchen = isKitchenRole(user?.role);
  const isDriver = isDriverRole(user?.role);
  const isDashboard = pathname === "/admin";

  useEffect(() => {
    if (!pathname) return;
    if (isKitchen && !pathname.startsWith("/admin/analytics")) {
      router.replace("/admin/analytics");
    }
    if (isDriver && !pathname.startsWith("/admin/driver")) {
      router.replace("/admin/driver");
    }
  }, [isKitchen, isDriver, pathname, router]);

  const greeting = useMemo(
    () => greetingForHour(new Date().getHours()),
    [],
  );

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return orders
      .filter((o) => {
        const name = (o.customerName ?? "").toLowerCase();
        const id = o.id.toLowerCase();
        const phone = (o.customerPhone ?? "").toLowerCase();
        return name.includes(q) || id.includes(q) || phone.includes(q);
      })
      .slice(0, 6);
  }, [orders, query]);

  if (!hydrated) {
    return (
      <div className="flex h-screen overflow-hidden bg-brand-admin-bg">
        <div className="hidden w-56 shrink-0 animate-pulse bg-primary/20 md:block" />
        <div className="flex-1 p-8">
          <div className="h-10 w-48 animate-pulse rounded bg-muted" />
          <div className="mt-8 h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (!user || !isStaffRole(user.role)) {
    return <AdminGate />;
  }

  const navItems = navForRole(user.role);
  const title = adminPageTitle(pathname, user.role);
  const homeHref = isKitchen
    ? "/admin/analytics"
    : isDriver
      ? "/admin/driver"
      : "/admin";

  const roleBadge = isKitchen ? "Kitchen" : isDriver ? "Driver" : null;
  const firstName = user.name?.split(" ")[0] || "Admin";

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (searchHits[0]) {
      router.push("/admin/orders");
      setQuery("");
      return;
    }
    router.push(`/admin/accounts`);
    setQuery("");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-brand-admin-bg print:block print:h-auto print:overflow-visible print:bg-white">
      {/* Desktop sidebar — drivers keep it from md up; phones use bottom nav */}
      <aside
        className={cn(
          "admin-no-print h-screen w-56 shrink-0 flex-col bg-primary text-primary-foreground lg:w-60",
          isDriver ? "hidden md:flex" : "flex",
        )}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          <Link href={homeHref} className="block">
            <span className="font-display text-xl font-medium leading-tight text-white">
              culinary tales
            </span>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65">
              {isDriver
                ? "Driver console"
                : isKitchen
                  ? "Kitchen prep"
                  : "& catering"}
            </p>
          </Link>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-4">
          <div className="space-y-0.5">
            {navItems.map((item) => {
              const active = adminNavActive(pathname, item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-white text-primary shadow-sm"
                      : "text-white/85 hover:bg-white/10",
                  )}
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          {!isDriver ? (
            <Link
              href={ADMIN_SITE_LINK.href}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/10"
            >
              <ADMIN_SITE_LINK.icon className="size-3.5" />
              {ADMIN_SITE_LINK.label}
            </Link>
          ) : (
            <p className="px-3 py-1 font-script text-sm text-white/70">
              Good food happier days
            </p>
          )}
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wide text-white/55">
                {roleBadge ?? "Admin"}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => logout()}
              className="shrink-0 text-white/85 hover:bg-white/10 hover:text-white"
            >
              Log out
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col print:block print:min-h-0">
        {/* Driver mobile top bar */}
        {isDriver ? (
          <header className="admin-no-print z-30 flex shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-white px-4 py-3 md:hidden">
            <div className="min-w-0">
              <p className="font-display text-lg font-medium leading-tight">culinary tales</p>
              <p className="text-xs text-muted-foreground">
                {greeting}, {firstName}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => logout()}
              aria-label="Log out"
              className="shrink-0"
            >
              <LogOut className="size-4" />
            </Button>
          </header>
        ) : null}

        {/* Standard header — hidden on driver phones (content has its own greeting) */}
        <header
          className={cn(
            "admin-no-print z-30 shrink-0 border-b border-border/80 bg-white px-4 py-4 sm:px-6 lg:px-8",
            isDriver && "hidden md:block",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              {isDashboard && !isKitchen && !isDriver ? (
                <>
                  <h1 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                    {greeting}, {firstName}
                  </h1>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Here&apos;s what&apos;s happening this week.
                  </p>
                </>
              ) : isDriver ? (
                <>
                  <h1 className="font-display text-xl font-medium text-foreground sm:text-2xl">
                    {greeting}, {firstName}!
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Your delivery checklist for today.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="font-display text-xl font-medium text-foreground sm:text-2xl">
                    {title}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Signed in as{" "}
                    <span className="font-medium text-foreground">{user.name}</span>
                    {roleBadge ? (
                      <span className="ml-1 text-xs uppercase tracking-wide text-primary">
                        · {roleBadge}
                      </span>
                    ) : null}
                  </p>
                </>
              )}
            </div>

            {!isDriver && !isKitchen ? (
              <form onSubmit={onSearchSubmit} className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search orders, customers…"
                  className="h-10 rounded-xl border-border/80 bg-brand-admin-bg/60 pl-9"
                />
                {searchHits.length > 0 ? (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                    {searchHits.map((o) => (
                      <Link
                        key={o.id}
                        href="/admin/orders"
                        onClick={() => setQuery("")}
                        className="block border-b border-border/60 px-3 py-2.5 text-sm last:border-0 hover:bg-muted/50"
                      >
                        <span className="font-medium">{o.customerName ?? "Customer"}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {o.id.slice(0, 8)}…
                        </span>
                      </Link>
                    ))}
                    <Link
                      href="/admin/accounts"
                      onClick={() => setQuery("")}
                      className="block bg-muted/40 px-3 py-2 text-xs font-semibold text-primary"
                    >
                      View all accounts →
                    </Link>
                  </div>
                ) : null}
              </form>
            ) : null}
          </div>
        </header>

        <main
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:px-8 print:overflow-visible print:p-0",
            isDriver && "pb-24 md:pb-6",
          )}
        >
          {children}
        </main>

        {/* Driver mobile bottom nav */}
        {isDriver ? (
          <nav className="admin-no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white px-2 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden">
            <div className="mx-auto flex max-w-lg items-stretch justify-around">
              {navItems.map((item) => {
                const active = adminNavActive(pathname, item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-[11px] font-medium",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                    {item.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => logout()}
                className="flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-[11px] font-medium text-muted-foreground"
              >
                <LogOut className="size-5" strokeWidth={1.75} />
                Log out
              </button>
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
