"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) { setError("Email or password is incorrect."); setBusy(false); return; }
    await fetch("/api/auth/after-login", { method: "POST" });
    const next = params.get("next") ?? "/";
    router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/"); router.refresh();
  }
  return (
    <main className="wrap toolpage cx cx-auth">
      <div className="cx-head"><h1>Welcome back</h1><p className="lead">Sign in to your account.</p></div>
      <form onSubmit={submit} className="cx-form" aria-label="Sign in">
        <label>Email address<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" /></label>
        <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" /></label>
        {error && <p className="warn" role="alert">{error}</p>}
        <button className="btn" disabled={busy} style={{ justifyContent: "center" }}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="cx-note cx-alt">New here? <Link href="/signup">Create an account</Link></p>
      </form>
    </main>
  );
}
