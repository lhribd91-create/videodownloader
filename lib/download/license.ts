// Reads a Creative Commons / public-domain license URL (as published by the source) into a name and the conditions it carries.
export type License = { name: string; url: string; kind: "cc" | "pd"; notes: string[] };
const COND: Record<string, string> = { by: "Give credit to the creator.", nc: "Non-commercial use only.", nd: "No changes to the work are allowed.", sa: "Share any changes under the same license." };
export function classifyLicense(raw: string | undefined | null): License | null {
  if (!raw) return null;
  let u: URL; try { u = new URL(raw.trim()); } catch { return null; }
  if (!/(^|\.)creativecommons\.org$/.test(u.hostname)) return null;
  const seg = u.pathname.split("/").filter(Boolean);
  const url = `https://creativecommons.org${u.pathname}`;
  if (seg[0] === "publicdomain" && seg[1] === "zero") return { name: `CC0 ${seg[2] ?? "1.0"}`, url, kind: "pd", notes: ["Dedicated to the public domain."] };
  if (seg[0] === "publicdomain" && seg[1] === "mark") return { name: `Public Domain Mark ${seg[2] ?? "1.0"}`, url, kind: "pd", notes: ["Marked as being in the public domain."] };
  if (seg[0] === "licenses" && /^(by)(-(nc|nd|sa))*$/.test(seg[1] ?? "")) {
    const parts = seg[1].split("-");
    return { name: `CC ${parts.map((p) => p.toUpperCase()).join("-")}${seg[2] ? ` ${seg[2]}` : ""}`, url, kind: "cc", notes: parts.map((p) => COND[p]).filter(Boolean) };
  }
  return null;
}
