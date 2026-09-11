import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref,
  uploadBytes,
} from "firebase/storage";
import { getFirebaseStorage } from "@/lib/firebase";

export type MealPhotoLibraryItem = {
  id: string;
  storagePath: string;
  downloadUrl: string;
  /** dish id if this is the approved meal photo */
  menuItemId?: string;
};

function extForType(contentType: string) {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  return "jpg";
}

/** Upload approved dish photo to menu/meals/{id} and also archive a copy in the library. */
export async function uploadApprovedMealPhoto(input: {
  menuItemId: string;
  bytes: Blob | ArrayBuffer | Uint8Array;
  contentType?: string;
}): Promise<{ imageUrl: string; storagePath: string; libraryPath: string }> {
  const contentType = input.contentType || "image/jpeg";
  const ext = extForType(contentType);
  const blob =
    input.bytes instanceof Blob
      ? input.bytes
      : new Blob([input.bytes as BlobPart], { type: contentType });

  const storage = getFirebaseStorage();
  const mealPath = `menu/meals/${input.menuItemId}.${ext}`;
  const mealRef = ref(storage, mealPath);
  await uploadBytes(mealRef, blob, { contentType });
  const imageUrl = await getDownloadURL(mealRef);

  const libraryPath = `menu/library/${Date.now()}-${input.menuItemId}.${ext}`;
  const libRef = ref(storage, libraryPath);
  await uploadBytes(libRef, blob, { contentType });

  return { imageUrl, storagePath: mealPath, libraryPath };
}

/** Upload only to the photo library (not assigned to a dish yet). */
export async function uploadLibraryMealPhoto(input: {
  bytes: Blob | ArrayBuffer | Uint8Array;
  contentType?: string;
  label?: string;
}): Promise<MealPhotoLibraryItem> {
  const contentType = input.contentType || "image/jpeg";
  const ext = extForType(contentType);
  const blob =
    input.bytes instanceof Blob
      ? input.bytes
      : new Blob([input.bytes as BlobPart], { type: contentType });

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `menu/library/${id}.${ext}`;
  const storageRef = ref(getFirebaseStorage(), storagePath);
  await uploadBytes(storageRef, blob, { contentType });
  const downloadUrl = await getDownloadURL(storageRef);
  return { id, storagePath, downloadUrl };
}

export async function listMealPhotoLibrary(): Promise<MealPhotoLibraryItem[]> {
  const storage = getFirebaseStorage();
  const items: MealPhotoLibraryItem[] = [];

  for (const prefix of ["menu/library", "menu/meals"] as const) {
    try {
      const folder = ref(storage, prefix);
      const listed = await listAll(folder);
      for (const itemRef of listed.items) {
        const downloadUrl = await getDownloadURL(itemRef);
        const isMeal = prefix === "menu/meals";
        items.push({
          id: itemRef.name,
          storagePath: itemRef.fullPath,
          downloadUrl,
          menuItemId: isMeal ? itemRef.name.replace(/\.[^.]+$/, "") : undefined,
        });
      }
    } catch {
      /* folder may not exist yet */
    }
  }

  // Dedupe by download URL path identity (prefer library order first)
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.downloadUrl.split("?")[0] ?? item.storagePath;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function deleteLibraryPhoto(storagePath: string): Promise<void> {
  if (!storagePath.startsWith("menu/library/")) {
    throw new Error("Only library photos can be deleted from here.");
  }
  await deleteObject(ref(getFirebaseStorage(), storagePath));
}
