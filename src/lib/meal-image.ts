/**
 * Build Pollinations URL (used server-side in API route and seed).
 */
export function pollinationsMealImageUrl(imagePrompt: string, seedKey: string) {
  const prompt = `${imagePrompt.trim()}, professional halal food photography, rustic table, steam, appetizing, no text, no watermark, no logo`;
  let seed = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  const params = new URLSearchParams({
    width: "896",
    height: "640",
    seed: String(seed % 1_000_000_000),
    nologo: "true",
    model: "flux",
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
}

/** Same-origin proxy — avoids broken long Pollinations URLs in the browser */
export function mealImageProxyUrl(menuItemId: string, imagePrompt: string) {
  const params = new URLSearchParams({
    id: menuItemId,
    prompt: imagePrompt.slice(0, 500),
  });
  return `/api/meal-image?${params.toString()}`;
}

export function resolveMealImageSrc(item: {
  id: string;
  imagePrompt: string;
  imageUrl?: string;
}): string {
  if (item.imageUrl?.trim()) return item.imageUrl.trim();
  return mealImageProxyUrl(item.id, item.imagePrompt);
}
