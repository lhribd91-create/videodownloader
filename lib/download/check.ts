import { identifySource, MEDIA_EXT } from "./sources";
import { classifyLicense, type License } from "./license";
import { adapters } from "../adapters";
import { probe as realProbe, SafeFetchError } from "../net/safeFetch";

export type Permission = "AUTHORIZED" | "UNVERIFIED" | "NOT_SUPPORTED";
export type Option = { label: string; url: string; format: string; size: number | null };
export type CheckResult = {
  permission: Permission; platform: string; reason: string; kind: string;
  title?: string; creator?: string; thumbnail?: string | null; license?: { name: string; url: string } | null;
  notes: string[]; options: Option[]; requiresDeclaration: boolean; downloadHost?: string; alternatives?: string[];
  contentType?: string; sizeBytes?: number | null;
};
export class InputError extends Error {}
export type Deps = { probe: typeof realProbe; fetchJson: (url: string, host: RegExp) => Promise<any> };

const UA = () => `MediaAura/1.0 (${process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com"})`;
async function realFetchJson(url: string, host: RegExp) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !host.test(u.hostname)) throw new SafeFetchError("Blocked host.");
  const res = await fetch(url, { headers: { "User-Agent": UA(), Accept: "application/json" }, signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!host.test(new URL(res.url).hostname)) throw new SafeFetchError("Blocked redirect.");
  if (res.status === 404) return null;
  if (!res.ok) throw new SafeFetchError("The source didn’t answer. Try again later.");
  if (Number(res.headers.get("content-length") ?? 0) > 10_000_000) throw new SafeFetchError("That item is too large to check.");
  return res.json();
}
export const defaultDeps: Deps = { probe: realProbe, fetchJson: realFetchJson };

const fmtSize = (n: number | null) => (n == null ? "" : n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const strip = (s: unknown) => (typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 200) : "");
const blank = (p: Partial<CheckResult> & Pick<CheckResult, "permission" | "platform" | "reason" | "kind">): CheckResult => ({ notes: [], options: [], requiresDeclaration: false, ...p });
const licenseNotes = (l: License) => [...l.notes, "Check the full license terms before you reuse the file."];

// Buttons are only handed out when permission is AUTHORIZED, or when it is UNVERIFIED and the visitor has made the declaration.
// The declaration never upgrades the status: UNVERIFIED stays UNVERIFIED and is shown (and logged) as such.
const allow = (permission: Permission, declared: boolean) => permission === "AUTHORIZED" || (permission === "UNVERIFIED" && declared);

export async function checkSource(input: string, declared: boolean, deps: Deps = defaultDeps): Promise<CheckResult> {
  const s = identifySource(input);
  if (s.kind === "invalid") throw new InputError(s.reason);
  try {
    if (s.kind === "social") {
      const a = adapters[s.adapterSlug!];
      return blank({ permission: "NOT_SUPPORTED", kind: s.kind, platform: s.platform, reason: a.limitation, alternatives: a.alternatives });
    }
    if (s.kind === "blocked_cdn" || s.kind === "manifest") return blank({ permission: "NOT_SUPPORTED", kind: s.kind, platform: s.platform, reason: s.reason! });
    if (s.kind === "archive") return await archive(s.id!, declared, deps);
    if (s.kind === "commons") return await commons(s.id!, deps);
    return await direct(s.url!, declared, deps);
  } catch (e) {
    if (e instanceof SafeFetchError) return blank({ permission: "NOT_SUPPORTED", kind: s.kind, platform: s.platform, reason: e.message });
    throw e;
  }
}

