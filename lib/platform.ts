export type Platform =
  | "youtube"
  | "facebook"
  | "instagram"
  | "tiktok"
  | "unknown";

export function detectPlatform(input: string): Platform {
  try {
    const url = new URL(input.trim());

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "unknown";
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtube.com" || host === "youtu.be" ||
        host.endsWith(".youtube.com")) return "youtube";

    if (host === "facebook.com" || host === "fb.watch" ||
        host.endsWith(".facebook.com")) return "facebook";

    if (host === "instagram.com" ||
        host.endsWith(".instagram.com")) return "instagram";

    if (host === "tiktok.com" ||
        host.endsWith(".tiktok.com")) return "tiktok";

    return "unknown";
  } catch {
    return "unknown";
  }
}
