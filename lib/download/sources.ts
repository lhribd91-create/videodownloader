import { detectTool } from "../tools";
import { adapters } from "../adapters";
// Works out WHAT a pasted link is, without any network access. Anything that is not a known open source or a plain media file is refused here.
export type SourceKind = "archive" | "commons" | "direct" | "social" | "blocked_cdn" | "manifest" | "invalid";
export type Source = { kind: SourceKind; platform: string; url?: URL; id?: string; adapterSlug?: string; reason?: string };
export const MEDIA_EXT = /\.(mp4|m4v|webm|mov|ogv|ogg|mkv|mp3|m4a|wav)$/i;
const MANIFEST = /\.(m3u8|mpd|ism)(\/|$)/i;
// Hosts that serve other platforms' video files. Links like these are normally pulled out of the platform with unofficial tools, so they are not supported.
const CDN = /(^|\.)(googlevideo\.com|fbcdn\.net|cdninstagram\.com|tiktokcdn\.com|tiktokcdn-us\.com|tiktokv\.com|twimg\.com|pinimg\.com|v\.redd\.it|vimeocdn\.com|dmcdn\.net|licdn\.com)$/i;
const ARCHIVE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const bad = (reason: string): Source => ({ kind: "invalid", platform: "", reason });
export function identifySource(input: string): Source {
  const raw = (input ?? "").trim();
  if (!raw || raw.length > 2048) return bad("Paste a full web address that starts with https://");
  let u: URL; try { u = new URL(raw); } catch { return bad("That doesn’t look like a web address. Paste the full link, starting with https://"); }
  if (u.protocol !== "https:" && u.protocol !== "http:") return bad("Only http and https links are supported.");
  if (u.username || u.password) return bad("Links with a username or password are not supported.");
  u.hash = "";
  const host = u.hostname.toLowerCase();
  const social = detectTool(u);
  if (social) return { kind: "social", platform: adapters[social.slug]?.platform ?? social.name, adapterSlug: social.slug, url: u };
  if (u.protocol === "https:" && /^(www\.)?archive\.org$/.test(host)) {
    const m = u.pathname.match(/^\/(?:details|download|embed)\/([^/]+)/);
    const id = m ? decodeURIComponent(m[1]) : "";
    if (!ARCHIVE_ID.test(id)) return bad("Paste the address of a specific Internet Archive item, like https://archive.org/details/…");
    return { kind: "archive", platform: "Internet Archive", id, url: u };
  }
  if (u.protocol === "https:" && host === "commons.wikimedia.org") {
    const m = u.pathname.match(/^\/wiki\/(File:[^/]+)$/);
    let title = ""; try { title = m ? decodeURIComponent(m[1]).replace(/_/g, " ") : ""; } catch { /* leave empty */ }
    if (!title || title.length > 240 || /[|<>{}[\]]/.test(title)) return bad("Paste the address of a specific Wikimedia Commons file, like https://commons.wikimedia.org/wiki/File:…");
    return { kind: "commons", platform: "Wikimedia Commons", id: title, url: u };
  }
  if (CDN.test(host)) return { kind: "blocked_cdn", platform: "Other platform", url: u, reason: "This looks like a file address taken from another platform’s servers. Those links are not supported." };
  if (MANIFEST.test(u.pathname)) return { kind: "manifest", platform: "Streaming link", url: u, reason: "Streaming playlists (.m3u8, .mpd) are not supported. They are not a single downloadable file." };
  if (!MEDIA_EXT.test(u.pathname)) return bad("The link should point directly to a media file, such as …/video.mp4. Web pages that only contain a video are not supported.");
  return { kind: "direct", platform: "Direct file", url: u };
}
