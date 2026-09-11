/**
 * Meal image helpers — Gemini generates photos when GEMINI_API_KEY is set.
 * Falls back to Pollinations, then curated stock food photos.
 */

export function mealImagePrompt(imagePrompt: string): string {
  return `${imagePrompt.trim()}, professional halal Indian food photography, rustic wooden table, natural steam, appetizing plating, soft daylight, no text, no watermark, no logo, photorealistic`;
}

export function pollinationsMealImageUrl(imagePrompt: string, seedKey: string) {
  const prompt = mealImagePrompt(imagePrompt);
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

/** Curated Unsplash Indian/comfort food photos — always load, no AI required */
const STOCK_MEAL_PHOTOS = [
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&q=80&auto=format", // thali / curry
  "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=1200&q=80&auto=format", // butter chicken style
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1200&q=80&auto=format", // samosas
  "https://images.unsplash.com/photo-1631452180519-c014fe946bcc?w=1200&q=80&auto=format", // paneer
  "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=1200&q=80&auto=format", // biryani
  "https://images.unsplash.com/photo-1517244683847-745fa902c3c0?w=1200&q=80&auto=format", // indian spread
  "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=1200&q=80&auto=format", // rice dish
  "https://images.unsplash.com/photo-1574484284002-952d92456975?w=1200&q=80&auto=format", // curry bowl
];

export function stockMealImageUrl(seedKey: string, prompt = ""): string {
  let seed = 0;
  const key = `${seedKey}:${prompt}`;
  for (let i = 0; i < key.length; i += 1) {
    seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  }
  return STOCK_MEAL_PHOTOS[seed % STOCK_MEAL_PHOTOS.length]!;
}

/** Same-origin proxy — Gemini or Pollinations behind /api/meal-image */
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

export function isGeminiImageConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

type GeminiInlinePart = {
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; data?: string };
};

/**
 * Generate a meal photo with Gemini native image generation.
 * Uses gemini-2.5-flash-image (stable) with optional model override.
 */
export async function generateMealImageWithGemini(
  imagePrompt: string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model =
    process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Generate a single photorealistic food photo. ${mealImagePrompt(imagePrompt)}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      console.error("Gemini image error", res.status, await res.text().catch(() => ""));
      return null;
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiInlinePart[] } }[];
    };
    const parts = json.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      const camel = part.inlineData;
      const snake = part.inline_data;
      const data = camel?.data ?? snake?.data;
      const mime = camel?.mimeType ?? snake?.mime_type ?? "image/png";
      if (data) {
        return { bytes: Buffer.from(data, "base64"), contentType: mime };
      }
    }
    return null;
  } catch (e) {
    console.error("Gemini image request failed", e);
    return null;
  }
}
