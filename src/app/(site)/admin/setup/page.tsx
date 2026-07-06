"use client";

import { useState } from "react";
import Link from "next/link";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useAuth } from "@/context/auth-provider";
import { getFirebaseAuth } from "@/lib/firebase";
import { setAdminProfile } from "@/lib/firestore-db";
import { seedMenusToFirestore } from "@/lib/seed-firebase-client";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const DEFAULT_ADMIN_EMAIL = "admin@culinarytales.ca";

export default function AdminSetupPage() {
  const { profile, login, firebaseReady } = useAuth();
  const [email, setEmail] = useState(DEFAULT_ADMIN_EMAIL);
  const [password, setPassword] = useState("admin123");
  const [name, setName] = useState("Kitchen Admin");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const append = (line: string) => setLog((prev) => [...prev, line]);

  const createAdminAccount = async () => {
    setBusy(true);
    setLog([]);
    try {
      const auth = getFirebaseAuth();
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await setAdminProfile(cred.user.uid, email, name);
        append(`Created account ${email} with admin role.`);
      } catch (err: unknown) {
        const code =
          err && typeof err === "object" && "code" in err
            ? String((err as { code: string }).code)
            : "";
        if (code === "auth/email-already-in-use") {
          await signInWithEmailAndPassword(auth, email.trim(), password);
          const uid = auth.currentUser!.uid;
          await setAdminProfile(uid, email, name);
          append(`Signed in existing account ${email} — admin profile synced.`);
        } else {
          throw err;
        }
      }
      append("You can now log in at /login and open /admin.");
    } catch (e) {
      append(e instanceof Error ? e.message : "Could not create admin.");
    } finally {
      setBusy(false);
    }
  };

  const seedDatabase = async () => {
    if (!profile || profile.role !== "admin") {
      append("Log in as admin first (create account above, then /login).");
      return;
    }
    setBusy(true);
    append("Seeding menus and uploading photos to Storage (may take 1–2 min)…");
    try {
      const { weekly, flash, photosUploaded } = await seedMenusToFirestore(true);
      append(`Saved ${weekly.length} weekly + ${flash.length} flash dishes.`);
      append(`Uploaded ${photosUploaded} photos to Firebase Storage.`);
      append("Refresh /menu to see images.");
    } catch (e) {
      append(e instanceof Error ? e.message : "Seed failed — check Firestore rules.");
    } finally {
      setBusy(false);
    }
  };

  if (!firebaseReady) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <p className="text-muted-foreground">Firebase env vars are missing in .env.local</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <ButtonLink href="/admin" variant="outline" size="sm">
        ← Admin
      </ButtonLink>
      <h1 className="mt-4 font-display text-3xl font-semibold">First-time setup</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Create the kitchen admin account, push demo menus to Firestore, and store meal
        photos in Firebase Storage.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>1. Admin account (Firebase Auth)</CardTitle>
          <CardDescription>
            Uses email <span className="font-mono">{DEFAULT_ADMIN_EMAIL}</span> — must match{" "}
            <span className="font-mono">NEXT_PUBLIC_ADMIN_EMAILS</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="button" disabled={busy} onClick={createAdminAccount}>
            Create / sync admin account
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>2. Seed menus + photos</CardTitle>
          <CardDescription>
            Writes demo weekly & flash menus and uploads images to{" "}
            <span className="font-mono">menu/meals/</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" disabled={busy} onClick={seedDatabase}>
            Push demo data to Firebase
          </Button>
          {profile?.role === "admin" ? (
            <p className="mt-2 text-xs text-primary">Signed in as admin — ready to seed.</p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              After step 1,{" "}
              <button
                type="button"
                className="font-medium text-primary underline"
                onClick={() => login(email, password)}
              >
                log in here
              </button>{" "}
              then run seed.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6 border-dashed">
        <CardHeader>
          <CardTitle className="text-base">Demo logins (after server seed)</CardTitle>
        </CardHeader>
        <CardContent className="font-mono text-xs text-muted-foreground">
          <p>admin@culinarytales.ca / admin123</p>
          <p className="mt-1">amma@example.com / customer123</p>
          <p className="mt-1">senior@example.com / customer123</p>
        </CardContent>
      </Card>

      {log.length > 0 ? (
        <pre className="mt-6 overflow-x-auto rounded-xl border border-border bg-muted/50 p-4 text-xs">
          {log.join("\n")}
        </pre>
      ) : null}

      <p className="mt-8 text-xs text-muted-foreground">
        Server-side seed (all users + orders): add a service account JSON and run{" "}
        <span className="font-mono">POST /api/admin/seed</span> — see docs/FIREBASE_SETUP.md
      </p>
    </div>
  );
}
