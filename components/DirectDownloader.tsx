"use client";
import { useState } from "react";
import { UNAVAILABLE_EVENT } from "@/lib/toolMessages";
import type { CheckResult } from "@/lib/download/check";
import { detectPlatform } from "@/lib/platform";
import { downloadMedia, DownloadError, MAX_BLOB_BYTES, safeFilename } from "@/lib/download-utils";
const PNAME = { youtube: "YouTube", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" } as const;
const SLUG = "authorized-video-downloader";
const LABEL: Record<string, string> = { AUTHORIZED: "Authorized", UNVERIFIED: "Unverified", NOT_SUPPORTED: "Not supported" };
const CLS: Record<string, string> = { AUTHORIZED: "perm-a", UNVERIFIED: "perm-u", NOT_SUPPORTED: "perm-n" };
export default function DirectDownloader() {
  const [url, setUrl] = useState(""); const [declared, setDeclared] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [res, setRes] = useState<CheckResult | null>(null);
  const [saving, setSaving] = useState(""); const [notice, setNotice] = useState<{ text: string; url?: string } | null>(null);
  async function check(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setRes(null); setNotice(null);
    try {
      const r = await fetch("/api/direct/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, declared }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 503 && j.unavailable) { setBusy(false); window.dispatchEvent(new CustomEvent(UNAVAILABLE_EVENT, { detail: { slug: SLUG, message: j.message ?? null } })); return; }
      if (!r.ok) setError(j.error ?? "Something went wrong. Try again."); else setRes(j);
    } catch { setError("Network error. Check your connection and try again."); }
    setBusy(false);
  }
  // Tries to save the file with a proper name, straight from the source. Only for files up to 100 MB (it is held in memory);
  // larger files, and sources that don't allow it, use the plain link so the browser streams them to disk itself.
  async function save(e: React.MouseEvent, o: { url: string; size: number | null }) {
    if (!o.size || o.size > MAX_BLOB_BYTES) return;
    e.preventDefault(); setNotice(null); setSaving(o.url);
    try { await downloadMedia(o.url, safeFilename(res?.title)); }
    catch (err) {
      if (err instanceof DownloadError && (err.reason === "cors" || err.reason === "size")) setNotice({ text: `${err.message} Open the file directly instead:`, url: o.url });
      else setNotice({ text: err instanceof Error ? err.message : "Download failed." });
    } finally { setSaving(""); }
  }
  const detected = detectPlatform(url);
  return (
    <div className="result">
      <form onSubmit={check} className="cx-form" aria-label="Check a media link">
        <label>Link to check<input type="url" required maxLength={2048} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://archive.org/details/… or https://example.com/video.mp4" /></label>
        {detected !== "unknown" && <p className="cx-note" role="status">Detected: {PNAME[detected]}. {PNAME[detected]} doesn’t offer an official way to download other people’s videos, so no download is available for this link. Press Check link to see the official options.</p>}
        <label className="chk"><input type="checkbox" checked={declared} onChange={(e) => setDeclared(e.target.checked)} /><span>I confirm that I own this video or have the necessary authorization to download it.</span></label>
        <p className="cx-note">Open-license sources (Internet Archive, Wikimedia Commons) show their license. For other files, a download is offered only after you confirm above, and the result stays marked “Unverified”.</p>
        {error && <p className="warn" role="alert">{error}</p>}
        <button className="btn" disabled={busy || !url.trim()} style={{ justifyContent: "center" }}>{busy ? "Checking…" : "Check link"}</button>
      </form>
      {res && (
        <div className="card" role="status" aria-live="polite">
          <div className="a-toolhead" style={{ marginBottom: 8 }}><span className={`perm ${CLS[res.permission]}`}>{LABEL[res.permission]}</span><b>{res.platform}</b></div>
          {res.thumbnail && <img src={res.thumbnail} alt="" width={320} height={180} referrerPolicy="no-referrer" loading="lazy" style={{ maxWidth: "100%", height: "auto", borderRadius: 12, margin: "4px 0 10px" }} />}
          {res.title && <h3 style={{ margin: "0 0 4px" }}>{res.title}</h3>}
          {res.creator && <p className="cx-note" style={{ marginBottom: 6 }}>By {res.creator}</p>}
          {res.license && <p style={{ margin: "0 0 8px", fontSize: 14 }}>License: {res.license.url ? <a href={res.license.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{res.license.name}</a> : res.license.name}</p>}
          <p style={{ margin: "0 0 10px", fontSize: 14, color: "var(--mut)" }}>{res.reason}</p>
          {res.notes.length > 0 && <ul style={{ margin: "0 0 12px", paddingLeft: 20, fontSize: 13, color: "var(--mut)" }}>{res.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          {res.options.length > 0 && (<>
            <div style={{ display: "grid", gap: 8 }}>{res.options.map((o) => (
              <a key={o.url} className="btn" href={o.url} download target="_blank" rel="noopener noreferrer" onClick={(e) => save(e, o)} aria-busy={saving === o.url} style={{ justifyContent: "center" }}>{saving === o.url ? "Saving…" : `Download · ${o.label}`}</a>))}</div>
            {notice && <p className="warn" role="alert">{notice.text} {notice.url && <a href={notice.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Open file</a>}</p>}
            <p className="cx-note" style={{ marginTop: 10 }}>Your browser downloads this straight from {res.downloadHost}. It does not pass through MediaAura. If the file opens in a player instead, use “Save video as…” (press and hold on a phone).</p>
          </>)}
          {res.options.length === 0 && res.requiresDeclaration && res.permission === "UNVERIFIED" && !declared && <p className="warn">Tick the confirmation above and check the link again to see the download option.</p>}
          {res.alternatives && res.alternatives.length > 0 && (<><h3 style={{ margin: "6px 0 6px" }}>Official options</h3><ul style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>{res.alternatives.map((a) => <li key={a}>{a}</li>)}</ul></>)}
        </div>
      )}
    </div>
  );
}
