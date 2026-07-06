import {
  collection,
  doc,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getFirestoreDb, getFirebaseStorage } from "@/lib/firebase";
import { mealImageProxyUrl } from "@/lib/meal-image";
import type { MenuItem, Order } from "@/lib/types";
import { enrichMenuItems } from "@/lib/menu-defaults";
import { SEED_FLASH_MENU, SEED_ORDERS, SEED_WEEKLY_MENU } from "@/lib/seed-data";

async function uploadMealPhotoClient(item: MenuItem): Promise<MenuItem> {
  try {
    const res = await fetch(mealImageProxyUrl(item.id, item.imagePrompt));
    if (!res.ok) return item;
    const blob = await res.blob();
    const path = `menu/meals/${item.id}.jpg`;
    const storageRef = ref(getFirebaseStorage(), path);
    await uploadBytes(storageRef, blob, { contentType: "image/jpeg" });
    const imageUrl = await getDownloadURL(storageRef);
    return { ...item, imageUrl, storagePath: path };
  } catch {
    return item;
  }
}

export async function seedMenusToFirestore(uploadPhotos: boolean): Promise<{
  weekly: MenuItem[];
  flash: MenuItem[];
  photosUploaded: number;
}> {
  let weekly = enrichMenuItems(SEED_WEEKLY_MENU);
  let flash = enrichMenuItems(SEED_FLASH_MENU);
  let photosUploaded = 0;

  if (uploadPhotos) {
    weekly = await Promise.all(
      weekly.map(async (item) => {
        const next = await uploadMealPhotoClient(item);
        if (next.imageUrl) photosUploaded += 1;
        return next;
      }),
    );
    flash = await Promise.all(
      flash.map(async (item) => {
        const next = await uploadMealPhotoClient(item);
        if (next.imageUrl) photosUploaded += 1;
        return next;
      }),
    );
  }

  const db = getFirestoreDb();
  await setDoc(doc(db, "menus", "weekly"), {
    items: weekly,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(doc(db, "menus", "flash"), {
    items: flash,
    updatedAt: new Date().toISOString(),
  });

  return { weekly, flash, photosUploaded };
}

export async function seedOrdersForCustomer(
  customerUid: string,
  customerName: string,
  legacyCustomerId: string,
): Promise<number> {
  const db = getFirestoreDb();
  const batch = writeBatch(db);
  let count = 0;
  for (const order of SEED_ORDERS.filter((o) => o.customerId === legacyCustomerId)) {
    const { id, ...rest } = order;
    batch.set(doc(db, "orders", id), {
      ...rest,
      customerId: customerUid,
      customerName,
    });
    count += 1;
  }
  if (count > 0) await batch.commit();
  return count;
}
