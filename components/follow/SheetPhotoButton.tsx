"use client";

import { Camera } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";

/** Long side in pixels: enough for handwritten digits, small enough for slow data. */
const MAX_SIDE = 1800;
/** Keep in step with MAX_IMAGE_DATA_URL_CHARS on the server. */
const MAX_DATA_URL_CHARS = 3_000_000;

/** Shrinks and re-encodes the photo in the browser before upload. */
async function toJpegDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55]) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= MAX_DATA_URL_CHARS) return dataUrl;
  }
  throw new Error("too large");
}

type Props = {
  label: string;
  onReading: (reading: SheetReading) => void;
};

export function SheetPhotoButton({ label, onReading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same photo again
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      let image: string;
      try {
        image = await toJpegDataUrl(file);
      } catch {
        setError("We couldn't open that photo. Try another one, or type the figures in.");
        return;
      }

      const response = await fetch("/api/follow/read-sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        reading?: SheetReading;
      };
      if (!response.ok || !body.reading) {
        setError(body.error ?? "We couldn't read that photo. Type the figures in instead.");
        return;
      }
      onReading(body.reading);
    } catch {
      setError("We couldn't reach VoteLens. Check your connection, or type the figures in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        className="ghost-button inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold disabled:opacity-60"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
      >
        <Camera aria-hidden className="h-4 w-4" />
        {busy ? "Reading the photo…" : label}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={handleFile} aria-hidden />
      {error ? (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
