"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppState } from "@/context/app-state";
import { MealPhoto } from "@/components/meal-photo";
import { AddDishModal } from "@/components/add-dish-modal";
import { MIN_MEALS_PER_ORDER } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import type { OrderCartLine, SideChoice } from "@/lib/types";
import { describeSideLine } from "@/lib/sides";
import { mealComponentLabel } from "@/lib/meal-components";
import { FLASH_MENU_VISIBILITY_NOTE } from "@/lib/flash-schedule";
import {
  betweenMenusMessage,
  isBetweenMenusClosure,
  isFlashOrderWindowOpen,
  isSaturday,
  isWeeklyOrderWindowOpen,
  weeklyOrderClosedMessage,
} from "@/lib/order-schedule";
import { CheckoutDeliveryAddress } from "@/components/checkout-delivery-address";
import {
  emptyDeliveryAddress,
  formatDeliveryAddress,
  isDeliveryAddressComplete,
  isServiceableRegion,
  serviceAreaMessage,
  type DeliveryAddressFields,
} from "@/lib/delivery-address";
import { computeOrderTotals, deliveryFeeForZone } from "@/lib/order-totals";
import { resolveZoneForCity } from "@/lib/delivery-zones";

type CartEntry = {
  qty: number;
  sideChoice: SideChoice;
  substituteDetail: string;
};

type Cart = Record<string, CartEntry>;

type AddModalState = {
  itemId: string;
  sideChoice: SideChoice;
  substituteDetail: string;
  quantity: number;
};

const defaultEntry = (): CartEntry => ({
  qty: 0,
  sideChoice: "naan_and_rice",
  substituteDetail: "",
});

function OrderPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    weeklyMenu,
    flashMenu,
    visibleFlashMenu,
    isFlashMenuVisible,
    placeOrder,
    saveDeliveryAddress,
    removeSavedDeliveryAddress,
    hydrated,
    deliveryZones,
  } = useAppState();
  const [cart, setCart] = useState<Cart>({});
  const [addModal, setAddModal] = useState<AddModalState | null>(null);
  const [addressFields, setAddressFields] = useState<DeliveryAddressFields>(
    emptyDeliveryAddress,
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [saveAddressForNextTime, setSaveAddressForNextTime] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "door">("stripe");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [handledDishParam, setHandledDishParam] = useState<string | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const betweenMenus = isBetweenMenusClosure(now);
  const weeklyOrdersOpen = isWeeklyOrderWindowOpen(now);
  const flashOrdersOpen = isFlashOrderWindowOpen(now);
  const saturdayOrder = isSaturday(now);
  const doorNeedsApproval = paymentMethod === "door";

  const catalog = useMemo(
    () => [...weeklyMenu, ...visibleFlashMenu],
    [weeklyMenu, visibleFlashMenu],
  );

  const flashIdSet = useMemo(() => new Set(flashMenu.map((m) => m.id)), [flashMenu]);

  useEffect(() => {
    if (isFlashMenuVisible) return;
    setCart((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const id of Object.keys(next)) {
        if (flashIdSet.has(id)) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [isFlashMenuVisible, flashIdSet]);

  const addToCart = (id: string, entry: Omit<CartEntry, "qty"> & { qty: number }) => {
    setCart((prev) => ({
      ...prev,
      [id]: {
        qty: entry.qty,
        sideChoice: entry.sideChoice,
        substituteDetail: entry.substituteDetail,
      },
    }));
  };

  const openWeeklyModal = (
    itemId: string,
    quantity = 1,
    existing?: CartEntry,
  ) => {
    setAddModal({
      itemId,
      quantity: existing?.qty ?? quantity,
      sideChoice: existing?.sideChoice ?? "naan_and_rice",
      substituteDetail: existing?.substituteDetail ?? "",
    });
  };

  const addFlashItem = (itemId: string, quantity = 1) => {
    const existing = cart[itemId];
    addToCart(itemId, {
      qty: (existing?.qty ?? 0) + quantity,
      sideChoice: "naan_and_rice",
      substituteDetail: "",
    });
  };

  useEffect(() => {
    if (!hydrated || draftLoaded) return;
    const draftToken = searchParams.get("draft");
    if (!draftToken) return;

    (async () => {
      try {
        const res = await fetch(`/api/order-draft?token=${encodeURIComponent(draftToken)}`);
        const data = await res.json();
        if (!res.ok) {
          setMessage(data.error ?? "Could not load your WhatsApp order.");
          return;
        }
        const nextCart: Cart = {};
        for (const line of data.lines ?? []) {
          nextCart[line.menuItemId] = {
            qty: line.quantity,
            sideChoice: line.sideChoice ?? "naan_and_rice",
            substituteDetail: line.substituteDetail ?? "",
          };
        }
        setCart(nextCart);
        if (data.paymentMethod) setPaymentMethod(data.paymentMethod);
        if (data.notes) setNotes(data.notes);
        if (data.deliveryAddress) {
          setDeliveryAddress(data.deliveryAddress);
          setAddressFields((prev) => ({
            ...prev,
            line1: data.deliveryAddress.split(",")[0]?.trim() ?? prev.line1,
            city: data.deliveryCity ?? prev.city,
            province: data.deliveryProvince ?? prev.province,
            country: data.deliveryCountry ?? prev.country,
          }));
        }
        setMessage("Your WhatsApp selections are loaded — review and place your order.");
      } catch {
        setMessage("Could not load your WhatsApp order draft.");
      } finally {
        setDraftLoaded(true);
      }
    })();
  }, [hydrated, searchParams, draftLoaded]);

  useEffect(() => {
    if (!hydrated) return;
    const dishId = searchParams.get("dish");
    if (!dishId || dishId === handledDishParam) return;

    const item = catalog.find((c) => c.id === dishId);
    if (!item) return;

    setHandledDishParam(dishId);
    setCart((prev) => {
      const existing = prev[item.id];
      const nextQty = (existing?.qty ?? 0) + 1;
      return {
        ...prev,
        [item.id]: {
          qty: nextQty,
          sideChoice: existing?.sideChoice ?? "naan_and_rice",
          substituteDetail: existing?.substituteDetail ?? "",
        },
      };
    });
    router.replace("/order", { scroll: false });
  }, [hydrated, searchParams, catalog, handledDishParam, router]);

  const totalMeals = useMemo(
    () =>
      Object.values(cart).reduce((sum, row) => sum + (row.qty > 0 ? row.qty : 0), 0),
    [cart],
  );

  const subtotalCents = useMemo(() => {
    let sum = 0;
    for (const [id, row] of Object.entries(cart)) {
      if (row.qty <= 0) continue;
      const item = catalog.find((c) => c.id === id);
      if (item) sum += item.priceCents * row.qty;
    }
    return sum;
  }, [cart, catalog]);

  const totals = useMemo(() => {
    const zone = resolveZoneForCity(addressFields.city, deliveryZones);
    const fee = deliveryFeeForZone(zone, subtotalCents);
    return computeOrderTotals(
      subtotalCents,
      Math.round((user?.balanceOwed ?? 0) * 100),
      fee,
    );
  }, [subtotalCents, user?.balanceOwed, addressFields.city, deliveryZones]);
  const totalCents = totals.totalCents;
  const meetsMinimum = totalMeals >= MIN_MEALS_PER_ORDER;
  const cartHasWeekly = Object.entries(cart).some(
    ([id, row]) => row.qty > 0 && !flashIdSet.has(id),
  );
  const cartHasFlash = Object.entries(cart).some(
    ([id, row]) => row.qty > 0 && flashIdSet.has(id),
  );
  const canSubmitOrder =
    meetsMinimum &&
    !betweenMenus &&
    (!cartHasWeekly || weeklyOrdersOpen) &&
    (!cartHasFlash || flashOrdersOpen);

  const bump = (id: string, delta: number) => {
    setCart((prev) => {
      const prevRow = prev[id] ?? defaultEntry();
      const q = prevRow.qty + delta;
      const next = { ...prev };
      if (q <= 0) {
        delete next[id];
        return next;
      }
      next[id] = { ...prevRow, qty: q };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!user || user.role !== "customer") {
      setMessage("Log in as a customer to place an order.");
      return;
    }
    if (!meetsMinimum) {
      setMessage(`Minimum ${MIN_MEALS_PER_ORDER} meals per order.`);
      return;
    }
    if (!isDeliveryAddressComplete(addressFields)) {
      setMessage("Enter a complete delivery address (street, city, province, and postal code).");
      return;
    }
    if (!isServiceableRegion(addressFields)) {
      setMessage(serviceAreaMessage());
      return;
    }
    const formatted = formatDeliveryAddress(addressFields);
    const lines: OrderCartLine[] = Object.entries(cart)
      .filter(([, row]) => row.qty > 0)
      .map(([menuItemId, row]) => ({
        menuItemId,
        quantity: row.qty,
        sideChoice: row.sideChoice,
        substituteDetail:
          row.sideChoice === "substitute" ? row.substituteDetail : undefined,
      }));
    setSubmitting(true);
    try {
      const res = await placeOrder({
        lines,
        deliveryAddress: formatted,
        deliveryCity: addressFields.city,
        deliveryProvince: addressFields.province,
        deliveryCountry: addressFields.country,
        paymentMethod,
        notes,
      });
      if (!res.ok) {
        setMessage(res.message ?? "Could not place order.");
        return;
      }
      if (saveAddressForNextTime && user.role === "customer") {
        await saveDeliveryAddress(addressFields);
      }
      router.push(`/account/orders?placed=${res.orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const modalItem = addModal ? catalog.find((c) => c.id === addModal.itemId) : null;

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  const renderDishBlock = (item: (typeof catalog)[0], flash: boolean) => {
    const row = cart[item.id] ?? defaultEntry();
    const inCart = row.qty > 0;
    const orderingOpen = flash ? flashOrdersOpen : weeklyOrdersOpen;

    return (
      <div
        key={item.id}
        className={`px-4 py-4 sm:px-5 ${flash ? "bg-brand-blue-light/30" : "bg-white"}`}
      >
        <div className="flex gap-3 sm:gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:h-20 sm:w-20">
            <MealPhoto
              imagePrompt={item.imagePrompt}
              seedKey={item.id}
              imageUrl={item.imageUrl}
              alt={item.name}
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foreground">{item.name}</p>
                <p className="text-sm font-semibold text-primary">
                  {formatMoney(item.priceCents)} each
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                {!flash ? (
                  <p className="mt-2 flex flex-wrap gap-1 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">Includes:</span>
                    {(item.includedComponentIds ?? []).map((id) => (
                      <span
                        key={id}
                        className="rounded border border-border bg-muted/60 px-1.5 py-0.5"
                      >
                        {mealComponentLabel(id)}
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>

              {inCart ? (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => bump(item.id, -1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-lg leading-none hover:bg-muted"
                    aria-label="Decrease"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{row.qty}</span>
                  <button
                    type="button"
                    onClick={() => bump(item.id, 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-lg leading-none text-primary-foreground hover:opacity-90"
                    aria-label="Increase"
                  >
                    +
                  </button>
                </div>
              ) : null}
            </div>

            {inCart ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Preference:</span>{" "}
                  {flash
                    ? "As listed"
                    : describeSideLine({
                        sideChoice: row.sideChoice,
                        substituteDetail: row.substituteDetail,
                      })}
                </p>
                {!flash ? (
                  <button
                    type="button"
                    onClick={() => openWeeklyModal(item.id, row.qty, row)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Edit preference
                  </button>
                ) : null}
              </div>
            ) : orderingOpen ? (
              <button
                type="button"
                onClick={() =>
                  flash ? addFlashItem(item.id, 1) : openWeeklyModal(item.id, 1)
                }
                className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Add to order
              </button>
            ) : (
              <p className="mt-3 text-xs font-medium text-muted-foreground">
                {flash ? "Flash ordering is closed for now." : "Weekly ordering is closed for now."}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        Order
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-foreground sm:text-4xl">
        Build your delivery
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        Add dishes to your cart and choose your meal preference in the popup. Minimum{" "}
        {MIN_MEALS_PER_ORDER} meals per order.
      </p>

      {!user || user.role !== "customer" ? (
        <div className="mt-6 rounded-lg border border-primary/30 bg-brand-blue-light/50 px-4 py-3 text-sm text-foreground">
          You&apos;re browsing as a guest or admin.{" "}
          <Link href="/login" className="font-semibold text-primary underline">
            Log in as a customer
          </Link>{" "}
          to place an order.
        </div>
      ) : user.seniorProgram ? (
        <div className="mt-6 rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">Senior program profile:</span>{" "}
          gentle knock / larger text in CRM later. Notes still ride with the order.
        </div>
      ) : null}

      {betweenMenus ? (
        <div className="mt-6 rounded-xl border-2 border-primary/40 bg-brand-blue-light/60 px-5 py-4">
          <p className="font-semibold text-foreground">Orders are closed right now</p>
          <p className="mt-1 text-sm text-muted-foreground">{betweenMenusMessage()}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-10">
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Weekly dishes
            </h2>
            {!weeklyOrdersOpen && !betweenMenus ? (
              <p className="mt-2 text-sm text-muted-foreground">{weeklyOrderClosedMessage()}</p>
            ) : null}
            <div className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
              {weeklyMenu.map((item) => renderDishBlock(item, false))}
            </div>
          </section>

          {visibleFlashMenu.length > 0 ? (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                Flash add-ons
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">Friday specials. Order by Saturday.</p>
              <div className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-brand-blue-light/20 shadow-sm">
                {visibleFlashMenu.map((item) => renderDishBlock(item, true))}
              </div>
            </section>
          ) : flashMenu.length > 0 ? (
            <p className="text-sm text-muted-foreground">{FLASH_MENU_VISIBILITY_NOTE}</p>
          ) : null}
        </div>

        <aside className="lg:pt-1">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-border bg-white p-5 shadow-lg">
            <h2 className="font-display text-lg text-foreground">Summary</h2>
            <p className={`text-sm ${meetsMinimum ? "text-muted-foreground" : "text-destructive"}`}>
              Meals in cart:{" "}
              <span className="font-semibold text-foreground">{totalMeals}</span>{" "}
              <span>(minimum {MIN_MEALS_PER_ORDER})</span>
            </p>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                Delivery address
              </p>
              <div className="mt-1.5">
                <CheckoutDeliveryAddress
                  user={user}
                  value={addressFields}
                  onChange={(fields, formatted) => {
                    setAddressFields(fields);
                    setDeliveryAddress(formatted);
                  }}
                  saveForNextTime={saveAddressForNextTime}
                  onSaveForNextTimeChange={setSaveAddressForNextTime}
                  onSaveAddress={saveDeliveryAddress}
                  onRemoveAddress={removeSavedDeliveryAddress}
                />
              </div>
            </div>
            {user && user.balanceOwed > 0 ? (
              <p className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-foreground">
                Stripe checkout will include your overdue balance of{" "}
                <span className="font-semibold">${user.balanceOwed.toFixed(2)}</span>{" "}
                plus this order total.
              </p>
            ) : null}
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Payment</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("stripe")}
                  className={`flex-1 rounded-md border px-3 py-2.5 text-sm font-medium ${
                    paymentMethod === "stripe"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-white text-foreground hover:bg-accent"
                  }`}
                >
                  Pay online
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("door")}
                  className={`relative flex-1 rounded-md border px-3 py-2.5 text-sm font-medium ${
                    paymentMethod === "door"
                      ? "border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/50"
                      : "border-amber-300 bg-amber-50/50 text-foreground hover:bg-amber-50"
                  }`}
                >
                  Pay at door
                  <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                    Requires approval
                  </span>
                </button>
              </div>
              {doorNeedsApproval ? (
                <div className="mt-3 rounded-xl border-2 border-amber-500/70 bg-amber-50 px-4 py-3.5 shadow-sm">
                  <p className="text-sm font-semibold text-amber-950">Admin approval required</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
                    Pay-at-door orders are held until we review and approve them. You won&apos;t be
                    charged until your order is confirmed.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Stripe checkout is coming soon. Card payments will
                  process automatically once enabled.
                </p>
              )}
              {saturdayOrder ? (
                <div className="mt-3 rounded-lg border border-primary/30 bg-brand-blue-light/50 px-3 py-2.5 text-xs leading-relaxed text-foreground">
                  <span className="font-semibold">Saturday orders:</span>{" "}
                  {doorNeedsApproval
                    ? "Pay-at-door flash orders need admin approval before prep — you won’t be charged until approved. Online payments process automatically."
                    : "Online payments process automatically. Only pay-at-door orders need admin approval before prep."}
                </div>
              ) : null}
            </div>
            <div>
              <label htmlFor="notes" className="text-[11px] font-semibold uppercase text-muted-foreground">
                Notes for the driver
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Gate code, allergies, senior knock preference…"
              />
            </div>
            <dl className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatMoney(totals.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery fee</dt>
                <dd>{formatMoney(totals.deliveryFeeCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>HST (13%)</dt>
                <dd>{formatMoney(totals.taxCents)}</dd>
              </div>
              {totals.overdueCents > 0 ? (
                <div className="flex justify-between text-amber-900">
                  <dt>Outstanding balance</dt>
                  <dd>{formatMoney(totals.overdueCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between pt-2 text-base font-semibold text-foreground">
                <dt>Total</dt>
                <dd>{formatMoney(totalCents)}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-muted-foreground">
              Deliveries are currently available in Ontario only. Routes are auto-assigned from
              your address city.
            </p>
            {message ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {message}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={submitting || !canSubmitOrder}
              className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {submitting
                ? doorNeedsApproval
                  ? "Submitting for approval…"
                  : "Placing order…"
                : doorNeedsApproval
                  ? "Submit for approval"
                  : "Place order"}
            </button>
            <Link
              href="/menu"
              className="block text-center text-sm font-medium text-primary hover:underline"
            >
              Full menu & photos
            </Link>
          </div>
        </aside>
      </form>

      {modalItem && addModal ? (
        <AddDishModal
          item={modalItem}
          open
          sideChoice={addModal.sideChoice}
          substituteDetail={addModal.substituteDetail}
          quantity={addModal.quantity}
          onSideChoiceChange={(choice) =>
            setAddModal((prev) => (prev ? { ...prev, sideChoice: choice } : prev))
          }
          onSubstituteDetailChange={(detail) =>
            setAddModal((prev) => (prev ? { ...prev, substituteDetail: detail } : prev))
          }
          onQuantityChange={(quantity) =>
            setAddModal((prev) => (prev ? { ...prev, quantity } : prev))
          }
          onClose={() => setAddModal(null)}
          onConfirm={() => {
            addToCart(addModal.itemId, {
              qty: addModal.quantity,
              sideChoice: addModal.sideChoice,
              substituteDetail: addModal.substituteDetail,
            });
            setAddModal(null);
          }}
        />
      ) : null}
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        </div>
      }
    >
      <OrderPageContent />
    </Suspense>
  );
}