async function archive(id: string, declared: boolean, deps: Deps): Promise<CheckResult> {
  const platform = "Internet Archive";
  const r = await deps.fetchJson(`https://archive.org/metadata/${encodeURIComponent(id)}`, /^(www\.)?archive\.org$/);
  if (!r || !r.metadata) return blank({ permission: "NOT_SUPPORTED", kind: "archive", platform, reason: "We couldn’t find that Internet Archive item." });
  const m = r.metadata;
  if (r.is_dark || String(m["access-restricted-item"]).toLowerCase() === "true") return blank({ permission: "NOT_SUPPORTED", kind: "archive", platform, reason: "This item is restricted and can’t be downloaded." });
  if (m.mediatype !== "movies" && m.mediatype !== "audio") return blank({ permission: "NOT_SUPPORTED", kind: "archive", platform, reason: "This Internet Archive item isn’t a video or audio item." });
  const VIDEO = /^(MPEG4|h\.264|h\.264 HD|HD MPEG4|512Kb MPEG4|WebM|Ogg Video|Matroska|QuickTime)$/i, AUDIO = /^(VBR MP3|MP3|Ogg Vorbis|Flac|WAVE)$/i;
  const want = m.mediatype === "movies" ? VIDEO : AUDIO;
  const files: any[] = (Array.isArray(r.files) ? r.files : []).filter((f: any) => typeof f?.name === "string" && !f.private && want.test(String(f.format ?? ""))).slice(0, 200);
  const lic = classifyLicense(Array.isArray(m.licenseurl) ? m.licenseurl[0] : m.licenseurl);
  const permission: Permission = lic ? "AUTHORIZED" : "UNVERIFIED";
  const options: Option[] = files.map((f) => ({ size: f.size ? Number(f.size) : null, format: String(f.format), label: `${f.format}${f.size ? ` · ${fmtSize(Number(f.size))}` : ""}`,
    url: `https://archive.org/download/${encodeURIComponent(id)}/${String(f.name).split("/").map(encodeURIComponent).join("/")}` }))
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).slice(0, 6);
  const out = blank({ permission, kind: "archive", platform, title: strip(Array.isArray(m.title) ? m.title[0] : m.title) || id, creator: strip(Array.isArray(m.creator) ? m.creator.join(", ") : m.creator) || undefined,
    thumbnail: `https://archive.org/services/img/${encodeURIComponent(id)}`, license: lic ? { name: lic.name, url: lic.url } : null, downloadHost: "archive.org",
    reason: lic ? `The Internet Archive lists this item under ${lic.name}, so downloading is permitted under that license.` : "The Internet Archive doesn’t state a Creative Commons or public-domain license for this item, so we can’t confirm that you may download it.",
    notes: lic ? licenseNotes(lic) : [], requiresDeclaration: !lic });
  if (!files.length) { out.reason += " No downloadable video or audio files were found in this item."; return out; }
  if (allow(permission, declared)) out.options = options;
  return out;
}

