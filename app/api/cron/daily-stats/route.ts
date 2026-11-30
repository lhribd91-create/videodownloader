import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
// Called once a day by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>".
// Rebuilds yesterday (final numbers) and today (running numbers) in public.daily_stats.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 500 });
  const got = Buffer.from(req.headers.get("authorization") ?? ""), want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const day = (ago: number) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);
  const sb = createAdminClient();
  for (const d of [day(1), day(0)]) {
    const { error } = await sb.rpc("refresh_daily_stats", { d });
    if (error) return NextResponse.json({ error: error.message, day: d }, { status: 500 });
  }
  return NextResponse.json({ ok: true, refreshed: [day(1), day(0)] });
}
