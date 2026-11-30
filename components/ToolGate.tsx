"use client";
import { useEffect, useState } from "react";
import { DEFAULT_UNAVAILABLE, UNAVAILABLE_EVENT } from "@/lib/toolMessages";
type S = { enabled: boolean; message: string | null };
// Shows the tool when it is on, and the "temporarily unavailable" notice (no buttons at all) when it is off.
// `initial` comes from the server render; on load the gate re-checks the live status, so even a cached page
// corrects itself within a moment. The real enforcement is on the server in each API route, not here.
export default function ToolGate({ slug, initial, children }: { slug: string; initial: S; children: React.ReactNode }) {
  const [s, setS] = useState<S>(initial);
  useEffect(() => {
    let live = true;
    fetch(`/api/tools/status?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live && j && typeof j.enabled === "boolean") setS({ enabled: j.enabled, message: typeof j.message === "string" ? j.message : null }); })
      .catch(() => {});
    const on = (e: Event) => { const d = (e as CustomEvent).detail; if (d?.slug === slug) setS({ enabled: false, message: typeof d.message === "string" ? d.message : null }); };
    window.addEventListener(UNAVAILABLE_EVENT, on);
    return () => { live = false; window.removeEventListener(UNAVAILABLE_EVENT, on); };
  }, [slug]);
  if (s.enabled) return <>{children}</>;
  return (<div className="card unavailable" role="status"><h3>{DEFAULT_UNAVAILABLE}</h3>{s.message && <p>{s.message}</p>}</div>);
}
