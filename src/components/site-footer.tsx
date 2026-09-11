import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-primary text-primary-foreground">
      <div className="px-4 py-14 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-3">
          <div>
            <BrandLogo href="/" inverted showSub />
            <p className="mt-4 max-w-xs text-sm text-white/75">
              Homemade halal tiffin for busy GTA households.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Explore</p>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              {[
                ["Menu", "/menu"],
                ["Order", "/order"],
                ["Catering", "/catering"],
                ["About", "/about"],
                ["FAQ", "/faq"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Contact</p>
            <p className="mt-3 text-sm text-white/75">
              WhatsApp{" "}
              <a
                href="tel:6476142945"
                className="font-semibold text-white underline-offset-2 hover:underline"
              >
                647-614-2945
              </a>
            </p>
            <p className="mt-2 text-sm text-white/75">
              Or{" "}
              <Link
                href="/order"
                className="font-semibold text-white underline-offset-2 hover:underline"
              >
                order online
              </Link>
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/55">
        © {new Date().getFullYear()} Culinary Tales &amp; Catering. All rights reserved.
      </div>
    </footer>
  );
}
