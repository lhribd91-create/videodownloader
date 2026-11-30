import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Flash } from "@/components/admin/ui";
import { fmtDate } from "@/lib/adminUi";
import { setToolStatus } from "../actions";
export default async function ToolManagement({ searchParams: sp }: { searchParams: { error?: string; ok?: string } }) {
  await requireRole("admin");
  const sb = createClient();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [tools, uses, logs] = await Promise.all([
    sb.from("tools").select("id,slug,name,is_enabled,integration_status,maintenance_message,status_changed_at").order("sort_order"),
    sb.from("usage_events").select("tool_slug").eq("event_type", "tool_use").gte("created_at", since).limit(20000),
    // Latest status change per tool, with the admin who made it (written by the database trigger).
    sb.from("activity_logs").select("entity_id,created_at,profiles(email)").in("action", ["tool_enabled", "tool_disabled", "tool_message_updated"]).order("created_at", { ascending: false }).limit(300),
  ]);
  const n: Record<string, number> = {}; (uses.data ?? []).forEach((u) => { if (u.tool_slug) n[u.tool_slug] = (n[u.tool_slug] ?? 0) + 1; });
  const last = new Map<string, { at: string; email: string | null }>();
  (logs.data ?? []).forEach((l: any) => { if (l.entity_id && !last.has(l.entity_id)) last.set(l.entity_id, { at: l.created_at, email: l.profiles?.email ?? null }); });
  const rows = tools.data ?? []; const on = rows.filter((t) => t.is_enabled).length;
  return (<><h1>Tool Management</h1><Flash error={sp.error ?? tools.error?.message} ok={sp.ok} />
    <p className="a-muted">{on} of {rows.length} tools enabled. Disabling a tool keeps its page online and shows visitors a “temporarily unavailable” notice; other tools, sign-in, analytics and this admin panel are not affected. Changes apply immediately.</p>
    <div className="a-tools">{rows.map((t) => { const l = last.get(t.id); const at = l?.at ?? t.status_changed_at;
      return (<div className="a-card" key={t.slug}><form action={setToolStatus.bind(null, t.slug)} className="a-form">
        <div className="a-toolhead"><b>{t.name}</b>
          <span className={`a-tag ${t.is_enabled ? "g" : "r"}`}>{t.is_enabled ? "Enabled" : "Disabled"}</span>
          <span className={`a-tag ${t.integration_status === "verified" ? "g" : t.integration_status === "unverified" ? "y" : ""}`}>{t.integration_status.replace("_", " ")}</span>
          <small className="a-muted">/{t.slug}</small></div>
        <label>Maintenance message (optional; shown under the notice while the tool is disabled)
          <input type="text" name="message" maxLength={200} defaultValue={t.maintenance_message ?? ""} placeholder="e.g. Back at 6 pm UTC" /></label>
        <div className="a-row">
          {t.is_enabled ? <button className="a-btn r" name="intent" value="disable">Disable tool</button> : <button className="a-btn p" name="intent" value="enable">Enable tool</button>}
          <button className="a-btn" name="intent" value="message">Save message</button>
          <Link className="a-btn" href={`/admin/tools/${t.slug}`}>Edit content &amp; SEO</Link>
        </div>
        <small className="a-muted">{n[t.slug] ?? 0} uses in 30 days · Last status change: {at ? `${fmtDate(at)}${l?.email ? ` by ${l.email}` : ""}` : "never"}</small>
      </form></div>); })}</div></>);
}
