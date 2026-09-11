const BOOTSTRAP_ID = "google-maps-bootstrap";

let placesLoadPromise: Promise<void> | null = null;
let mapsLoadPromise: Promise<void> | null = null;

export function getGoogleMapsApiKey(): string | null {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  return key && key.length > 10 ? key : null;
}

function ensureMapsBootstrap(key: string): void {
  if (
    window.google?.maps &&
    typeof (window.google.maps as { importLibrary?: unknown }).importLibrary ===
      "function"
  ) {
    return;
  }

  if (!document.getElementById(BOOTSTRAP_ID)) {
    const params = JSON.stringify({ key, v: "weekly" });
    const script = document.createElement("script");
    script.id = BOOTSTRAP_ID;
    script.text = `(g=>{var h,a,k,p="The Google Maps JavaScript API",c="google",l="importLibrary",q="__ib__",m=document,b=window;b=b[c]||(b[c]={});var d=b.maps||(b.maps={}),r=new Set,e=new URLSearchParams,u=()=>h||(h=new Promise(async(f,n)=>{await (a=m.createElement("script"));e.set("libraries",[...r]+"");for(k in g)e.set(k.replace(/[A-Z]/g,t=>"_"+t[0].toLowerCase()),g[k]);e.set("callback",c+".maps."+q);a.src=\`https://maps.\${c}apis.com/maps/api/js?\`+e;d[q]=f;a.onerror=()=>h=n(Error(p+" could not load."));a.nonce=m.querySelector("script[nonce]")?.nonce||"";m.head.append(a)}));d[l]?console.warn(p+" only loads once. Ignoring:",g):d[l]=(f,...n)=>r.add(f)&&u().then(()=>d[l](f,...n))})(${params});`;
    document.head.appendChild(script);
  }
}

function waitForImportLibrary(timeoutMs = 20_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const wait = () => {
      if (
        window.google?.maps &&
        typeof (window.google.maps as { importLibrary?: unknown }).importLibrary ===
          "function"
      ) {
        resolve();
        return;
      }
      if (Date.now() > deadline) {
        reject(new Error("Google Maps script timed out."));
        return;
      }
      window.setTimeout(wait, 50);
    };
    wait();
  });
}

/** Load Maps JS API (async) + Places library for PlaceAutocompleteElement */
export function loadGoogleMapsPlaces(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only load in the browser."));
  }

  const key = getGoogleMapsApiKey();
  if (!key) {
    return Promise.reject(new Error("Google Maps API key is not configured."));
  }

  if (placesLoadPromise) return placesLoadPromise;

  placesLoadPromise = (async () => {
    ensureMapsBootstrap(key);
    await waitForImportLibrary();
    await google.maps.importLibrary("places");
  })();

  return placesLoadPromise;
}

async function loadMapsCoreLibraries(): Promise<void> {
  const key = getGoogleMapsApiKey();
  if (!key) {
    throw new Error("Google Maps API key is not configured.");
  }
  ensureMapsBootstrap(key);
  await waitForImportLibrary();
  await Promise.all([
    google.maps.importLibrary("maps"),
    google.maps.importLibrary("places"),
    google.maps.importLibrary("geometry"),
  ]);
}

/** Load Maps + Places + Geometry for the delivery zones admin map */
export function loadGoogleMapsForZones(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only load in the browser."));
  }

  if (mapsLoadPromise) return mapsLoadPromise;

  mapsLoadPromise = loadMapsCoreLibraries();
  return mapsLoadPromise;
}

/** Same Maps stack for driver / delivery-day route maps */
export function loadGoogleMapsForRoutes(): Promise<void> {
  return loadGoogleMapsForZones();
}

export async function createPlaceAutocompleteElement(
  options?: google.maps.places.PlaceAutocompleteElementOptions,
): Promise<google.maps.places.PlaceAutocompleteElement> {
  await loadGoogleMapsPlaces();
  const { PlaceAutocompleteElement } = await google.maps.importLibrary("places");
  return new PlaceAutocompleteElement(options);
}
