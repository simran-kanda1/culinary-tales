"use client";

import { useState } from "react";
import { submitCateringInquiry } from "@/lib/firestore-db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        Catering
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-foreground">
        Event & party catering
      </h1>
      <p className="mt-4 text-muted-foreground">
        Tell us about your event. We will call or email with a custom quote.
      </p>

      <Card className="mt-10 border-border/80 bg-card/50">
        <CardHeader>
          <CardTitle className="font-display text-xl">Inquiry form</CardTitle>
          <CardDescription>Submitted inquiries appear in the admin console.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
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
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Sending…" : "Send inquiry"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
