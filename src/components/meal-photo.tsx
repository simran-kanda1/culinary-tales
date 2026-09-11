"use client";

import Image from "next/image";
import { useState } from "react";
import { mealImageProxyUrl, stockMealImageUrl } from "@/lib/meal-image";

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
  // 0 = stored url, 1 = proxy, 2 = stock
  const [stage, setStage] = useState(0);

  const src =
    stage === 0 && imageUrl?.trim()
      ? imageUrl.trim()
      : stage <= 1
        ? mealImageProxyUrl(seedKey, imagePrompt || "Indian home-style curry plate")
        : stockMealImageUrl(seedKey, imagePrompt);

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      className={`object-cover ${className}`}
      priority={priority}
      unoptimized
      onError={() => setStage((s) => Math.min(s + 1, 2))}
    />
  );
}
