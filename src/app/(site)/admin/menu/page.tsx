"use client";

import { useMemo, useState } from "react";
import { useAppState } from "@/context/app-state";
import type { MenuItem } from "@/lib/types";
import {
  DISH_PRICE_WEEKLY_CENTS,
  FLASH_MENU_MAX_ITEMS,
  FLASH_MENU_MIN_ITEMS,
  WEEKLY_MENU_MAX_ITEMS,
  WEEKLY_MENU_MIN_ITEMS,
} from "@/lib/constants";
import { enrichMenuItem } from "@/lib/menu-defaults";
import { DEFAULT_INCLUDED_IDS, mealComponentLabel } from "@/lib/meal-components";
import { MealComponentPickerField } from "@/components/meal-component-picker-field";
import { MealPhotoEditor } from "@/components/admin/meal-photo-editor";
import { MealPhoto } from "@/components/meal-photo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type MenuKind = "weekly" | "flash";
type ModalMode = "view" | "edit" | "delete";

type MenuModalState = {
  open: boolean;
  mode: ModalMode;
  kind: MenuKind;
  itemId: string | null;
};

const CLOSED_MODAL: MenuModalState = {
  open: false,
  mode: "view",
  kind: "weekly",
  itemId: null,
};

function newId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function emptyWeeklySlot(): MenuItem {
  return enrichMenuItem({
    id: newId("m"),
    name: "",
    description: "",
    priceCents: DISH_PRICE_WEEKLY_CENTS,
    tags: [],
    includedComponentIds: [...DEFAULT_INCLUDED_IDS],
    swapComponentIds: [],
    includedSides: "",
    substituteHint: "",
    imagePrompt: "",
  });
}

function emptyFlashSlot(): MenuItem {
  return enrichMenuItem({
    id: newId("flash"),
    name: "",
    description: "",
    priceCents: 1500,
    tags: ["Flash"],
    includedComponentIds: [],
    swapComponentIds: [],
    includedSides: "",
    substituteHint: "",
    imagePrompt: "",
  });
}

function summarizeComponentIds(ids: string[] | undefined): string {
  if (!ids?.length) return "—";
  return ids.map((id) => mealComponentLabel(id)).join(", ");
}

