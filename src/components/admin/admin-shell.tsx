"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAppState } from "@/context/app-state";
import { BrandLogo } from "@/components/brand-logo";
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

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated, logout } = useAppState();

  const isKitchen = isKitchenRole(user?.role);
  const isDriver = isDriverRole(user?.role);

  useEffect(() => {
    if (!pathname) return;
    if (isKitchen && !pathname.startsWith("/admin/analytics")) {
      router.replace("/admin/analytics");
    }
    if (isDriver && !pathname.startsWith("/admin/driver")) {
      router.replace("/admin/driver");
    }
  }, [isKitchen, isDriver, pathname, router]);

  if (!hydrated) {
    return (
      <div className="flex h-screen overflow-hidden bg-muted/30">
        <div className="w-56 shrink-0 animate-pulse bg-primary/20" />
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

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef2f7] print:block print:h-auto print:overflow-visible print:bg-white">
      <aside className="admin-no-print flex h-screen w-56 shrink-0 flex-col border-r border-primary/20 bg-primary text-primary-foreground lg:w-60">
        <div className="shrink-0 border-b border-white/15 px-4 py-5">
          <Link href={homeHref} className="block">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
              {isDriver ? "Driver console" : "Kitchen console"}
            </span>
            <p className="mt-1 text-lg font-semibold leading-tight">Culinary Tales</p>
            <p className="text-xs text-white/70">
              {isDriver
                ? "Delivery route"
                : isKitchen
                  ? "Kitchen prep view"
                  : "Admin dashboard"}
            </p>
          </Link>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-4">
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
                      : "text-white/90 hover:bg-white/15",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="shrink-0 space-y-1 border-t border-white/15 p-3">
          {!isDriver ? (
            <Link
              href={ADMIN_SITE_LINK.href}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/90 hover:bg-white/15"
            >
              <ADMIN_SITE_LINK.icon className="size-3.5" />
              {ADMIN_SITE_LINK.label}
            </Link>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => logout()}
            className="w-full justify-start text-white/90 hover:bg-white/15 hover:text-white"
          >
            Log out
          </Button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col print:block print:min-h-0">
        <header className="admin-no-print z-30 shrink-0 border-b border-border bg-white px-4 py-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{title}</h1>
              <p className="text-sm text-muted-foreground">
                Signed in as <span className="font-medium text-foreground">{user.name}</span>
                {roleBadge ? (
                  <span className="ml-1 text-xs uppercase tracking-wide text-primary">
                    · {roleBadge}
                  </span>
                ) : null}
              </p>
            </div>
            <div className="hidden sm:block">
              <BrandLogo href={homeHref} />
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 lg:px-8 print:overflow-visible print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
