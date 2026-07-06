# Firebase setup — Culinary Tales

## “Missing or insufficient permissions” in the app

This usually means **Firestore security rules** are active but the app was reading data your account isn’t allowed to see (for example, all orders while logged out, or broadcasts as a customer).

The codebase now only loads:

- **Menus** — everyone (public read)
- **All orders** — admins only
- **Your orders** — logged-in customers (filtered by `customerId`)
- **Broadcasts** — admins only

You still need rules deployed in Firebase Console (or via CLI once IAM is fixed):

```bash
npm run firebase:rules
```

In [Firestore Rules](https://console.firebase.google.com/project/culinarytales-dcce4/firestore/rules), paste the contents of `firestore.rules` from this repo and **Publish** if CLI deploy fails.

Add the composite index for customer orders when prompted (or deploy `firestore.indexes.json`).

## Deploy error: HTTP 403 on Storage

If you see:

```text
Caller does not have required permission ... serviceusage.serviceUsageConsumer
```

Your Google account can deploy **Firestore rules** without Storage permissions:

```bash
npm run firebase:rules
# or
npx -y firebase-tools@latest deploy --only firestore:rules
```

To deploy **Storage rules**, a project **Owner** or **Editor** must grant your account one of:

- `roles/serviceusage.serviceUsageConsumer` on project `culinarytales-dcce4`
- Or the broader **Editor** / **Owner** role

IAM: https://console.cloud.google.com/iam-admin/iam?project=culinarytales-dcce4

After permissions propagate (a few minutes):

```bash
npm run firebase:storage
```

### Enable Storage in Console

1. Firebase Console → **Build** → **Storage** → Get started (choose a region).
2. Authentication → enable **Email/Password** and **Google**.

Menu flyers upload to: `broadcasts/YYYY-MM-DD/weekly-menu.png` and `flash-menu.png`.

If Storage is not ready, flyers still generate locally and show a preview; upload is skipped until rules and APIs are enabled.

## Admin account + demo data + meal photos

### Browser setup (no service account)

1. Enable **Authentication → Email/Password** in Firebase Console.
2. Enable **Storage** and publish `storage.rules` from this repo (public read for `menu/meals/*`).
3. Publish **Firestore rules** from `firestore.rules`.
4. Open **http://localhost:3000/admin/setup**
5. Click **Create / sync admin account** (`admin@culinarytales.ca` / `admin123`)
6. Log in, then **Push demo data to Firebase** (uploads menu photos to Storage).

Photos are stored at `menu/meals/{dishId}.jpg` with `imageUrl` saved on each menu item in Firestore.

### Server seed (optional, creates customers + orders too)

1. Firebase Console → Project settings → Service accounts → **Generate new private key**
2. Minify JSON to one line in `.env.local`:

   `FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}`

3. Set `SETUP_SECRET=your-long-secret` in `.env.local`
4. Run:

```bash
curl -X POST http://localhost:3000/api/admin/seed \
  -H "Content-Type: application/json" \
  -H "x-setup-secret: your-long-secret" \
  -d '{"uploadPhotos":true}'
```

## Meal images on the site

- After seed: images load from **Firebase Storage** (`imageUrl` on each dish).
- Before seed: images load via **`/api/meal-image`** (server proxy to Pollinations — fixes “Couldn’t load photo” in the browser).

## Menu flyer generation

1. Admin edits menu at `/admin/menu`.
2. Click **Publish weekly menu + flyer** or **Publish flash menu + flyer**.
3. Server renders a PNG (`/api/admin/generate-menu-flyer`) styled like past Culinary Tales flyers.
4. Browser uploads PNG to Firebase Storage and writes `menuFlyers/weekly` or `menuFlyers/flash` in Firestore.

## Admin workbook pages

| Page | Excel equivalent |
|------|------------------|
| `/admin/sheet` | Customer / Dish / QTY / Customization / Routes / Total Paid |
| `/admin/analytics` | Dish count, Customization count, Routes count, Profit/Loss |
| `/admin/orders` | Flat order list (legacy view) |