export default function AdminMenuPage() {
  const {
    user,
    hydrated,
    weeklyMenu,
    flashMenu,
    setWeeklyMenu,
    setFlashMenu,
    publishWeeklyMenuWithFlyer,
    publishFlashMenuWithFlyer,
  } = useAppState();
  const [flyerStatus, setFlyerStatus] = useState<string | null>(null);
  const [flyerPreview, setFlyerPreview] = useState<string | null>(null);
  const [flyerBusy, setFlyerBusy] = useState<"weekly" | "flash" | null>(null);
  const [publishConfirm, setPublishConfirm] = useState<"weekly" | "flash" | null>(null);
  const [modal, setModal] = useState<MenuModalState>(CLOSED_MODAL);
  const [draft, setDraft] = useState<MenuItem | null>(null);

  if (!hydrated || !user || user.role !== "admin") return null;

  const activeItem = useMemo(() => {
    if (!modal.itemId) return null;
    const list = modal.kind === "weekly" ? weeklyMenu : flashMenu;
    return list.find((row) => row.id === modal.itemId) ?? null;
  }, [modal.itemId, modal.kind, weeklyMenu, flashMenu]);

  const openModal = (mode: ModalMode, kind: MenuKind, item: MenuItem) => {
    setModal({ open: true, mode, kind, itemId: item.id });
    setDraft(enrichMenuItem({ ...item }));
  };

  const closeModal = () => {
    setModal(CLOSED_MODAL);
    setDraft(null);
  };

  const addWeeklyRow = () => {
    if (weeklyMenu.length >= WEEKLY_MENU_MAX_ITEMS) return;
    const item = emptyWeeklySlot();
    setWeeklyMenu([...weeklyMenu, item]);
    openModal("edit", "weekly", item);
  };

  const addFlashRow = () => {
    if (flashMenu.length >= FLASH_MENU_MAX_ITEMS) return;
    const item = emptyFlashSlot();
    setFlashMenu([...flashMenu, item]);
    openModal("edit", "flash", item);
  };

  const saveDraft = () => {
    if (!draft || !modal.itemId) return;
    const next = enrichMenuItem({
      ...draft,
      name: draft.name.trim(),
      description: draft.description.trim(),
      imagePrompt: draft.imagePrompt.trim(),
      substituteHint: draft.substituteHint.trim(),
      priceCents: Math.max(0, Math.round(draft.priceCents)),
    });
    if (modal.kind === "weekly") {
      setWeeklyMenu(weeklyMenu.map((row) => (row.id === modal.itemId ? next : row)));
    } else {
      setFlashMenu(flashMenu.map((row) => (row.id === modal.itemId ? next : row)));
    }
    closeModal();
  };

  const deleteActive = () => {
    if (!activeItem) return;
    if (modal.kind === "weekly") {
      if (weeklyMenu.length <= WEEKLY_MENU_MIN_ITEMS) return;
      setWeeklyMenu(weeklyMenu.filter((row) => row.id !== activeItem.id));
    } else {
      if (flashMenu.length <= FLASH_MENU_MIN_ITEMS) return;
      setFlashMenu(flashMenu.filter((row) => row.id !== activeItem.id));
    }
    closeModal();
  };

  const fieldClass =
    "w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30";

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Edit each dish to set an approved photo — pick from your library, regenerate, or upload.
        Saved photos show on the customer menu and are used in broadcast flyers. Deploy Storage
        rules once (<code className="rounded bg-muted px-1">npm run firebase:storage</code>) so
        the library folder works.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button
          disabled={flyerBusy !== null}
          onClick={() => setPublishConfirm("weekly")}
        >
          {flyerBusy === "weekly" ? "Updating…" : "Update website weekly menu"}
        </Button>
        <Button
          variant="outline"
          disabled={flyerBusy !== null}
          onClick={() => setPublishConfirm("flash")}
        >
          {flyerBusy === "flash" ? "Updating…" : "Update website flash menu"}
        </Button>
      </div>

      {flyerStatus ? <p className="text-sm text-muted-foreground">{flyerStatus}</p> : null}
      {flyerPreview ? (
        <img
          src={flyerPreview}
          alt="Menu flyer preview"
          className="max-h-80 rounded-lg border border-border object-contain"
        />
      ) : null}

      <Card className="border-border/80 shadow-none">
        <CardHeader className="border-b border-border/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-medium">Weekly menu</CardTitle>
              <CardDescription>{weeklyMenu.length} dishes</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={addWeeklyRow}
              disabled={weeklyMenu.length >= WEEKLY_MENU_MAX_ITEMS}
            >
              + Add dish
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16">Photo</TableHead>
                  <TableHead>Dish</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Included</TableHead>
                  <TableHead>Swap options</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklyMenu.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-muted">
                        <MealPhoto
                          imagePrompt={row.imagePrompt}
                          seedKey={row.id}
                          imageUrl={row.imageUrl}
                          alt={row.name}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px] whitespace-normal">
                      <p className="font-medium">{row.name || "Untitled dish"}</p>
                      <p className="text-xs text-muted-foreground">{row.description || "—"}</p>
                    </TableCell>
                    <TableCell>${(row.priceCents / 100).toFixed(2)}</TableCell>
                    <TableCell className="max-w-[240px] whitespace-normal text-xs">
                      {summarizeComponentIds(row.includedComponentIds)}
                    </TableCell>
                    <TableCell className="max-w-[240px] whitespace-normal text-xs">
                      {summarizeComponentIds(row.swapComponentIds)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("view", "weekly", row)}
                        >
                          View
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("edit", "weekly", row)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("delete", "weekly", row)}
                          disabled={weeklyMenu.length <= WEEKLY_MENU_MIN_ITEMS}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-none">
        <CardHeader className="border-b border-border/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-medium">Flash menu</CardTitle>
              <CardDescription>{flashMenu.length} items</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addFlashRow}
              disabled={flashMenu.length >= FLASH_MENU_MAX_ITEMS}
            >
              + Add flash item
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16">Photo</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flashMenu.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-muted">
                        <MealPhoto
                          imagePrompt={row.imagePrompt}
                          seedKey={row.id}
                          imageUrl={row.imageUrl}
                          alt={row.name}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{row.name || "Untitled flash item"}</TableCell>
                    <TableCell>${(row.priceCents / 100).toFixed(2)}</TableCell>
                    <TableCell className="max-w-[340px] whitespace-normal text-xs">
                      {row.description || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("view", "flash", row)}
                        >
                          View
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("edit", "flash", row)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal("delete", "flash", row)}
                          disabled={flashMenu.length <= FLASH_MENU_MIN_ITEMS}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {modal.open && activeItem && draft ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/35 p-4 sm:items-center">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 className="text-lg font-semibold text-foreground">
                {modal.mode === "view"
                  ? `View ${modal.kind === "weekly" ? "weekly dish" : "flash item"}`
                  : modal.mode === "edit"
                    ? `Edit ${modal.kind === "weekly" ? "weekly dish" : "flash item"}`
                    : `Delete ${modal.kind === "weekly" ? "weekly dish" : "flash item"}`}
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={closeModal}>
                Close
              </Button>
            </div>

            {modal.mode === "delete" ? (
              <div className="space-y-4 px-5 py-5">
                <p className="text-sm text-muted-foreground">
                  Delete <span className="font-semibold text-foreground">{activeItem.name || "this item"}</span>?
                  This cannot be undone.
                </p>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button type="button" onClick={deleteActive}>
                    Confirm delete
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 px-5 py-5">
                <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
                  <input
                    value={draft.name}
                    disabled={modal.mode === "view"}
                    onChange={(e) => setDraft((p) => (p ? { ...p, name: e.target.value } : p))}
                    className={fieldClass}
                    placeholder="Menu item name"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    disabled={modal.mode === "view"}
                    value={(draft.priceCents / 100).toFixed(2)}
                    onChange={(e) => {
                      const n = Number.parseFloat(e.target.value);
                      if (!Number.isFinite(n)) return;
                      setDraft((p) => (p ? { ...p, priceCents: Math.round(n * 100) } : p));
                    }}
                    className={fieldClass}
                    placeholder="13.00"
                  />
                </div>

                <textarea
                  rows={3}
                  disabled={modal.mode === "view"}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((p) => (p ? { ...p, description: e.target.value } : p))
                  }
                  className={fieldClass}
                  placeholder="Description"
                />

                <MealPhotoEditor
                  menuItemId={draft.id}
                  dishName={draft.name}
                  imagePrompt={draft.imagePrompt}
                  imageUrl={draft.imageUrl}
                  readOnly={modal.mode === "view"}
                  onPromptChange={(prompt) =>
                    setDraft((p) => (p ? { ...p, imagePrompt: prompt } : p))
                  }
                  onApproved={({ imageUrl, storagePath }) =>
                    setDraft((p) => (p ? { ...p, imageUrl, storagePath } : p))
                  }
                />

                {modal.kind === "weekly" ? (
                  <>
                    <MealComponentPickerField
                      label="Included with meal"
                      hint="Default components that ship with this dish."
                      selectedIds={draft.includedComponentIds ?? []}
                      readOnly={modal.mode === "view"}
                      onChange={(ids) =>
                        setDraft((p) => (p ? { ...p, includedComponentIds: ids } : p))
                      }
                    />
                    <MealComponentPickerField
                      label="Swap options"
                      hint="What customers can substitute at checkout."
                      selectedIds={draft.swapComponentIds ?? []}
                      excludeIds={draft.includedComponentIds ?? []}
                      readOnly={modal.mode === "view"}
                      onChange={(ids) =>
                        setDraft((p) => (p ? { ...p, swapComponentIds: ids } : p))
                      }
                    />
                  </>
                ) : null}

                {modal.mode === "edit" ? (
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={closeModal}>
                      Cancel
                    </Button>
                    <Button type="button" onClick={saveDraft}>
                      Save changes
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {publishConfirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-white shadow-xl">
            <div className="border-b border-border px-5 py-4">
              <h3 className="text-lg font-semibold">
                Update website {publishConfirm === "weekly" ? "weekly" : "flash"} menu?
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                This will push your latest menu changes live and generate a fresh flyer.
              </p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-4">
              <Button type="button" variant="outline" onClick={() => setPublishConfirm(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  const kind = publishConfirm;
                  setPublishConfirm(null);
                  setFlyerBusy(kind);
                  setFlyerStatus(null);
                  const res =
                    kind === "weekly"
                      ? await publishWeeklyMenuWithFlyer()
                      : await publishFlashMenuWithFlyer();
                  setFlyerBusy(null);
                  if (res.imageUrl) setFlyerPreview(res.imageUrl);
                  setFlyerStatus(
                    res.message ??
                      (res.ok
                        ? kind === "weekly"
                          ? "Website weekly menu updated."
                          : "Website flash menu updated."
                        : "Update failed."),
                  );
                }}
              >
                Confirm update
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
