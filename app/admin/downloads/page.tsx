import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Flash } from "@/components/admin/ui";
import { fmtDate } from "@/lib/adminUi";
const mb = (n: number | null) => (n == null ? "—" : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export default async function DownloadRequests() {
  await requireRole("admin");
  const sb = createClient();
  const [list, recent] = await Promise.all([
    sb.from("download_requests").select("id,created_at,platform,source_kind,host,permission,declared,options_offered,size_bytes,license").order("created_at", { ascending: false }).limit(100),
    sb.from("download_requests").select("permission").gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(20000),
  ]);
  const n: Record<string, number> = {}; (recent.data ?? []).forEach((r) => { n[r.permission] = (n[r.permission] ?? 0) + 1; });
  const rows = list.data ?? [];
  return (<><h1>Download Requests</h1><Flash error={list.error?.message} />
    <p className="a-muted">Metadata only: the source host, a hash of the link and the permission result. No video files are stored anywhere. Last 30 days: {n.AUTHORIZED ?? 0} authorized, {n.UNVERIFIED ?? 0} unverified, {n.NOT_SUPPORTED ?? 0} not supported.</p>
    <div className="a-card a-scroll">{rows.length === 0 ? <p className="a-muted">No requests yet.</p> :
      <table className="tbl"><thead><tr><th>Time</th><th>Source</th><th>Host</th><th>Permission</th><th>Declared</th><th>Options</th><th>Size</th><th>License</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.id}><td>{fmtDate(r.created_at)}</td><td>{r.platform}</td><td>{r.host || "—"}</td>
          <td><span className={`a-tag ${r.permission === "AUTHORIZED" ? "g" : r.permission === "UNVERIFIED" ? "y" : "r"}`}>{r.permission}</span></td>
          <td>{r.declared ? "Yes" : "No"}</td><td>{r.options_offered}</td><td>{mb(r.size_bytes)}</td><td>{r.license ?? "—"}</td></tr>)}</tbody></table>}</div></>);
}
