import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/auth";
import { limited } from "@/lib/rateLimit";
import { clientIp } from "@/lib/request";
import { getToolStatus, unavailableResponse } from "@/lib/toolStatus";
import { checkSource, InputError } from "@/lib/download/check";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs"; // needs node:dns / node:https for the SSRF-safe link check
export const dynamic = "force-dynamic";
const SLUG = "authorized-video-downloader";

// Checks a link and returns permitted download options. The media is downloaded by
// the visitor's browser directly from the source; this route never stores or relays it.
// Link checks do not create download_requests or usage_events database records.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (await limited(clientIp(req) + "d", 12)) {
    return NextResponse.json({ error: "Too many checks. Wait a minute and try again." }, { status: 429 });
  }

  let body: { url?: unknown; declared?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const state = await getToolStatus(SLUG);
  if (!state.enabled) return unavailableResponse(state);

  const url = typeof body.url === "string" ? body.url : "";
  const declared = body.declared === true;
  let result;
  try {
    result = await checkSource(url, declared);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof InputError ? e.message : "Something went wrong. Please try again." },
      { status: e instanceof InputError ? 400 : 500 },
    );
  }

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
