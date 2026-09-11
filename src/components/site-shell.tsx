"use client";

import { usePathname } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <AdminShell>{children}</AdminShell>;
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-brand-cream/30">{children}</main>
      <SiteFooter />
    </>
  );
}
