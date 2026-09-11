# WhatsApp messaging setup (Twilio + Retell)

## Security first

**Never commit** `TWILIO_AUTH_TOKEN`, `FIREBASE_SERVICE_ACCOUNT_JSON`, or API keys to GitHub.  
Store them only in `.env.local` (local) and your host's environment variables (production).

If you pasted Twilio credentials in chat or code, **rotate them** in the [Twilio Console](https://console.twilio.com/).

---

## 1. Environment variables

Copy from `.env.example` into `.env.local`:

```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155552671
NEXT_PUBLIC_SITE_URL=https://your-production-domain.com
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
CRON_SECRET=long-random-string
```

Optional:

- `TWILIO_CONTENT_SID_MENU` — Twilio Content template SID for template messages
- `RETELL_API_KEY` / `RETELL_AGENT_ID` — Retell AI agent

---

## 2. Twilio WhatsApp sandbox / production

1. In [Twilio Console](https://console.twilio.com/) → **Messaging** → **Try WhatsApp** (sandbox) or approved WhatsApp sender.
2. Set **When a message comes in** webhook to:
   ```
   https://YOUR_DOMAIN/api/messaging/webhooks/twilio/inbound
   ```
3. Set **Status callback** (optional):
   ```
   https://YOUR_DOMAIN/api/messaging/webhooks/twilio/status
   ```

### Sending a template message (your sample)

```bash
curl -X POST "https://api.twilio.com/2010-04-01/Accounts/$TWILIO_ACCOUNT_SID/Messages.json" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -u "$TWILIO_ACCOUNT_SID:$TWILIO_AUTH_TOKEN" \
  -d "To=whatsapp%3A%2B16478027505" \
  -d "From=whatsapp%3A%2B1234567890" \
  -d "ContentSid=HXxxxxxxxx" \
  -d "ContentVariables={\"1\":\"12/1\",\"2\":\"3pm\"}"
```

The app uses the same API via `src/lib/twilio-whatsapp.ts` — credentials come from env vars only.

---

## 3. Admin Messages UI

Open **Admin → Messages** (`/admin/messages`):

- View contacts and full message chains
- Send to one contact, a **tag group**, or **all opted-in contacts**
- Tag contacts (Senior, VIP, Peel route, etc.)
- **Senior** badge → agent can place full orders over WhatsApp
- **Sync from customers** → imports phone numbers from Firebase user profiles
- **Run today's blast** → manual trigger for scheduled automation

---

## 4. Automated menu broadcasts

| Day | Automation |
|-----|------------|
| Wednesday | Weekly menu image + text |
| Thursday | Weekly last-call reminder + image |
| Friday | Flash menu image + text |

Schedule a daily cron (e.g. Vercel Cron) to call:

```bash
curl -X POST "https://YOUR_DOMAIN/api/cron/messaging" \
  -H "Authorization: Bearer YOUR_ADMIN_FIREBASE_ID_TOKEN"
# or
curl -X POST "https://YOUR_DOMAIN/api/cron/messaging" \
  -H "x-cron-secret: YOUR_CRON_SECRET"
```

Generate flyers first on **Admin → Broadcasts** so automation has images to attach.

---

## 5. Retell AI agent

1. Create an agent at [Retell AI](https://www.retellai.com/).
2. Set the **custom function webhook** to:
   ```
   https://YOUR_DOMAIN/api/messaging/retell/webhook
   ```
3. Load agent prompt + functions (admin only):
   ```
   GET /api/messaging/retell/webhook
   Authorization: Bearer <admin Firebase ID token>
   ```

### Available functions

| Function | Purpose |
|----------|---------|
| `get_menu` | Current weekly + flash menu, deadlines |
| `add_to_cart` | Add dish with quantity / substitution |
| `get_cart_summary` | Review cart |
| `send_checkout_link` | WhatsApp link to `/order?draft=TOKEN` |
| `set_delivery_address` | Save address on draft |
| `set_payment_preference` | `stripe` or `door` |
| `submit_senior_order` | Place order for senior-tagged contacts |

See `docs/RETELL_AGENT.md` for full agent instructions.

---

## 6. Firestore collections

| Collection | Purpose |
|------------|---------|
| `messagingContacts` | Phone, name, tags, senior flag, opt-in |
| `messagingMessages` | Inbound/outbound message log |
| `messagingTags` | Tag definitions |
| `whatsappOrderDrafts` | Cart prefill for website checkout |

Deploy rules and indexes:

```bash
npm run firebase:rules
npx -y firebase-tools@latest deploy --only firestore:indexes
```

---

## 7. Order flow from WhatsApp

**Regular customers:** Agent builds cart → sends link → customer finishes on `/order?draft=...`

**Senior-tagged:** Agent collects dishes, address, payment preference → `submit_senior_order` creates the order in Firestore.

**Pay at door:** Agent explains admin approval required; encourages pay online when possible.

Order windows (Sun–Tue closed, weekly Wed–Thu, flash Fri–Sat) are enforced on submission.
