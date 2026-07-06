import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  showSub?: boolean;
  href?: string;
};

export function BrandLogo({ className, showSub = true, href = "/" }: BrandLogoProps) {
  const inner = (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-sm"
        aria-hidden
      >
        CT
      </span>
      <div className="leading-tight">
        <span className="ct-brand-wordmark block">culinary tales</span>
        {showSub ? <span className="ct-brand-sub mt-0.5 block">&amp; catering</span> : null}
      </div>
    </div>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="transition opacity-100 hover:opacity-90">
      {inner}
    </Link>
  );
}
