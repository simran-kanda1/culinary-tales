const FAQ = [
  {
    q: "How many dishes are on the weekly menu?",
    a: "Seven rotating mains each week when the weekly menu drops (Wednesday). Each includes naan and rice by default; you can request substitutions at checkout (not available on flash items).",
  },
  {
    q: "What is the flash menu?",
    a: "A shorter list (two to four items) sent Friday with different price points. Flash orders are due Saturday end of day. Substitutions are not offered on flash dishes.",
  },
  {
    q: "When can I place an order?",
    a: "Orders are closed Sunday through Tuesday. Weekly dishes open Wednesday through Thursday. Flash add-ons open Friday through Saturday.",
  },
  {
    q: "What does “starting from $13” mean?",
    a: "Weekly tiffin dishes begin at $13 per plate. Flash specials and catering are priced separately.",
  },
  {
    q: "What is the minimum order?",
    a: "At least three meals per delivery. You can mix weekly and flash dishes in one cart.",
  },
  {
    q: "How do I pay?",
    a: "Pay online (Stripe — coming soon) will process automatically. Pay at door requires admin approval first — you won’t be charged until approved. Any overdue door balance will be added to your next online payment once Stripe is live.",
  },
  {
    q: "Where do you deliver?",
    a: "Across the GTA. Enter your full delivery address at checkout and we assign your delivery day from your city automatically. There is no delivery zone to choose and no delivery fee at checkout right now.",
  },
  {
    q: "How do I book catering?",
    a: "Use the catering form and we will follow up by phone or email. Catering is quoted separately.",
  },
];

export default function FaqPage() {
  return (
    <div className="ct-marble-section min-h-screen">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">FAQ</p>
        <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
          Common questions
        </h1>
        <p className="mt-4 text-muted-foreground">
          Quick answers about menus, delivery, and payments.
        </p>
        <div className="mt-10 divide-y divide-border border-y border-border">
          {FAQ.map((item) => (
            <div key={item.q} className="py-6">
              <h2 className="font-display text-lg font-medium text-foreground">{item.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
