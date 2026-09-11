import { NextRequest, NextResponse } from "next/server";
import { siteOrigin, verifyAdminRequest } from "@/lib/admin-auth";
import {
  getContactByPhone,
  getOrCreateDraftForContact,
  getOrderDraftByToken,
  updateOrderDraft,
} from "@/lib/messaging-server-db";
import {
  buildMenuContext,
  buildRetellAgentPrompt,
  findMenuItemByName,
  formatMenuForAgent,
  sendOrderLinkMessage,
  submitSeniorWhatsappOrder,
  summarizeDraft,
  updateContactDraftLines,
} from "@/lib/messaging/agent-tools";
import { fetchMenusForAgent } from "@/lib/messaging-automation";
import { sendWhatsAppMessage } from "@/lib/twilio-whatsapp";
import { whatsAppAddressToPhone } from "@/lib/messaging/phone";
import type { OrderCartLine, SideChoice } from "@/lib/types";

export const runtime = "nodejs";

type RetellBody = {
  event?: string;
  name?: string;
  function_name?: string;
  arguments?: Record<string, unknown>;
  call?: { from_number?: string; to_number?: string };
  from_number?: string;
};

function resolvePhone(body: RetellBody): string {
  const raw =
    body.from_number ??
    body.call?.from_number ??
    (body.arguments?.phone as string | undefined) ??
    "";
  return whatsAppAddressToPhone(raw);
}

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { weeklyMenu, flashMenu } = await fetchMenusForAgent();
  const ctx = buildMenuContext(weeklyMenu, flashMenu);

  return NextResponse.json({
    agent_prompt: buildRetellAgentPrompt(ctx),
    menu_text: formatMenuForAgent(ctx),
    webhook_url: `${siteOrigin(request)}/api/messaging/retell/webhook`,
    functions: [
      "get_menu",
      "add_to_cart",
      "get_cart_summary",
      "send_checkout_link",
      "set_delivery_address",
      "set_payment_preference",
      "submit_senior_order",
    ],
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as RetellBody;
  const fn = body.function_name ?? body.name ?? body.event;
  const args = body.arguments ?? {};
  const phone = resolvePhone(body);

  const { weeklyMenu, flashMenu } = await fetchMenusForAgent();
  const ctx = buildMenuContext(weeklyMenu, flashMenu);
  const origin = siteOrigin();

  if (!phone && fn !== "get_menu") {
    return NextResponse.json({ error: "from_number required." }, { status: 400 });
  }

  const contact = phone ? await getContactByPhone(phone) : null;

  switch (fn) {
    case "get_menu":
    case "get_menu_context":
      return NextResponse.json({
        result: formatMenuForAgent(ctx),
        agent_prompt: buildRetellAgentPrompt(ctx),
      });

    case "add_to_cart": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      const dishName = String(args.dish_name ?? args.name ?? "");
      const qty = Number(args.quantity ?? 1);
      const sideChoice = (args.side_choice as SideChoice) ?? "naan_and_rice";
      const substituteDetail = String(args.substitute_detail ?? "");

      const item = findMenuItemByName(dishName, weeklyMenu, flashMenu);
      if (!item) return NextResponse.json({ error: `Dish not found: ${dishName}` });

      const draft = await getOrCreateDraftForContact(contact);
      const existing = draft.lines.find((l) => l.menuItemId === item.id);
      const lines: OrderCartLine[] = [...draft.lines.filter((l) => l.menuItemId !== item.id)];
      lines.push({
        menuItemId: item.id,
        quantity: (existing?.quantity ?? 0) + qty,
        sideChoice,
        substituteDetail: sideChoice === "substitute" ? substituteDetail : undefined,
      });

      const updated = await updateContactDraftLines(contact, lines);
      return NextResponse.json({
        result: `Added ${qty}× ${item.name}. Cart:\n${summarizeDraft(updated, [...weeklyMenu, ...flashMenu])}`,
      });
    }

    case "get_cart_summary": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      const token = String(args.draft_token ?? "");
      const draft = token
        ? await getOrderDraftByToken(token)
        : await getOrCreateDraftForContact(contact);
      if (!draft) return NextResponse.json({ error: "Draft not found." });
      return NextResponse.json({
        result: summarizeDraft(draft, [...weeklyMenu, ...flashMenu]),
        draft_token: draft.token,
      });
    }

    case "send_checkout_link": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      const draft = await getOrCreateDraftForContact(contact);
      const text = await sendOrderLinkMessage(
        contact,
        draft,
        [...weeklyMenu, ...flashMenu],
        origin,
        String(args.payment_note ?? ""),
      );
      return NextResponse.json({ result: text });
    }

    case "set_delivery_address": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      const draft = await getOrCreateDraftForContact(contact);
      await updateOrderDraft(draft.id, {
        deliveryAddress: String(args.address ?? ""),
        deliveryCity: String(args.city ?? ""),
        deliveryProvince: String(args.province ?? "ON"),
        deliveryCountry: String(args.country ?? "Canada"),
      });
      return NextResponse.json({ result: "Address saved for this order." });
    }

    case "set_payment_preference": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      const draft = await getOrCreateDraftForContact(contact);
      const method = String(args.method ?? "stripe").includes("door") ? "door" : "stripe";
      await updateOrderDraft(draft.id, { paymentMethod: method });
      const note =
        method === "door"
          ? "Pay at door selected — requires admin approval. Online payment is still encouraged."
          : "Online payment selected.";
      return NextResponse.json({ result: note });
    }

    case "submit_senior_order": {
      if (!contact) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
      let draft = await getOrCreateDraftForContact(contact);
      if (args.address || args.city) {
        await updateOrderDraft(draft.id, {
          deliveryAddress: String(args.address ?? draft.deliveryAddress ?? ""),
          deliveryCity: String(args.city ?? draft.deliveryCity ?? ""),
          deliveryProvince: String(args.province ?? draft.deliveryProvince ?? "ON"),
          deliveryCountry: String(args.country ?? draft.deliveryCountry ?? "Canada"),
          paymentMethod: String(args.method ?? draft.paymentMethod ?? "door").includes("door")
            ? "door"
            : "stripe",
          notes: String(args.notes ?? draft.notes ?? ""),
        });
        const refreshed = await getOrderDraftByToken(draft.token);
        if (refreshed) draft = refreshed;
      }
      const res = await submitSeniorWhatsappOrder(contact, draft, weeklyMenu, flashMenu);
      if (!res.ok) return NextResponse.json({ error: res.message }, { status: 400 });
      const confirm = `Order placed! Reference ${res.orderId}. We'll confirm pay-at-door orders shortly.`;
      await sendWhatsAppMessage({ toPhoneE164: contact.phoneE164, body: confirm });
      return NextResponse.json({ result: confirm, order_id: res.orderId });
    }

    default:
      return NextResponse.json({
        result: "Unknown function. Use get_menu, add_to_cart, send_checkout_link, submit_senior_order.",
      });
  }
}
