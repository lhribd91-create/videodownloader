"use client";
import { useState } from "react";
import Link from "next/link";
export default function SignUpForm() {
  const [f, setF] = useState({ email: "", password: "" }); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try { const r = await fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); const j = await r.json(); setOk(r.ok); setMsg(r.ok ? "Check your email to confirm your account." : j.error ?? "Couldn’t create the account."); } catch { setMsg("Network error. Try again."); }
    setBusy(false);
  }
  return (<form onSubmit={submit} className="cx-form" aria-label="Create account">
    <label>Email address<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" placeholder="name@example.com" /></label>
    <label>Password<input type="password" required minLength={12} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" placeholder="At least 12 characters" /></label>
    {msg && <p className={ok ? "cx-note" : "warn"} role="status" style={ok ? { fontSize: 14 } : undefined}>{msg}</p>}
    <button className="btn" disabled={busy} style={{ justifyContent: "center" }}>{busy ? "Creating…" : "Create account"}</button>
    <p className="cx-note cx-alt">By creating an account you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</p>
    <p className="cx-note cx-alt">Already have an account? <Link href="/signin">Sign in</Link></p></form>);
}
