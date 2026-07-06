import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { MenuItem } from "@/lib/types";
import {
  fridayFlashLabel,
  thursdayDeadlineLabel,
  weekLabelFromDate,
} from "@/lib/flyer-week";
import { getFlyerStyle, type FlyerStyleId } from "@/lib/flyer-styles";

export const runtime = "nodejs";
export const maxDuration = 30;

type FlyerItem = Pick<MenuItem, "name" | "description" | "priceCents" | "tags">;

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

const CURSIVE_FONT = "Dancing Script";

const DANCING_SCRIPT_WOFF2 =
  "https://fonts.gstatic.com/s/dancingscript/v25/If2cXTr6YS-zF4S-kcSWSVi_sxjsohD9F50Ruu7BMSo3ROp6.woff2";

function isVegetarian(tags?: string[]) {
  return tags?.some((t) => /veg/i.test(t)) ?? false;
}

function itemSpacing(count: number, isFlash: boolean) {
  if (isFlash) {
    if (count <= 2) return { gap: 36, titleSize: 44, descSize: 26, priceSize: 72, pad: 28 };
    if (count <= 4) return { gap: 24, titleSize: 38, descSize: 22, priceSize: 64, pad: 22 };
    return { gap: 16, titleSize: 34, descSize: 20, priceSize: 56, pad: 18 };
  }
  if (count <= 4) return { gap: 0, titleSize: 38, descSize: 26, pad: 8 };
  if (count <= 6) return { gap: 0, titleSize: 34, descSize: 24, pad: 4 };
  return { gap: 0, titleSize: 30, descSize: 22, pad: 0 };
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

async function loadCursiveFont(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(DANCING_SCRIPT_WOFF2);
    if (!res.ok) return null;
    return res.arrayBuffer();
  } catch {
    return null;
  }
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
  const theme = getFlyerStyle(body.style ?? "classic");
  const BRAND_BLUE = theme.brandBlue;
  const ACCENT_RED = theme.accentRed;
  const BG = theme.bg;
  const weekLabel = body.weekLabel?.trim() || weekLabelFromDate();
  const phone = body.phone ?? "647-614-2945";
  const orderDeadline =
    body.orderDeadline ?? `${thursdayDeadlineLabel()}, 9:00 PM`;
  const deliveryDates = body.deliveryDates ?? "See your route day in order confirmation";

  const isFlash = kind === "flash";
  const isLastCall = variant === "last_call";
  const bannerTitle = isLastCall
    ? isFlash
      ? "LAST CALL - FLASH MENU"
      : "LAST CALL - WEEKLY MENU"
    : isFlash
      ? body.flashBannerLabel?.trim() || `FLASH MENU · ${fridayFlashLabel()}`
      : weekLabel.toUpperCase();

  const spacing = itemSpacing(items.length, isFlash);
  const [halalLogo, cursiveFont] = await Promise.all([
    loadHalalLogoDataUrl(),
    loadCursiveFont(),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: BG,
          fontFamily: "system-ui, sans-serif",
          color: "#1a1a1a",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            padding: "36px 44px 18px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 16 }}>
            <div
              style={{
                display: "flex",
                fontFamily: cursiveFont ? CURSIVE_FONT : "Georgia, serif",
                fontSize: 72,
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              culinary tales
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 22,
                color: BRAND_BLUE,
                marginTop: 8,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
              }}
            >
              & catering
            </div>
          </div>
          {halalLogo ? (
            <img
              src={halalLogo}
              alt="Halal certified"
              width={120}
              height={120}
              style={{ objectFit: "contain" }}
            />
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            width: "100%",
            background: BRAND_BLUE,
            padding: "18px 32px",
          }}
        >
          <div
            style={{
              display: "flex",
              color: theme.bannerText,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: "0.08em",
            }}
          >
            {bannerTitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            padding: "32px 56px 24px",
          }}
        >
          {isLastCall ? (
            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 18,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 84,
                  lineHeight: 1.05,
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                  textTransform: "uppercase",
                  color: BRAND_BLUE,
                }}
              >
                Last call
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 52,
                  lineHeight: 1.12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#2d2d2d",
                  maxWidth: 900,
                }}
              >
                Place your {isFlash ? "flash menu" : "weekly menu"} order before the deadline
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 54,
                  fontWeight: 800,
                  color: ACCENT_RED,
                  lineHeight: 1.2,
                }}
              >
                {orderDeadline}
              </div>
            </div>
          ) : isFlash ? (
            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                justifyContent: items.length <= 3 ? "center" : "space-between",
                width: "100%",
                gap: spacing.gap,
                paddingTop: items.length <= 3 ? 72 : 16,
                paddingBottom: items.length <= 3 ? 72 : 16,
              }}
            >
              {items.map((item) => (
                <div
                  key={item.name}
                  style={{
                    display: "flex",
                    width: "100%",
                    border: `2px solid ${theme.cardBorder}`,
                    borderRadius: theme.borderRadius || 20,
                    padding: `${spacing.pad}px 24px`,
                    background: theme.id === "modern" ? "#ffffff" : "#fbfaf7",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 18,
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        fontSize: spacing.titleSize,
                        fontWeight: 800,
                        letterSpacing: "0.02em",
                        color: theme.dishText,
                        textTransform: "uppercase",
                      }}
                    >
                      {item.name.replace(/^Flash:\s*/i, "")}
                    </div>
                    {item.description ? (
                      <div
                        style={{
                          display: "flex",
                          fontSize: spacing.descSize,
                          color: "#4a5568",
                          lineHeight: 1.34,
                          marginTop: 6,
                        }}
                      >
                        {item.description}
                      </div>
                    ) : null}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: spacing.priceSize,
                      color: BRAND_BLUE,
                      fontWeight: 800,
                      lineHeight: 1,
                    }}
                  >
                    ${(item.priceCents / 100).toFixed(0)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                justifyContent: "space-between",
                width: "100%",
                paddingTop: items.length <= 5 ? 20 : 8,
                paddingBottom: items.length <= 5 ? 20 : 8,
                gap: theme.borderRadius > 0 ? 8 : 0,
              }}
            >
              {items.map((item) => (
                <div
                  key={item.name}
                  style={{
                    display: "flex",
                    width: "100%",
                    alignItems: "flex-start",
                    gap: 12,
                    paddingTop: spacing.pad,
                    paddingBottom: spacing.pad,
                    ...(theme.borderRadius > 0
                      ? {
                          border: `2px solid ${theme.cardBorder}`,
                          borderRadius: theme.borderRadius,
                          padding: 16,
                          background: "#ffffff",
                        }
                      : {}),
                  }}
                >
                  {isVegetarian(item.tags) ? (
                    <div
                      style={{
                        display: "flex",
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        background: BRAND_BLUE,
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white",
                        fontSize: 16,
                        flexShrink: 0,
                        marginTop: 4,
                      }}
                    >
                      V
                    </div>
                  ) : (
                    <div style={{ display: "flex", width: 36, flexShrink: 0 }} />
                  )}
                  <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        fontSize: spacing.titleSize,
                        fontWeight: 800,
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                        color: theme.dishText,
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        fontSize: spacing.descSize,
                        color: BRAND_BLUE,
                        marginTop: 4,
                        lineHeight: 1.35,
                      }}
                    >
                      {item.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!isLastCall ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              borderTop: `4px solid ${BRAND_BLUE}`,
              padding: "28px 48px 40px",
              gap: 10,
              fontSize: 18,
              textAlign: "center",
              lineHeight: 1.45,
              background: theme.id === "modern" ? "#ffffff" : "transparent",
            }}
          >
            {!isFlash ? (
              <div style={{ display: "flex" }}>
                Delivering all ordered meals to your door once a week for only $13 per meal + $5
                delivery
              </div>
            ) : null}
            <div style={{ display: "flex", color: ACCENT_RED, fontWeight: 700 }}>
              Delivery: {deliveryDates}
            </div>
            <div style={{ display: "flex" }}>
              Message {phone} by {orderDeadline} to place your order!
            </div>
          </div>
        ) : null}
      </div>
    ),
    {
      width: 1080,
      height: 1600,
      ...(cursiveFont
        ? {
            fonts: [
              {
                name: CURSIVE_FONT,
                data: cursiveFont,
                style: "normal" as const,
                weight: 700,
              },
            ],
          }
        : {}),
    },
  );
}
