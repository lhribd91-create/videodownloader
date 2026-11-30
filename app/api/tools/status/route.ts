import { NextResponse } from "next/server";
import { tools } from "@/lib/tools";
import { getToolStatus } from "@/lib/toolStatus";
import { limited } from "@/lib/rateLimit";
import { clientIp } from "@/lib/request";
export const dynamic = "force-dynamic";
// Public, read-only, never cached. Lets an already-open (or cached) tool page learn the live status without a reload.
// The status itself is enforced separately by each processing endpoint; this only drives what the page shows.
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") ?? "";
  if (!tools.some((t) => t.slug === slug)) return NextResponse.json({ error: "Unknown tool." }, { status: 404 });
  if (await limited(clientIp(req) + "s", 120)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const s = await getToolStatus(slug);
  return NextResponse.json({ enabled: s.enabled, message: s.enabled ? null : s.message }, { headers: { "Cache-Control": "no-store" } });
}