async function commons(title: string, deps: Deps): Promise<CheckResult> {
  const platform = "Wikimedia Commons";
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cmediatype%7Cextmetadata&iiurlwidth=640&titles=${encodeURIComponent(title)}`;
  const r = await deps.fetchJson(api, /^commons\.wikimedia\.org$/);
  const page = r?.query?.pages?.[0], info = page?.imageinfo?.[0];
  if (!info || page.missing) return blank({ permission: "NOT_SUPPORTED", kind: "commons", platform, reason: "We couldn’t find that Wikimedia Commons file." });
  if (info.mediatype !== "VIDEO" && info.mediatype !== "AUDIO") return blank({ permission: "NOT_SUPPORTED", kind: "commons", platform, reason: "This Wikimedia Commons file isn’t a video or audio file." });
  let fileUrl: URL; try { fileUrl = new URL(info.url); } catch { return blank({ permission: "NOT_SUPPORTED", kind: "commons", platform, reason: "The file address from Wikimedia Commons wasn’t valid." }); }
  if (fileUrl.protocol !== "https:" || fileUrl.hostname !== "upload.wikimedia.org") return blank({ permission: "NOT_SUPPORTED", kind: "commons", platform, reason: "The file address from Wikimedia Commons wasn’t recognised." });
  const md = info.extmetadata ?? {}; const licName = strip(md.LicenseShortName?.value), licUrl = strip(md.LicenseUrl?.value);
  // Commons only accepts freely licensed or public-domain files, and publishes the license for each file.
  const thumb = typeof info.thumburl === "string" && /^https:\/\/upload\.wikimedia\.org\//.test(info.thumburl) ? info.thumburl : null;
  return blank({ permission: licName ? "AUTHORIZED" : "UNVERIFIED", kind: "commons", platform, title: strip(md.ObjectName?.value) || title.replace(/^File:/, ""), creator: strip(md.Artist?.value) || undefined,
    thumbnail: thumb, license: licName ? { name: licName, url: /^https:\/\//.test(licUrl) ? licUrl : "" } : null, downloadHost: "upload.wikimedia.org",
    reason: licName ? `Wikimedia Commons lists this file under ${licName}, so downloading is permitted under that license.` : "Wikimedia Commons didn’t return a license for this file, so we can’t confirm that you may download it.",
    notes: licName ? ["Check the license terms, including any credit (attribution) the creator requires."] : [], contentType: String(info.mime ?? ""), sizeBytes: info.size ?? null,
    options: licName ? [{ label: `${String(info.mime ?? "file")}${info.size ? ` · ${fmtSize(Number(info.size))}` : ""}`, format: String(info.mime ?? ""), size: info.size ?? null, url: fileUrl.href }] : [], requiresDeclaration: !licName });
}

const BAD_TYPES = /^(text\/|application\/(vnd\.apple\.mpegurl|x-mpegurl|dash\+xml|json|xml|xhtml|pdf)|image\/)/;
async function direct(url: URL, declared: boolean, deps: Deps): Promise<CheckResult> {
  const platform = "Direct file";
  const p = await deps.probe(url);
  const host = p.finalUrl.hostname.toLowerCase();
  if (/(googlevideo\.com|fbcdn\.net|cdninstagram\.com|tiktokcdn|tiktokv\.com|twimg\.com|vimeocdn\.com|dmcdn\.net|licdn\.com|pinimg\.com|v\.redd\.it)$/.test(host))
    return blank({ permission: "NOT_SUPPORTED", kind: "direct", platform, reason: "This link redirects to another platform’s video servers, which is not supported." });
  if (p.status === 401 || p.status === 403) return blank({ permission: "NOT_SUPPORTED", kind: "direct", platform, reason: "The source refused access to this file. It may need a login or the link may have expired. We don’t bypass access controls." });
  if (p.status === 404 || p.status === 410) return blank({ permission: "NOT_SUPPORTED", kind: "direct", platform, reason: "This file is no longer available. The link may have expired or been removed." });
  if (p.status !== 200 && p.status !== 206) return blank({ permission: "NOT_SUPPORTED", kind: "direct", platform, reason: `The source answered with an unexpected status (${p.status}).` });
  const ct = String(p.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  const generic = ct === "application/octet-stream" || ct === "binary/octet-stream" || ct === "";
  if (BAD_TYPES.test(ct) || !(ct.startsWith("video/") || ct.startsWith("audio/") || (generic && MEDIA_EXT.test(p.finalUrl.pathname))))
    return blank({ permission: "NOT_SUPPORTED", kind: "direct", platform, contentType: ct, reason: "This link doesn’t serve a video or audio file. It may be a web page or a streaming playlist." });
  const range = String(p.headers["content-range"] ?? "").match(/\/(\d+)$/);
  const len = range ? Number(range[1]) : p.headers["content-length"] ? Number(p.headers["content-length"]) : null;
  const size = len != null && Number.isFinite(len) && len > 0 ? len : null;
  const name = decodeURIComponent(p.finalUrl.pathname.split("/").pop() || "file");
  const ext = (name.match(MEDIA_EXT)?.[1] ?? ct.split("/")[1] ?? "file").toUpperCase();
  const res = blank({ permission: "UNVERIFIED", kind: "direct", platform, title: name, contentType: ct, sizeBytes: size, downloadHost: p.finalUrl.hostname, requiresDeclaration: true,
    reason: "We can reach this file, but we can’t tell who owns it or whether it may be downloaded. Download it only if it is yours or you have permission.",
    notes: ["Many servers don’t allow the browser to save cross-site files with a custom name, so the file may open in a player first. Use “Save video as…” in that case."] });
  if (allow("UNVERIFIED", declared)) res.options = [{ label: `${ext}${size ? ` · ${fmtSize(size)}` : ""}`, format: ext, size, url: p.finalUrl.href }];
  return res;
}
