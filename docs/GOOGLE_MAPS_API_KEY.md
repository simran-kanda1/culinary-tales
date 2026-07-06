# Google Maps API key (address autocomplete)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select your project (same one as Firebase is fine).
2. Go to **APIs & Services → Library** and confirm these are **Enabled**:
   - Maps JavaScript API
   - **Places API (New)** — required for address autocomplete on checkout
   - Places API (legacy) is optional; the app uses `PlaceAutocompleteElement`, not the deprecated widget
3. Go to **APIs & Services → Credentials**.
4. Click **+ Create credentials → API key**.
5. Copy the key into `.env.local`:
   ```
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=paste_key_here
   ```
6. Restart the dev server (`npm run dev`).

Optional: click the new key → **Edit** → restrict to **HTTP referrers** (your site domain) and restrict APIs to Maps JavaScript + Places only.
