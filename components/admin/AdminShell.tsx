"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SignOutButton from "@/components/admin/SignOutButton";

type Item = { href: string; label: string; built: boolean };

// Sidebar is always a vertical list. On wide screens it sits on the left;
// on narrow screens it becomes a slide-in drawer opened with the menu button.
export default function AdminShell({ items, email, role, children }: { items: Item[]; email: string; role: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));
  return (
    <div className="adm">
      <header className="a-top">
        <button type="button" className="a-burger" aria-label="Open menu" aria-expanded={open} aria-controls="a-sidebar" onClick={() => setOpen((v) => !v)}>
          <span /><span /><span />
        </button>
        <span className="a-top-title"><span className="logo" style={{ width: 28, height: 28, borderRadius: 9 }}>▶</span> MediaAura Admin</span>
      </header>
      <div className={`a-overlay${open ? " show" : ""}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside id="a-sidebar" className={`a-side${open ? " open" : ""}`}>
        <div className="a-brand"><span className="logo" style={{ width: 32, height: 32, borderRadius: 10 }}>▶</span> MediaAura Admin</div>
        <nav aria-label="Admin">
          {items.map((n) => (
            <Link key={n.href} className={`a-nav${n.built ? "" : " a-soon"}${active(n.href) ? " on" : ""}`} href={n.href} aria-current={active(n.href) ? "page" : undefined}>
              {n.label}{!n.built && <small>soon</small>}
            </Link>
          ))}
          <Link className="a-nav" href="/">View site</Link>
          <SignOutButton />
        </nav>
        <p className="a-who">{email}<br />{role}</p>
      </aside>
      <main className="a-main">{children}</main>
    </div>
  );
}
