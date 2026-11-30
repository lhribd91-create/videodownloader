// Browser-only helper: saves a media file with a proper name, fetching it straight from the source in the visitor's own browser.
// The file never touches MediaAura's servers. Works only when the source allows cross-site reads (CORS); otherwise it throws a
// DownloadError whose `reason` lets the page fall back to a plain link. Everything is held in the browser's memory, so it is capped.
export const MAX_BLOB_BYTES = 100 * 1024 * 1024;
export type DownloadReason = "cors" | "http" | "type" | "size" | "other";
export class DownloadError extends Error { constructor(message: string, public reason: DownloadReason) { super(message); } }

const EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/ogg": "ogv", "video/x-matroska": "mkv", "video/x-m4v": "m4v",
  "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg" };
const KNOWN = /\.(mp4|m4v|webm|mov|ogv|ogg|mkv|mp3|m4a|wav)$/i;
export const safeFilename = (s: string | undefined | null) => (s ?? "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "authorized-video";
// Keeps a real media extension if the name has one, otherwise adds the one that matches the file type (never blindly ".mp4").
export function withExtension(name: string, contentType: string): string {
  const base = safeFilename(name);
  if (KNOWN.test(base)) return base;
  const ext = EXT[contentType.split(";")[0].trim().toLowerCase()];
  return ext ? `${base}.${ext}` : base;
}

export async function downloadMedia(source: File | string, filename = "my-video"): Promise<void> {
  let blob: Blob;
  if (source instanceof File) {
    blob = source;
  } else {
    let u: URL;
    try { u = new URL(source); } catch { throw new DownloadError("That isn’t a valid link.", "other"); }
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new DownloadError("Only http and https links are supported.", "other");
    let response: Response;
    try { response = await fetch(u.href, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" }); }
    catch { throw new DownloadError("This site doesn’t allow saving the file from here.", "cors"); }
    if (!response.ok) throw new DownloadError("Media could not be accessed.", "http");
    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!type.startsWith("video/") && !type.startsWith("audio/")) throw new DownloadError("The URL must point to a video or audio file.", "type");
    // Check the size BEFORE reading, and again while reading, so a huge file is never pulled into memory.
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > MAX_BLOB_BYTES) throw new DownloadError("This file is larger than 100 MB.", "size");
    const reader = response.body?.getReader();
    if (!reader) { blob = await response.blob(); if (blob.size > MAX_BLOB_BYTES) throw new DownloadError("This file is larger than 100 MB.", "size"); }
    else {
      const chunks: Uint8Array[] = []; let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_BLOB_BYTES) { await reader.cancel(); throw new DownloadError("This file is larger than 100 MB.", "size"); }
        chunks.push(value);
      }
      blob = new Blob(chunks as BlobPart[], { type });
    }
    filename = withExtension(filename, type);
  }
  if (source instanceof File) filename = withExtension(filename, source.type);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
}
