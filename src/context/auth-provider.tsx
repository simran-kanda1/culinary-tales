"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { friendlyAuthError } from "@/lib/auth-errors";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { ensureUserProfile, updateUserProfile } from "@/lib/firestore-db";
import type { User } from "@/lib/types";

type AuthContextValue = {
  firebaseReady: boolean;
  authLoading: boolean;
  firebaseUser: FirebaseUser | null;
  profile: User | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  register: (
    email: string,
    password: string,
    name: string,
    phone: string,
  ) => Promise<{ ok: boolean; message?: string }>;
  loginWithGoogle: () => Promise<{
    ok: boolean;
    message?: string;
    needsPhone?: boolean;
    email?: string;
  }>;
  savePhone: (phone: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const firebaseReady = isFirebaseConfigured();
  const [authLoading, setAuthLoading] = useState(firebaseReady);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<User | null>(null);

  const loadProfile = useCallback(async (user: FirebaseUser) => {
    const p = await ensureUserProfile(
      user.uid,
      user.email ?? "",
      user.displayName,
    );
    setProfile(p);
  }, []);

  useEffect(() => {
    if (!firebaseReady) {
      setAuthLoading(false);
      return;
    }
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadProfile(user);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [firebaseReady, loadProfile]);

  const login = useCallback(async (email: string, password: string) => {
    if (!firebaseReady) {
      return { ok: false, message: "Firebase is not configured on this deployment." };
    }
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
      return { ok: true as const };
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "unknown";
      return { ok: false, message: friendlyAuthError(code) };
    }
  }, [firebaseReady]);

  const register = useCallback(
    async (email: string, password: string, name: string, phone: string) => {
      if (!firebaseReady) {
        return { ok: false, message: "Firebase is not configured on this deployment." };
      }
      const trimmedPhone = phone.trim();
      if (trimmedPhone.length < 10) {
        return { ok: false, message: "Enter a valid phone number." };
      }
      try {
        const cred = await createUserWithEmailAndPassword(
          getFirebaseAuth(),
          email.trim(),
          password,
        );
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        const p = await ensureUserProfile(cred.user.uid, email, name, {
          phone: trimmedPhone,
        });
        setProfile(p);
        return { ok: true as const };
      } catch (err: unknown) {
        const code =
          err && typeof err === "object" && "code" in err
            ? String((err as { code: string }).code)
            : "unknown";
        return { ok: false, message: friendlyAuthError(code) };
      }
    },
    [firebaseReady],
  );

  const loginWithGoogle = useCallback(async () => {
    if (!firebaseReady) {
      return { ok: false, message: "Firebase is not configured on this deployment." };
    }
    try {
      const cred = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      const p = await ensureUserProfile(
        cred.user.uid,
        cred.user.email ?? "",
        cred.user.displayName,
      );
      setProfile(p);
      const email = cred.user.email ?? "";
      return {
        ok: true as const,
        needsPhone: p.role === "customer" && !p.phone?.trim(),
        email,
      };
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "unknown";
      return { ok: false, message: friendlyAuthError(code) };
    }
  }, [firebaseReady]);

  const savePhone = useCallback(
    async (phone: string) => {
      if (!firebaseReady || !firebaseUser) {
        return { ok: false, message: "You must be signed in." };
      }
      const trimmedPhone = phone.trim();
      if (trimmedPhone.length < 10) {
        return { ok: false, message: "Enter a valid phone number." };
      }
      try {
        await updateUserProfile(firebaseUser.uid, { phone: trimmedPhone });
        await loadProfile(firebaseUser);
        return { ok: true as const };
      } catch {
        return { ok: false, message: "Could not save phone number." };
      }
    },
    [firebaseReady, firebaseUser, loadProfile],
  );

  const logout = useCallback(async () => {
    if (firebaseReady) await signOut(getFirebaseAuth());
    setProfile(null);
    setFirebaseUser(null);
  }, [firebaseReady]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    await loadProfile(firebaseUser);
  }, [firebaseUser, loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseReady,
      authLoading,
      firebaseUser,
      profile,
      login,
      register,
      loginWithGoogle,
      savePhone,
      logout,
      refreshProfile,
    }),
    [
      firebaseReady,
      authLoading,
      firebaseUser,
      profile,
      login,
      register,
      loginWithGoogle,
      savePhone,
      logout,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
