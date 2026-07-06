"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CompletePhonePromptProps = {
  onComplete: () => void;
};

export function CompletePhonePrompt({ onComplete }: CompletePhonePromptProps) {
  const { profile, savePhone } = useAuth();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await savePhone(phone);
      if (!res.ok) {
        setError(res.message ?? "Could not save phone number.");
        return;
      }
      onComplete();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mt-8 border-border/80 bg-card/60">
      <CardHeader>
        <CardTitle className="font-display text-xl">Add your phone number</CardTitle>
        <CardDescription>
          {profile?.name ? `Hi ${profile.name}! ` : ""}
          We need a phone number for delivery updates and order questions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="google-phone">Phone number</Label>
            <Input
              id="google-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="647-555-1234"
              required
            />
          </div>
          {error ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Saving…" : "Continue"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
