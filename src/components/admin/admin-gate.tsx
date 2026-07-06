import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminGate() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-md border-border shadow-lg">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Kitchen console
          </p>
          <CardTitle className="text-2xl text-foreground">Admin sign-in required</CardTitle>
          <CardDescription>
            This area is for Culinary Tales staff only. Log in with your admin account to open the
            dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ButtonLink href="/login" className="w-full" size="lg">
            Admin login
          </ButtonLink>
          <p className="text-center text-sm text-muted-foreground">
            Demo:{" "}
            <span className="font-mono text-foreground">admin@culinarytales.ca</span>
            {" · "}
            <span className="font-mono text-foreground">driver-a@culinarytales.ca</span>
          </p>
          <Link href="/" className="block text-center text-sm font-medium text-primary hover:underline">
            ← Back to customer site
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
