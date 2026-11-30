import { NextResponse } from "next/server";
import { tools } from "@/lib/tools";
import { getToolStatus, unavailableResponse } from "@/lib/toolStatus";
import { limited } from "@/lib/rateLimit";
import { sameOrigin } from "@/lib/auth";
import { clientIp, visitorHash } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
// Server-side gate for tools that run in the browser (Video to MP3 has no processing endpoint of its own).
// The page calls this right before it starts work; a disabled tool gets 503 and the page shows the notice.
// Records one anonymous tool_use event per allowed start, like /api/resolve does for link tools.
// (Link tools use /api/resolve, which has its own status check; do not call both for one action.)
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (await limited(clientIp(req) + "a", 30)) return NextResponse.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429 });
  let body: { slug?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const slug = typeof body.slug === "string" ? body.slug : "";
  if (!tools.some((t) => t.slug === slug)) return NextResponse.json({ error: "Unknown tool." }, { status: 404 });
  const s = await getToolStatus(slug);
  if (!s.enabled) return unavailableResponse(s);
  try { await createAdminClient().from("usage_events").insert({ event_type: "tool_use", tool_slug: slug, path: `/${slug}`, visitor_hash: visitorHash(req) }); } catch { /* usage tracking is best-effort */ }
  return NextResponse.json({ ok: true });
}
