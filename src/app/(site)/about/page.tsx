import { ButtonLink } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="ct-menu-banner mb-6 rounded-md">About us</div>
      <h1 className="text-4xl font-semibold italic tracking-tight text-foreground">
        culinary tales
      </h1>
      <p className="ct-brand-sub mt-1">&amp; catering</p>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        We prepare fresh, lovingly made plates for weekly tiffin routes across Peel and
        the GTA, with the same care you get at a family table and the blue-menu tradition
        your neighbours already know.
      </p>

      <div className="mt-10 grid gap-4">
        <Card className="border-primary/15 shadow-sm">
          <CardHeader>
            <CardTitle>What we do</CardTitle>
            <CardDescription>Seven dishes every week, flash specials on weekends</CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Wednesday we publish the weekly menu with photos. Customers order by
            Thursday, we prep Friday, and deliver on zone days. Flash menus are shorter:
            two to four items, no substitutions.
          </CardContent>
        </Card>
        <Card className="border-primary/15 shadow-sm">
          <CardHeader>
            <CardTitle>How we price</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Weekly dishes start from $13 each with naan and rice included. Flash items
            are priced individually. Delivery fees depend on your zone.
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <ButtonLink href="/order">Place a tiffin order</ButtonLink>
        <ButtonLink href="/catering" variant="outline">
          Catering inquiry
        </ButtonLink>
      </div>
    </div>
  );
}
