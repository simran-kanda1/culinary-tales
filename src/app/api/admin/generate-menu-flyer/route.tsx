import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { MenuItem } from "@/lib/types";
import { DISH_PRICE_WEEKLY_CENTS } from "@/lib/constants";
import {
  weekLabelFromDate,
} from "@/lib/flyer-week";
import { getFlyerStyle, type FlyerStyleId } from "@/lib/flyer-styles";

export const runtime = "nodejs";
export const maxDuration = 30;

type FlyerItem = Pick<
  MenuItem,
  "name" | "description" | "priceCents" | "tags" | "imageUrl" | "compareAtCents"
>;

type Body = {
  kind: "weekly" | "flash";
  variant?: "menu" | "last_call";
  style?: FlyerStyleId;
  items: FlyerItem[];
  weekLabel?: string;
  flashBannerLabel?: string;
  orderDeadline?: string;
  deliveryDates?: string;
  phone?: string;
};

const SERIF = "Playfair Display";
const SANS = "DM Sans";
const SCRIPT = "Caveat";

const PLAYFAIR_TTF =
  "https://cdn.jsdelivr.net/fontsource/fonts/playfair-display@5.2.5/latin-600-normal.ttf";
const DM_SANS_TTF =
  "https://cdn.jsdelivr.net/fontsource/fonts/dm-sans@5.2.5/latin-400-normal.ttf";
const CAVEAT_TTF =
  "https://cdn.jsdelivr.net/fontsource/fonts/caveat@5.2.5/latin-400-normal.ttf";

async function loadFont(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return res.arrayBuffer();
  } catch {
    return null;
  }
}

async function loadHalalLogoDataUrl(): Promise<string | null> {
  const logoPath = path.join(process.cwd(), "public", "halal-logo.png");
  try {
    const bytes = await readFile(logoPath);
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

async function toDataUrl(url: string | undefined): Promise<string | null> {
  if (!url?.trim()) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = res.headers.get("content-type") || "image/jpeg";
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function BrandHeader({
  navy,
  light,
  halalLogo,
  playfair,
}: {
  navy: string;
  light: boolean;
  halalLogo: string | null;
  playfair: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontFamily: playfair ? SERIF : "Georgia, serif",
            fontSize: 46,
            fontWeight: 600,
            lineHeight: 1.05,
            color: light ? navy : "#faf8f4",
          }}
        >
          culinary tales
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 13,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: light ? navy : "rgba(250,248,244,0.65)",
            marginTop: 6,
          }}
        >
          & catering
        </div>
      </div>
      {halalLogo ? (
        <img src={halalLogo} alt="Halal" width={92} height={92} style={{ objectFit: "contain" }} />
      ) : null}
    </div>
  );
}

function TrustRow({ color }: { color: string }) {
  return (
    <div style={{ display: "flex", gap: 32, justifyContent: "center", width: "100%" }}>
      {[
        ["Homemade", "Recipes"],
        ["Reliable", "Delivery"],
        ["Loved by Our", "Community"],
      ].map(([a, b]) => (
        <div
          key={a}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: 150,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 40,
              height: 40,
              borderRadius: 20,
              border: `1.5px solid ${color}`,
              alignItems: "center",
              justifyContent: "center",
              color,
              fontSize: 16,
            }}
          >
            ·
          </div>
          <div style={{ display: "flex", fontSize: 13, color, marginTop: 8 }}>{a}</div>
          <div style={{ display: "flex", fontSize: 13, color }}>{b}</div>
        </div>
      ))}
    </div>
  );
}

