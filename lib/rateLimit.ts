// Shared limiter. With UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN set, counts live in Upstash Redis and are shared by every
// server instance (needed on Vercel). Without them, or if Upstash is unreachable, it falls back to a per-instance in-memory counter.
const hits = new Map<string, { n: number; reset: number }>();
function memLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k); return false; }
  h.n += 1;
  return h.n > max;
}
// Returns true when the caller is over the limit. Fixed window: `max` requests per `windowMs`.
export async function limited(key: string, max = 10, windowMs = 60_000): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      const k = `rl:${key}:${Math.floor(Date.now() / windowMs)}`;
      const r = await fetch(`${url.replace(/\/$/, "")}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", k], ["PEXPIRE", k, windowMs]]), cache: "no-store", signal: AbortSignal.timeout(1500) });
      if (r.ok) { const j = await r.json(); const n = Number(j?.[0]?.result); if (Number.isFinite(n)) return n > max; }
    } catch { /* Redis unavailable: use the local counter below */ }
  }
  return memLimited(key, max, windowMs);
}
