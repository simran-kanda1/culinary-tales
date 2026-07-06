import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { addDoc, collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseStorage, isFirebaseConfigured } from "@/lib/firebase";
import { getFirestoreDb } from "@/lib/firebase";
import { weekKeyFromDate } from "@/lib/flyer-week";

export type MenuFlyerKind = "weekly" | "flash";
export type MenuFlyerVariant = "menu" | "last_call";

export async function uploadMenuFlyerPng(
  kind: MenuFlyerKind,
  pngBytes: Uint8Array,
  options?: { variant?: MenuFlyerVariant; weekKey?: string },
): Promise<{ storagePath: string; downloadUrl: string; weekKey: string } | null> {
  if (!isFirebaseConfigured()) return null;

  const variant = options?.variant ?? "menu";
  const weekKey = options?.weekKey ?? weekKeyFromDate();
  const stamp = Date.now();
  const fileName = `${kind}-${variant}-${stamp}.png`;
  const storagePath = `broadcasts/${weekKey}/${fileName}`;

  const storageRef = ref(getFirebaseStorage(), storagePath);
  await uploadBytes(storageRef, pngBytes, {
    contentType: "image/png",
    customMetadata: {
      kind,
      variant,
      weekKey,
      generatedAt: new Date().toISOString(),
    },
  });
  const downloadUrl = await getDownloadURL(storageRef);

  await setDoc(doc(getFirestoreDb(), "menuFlyers", kind), {
    storagePath,
    downloadUrl,
    weekKey,
    variant,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(getFirestoreDb(), "flyerArchive"), {
    kind,
    variant,
    weekKey,
    storagePath,
    downloadUrl,
    createdAt: serverTimestamp(),
    sentAt: new Date().toISOString(),
  });

  return { storagePath, downloadUrl, weekKey };
}
