"use client";

import { Camera } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";
import { useLanguage } from "./language";

type PhotoError = "open" | "network" | "notSheet" | "unreadable" | "rateLimited" | "tooBig" | "generic";

/** The server's error code, as a message key (so it follows the page's language). */
function errorFor(code: string | undefined): PhotoError {
  switch (code) {
    case "not_a_sheet":
      return "notSheet";
    case "unreadable":
      return "unreadable";
    case "rate_limited":
      return "rateLimited";
    case "invalid_image":
      return "tooBig";
    default:
      return "generic";
  }
}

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
  const { text } = useLanguage();
  const [error, setError] = useState<PhotoError | null>(null);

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
        setError("open");
        return;
      }

      const response = await fetch("/api/follow/read-sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        code?: string;
        reading?: SheetReading;
      };
      if (!response.ok || !body.reading) {
        setError(errorFor(body.code));
        return;
      }
      onReading(body.reading);
    } catch {
      setError("network");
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
        {busy ? text.photo.reading : label}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={handleFile} aria-hidden />
      {error ? (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {text.photo.errors[error]}
        </p>
      ) : null}
    </div>
  );
}