function Thumb({
  src,
  size,
  radius,
  fallback,
}: {
  src: string | null;
  size: number;
  radius: number;
  fallback: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: "cover",
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: radius,
        background: fallback,
        flexShrink: 0,
      }}
    />
  );
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const items = (body.items ?? []).filter((m) => m.name?.trim());
  if (!items.length) {
    return Response.json({ error: "At least one menu item required" }, { status: 400 });
  }

  const kind = body.kind === "flash" ? "flash" : "weekly";
  const variant = body.variant === "last_call" ? "last_call" : "menu";
  const theme = getFlyerStyle(
    body.style ??
      (variant === "last_call" && kind === "weekly"
        ? "bold"
        : kind === "flash"
          ? "modern"
          : "classic"),
  );

  const NAVY = theme.brandBlue;
  const CREAM = "#faf8f4";
  const isFlash = kind === "flash";
  const isLastCall = variant === "last_call";
  const isWeeklyLastCall = isLastCall && !isFlash;
  const isFlashLastCall = isLastCall && isFlash;
  const isDark = isWeeklyLastCall || theme.tone === "dark";

  const weekLabel = body.weekLabel?.trim() || weekLabelFromDate();
  const phone = body.phone ?? "647-614-2945";
  const orderByTime = body.orderDeadline?.replace(/^.*,\s*/, "") || "9:00 PM";
  const deliveryDates =
    body.deliveryDates ?? "Peel (Sun) | Toronto (Tue) | West GTA (Mon)";

  const imageUrls = await Promise.all(
    items.slice(0, 7).map((item) => toDataUrl(item.imageUrl)),
  );
  const heroImage = imageUrls[0] ?? null;

  const [halalLogo, playfairFont, dmSansFont, caveatFont] = await Promise.all([
    loadHalalLogoDataUrl(),
    loadFont(PLAYFAIR_TTF),
    loadFont(DM_SANS_TTF),
    loadFont(CAVEAT_TTF),
  ]);

  const fonts: {
    name: string;
    data: ArrayBuffer;
    style: "normal";
    weight: 400 | 600;
  }[] = [
    ...(playfairFont
      ? [{ name: SERIF, data: playfairFont, style: "normal" as const, weight: 600 as const }]
      : []),
    ...(dmSansFont
      ? [{ name: SANS, data: dmSansFont, style: "normal" as const, weight: 400 as const }]
      : []),
    ...(caveatFont
      ? [{ name: SCRIPT, data: caveatFont, style: "normal" as const, weight: 400 as const }]
      : []),
  ];

  const serif = playfairFont ? SERIF : "Georgia, serif";
  const script = caveatFont ? SCRIPT : "Georgia, serif";

  // ——— Weekly last call (navy) ———
  if (isWeeklyLastCall) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            background: NAVY,
            fontFamily: dmSansFont ? SANS : "system-ui",
            color: CREAM,
            padding: "44px 48px 40px",
          }}
        >
          <BrandHeader navy={NAVY} light={false} halalLogo={halalLogo} playfair={!!playfairFont} />
          <div
            style={{
              display: "flex",
              fontSize: 16,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "rgba(250,248,244,0.7)",
              marginTop: 36,
            }}
          >
            Don{"'"}t miss out!
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: serif,
              fontSize: 84,
              fontWeight: 600,
              lineHeight: 1,
              marginTop: 8,
            }}
          >
            Last Call
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              color: "rgba(250,248,244,0.78)",
              marginTop: 14,
              maxWidth: 720,
              lineHeight: 1.35,
            }}
          >
            Order your weekly menu before tonight at {orderByTime}.
          </div>
          <div
            style={{
              display: "flex",
              position: "relative",
              marginTop: 28,
              width: "100%",
              flex: 1,
              borderRadius: 28,
              overflow: "hidden",
              background: "rgba(255,255,255,0.08)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {heroImage ? (
              <img
                src={heroImage}
                alt=""
                width={900}
                height={520}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div style={{ display: "flex", fontSize: 28, color: "rgba(250,248,244,0.5)" }}>
                Fresh meals ready for delivery
              </div>
            )}
            <div
              style={{
                display: "flex",
                position: "absolute",
                bottom: 28,
                left: 32,
                fontFamily: script,
                fontSize: 36,
                color: "#fff",
              }}
            >
              Same great food, just easier.
            </div>
          </div>
          <TrustRow color="rgba(250,248,244,0.85)" />
          <div
            style={{
              display: "flex",
              marginTop: 22,
              background: CREAM,
              color: NAVY,
              borderRadius: 14,
              padding: "18px 36px",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
            }}
          >
            Order by {orderByTime} →
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontSize: 15,
              color: "rgba(250,248,244,0.65)",
              justifyContent: "center",
            }}
          >
            Delivery across the GTA · {deliveryDates}
          </div>
        </div>
      ),
      { width: 1080, height: 1600, ...(fonts.length ? { fonts } : {}) },
    );
  }

  // ——— Flash last call ———
  if (isFlashLastCall) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            background: CREAM,
            fontFamily: dmSansFont ? SANS : "system-ui",
            color: "#1a2332",
            padding: "44px 48px 40px",
            alignItems: "center",
          }}
        >
          <BrandHeader navy={NAVY} light halalLogo={halalLogo} playfair={!!playfairFont} />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              marginTop: 40,
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                fontFamily: serif,
                fontSize: 64,
                fontWeight: 600,
                color: NAVY,
                textAlign: "center",
                lineHeight: 1.05,
              }}
            >
              Flash Menu
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: serif,
                fontSize: 64,
                fontWeight: 600,
                color: NAVY,
                lineHeight: 1.05,
              }}
            >
              Last Call
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 24,
                color: "#5a6578",
                marginTop: 16,
                textAlign: "center",
              }}
            >
              Today is the last day to order our flash specials!
            </div>
          </div>
          <div
            style={{
              display: "flex",
              position: "relative",
              marginTop: 40,
              width: 520,
              height: 520,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Thumb src={heroImage} size={480} radius={240} fallback="#e8eef6" />
            <div
              style={{
                display: "flex",
                position: "absolute",
                right: 0,
                top: 24,
                width: 130,
                height: 130,
                borderRadius: 65,
                background: "#e8dcc8",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.06em",
                color: NAVY,
                textAlign: "center",
                padding: 12,
              }}
            >
              LAST CHANCE
            </div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 36,
              background: NAVY,
              color: "#fff",
              borderRadius: 14,
              padding: "18px 48px",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Order now →
          </div>
          <div style={{ display: "flex", marginTop: 28 }}>
            <TrustRow color={NAVY} />
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 20,
              fontSize: 18,
              color: "#5a6578",
            }}
          >
            Questions? Message {phone}
          </div>
        </div>
      ),
      { width: 1080, height: 1600, ...(fonts.length ? { fonts } : {}) },
    );
  }

  // ——— Flash menu ———
  if (isFlash) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            background: CREAM,
            fontFamily: dmSansFont ? SANS : "system-ui",
            color: "#1a2332",
            padding: "40px 48px 36px",
          }}
        >
          <BrandHeader navy={NAVY} light halalLogo={halalLogo} playfair={!!playfairFont} />
          <div
            style={{
              display: "flex",
              fontSize: 15,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: NAVY,
              fontWeight: 700,
              marginTop: 28,
            }}
          >
            Friday specials
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: serif,
              fontSize: 58,
              fontWeight: 600,
              color: NAVY,
              marginTop: 4,
            }}
          >
            Flash Menu
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#5a6578", marginTop: 6 }}>
            Limited items. Special prices.
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              marginTop: 28,
              width: "100%",
              flex: 1,
            }}
          >
            {items.slice(0, 4).map((item, i) => {
              const compare =
                item.compareAtCents && item.compareAtCents > item.priceCents
                  ? item.compareAtCents
                  : item.priceCents < DISH_PRICE_WEEKLY_CENTS
                    ? DISH_PRICE_WEEKLY_CENTS
                    : null;
              return (
                <div
                  key={item.name}
                  style={{
                    display: "flex",
                    width: "100%",
                    alignItems: "center",
                    gap: 18,
                    padding: 14,
                    borderRadius: 16,
                    background: "#ffffff",
                    border: "1px solid #e8e4dc",
                  }}
                >
                  <Thumb
                    src={imageUrls[i] ?? null}
                    size={88}
                    radius={14}
                    fallback={i % 2 === 0 ? "#e8eef6" : "#f0ebe3"}
                  />
                  <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        fontSize: 24,
                        fontWeight: 700,
                        color: NAVY,
                      }}
                    >
                      {item.name.replace(/^Flash:\s*/i, "")}
                    </div>
                    {item.description ? (
                      <div
                        style={{
                          display: "flex",
                          fontSize: 16,
                          color: "#5a6578",
                          marginTop: 4,
                          lineHeight: 1.3,
                        }}
                      >
                        {item.description.slice(0, 80)}
                      </div>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <div
                      style={{
                        display: "flex",
                        fontFamily: serif,
                        fontSize: 36,
                        fontWeight: 600,
                        color: NAVY,
                      }}
                    >
                      ${(item.priceCents / 100).toFixed(0)}
                    </div>
                    {compare ? (
                      <div
                        style={{
                          display: "flex",
                          fontSize: 20,
                          color: "#94a3b8",
                          textDecoration: "line-through",
                        }}
                      >
                        ${(compare / 100).toFixed(0)}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 18,
              background: "#eceff3",
              borderRadius: 12,
              padding: "14px 20px",
              fontSize: 18,
              color: "#475569",
              alignItems: "center",
              gap: 10,
            }}
          >
            Order now — while quantities last! Flash menu closes Saturday end of day.
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: script,
              fontSize: 28,
              color: NAVY,
              marginTop: 16,
            }}
          >
            Good food brings people together.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              background: NAVY,
              color: "#fff",
              borderRadius: 14,
              padding: "16px 40px",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              alignSelf: "flex-start",
            }}
          >
            Order now →
          </div>
        </div>
      ),
      { width: 1080, height: 1600, ...(fonts.length ? { fonts } : {}) },
    );
  }

  // ——— Weekly menu (cream) ———
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: CREAM,
          fontFamily: dmSansFont ? SANS : "system-ui",
          color: "#1a2332",
          padding: "40px 48px 32px",
        }}
      >
        <BrandHeader navy={NAVY} light halalLogo={halalLogo} playfair={!!playfairFont} />
        <div
          style={{
            display: "flex",
            fontSize: 14,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#5a6578",
            marginTop: 18,
          }}
        >
          Fresh meals. Happier days.
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginTop: 22,
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flex: 1, height: 1, background: "#d4cfc4" }} />
          <div
            style={{
              display: "flex",
              fontSize: 15,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: NAVY,
              fontWeight: 700,
            }}
          >
            {weekLabel}
          </div>
          <div style={{ display: "flex", flex: 1, height: 1, background: "#d4cfc4" }} />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            marginTop: 10,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: serif,
              fontSize: 52,
              fontWeight: 600,
              color: NAVY,
            }}
          >
            Weekly Menu
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: script,
              fontSize: 26,
              color: NAVY,
              marginTop: 8,
              maxWidth: 160,
              textAlign: "right",
            }}
          >
            Good Food Better Days ♡
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            marginTop: 20,
            width: "100%",
            flex: 1,
          }}
        >
          {items.slice(0, 7).map((item, i) => (
            <div
              key={item.name}
              style={{
                display: "flex",
                width: "100%",
                alignItems: "center",
                gap: 18,
              }}
            >
              <Thumb
                src={imageUrls[i] ?? null}
                size={68}
                radius={34}
                fallback={i % 2 === 0 ? "#e8eef6" : "#f0ebe3"}
              />
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    fontFamily: serif,
                    fontSize: items.length > 6 ? 24 : 26,
                    fontWeight: 600,
                    color: NAVY,
                  }}
                >
                  {item.name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 16,
                    color: "#5a6578",
                    marginTop: 2,
                    lineHeight: 1.3,
                  }}
                >
                  {item.description?.slice(0, 100) ?? ""}
                </div>
              </div>
            </div>
          ))}
        </div>

        <TrustRow color={NAVY} />

        <div
          style={{
            display: "flex",
            marginTop: 18,
            width: "100%",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            background: "#e8eef6",
            borderRadius: 14,
            padding: "14px 18px",
          }}
        >
          <div style={{ display: "flex", fontSize: 15, color: NAVY, flex: 1 }}>
            {deliveryDates}
          </div>
          <div
            style={{
              display: "flex",
              background: "#ffffff",
              color: NAVY,
              borderRadius: 10,
              border: `2px solid ${NAVY}`,
              padding: "12px 22px",
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Order now
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1600, ...(fonts.length ? { fonts } : {}) },
  );
}
