"use client";

import { useAppState } from "@/context/app-state";
import { DeliveryZonesEditor } from "@/components/admin/delivery-zones-editor";

export default function AdminDeliveryZonesPage() {
  const { user, hydrated, deliveryZones, setDeliveryZones } = useAppState();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <p className="text-sm text-muted-foreground">
        Log in as an admin to manage delivery zones.
      </p>
    );
  }

  return (
    <DeliveryZonesEditor
      deliveryZones={deliveryZones}
      onSave={setDeliveryZones}
    />
  );
}
