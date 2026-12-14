import {
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

import { signInAnonymously } from "firebase/auth";
import { auth, db } from "./firebase";

export type SharedAppData = {
  [key: string]: unknown;
};

const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

// Oturum geri yüklenene kadar bekler; yoksa anonim giriş yapar.
// (Sayfa yenilenince auth.currentUser kısa süre null kalır; beklemezsek
// Firestore isteği yetkisiz gider.)
async function ensureUser() {
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser;

  const result = await signInAnonymously(auth);
  return result.user;
}

function createCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => chars[byte % chars.length])
    .join("");
}

// Yeni ortak alan oluşturur.
export async function createRoom(initialData: SharedAppData) {
  const user = await ensureUser();

  const roomRef = doc(db, "rooms", crypto.randomUUID());
  const code = createCode();
  const inviteRef = doc(db, "invites", code);

  await setDoc(roomRef, {
    ownerId: user.uid,
    data: initialData,
    createdAt: Timestamp.now(),
  });

  await setDoc(inviteRef, {
    createdBy: user.uid,
    roomId: roomRef.id,
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_TTL_MS),
    usedBy: null,
  });

  return {
    roomId: roomRef.id,
    code,
    userId: user.uid,
  };
}

// Var olan ortak alan için yeni bir eşleşme kodu üretir
// (ilk kod kaybolduysa veya süresi dolduysa).
export async function createInvite(roomId: string) {
  const user = await ensureUser();
  const code = createCode();

  await setDoc(doc(db, "invites", code), {
    createdBy: user.uid,
    roomId,
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_TTL_MS),
    usedBy: null,
  });

  return code;
}

// Eşleşme koduyla mevcut alana katılır.
export async function joinRoom(codeInput: string) {
  const user = await ensureUser();
  const code = codeInput.trim().toUpperCase();

  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
    throw new Error("Eşleşme kodu 8 karakter olmalı.");
  }

  const inviteRef = doc(db, "invites", code);

  const roomId = await runTransaction(db, async (transaction) => {
    const inviteSnapshot = await transaction.get(inviteRef);

    if (!inviteSnapshot.exists()) {
      throw new Error("Bu eşleşme kodu bulunamadı.");
    }

    const invite = inviteSnapshot.data();

    if (invite.expiresAt.toMillis() < Date.now()) {
      throw new Error("Bu eşleşme kodunun süresi dolmuş.");
    }

    if (invite.usedBy) {
      throw new Error("Bu kod daha önce kullanılmış.");
    }

    if (invite.createdBy === user.uid) {
      throw new Error("Kendi oluşturduğun alana zaten bağlısın.");
    }

    const memberRef = doc(db, "rooms", invite.roomId, "members", user.uid);

    transaction.set(memberRef, {
      inviteCode: code,
      joinedAt: Timestamp.now(),
    });

    transaction.update(inviteRef, {
      usedBy: user.uid,
    });

    return invite.roomId as string;
  });

  return {
    roomId,
    userId: user.uid,
  };
}

// Ortak alanı canlı olarak dinler.
// Oturum hazır olana kadar bekler, sonra dinlemeye başlar.
export function listenRoom(
  roomId: string,
  onData: (data: SharedAppData) => void,
  onError?: (error: Error) => void
) {
  let cancelled = false;
  let unsubscribe: (() => void) | null = null;

  ensureUser()
    .then(() => {
      if (cancelled) return;

      unsubscribe = onSnapshot(
        doc(db, "rooms", roomId),
        (snapshot) => {
          if (!snapshot.exists()) {
            onError?.(new Error("Ortak alan bulunamadı."));
            return;
          }

          onData(snapshot.data().data as SharedAppData);
        },
        (error) => onError?.(error)
      );
    })
    .catch((error) => {
      if (cancelled) return;
      onError?.(error instanceof Error ? error : new Error(String(error)));
    });

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

// Ortak alandaki verileri günceller.
export async function saveRoomData(roomId: string, data: SharedAppData) {
  await ensureUser();
  await updateDoc(doc(db, "rooms", roomId), { data });
}
