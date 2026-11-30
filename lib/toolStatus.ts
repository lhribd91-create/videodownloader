import "server-only";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_UNAVAILABLE } from "@/lib/toolMessages";

// THE single source of truth for whether a tool is on. Every API route that processes anything calls getToolStatus(slug)
// before doing work; no component or route keeps its own copy of this flag. The value lives in public.tools.is_enabled.
export type ToolStatus = { enabled: boolean; message: string | null; integration: string };
const ON: ToolStatus = { enabled: true, message: null, integration: "not_configured" };

// Reads straight from Supabase with the service-role key on every call. Call it only from force-dynamic route handlers,
// where Next does not cache the fetch, so a change made in the admin panel applies on the very next request.
// Fails CLOSED: if the lookup errors, the tool is treated as unavailable rather than risk running a disabled tool.
// Missing Supabase env vars (local dev) or a missing row (tool not seeded) count as enabled, as before.
export async function getToolStatus(slug: string): Promise<ToolStatus> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return ON;
  try {
    const sb = createAdminClient();
    let r = await sb.from("tools").select("is_enabled,maintenance_message,integration_status").eq("slug", slug).maybeSingle();
    // 42703 = column missing: migration 0007 not applied yet. Fall back so a deploy-before-migrate does not switch every tool off.
    if (r.error?.code === "42703") r = (await sb.from("tools").select("is_enabled,integration_status").eq("slug", slug).maybeSingle()) as typeof r;
    if (r.error) return { enabled: false, message: null, integration: "not_configured" };
    if (!r.data) return ON;
    return { enabled: r.data.is_enabled, message: (r.data as { maintenance_message?: string | null }).maintenance_message ?? null, integration: r.data.integration_status };
  } catch { return { enabled: false, message: null, integration: "not_configured" }; }
}

// 503 + the standard notice. `message` carries the admin's optional custom text.
export function unavailableResponse(s: ToolStatus) {
  return NextResponse.json({ error: DEFAULT_UNAVAILABLE, unavailable: true, message: s.message }, { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
}
