import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase";
import type { MessagingContact, MessagingMessage, MessagingTag } from "@/lib/messaging/types";

export function subscribeMessagingContacts(
  onData: (contacts: MessagingContact[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(getFirestoreDb(), "messagingContacts"), orderBy("lastMessageAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingContact));
    },
    (err) => onError?.(err),
  );
}

export function subscribeMessagingTags(
  onData: (tags: MessagingTag[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(getFirestoreDb(), "messagingTags"), orderBy("label"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingTag));
    },
    (err) => onError?.(err),
  );
}

export function subscribeContactMessages(
  contactId: string,
  onData: (messages: MessagingMessage[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(getFirestoreDb(), "messagingMessages"),
    where("contactId", "==", contactId),
    orderBy("createdAt", "asc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MessagingMessage));
    },
    (err) => onError?.(err),
  );
}

export function messagingClientReady(): boolean {
  return isFirebaseConfigured();
}
