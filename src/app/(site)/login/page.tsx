"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CompletePhonePrompt } from "@/components/complete-phone-prompt";
import { userNeedsPhone } from "@/lib/user-phone";
import { staffHomePath } from "@/lib/roles";
import { useAuth } from "@/context/auth-provider";
import { useAppState } from "@/context/app-state";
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

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, loginWithGoogle, profile, authLoading, firebaseReady } =
    useAuth();
  const { demoLogin, user, hydrated, logout } = useAppState();
  const [mode, setMode] = useState<"login" | "register">("login");

  useEffect(() => {
    if (searchParams.get("mode") === "register") setMode("register");
  }, [searchParams]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeUser = user ?? profile;
  const needsPhone = userNeedsPhone(activeUser);

  const redirectAfterAuth = (emailAddr: string, role?: string) => {
    const r = role ?? activeUser?.role;
    router.push(staffHomePath(r as import("@/lib/types").UserRole | undefined));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (firebaseReady) {
        const res =
          mode === "login"
            ? await login(email, password)
            : await register(email, password, name, phone);
        if (!res.ok) {
          setError(res.message ?? "Could not continue.");
          return;
        }
        redirectAfterAuth(email);
        return;
      }
      if (mode === "register") {
        setError(
          "Online sign-up is not available right now. Please contact us to create an account.",
        );
        return;
      }
      const res = demoLogin(email, password);
      if (!res.ok) {
        setError(res.message ?? "Could not log in.");
        return;
      }
      redirectAfterAuth(email);
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.message ?? "Google sign-in failed.");
        return;
      }
      if (!res.needsPhone && res.email) {
        redirectAfterAuth(res.email);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePhoneComplete = () => {
    if (!activeUser?.email) return;
    redirectAfterAuth(activeUser.email, activeUser.role);
  };

  if (!hydrated || authLoading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Account</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Sign in with email or Google to order weekly tiffin and flash specials.
      </p>

      {activeUser ? (
        needsPhone ? (
          <CompletePhonePrompt onComplete={handlePhoneComplete} />
        ) : (
        <Card className="mt-8 border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle className="font-display text-xl">Signed in</CardTitle>
            <CardDescription>
              {activeUser.name} · {activeUser.email} · {activeUser.role}
              {activeUser.balanceOwed > 0 ? (
                <span className="mt-1 block text-amber-400">
                  Overdue balance: ${activeUser.balanceOwed.toFixed(2)} (added at Stripe
                  checkout)
                </span>
              ) : null}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <ButtonLink
              href={activeUser.role === "admin" ? "/admin" : "/account/orders"}
            >
              Continue
            </ButtonLink>
            <Button type="button" variant="outline" onClick={() => logout()}>
              Log out
            </Button>
          </CardContent>
        </Card>
        )
      ) : (
        <Card className="mt-8 border-border/80 bg-card/60">
          <CardHeader>
            <CardTitle className="font-display text-xl">
              {mode === "login" ? "Log in" : "Create account"}
            </CardTitle>
            <CardDescription>
              Customers can order weekly tiffin and flash specials after signing in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              {mode === "register" ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="647-555-1234"
                      required
                    />
                  </div>
                </>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              {error ? (
                <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
              </Button>
            </form>
            {firebaseReady ? (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <span className="relative mx-auto block w-fit bg-card px-2 text-xs text-muted-foreground">
                    or
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={onGoogle}
                >
                  Continue with Google
                </Button>
              </>
            ) : null}
            <button
              type="button"
              className="mt-4 w-full text-center text-sm text-primary hover:underline"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login"
                ? "Need an account? Register"
                : "Already have an account? Log in"}
            </button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-20">
          <div className="h-48 animate-pulse rounded-2xl bg-muted" />
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
