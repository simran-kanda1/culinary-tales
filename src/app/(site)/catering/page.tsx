"use client";

import { useState } from "react";
import { Building2, Heart, PartyPopper, Users } from "lucide-react";
import { submitCateringInquiry } from "@/lib/firestore-db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIES = [
  { icon: Building2, label: "Corporate" },
  { icon: Users, label: "Family" },
  { icon: PartyPopper, label: "Weddings" },
  { icon: Heart, label: "Office" },
];

export default function CateringPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus("idle");
    try {
      await submitCateringInquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        eventDate,
        guestCount: guestCount.trim(),
        details: details.trim(),
      });
      setStatus("ok");
      setName("");
      setEmail("");
      setPhone("");
      setEventDate("");
      setGuestCount("");
      setDetails("");
    } catch {
      setStatus("err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ct-marble-section min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Catering</p>
        <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
          Event &amp; party catering
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Tell us about your event. We will call or email with a custom quote.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <div
              key={c.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-border/70 bg-white px-4 py-6 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <c.icon className="size-5" strokeWidth={1.6} />
              </span>
              <p className="text-sm font-semibold">{c.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 max-w-xl">
          <h2 className="font-display text-2xl font-medium">Request a quote</h2>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Contact name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="date">Event date</Label>
                <Input
                  id="date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guests">Guest count (approx.)</Label>
                <Input
                  id="guests"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  placeholder="e.g. 40"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="details">Menu ideas, dietary needs, service style</Label>
              <Textarea
                id="details"
                rows={5}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                required
              />
            </div>
            {status === "ok" ? (
              <p className="text-sm text-primary">
                Thank you. We received your inquiry and will be in touch shortly.
              </p>
            ) : null}
            {status === "err" ? (
              <p className="text-sm text-destructive">
                Could not submit. Check your connection or try again later.
              </p>
            ) : null}
            <Button type="submit" size="lg" disabled={busy}>
              {busy ? "Sending…" : "Request a Quote"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
