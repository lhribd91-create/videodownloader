"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const TOPICS = ["General question", "Problem with a tool", "Copyright or DMCA request", "Business or partnership", "Other"];
const EMPTY = { name: "", email: "", topic: TOPICS[0], subject: "", message: "", website: "" };
export default function ContactForm() {
  const start = useRef(0); const box = useRef<HTMLDivElement>(null);
  const [f, setF] = useState(EMPTY); const [token, setToken] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle"); const [error, setError] = useState("");
  useEffect(() => { start.current = Date.now(); }, []);
  const renderCaptcha = () => { const t = (window as any).turnstile; if (SITE_KEY && t && box.current && !box.current.hasChildNodes()) t.render(box.current, { sitekey: SITE_KEY, callback: setToken }); };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setError("");
    try {
      // The topic is added to the subject so it shows in the admin inbox without changing the API.
      const { topic, ...rest } = f;
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...rest, subject: `[${topic}] ${f.subject}`.slice(0, 150), token, elapsed: Date.now() - start.current }) });
      const j = await r.json();
      if (r.ok) { setState("ok"); return; }
      setError(j.error ?? "Something went wrong.");
    } catch { setError("Network error. Try again."); }
    setState("idle");
  }
  if (state === "ok") return (<div className="cx-form" role="status"><h2>Message sent</h2><p className="cx-note" style={{ fontSize: 15 }}>Thanks for getting in touch. We’ll reply by email.</p>
    <button className="btn" type="button" onClick={() => { setF(EMPTY); setState("idle"); start.current = Date.now(); }}>Send another message</button></div>);
  return (
    <form onSubmit={submit} className="cx-form" aria-labelledby="cxh">
      <h2 id="cxh">Send a message</h2><p className="cx-note">All fields are required.</p>
      <div className="cx-row">
        <label>Your name<input required maxLength={100} value={f.name} onChange={set("name")} autoComplete="name" placeholder="Your name" /></label>
        <label>Email address<input type="email" required maxLength={254} value={f.email} onChange={set("email")} autoComplete="email" placeholder="name@example.com" /></label>
      </div>
      <label>What is it about?<select value={f.topic} onChange={set("topic")}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Subject<input required maxLength={100} value={f.subject} onChange={set("subject")} placeholder="Short summary" /></label>
      <label>Message<textarea required minLength={10} maxLength={5000} rows={6} value={f.message} onChange={set("message")} placeholder="Tell us how we can help. Please don’t include passwords or private files." /></label>
      <span className="cx-count" aria-live="off">{f.message.length} / 5000</span>
      <div className="hp" aria-hidden="true"><input tabIndex={-1} autoComplete="off" placeholder="Website" value={f.website} onChange={set("website")} /></div>
      {SITE_KEY && <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={renderCaptcha} /><div ref={box} /></>}
      {error && <p className="warn" role="alert">{error}</p>}
      <button className="btn" disabled={state === "busy"} style={{ justifyContent: "center" }}>{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
