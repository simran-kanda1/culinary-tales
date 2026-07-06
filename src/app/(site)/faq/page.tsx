import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FAQ = [
  {
    q: "How many dishes are on the weekly menu?",
    a: "Seven rotating mains each week, published Wednesday. Each includes naan and rice by default; you can request substitutions at checkout (not available on flash items).",
  },
  {
    q: "What is the flash menu?",
    a: "A shorter list (two to four items) sent Friday with different price points. Flash orders are due Saturday end of day. Substitutions are not offered on flash dishes.",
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
    q: "How do I pay an overdue balance?",
    a: "If you owe from a previous door payment, that amount is added to your next Stripe checkout total so you pay current order plus balance in one step.",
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
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        FAQ
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-foreground">
        Common questions
      </h1>
      <p className="mt-4 text-muted-foreground">
        Quick answers about menus, delivery, and payments.
      </p>
      <div className="mt-10 space-y-4">
        {FAQ.map((item) => (
          <Card key={item.q} className="border-border/80 bg-card/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">{item.q}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              {item.a}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
