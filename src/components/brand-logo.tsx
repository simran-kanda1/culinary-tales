import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  showSub?: boolean;
  href?: string;
  inverted?: boolean;
};

export function BrandLogo({
  className,
  showSub = true,
  href = "/",
  inverted = false,
}: BrandLogoProps) {
  const inner = (
    <div className={cn("leading-tight", className)}>
      <span
        className={cn(
          "ct-brand-wordmark block",
          inverted ? "text-white" : "text-foreground",
        )}
      >
        culinary tales
      </span>
      {showSub ? (
        <span
          className={cn(
            "ct-brand-sub mt-1 block",
            inverted ? "text-white/70" : "text-primary",
          )}
        >
          &amp; catering
        </span>
      ) : null}
    </div>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="transition opacity-100 hover:opacity-90">
      {inner}
    </Link>
  );
}
