import * as dns from "node:dns";
import * as http from "node:http";
import * as https from "node:https";
import * as net from "node:net";

// SSRF-safe "look at the headers only" helper. Used to check a user-supplied media link without ever downloading it.
// Defences: only http/https on ports 80/443, no credentials, no private/loopback/link-local addresses, the IP is
// validated at CONNECT time (so DNS tricks and rebinding can't swap in an internal address), every redirect hop is
// re-checked, and the response body is never read (the connection is closed as soon as the headers arrive).
export class SafeFetchError extends Error {}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    if (x.startsWith("::ffff:")) { const v4 = x.slice(7); return net.isIPv4(v4) ? isPrivateIp(v4) : true; }
    if (/^f[cd]/.test(x) || /^fe[89ab]/.test(x) || x.startsWith("ff") || x.startsWith("2001:db8") || x.startsWith("64:ff9b:")) return true;
    return false;
  }
  return true; // not an IP address at all: treat as unsafe
}

// Returns a reason string when the URL must not be requested, or null when it looks safe.
export function unsafeUrlReason(u: URL): string | null {
  if (u.protocol !== "https:" && u.protocol !== "http:") return "Only http and https links are supported.";
  if (u.username || u.password) return "Links with a username or password are not supported.";
  if (u.port && u.port !== "80" && u.port !== "443") return "Links with a custom port are not supported.";
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host.length > 253) return "That address isn’t valid.";
  if (net.isIP(host)) return isPrivateIp(host) ? "That address isn’t allowed." : null;
  if (host === "localhost" || /\.(localhost|local|internal|lan|home|corp|intranet)$/.test(host) || !host.includes(".")) return "That address isn’t allowed.";
  return null;
}

export const safeLookup = (hostname: string, options: dns.LookupOptions, cb: (err: NodeJS.ErrnoException | null, address: any, family?: number) => void) => {
  dns.lookup(hostname, { ...options, all: true, verbatim: true }, (err, addrs) => {
    if (err) return cb(err, "", 0);
    const list = addrs as dns.LookupAddress[];
    if (!list.length || list.some((a) => isPrivateIp(a.address))) { const e: NodeJS.ErrnoException = new Error("blocked address"); e.code = "EBLOCKED"; return cb(e, "", 0); }
    if ((options as any).all) return cb(null, list);
    cb(null, list[0].address, list[0].family);
  });
};

type Head = { status: number; headers: http.IncomingHttpHeaders };
const UA = "Mozilla/5.0 (compatible; MediaAuraLinkCheck/1.0)";
function once(url: URL, method: "HEAD" | "GET", timeoutMs: number, extra: Record<string, string> = {}): Promise<Head> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(url, { method, lookup: safeLookup as any, timeout: timeoutMs, headers: { "User-Agent": UA, Accept: "*/*", ...extra } }, (res) => {
      const out = { status: res.statusCode ?? 0, headers: res.headers };
      res.destroy(); // headers only: the body is never read
      resolve(out);
    });
    req.on("timeout", () => req.destroy(new SafeFetchError("The source took too long to respond.")));
    req.on("error", (e: NodeJS.ErrnoException) => reject(e instanceof SafeFetchError ? e
      : new SafeFetchError(e.code === "EBLOCKED" ? "That address isn’t allowed." : e.code === "ENOTFOUND" ? "We couldn’t find that server." : "We couldn’t reach that link.")));
    req.end();
  });
}

export async function probe(start: URL, opts: { timeoutMs?: number; maxRedirects?: number } = {}): Promise<{ finalUrl: URL } & Head> {
  const timeoutMs = opts.timeoutMs ?? 5000, max = opts.maxRedirects ?? 3;
  let url = start; const deadline = Date.now() + 9000;
  for (let hop = 0; hop <= max; hop++) {
    if (Date.now() > deadline) throw new SafeFetchError("The source took too long to respond.");
    const bad = unsafeUrlReason(url); if (bad) throw new SafeFetchError(bad);
    let r = await once(url, "HEAD", timeoutMs);
    if (r.status >= 400 && r.status !== 404 && r.status !== 410) r = await once(url, "GET", timeoutMs, { Range: "bytes=0-0" }); // some servers refuse HEAD
    if ([301, 302, 303, 307, 308].includes(r.status) && r.headers.location) {
      try { url = new URL(r.headers.location, url); } catch { throw new SafeFetchError("The link redirects somewhere invalid."); }
      continue;
    }
    return { finalUrl: url, ...r };
  }
  throw new SafeFetchError("The link redirects too many times.");
}
