import { requireRole, hasRole } from "@/lib/auth";
import { adminNav } from "@/lib/adminNav";
import AdminShell from "@/components/admin/AdminShell";
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin – MediaAura", robots: { index: false, follow: false } };
// First gate. Every admin page and server action ALSO checks the role itself, because layouts don't re-run on client navigation.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const p = await requireRole("editor");
  const items = adminNav.filter((n) => hasRole(p, n.min)).map(({ href, label, built }) => ({ href, label, built }));
  return <AdminShell items={items} email={p.email} role={p.role}>{children}</AdminShell>;
}

