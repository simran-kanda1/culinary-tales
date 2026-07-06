"use client";

import Image from "next/image";
import { useState } from "react";
import { resolveMealImageSrc } from "@/lib/meal-image";

type MealPhotoProps = {
  imagePrompt: string;
  seedKey: string;
  alt: string;
  imageUrl?: string;
  className?: string;
  priority?: boolean;
};

export function MealPhoto({
  imagePrompt,
  seedKey,
  alt,
  imageUrl,
  className = "",
  priority = false,
}: MealPhotoProps) {
  const [failed, setFailed] = useState(false);
  const src = resolveMealImageSrc({
    id: seedKey,
    imagePrompt,
    imageUrl: failed ? undefined : imageUrl,
  });

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-brand-blue-light text-center text-xs font-medium text-brand-blue-dark ${className}`}
        role="img"
        aria-label={alt}
      >
        Photo loading…
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      className={`object-cover ${className}`}
      priority={priority}
      unoptimized
      onError={() => setFailed(true)}
    />
  );
}
