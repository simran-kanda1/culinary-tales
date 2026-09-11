import { NextRequest, NextResponse } from "next/server";
import {
  generateMealImageWithGemini,
  isGeminiImageConfigured,
  pollinationsMealImageUrl,
  stockMealImageUrl,
} from "@/lib/meal-image";

export const runtime = "nodejs";
export const maxDuration = 90;

const CACHE = new Map<string, { bytes: ArrayBuffer; contentType: string; at: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

async function fetchImageBytes(
  url: string,
  timeoutMs: number,
): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "image/*" },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) return null;
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 1000) return null;
    return { bytes, contentType };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "meal";
  const prompt = request.nextUrl.searchParams.get("prompt") ?? "Indian homestyle curry plate";
  const cacheKey = `${id}:${prompt.slice(0, 120)}`;

  const hit = CACHE.get(cacheKey);
  const force = request.nextUrl.searchParams.get("force") === "1";
  if (!force && hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return new NextResponse(hit.bytes, {
      headers: {
        "Content-Type": hit.contentType,
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Meal-Image-Source": "cache",
      },
    });
  }

  // Prefer Gemini when configured, but don't hang the page forever.
  if (isGeminiImageConfigured()) {
    try {
      const gemini = await Promise.race([
        generateMealImageWithGemini(prompt),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 12_000)),
      ]);
      if (gemini) {
        const bytes = gemini.bytes.buffer.slice(
          gemini.bytes.byteOffset,
          gemini.bytes.byteOffset + gemini.bytes.byteLength,
        ) as ArrayBuffer;
        CACHE.set(cacheKey, { bytes, contentType: gemini.contentType, at: Date.now() });
        return new NextResponse(bytes, {
          headers: {
            "Content-Type": gemini.contentType,
            "Cache-Control": "public, max-age=86400, immutable",
            "X-Meal-Image-Source": "gemini",
          },
        });
      }
    } catch {
      /* fall through */
    }
  }

  const pollinations = await fetchImageBytes(pollinationsMealImageUrl(prompt, id), 10_000);
  if (pollinations) {
    CACHE.set(cacheKey, { ...pollinations, at: Date.now() });
    return new NextResponse(pollinations.bytes, {
      headers: {
        "Content-Type": pollinations.contentType,
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Meal-Image-Source": "pollinations",
      },
    });
  }

  // Reliable stock photo fallback (never return the text SVG placeholder)
  const stockUrl = stockMealImageUrl(id, prompt);
  const stock = await fetchImageBytes(stockUrl, 8_000);
  if (stock) {
    CACHE.set(cacheKey, { ...stock, at: Date.now() });
    return new NextResponse(stock.bytes, {
      headers: {
        "Content-Type": stock.contentType,
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Meal-Image-Source": "stock",
      },
    });
  }

  // Last resort: redirect to a local static food photo
  return NextResponse.redirect(new URL("/hero-tiffin.jpg", request.url));
}
