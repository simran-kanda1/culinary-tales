import { NextRequest, NextResponse } from "next/server";
import { pollinationsMealImageUrl } from "@/lib/meal-image";

export const runtime = "nodejs";

const CACHE = new Map<string, { bytes: ArrayBuffer; contentType: string; at: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "meal";
  const prompt = request.nextUrl.searchParams.get("prompt") ?? "Indian homestyle curry plate";
  const cacheKey = `${id}:${prompt.slice(0, 120)}`;

  const hit = CACHE.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return new NextResponse(hit.bytes, {
      headers: {
        "Content-Type": hit.contentType,
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  }

  const upstream = pollinationsMealImageUrl(prompt, id);
  try {
    const res = await fetch(upstream, {
      headers: { Accept: "image/*" },
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) {
      return placeholderSvg(id);
    }
    const bytes = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    CACHE.set(cacheKey, { bytes, contentType, at: Date.now() });
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return placeholderSvg(id);
  }
}

function placeholderSvg(id: string) {
  const hue = id.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="640" viewBox="0 0 896 640">
    <rect fill="hsl(${hue},35%,92%)" width="896" height="640"/>
    <text x="448" y="320" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" fill="hsl(${hue},30%,35%)">Culinary Tales</text>
  </svg>`;
  return new NextResponse(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=300" },
  });
}
