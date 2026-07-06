import { Suspense } from "react";
import { AccountOrdersClient } from "./account-orders-client";

export default function AccountOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="h-40 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <AccountOrdersClient />
    </Suspense>
  );
}
