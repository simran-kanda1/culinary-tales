import type { MenuItem } from "@/lib/types";
import type { FlyerStyleId } from "@/lib/flyer-styles";
import { loadFavoriteFlyerStyle } from "@/lib/flyer-styles";
import { uploadMenuFlyerPng, type MenuFlyerKind } from "@/lib/menu-flyer-storage";

export type GenerateFlyerResult = {
  ok: boolean;
  message?: string;
  downloadUrl?: string;
  storagePath?: string;
  /** Object URL for immediate preview — revoke when done */
  previewUrl?: string;
};

export async function generateAndStoreMenuFlyer(
  kind: MenuFlyerKind,
  items: MenuItem[],
  options?: {
    variant?: "menu" | "last_call";
    weekLabel?: string;
    flashBannerLabel?: string;
    orderDeadline?: string;
    deliveryDates?: string;
    phone?: string;
    style?: FlyerStyleId;
  },
): Promise<GenerateFlyerResult> {
  const style = options?.style ?? loadFavoriteFlyerStyle();
  let res: Response;
  try {
    res = await fetch("/api/admin/generate-menu-flyer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        style,
        items: items.map((m) => ({
          name: m.name,
          description: m.description,
          priceCents: m.priceCents,
          tags: m.tags,
          imageUrl: m.imageUrl,
          compareAtCents: m.compareAtCents,
        })),
        variant: options?.variant ?? "menu",
        weekLabel: options?.weekLabel,
        flashBannerLabel: options?.flashBannerLabel,
        orderDeadline: options?.orderDeadline,
        deliveryDates: options?.deliveryDates,
        phone: options?.phone ?? "647-614-2945",
      }),
    });
  } catch (e) {
    const hint =
      e instanceof Error && e.message === "Failed to fetch"
        ? "Could not reach the flyer generator. Restart `npm run dev` and try again."
        : e instanceof Error
          ? e.message
          : "Network error";
    return { ok: false, message: hint };
  }

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, message: err.error ?? `Generator failed (${res.status})` };
  }

  const blob = await res.blob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const previewUrl = URL.createObjectURL(blob);

  try {
    const uploaded = await uploadMenuFlyerPng(kind, bytes, {
      variant: options?.variant ?? "menu",
    });
    if (uploaded) {
      return {
        ok: true,
        downloadUrl: uploaded.downloadUrl,
        storagePath: uploaded.storagePath,
        previewUrl,
      };
    }
    return {
      ok: true,
      message:
        "Flyer generated. Storage upload skipped (Firebase Storage rules or API may not be ready).",
      previewUrl,
    };
  } catch (e) {
    return {
      ok: true,
      message:
        e instanceof Error
          ? `Flyer generated but upload failed: ${e.message}`
          : "Flyer generated but upload failed.",
      previewUrl,
    };
  }
}
