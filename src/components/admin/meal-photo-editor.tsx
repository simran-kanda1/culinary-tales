"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Library, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mealImageProxyUrl } from "@/lib/meal-image";
import {
  listMealPhotoLibrary,
  uploadApprovedMealPhoto,
  type MealPhotoLibraryItem,
} from "@/lib/meal-photo-storage";
import { cn } from "@/lib/utils";

type MealPhotoEditorProps = {
  menuItemId: string;
  dishName: string;
  imagePrompt: string;
  imageUrl?: string;
  readOnly?: boolean;
  onPromptChange: (prompt: string) => void;
  onApproved: (next: { imageUrl: string; storagePath: string }) => void;
};

export function MealPhotoEditor({
  menuItemId,
  dishName,
  imagePrompt,
  imageUrl,
  readOnly,
  onPromptChange,
  onApproved,
}: MealPhotoEditorProps) {
  const [tab, setTab] = useState<"current" | "library" | "generate" | "upload">("current");
  const [library, setLibrary] = useState<MealPhotoLibraryItem[]>([]);
  const [libraryBusy, setLibraryBusy] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [candidateUrl, setCandidateUrl] = useState<string | null>(null);
  const [candidateBlob, setCandidateBlob] = useState<Blob | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadLibrary = async () => {
    setLibraryBusy(true);
    try {
      const items = await listMealPhotoLibrary();
      setLibrary(items);
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Could not load photo library. Deploy Storage rules if needed.",
      );
    } finally {
      setLibraryBusy(false);
    }
  };

  useEffect(() => {
    if (tab === "library") void loadLibrary();
  }, [tab]);

  useEffect(() => {
    return () => {
      if (candidateUrl?.startsWith("blob:")) URL.revokeObjectURL(candidateUrl);
    };
  }, [candidateUrl]);

  const approveBlob = async (blob: Blob) => {
    setBusy("approve");
    setMessage(null);
    try {
      const uploaded = await uploadApprovedMealPhoto({
        menuItemId,
        bytes: blob,
        contentType: blob.type || "image/jpeg",
      });
      onApproved({ imageUrl: uploaded.imageUrl, storagePath: uploaded.storagePath });
      setMessage("Photo saved — it will show on the menu and in flyers after you save this dish.");
      setCandidateUrl(null);
      setCandidateBlob(null);
      setTab("current");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  };

  const regenerate = async () => {
    setBusy("generate");
    setMessage(null);
    if (candidateUrl?.startsWith("blob:")) URL.revokeObjectURL(candidateUrl);
    setCandidateUrl(null);
    setCandidateBlob(null);
    try {
      const prompt = imagePrompt.trim() || `${dishName} Indian food photography`;
      const url = `${mealImageProxyUrl(menuItemId, prompt)}&force=1&t=${Date.now()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Image generation failed.");
      const blob = await res.blob();
      if (!blob.type.startsWith("image/") || blob.size < 1000) {
        throw new Error("Generator returned an empty image. Try again or upload your own.");
      }
      const objectUrl = URL.createObjectURL(blob);
      setCandidateBlob(blob);
      setCandidateUrl(objectUrl);
      setMessage("Preview ready — approve to save it for this dish.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Regenerate failed.");
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy("upload");
    setMessage(null);
    try {
      await approveBlob(file);
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const pickFromLibrary = async (item: MealPhotoLibraryItem) => {
    setBusy("library");
    setMessage(null);
    try {
      // Use the library URL directly — fetching Storage download URLs from the
      // browser hits CORS. No need to re-upload for assignment.
      onApproved({
        imageUrl: item.downloadUrl,
        storagePath: item.storagePath,
      });
      setMessage("Library photo applied to this dish.");
      setTab("current");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not assign photo.");
    } finally {
      setBusy(null);
    }
  };

  if (readOnly) {
    return (
      <div className="space-y-2">
        <Label>Dish photo</Label>
        <div className="relative aspect-[4/3] max-w-xs overflow-hidden rounded-xl border border-border bg-muted">
          {imageUrl ? (
            <Image src={imageUrl} alt={dishName} fill className="object-cover" unoptimized />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No approved photo yet
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-brand-cream/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm font-semibold">Dish photo</Label>
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["current", "Current", ImagePlus],
              ["library", "Library", Library],
              ["generate", "Regenerate", RefreshCw],
              ["upload", "Upload", Upload],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                tab === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-white text-muted-foreground ring-1 ring-border hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "current" ? (
        <div className="relative aspect-[4/3] max-w-sm overflow-hidden rounded-xl border border-border bg-white">
          {imageUrl ? (
            <Image src={imageUrl} alt={dishName} fill className="object-cover" unoptimized />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground">
              <p>No approved photo yet.</p>
              <p className="text-xs">Regenerate, upload, or pick from the library.</p>
            </div>
          )}
        </div>
      ) : null}

      {tab === "library" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Previously saved meal photos. Click one to use it for this dish.
            </p>
            <Button type="button" size="sm" variant="outline" disabled={libraryBusy} onClick={() => void loadLibrary()}>
              {libraryBusy ? "Loading…" : "Refresh"}
            </Button>
          </div>
          {library.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-white px-3 py-6 text-center text-sm text-muted-foreground">
              Library is empty — upload or regenerate a photo first.
            </p>
          ) : (
            <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
              {library.map((item) => (
                <button
                  key={item.storagePath}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void pickFromLibrary(item)}
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-white transition hover:ring-2 hover:ring-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.downloadUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === "generate" ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="imagePrompt">Image prompt</Label>
            <Input
              id="imagePrompt"
              value={imagePrompt}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder="Butter chicken in copper bowl, naan, soft daylight…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy !== null} onClick={() => void regenerate()}>
              {busy === "generate" ? "Generating…" : "Regenerate photo"}
            </Button>
            {candidateBlob ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void approveBlob(candidateBlob)}
              >
                {busy === "approve" ? "Saving…" : "Approve & save"}
              </Button>
            ) : null}
          </div>
          {candidateUrl ? (
            <div className="relative aspect-[4/3] max-w-sm overflow-hidden rounded-xl border border-border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={candidateUrl} alt="Generated preview" className="h-full w-full object-cover" />
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "upload" ? (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Upload a JPG or PNG. It becomes the approved photo for this dish and is added to your
            library for reuse (and for broadcast flyers).
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="block w-full text-sm"
            disabled={busy !== null}
            onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
          />
        </div>
      ) : null}

      {message ? <p className="text-xs text-primary">{message}</p> : null}
    </div>
  );
}
