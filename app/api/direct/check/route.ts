import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { sameOrigin } from "@/lib/auth";
import { limited } from "@/lib/rateLimit";
import { clientIp, visitorHash } from "@/lib/request";
import { getToolStatus, unavailableResponse } from "@/lib/toolStatus";
import { checkSource, InputError } from "@/lib/download/check";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
export const runtime = "nodejs"; // needs node:dns / node:https for the SSRF-safe link check
export const dynamic = "force-dynamic";
const SLUG = "authorized-video-downloader";
// Checks a link and says what the source officially allows. It NEVER downloads, stores or relays the media:
// the browser fetches the file straight from the source. Only headers / small metadata documents are read here.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (await limited(clientIp(req) + "d", 12)) return NextResponse.json({ error: "Too many checks. Wait a minute and try again." }, { status: 429 });
  let body: { url?: unknown; declared?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const state = await getToolStatus(SLUG);
  if (!state.enabled) return unavailableResponse(state);
  const url = typeof body.url === "string" ? body.url : "", declared = body.declared === true;
  let result;
  try { result = await checkSource(url, declared); }
  catch (e) { return NextResponse.json({ error: e instanceof InputError ? e.message : "Something went wrong. Please try again." }, { status: e instanceof InputError ? 400 : 500 }); }
  // Request metadata only: host + a hash of the link (links can contain private tokens), never the file or the full link.
  try {
    let userId: string | null = null;
    try { userId = (await createClient().auth.getUser()).data.user?.id ?? null; } catch { /* anonymous */ }
    let host = ""; try { host = new URL(url.trim()).hostname.slice(0, 200); } catch { /* ignore */ }
    const sb = createAdminClient();
    await sb.from("download_requests").insert({ user_id: userId, visitor_hash: visitorHash(req), source_kind: result.kind, platform: result.platform, host,
      url_hash: createHash("sha256").update(url.trim()).digest("hex").slice(0, 32), permission: result.permission, declared, options_offered: result.options.length,
      content_type: result.contentType ?? null, size_bytes: result.sizeBytes ?? null, license: result.license?.name ?? null });
    await sb.from("usage_events").insert({ event_type: "tool_use", tool_slug: SLUG, path: `/${SLUG}`, visitor_hash: visitorHash(req) });
  } catch { /* logging is best-effort */ }
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
