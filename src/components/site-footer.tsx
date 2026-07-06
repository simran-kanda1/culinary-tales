import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="bg-primary px-4 py-8 text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="text-lg font-semibold italic">culinary tales</p>
            <p className="text-xs uppercase tracking-[0.2em] opacity-90">&amp; catering</p>
          </div>
          <p className="max-w-md text-sm opacity-95">
            Weekly halal tiffin. Message{" "}
            <a href="tel:6476142945" className="font-semibold underline underline-offset-2">
              647-614-2945
            </a>{" "}
            to place your order before the deadline.
          </p>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <BrandLogo href="/" showSub />
        <div>
          <p className="text-sm font-semibold text-foreground">Quick links</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/menu" className="hover:text-primary">
                Menu
              </Link>
            </li>
            <li>
              <Link href="/order" className="hover:text-primary">
                Order
              </Link>
            </li>
            <li>
              <Link href="/catering" className="hover:text-primary">
                Catering
              </Link>
            </li>
            <li>
              <Link href="/schedule" className="hover:text-primary">
                Deadlines
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Each meal</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Garlic naan &amp; rice included by default. Choose rice-only, naan-only, or a
            custom substitute when you build your weekly order.
          </p>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Culinary Tales
      </div>
    </footer>
  );
}
