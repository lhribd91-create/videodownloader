// Offline tests for the link-checking logic (no internet needed). Run: npm run test:download
import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";
import http from "node:http";
const require = createRequire(import.meta.url);
const ts = require("typescript");
const out = mkdtempSync(join(tmpdir(), "dl-"));
for (const f of ["lib/tools.ts", "lib/adapters.ts", "lib/net/safeFetch.ts", "lib/platform.ts", "lib/download-utils.ts", "lib/download/license.ts", "lib/download/sources.ts", "lib/download/check.ts"]) {
  const js = ts.transpileModule(readFileSync(f, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  mkdirSync(dirname(join(out, f)), { recursive: true }); writeFileSync(join(out, f.replace(/\.ts$/, ".js")), js);
}
const L = (f) => require(join(out, f));
const { isPrivateIp, unsafeUrlReason, safeLookup, probe, SafeFetchError } = L("lib/net/safeFetch.js");
const { detectPlatform } = L("lib/platform.js");
const { withExtension, safeFilename, downloadMedia, DownloadError, MAX_BLOB_BYTES } = L("lib/download-utils.js");
const { classifyLicense } = L("lib/download/license.js");
const { identifySource } = L("lib/download/sources.js");
const { checkSource, InputError } = L("lib/download/check.js");
let n = 0; const ok = (name, fn) => Promise.resolve().then(fn).then(() => { n++; console.log("PASS", name); }, (e) => { console.log("FAIL", name, "\n  ", e.message); process.exitCode = 1; });

await ok("private / unsafe IPs are blocked", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "not-an-ip"]) assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ["8.8.8.8", "1.1.1.1", "151.101.1.1", "2606:4700:4700::1111"]) assert.equal(isPrivateIp(ip), false, ip);
});
await ok("unsafe URLs are rejected before any request", () => {
  for (const u of ["ftp://a.com/x.mp4", "http://user:pw@a.com/x.mp4", "https://a.com:8443/x.mp4", "http://localhost/x.mp4", "http://127.0.0.1/x.mp4", "http://[::1]/x.mp4", "http://2130706433/x.mp4", "http://169.254.169.254/latest", "http://intranet/x.mp4", "http://printer.local/x.mp4"])
    assert.ok(unsafeUrlReason(new URL(u)), u);
  assert.equal(unsafeUrlReason(new URL("https://example.com/video.mp4")), null);
});
await ok("DNS answers that point at private addresses are refused at connect time", async () => {
  const err = await new Promise((res) => safeLookup("localhost", {}, (e) => res(e)));
  assert.equal(err?.code, "EBLOCKED");
});
await ok("probe() refuses a live local server (SSRF)", async () => {
  const srv = http.createServer((q, r) => { r.end("secret"); }).listen(0, "127.0.0.1"); await new Promise((r) => srv.on("listening", r));
  try { await assert.rejects(probe(new URL(`http://127.0.0.1:${srv.address().port}/a.mp4`)), SafeFetchError); } finally { srv.close(); }
});
await ok("license classification", () => {
  assert.equal(classifyLicense("https://creativecommons.org/licenses/by/4.0/").name, "CC BY 4.0");
  const nc = classifyLicense("http://creativecommons.org/licenses/by-nc-sa/3.0/"); assert.equal(nc.name, "CC BY-NC-SA 3.0"); assert.ok(nc.notes.some((x) => /Non-commercial/.test(x)));
  assert.equal(classifyLicense("https://creativecommons.org/publicdomain/zero/1.0/").kind, "pd");
  assert.equal(classifyLicense("https://example.com/licenses/by/4.0/"), null);
  assert.equal(classifyLicense("All rights reserved"), null); assert.equal(classifyLicense(undefined), null);
});
await ok("detectPlatform", () => {
  const cases = [["https://www.youtube.com/watch?v=a", "youtube"], ["https://youtu.be/a", "youtube"], ["https://m.youtube.com/watch?v=a", "youtube"], ["https://music.youtube.com/x", "youtube"],
    ["https://fb.watch/abc", "facebook"], ["https://www.facebook.com/watch/?v=1", "facebook"], ["https://web.facebook.com/x", "facebook"], ["http://instagram.com/reel/x", "instagram"],
    ["https://www.tiktok.com/@a/video/1", "tiktok"], ["https://vm.tiktok.com/x", "tiktok"], ["  https://WWW.YouTube.com/x  ", "youtube"],
    ["https://notyoutube.com/x", "unknown"], ["https://youtube.com.evil.example/x", "unknown"], ["https://evil.example/youtube.com", "unknown"], ["ftp://youtube.com/x", "unknown"],
    ["javascript:alert(1)", "unknown"], ["", "unknown"], ["not a url", "unknown"], ["https://x.com/a/status/1", "unknown"], ["https://example.com/a.mp4", "unknown"]];
  for (const [u, want] of cases) assert.equal(detectPlatform(u), want, u);
});
await ok("source identification", () => {
  assert.equal(identifySource("https://www.youtube.com/watch?v=abc").kind, "social");
  assert.equal(identifySource("https://www.facebook.com/watch/?v=1").kind, "social");
  assert.equal(identifySource("https://x.com/u/status/1").kind, "social");
  assert.equal(identifySource("https://archive.org/details/Some_Item-1").id, "Some_Item-1");
  assert.equal(identifySource("https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny.webm").id, "File:Big Buck Bunny.webm");
  assert.equal(identifySource("https://rr3---sn.googlevideo.com/videoplayback.mp4").kind, "blocked_cdn");
  assert.equal(identifySource("https://scontent.xx.fbcdn.net/v/clip.mp4").kind, "blocked_cdn");
  assert.equal(identifySource("https://example.com/live/index.m3u8").kind, "manifest");
  assert.equal(identifySource("https://example.com/clip.mp4?x=1").kind, "direct");
  for (const bad of ["", "hello", "javascript:alert(1)", "file:///etc/passwd", "https://example.com/page.html", "https://u:p@example.com/a.mp4", "https://archive.org/", "https://commons.wikimedia.org/wiki/Main_Page"]) assert.equal(identifySource(bad).kind, "invalid", bad);
});
await ok("social platforms are NOT_SUPPORTED with official alternatives and no download buttons", async () => {
  for (const u of ["https://www.youtube.com/watch?v=abc", "https://www.instagram.com/reel/x/", "https://www.tiktok.com/@a/video/1", "https://www.facebook.com/watch/?v=1", "https://x.com/a/status/1"]) {
    const r = await checkSource(u, true); assert.equal(r.permission, "NOT_SUPPORTED", u); assert.equal(r.options.length, 0); assert.ok(r.alternatives?.length);
  }
});
await ok("invalid input throws InputError", async () => { await assert.rejects(checkSource("nope", true), InputError); });
const archiveJson = (lic) => ({ metadata: { title: "Test Film", creator: "Jane", mediatype: "movies", ...(lic ? { licenseurl: lic } : {}) },
  files: [{ name: "film.mp4", format: "MPEG4", size: "5000000", source: "derivative" }, { name: "sub dir/film.ogv", format: "Ogg Video", size: "9000000" }, { name: "meta.xml", format: "Metadata" }] });
await ok("Internet Archive with a CC license -> AUTHORIZED with direct archive.org download links", async () => {
  const r = await checkSource("https://archive.org/details/test_item", false, { probe, fetchJson: async () => archiveJson("https://creativecommons.org/licenses/by/4.0/") });
  assert.equal(r.permission, "AUTHORIZED"); assert.equal(r.license.name, "CC BY 4.0"); assert.equal(r.options.length, 2);
  assert.equal(r.options[0].url, "https://archive.org/download/test_item/sub%20dir/film.ogv"); assert.ok(r.options.every((o) => o.url.startsWith("https://archive.org/download/")));
});
await ok("Internet Archive without a license -> UNVERIFIED, buttons only after the declaration, status never upgraded", async () => {
  const deps = { probe, fetchJson: async () => archiveJson(undefined) };
  const a = await checkSource("https://archive.org/details/test_item", false, deps); assert.equal(a.permission, "UNVERIFIED"); assert.equal(a.options.length, 0); assert.equal(a.requiresDeclaration, true);
  const b = await checkSource("https://archive.org/details/test_item", true, deps); assert.equal(b.permission, "UNVERIFIED"); assert.equal(b.options.length, 2);
});
await ok("Internet Archive restricted / missing / wrong type -> NOT_SUPPORTED", async () => {
  const run = (json) => checkSource("https://archive.org/details/x", true, { probe, fetchJson: async () => json });
  assert.equal((await run(null)).permission, "NOT_SUPPORTED");
  assert.equal((await run({ ...archiveJson(), is_dark: true })).permission, "NOT_SUPPORTED");
  assert.equal((await run({ metadata: { mediatype: "texts" }, files: [] })).permission, "NOT_SUPPORTED");
});
const commonsJson = (over = {}) => ({ query: { pages: [{ title: "File:A.webm", imageinfo: [{ url: "https://upload.wikimedia.org/wikipedia/commons/a/a1/A.webm", thumburl: "https://upload.wikimedia.org/t.jpg", size: 2000000, mime: "video/webm", mediatype: "VIDEO",
  extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" }, Artist: { value: "<a href='x'>Ann</a>" }, ObjectName: { value: "A clip" } }, ...over }] }] } });
await ok("Wikimedia Commons file with a license -> AUTHORIZED", async () => {
  const r = await checkSource("https://commons.wikimedia.org/wiki/File:A.webm", false, { probe, fetchJson: async () => commonsJson() });
  assert.equal(r.permission, "AUTHORIZED"); assert.equal(r.creator, "Ann"); assert.equal(r.options[0].url, "https://upload.wikimedia.org/wikipedia/commons/a/a1/A.webm");
});
await ok("Commons file whose URL is not on upload.wikimedia.org is refused", async () => {
  const r = await checkSource("https://commons.wikimedia.org/wiki/File:A.webm", false, { probe, fetchJson: async () => commonsJson({ url: "https://evil.example/a.webm" }) });
  assert.equal(r.permission, "NOT_SUPPORTED"); assert.equal(r.options.length, 0);
});
const head = (status, headers, finalHost = "files.example.org") => ({ probe: async () => ({ finalUrl: new URL(`https://${finalHost}/clip.mp4`), status, headers }), fetchJson: async () => null });
await ok("direct MP4: UNVERIFIED, button only after declaration", async () => {
  const d = head(200, { "content-type": "video/mp4", "content-length": "1048576" });
  const a = await checkSource("https://files.example.org/clip.mp4", false, d); assert.equal(a.permission, "UNVERIFIED"); assert.equal(a.options.length, 0); assert.equal(a.sizeBytes, 1048576);
  const b = await checkSource("https://files.example.org/clip.mp4", true, d); assert.equal(b.permission, "UNVERIFIED"); assert.equal(b.options.length, 1); assert.equal(b.options[0].url, "https://files.example.org/clip.mp4");
});
await ok("direct link: ranged response gives the real size", async () => {
  const r = await checkSource("https://files.example.org/clip.mp4", true, head(206, { "content-type": "video/mp4", "content-range": "bytes 0-0/987654" })); assert.equal(r.sizeBytes, 987654);
});
await ok("direct link: web pages, playlists and images are refused", async () => {
  for (const ct of ["text/html; charset=utf-8", "application/vnd.apple.mpegurl", "application/dash+xml", "image/png", "application/json"]) {
    const r = await checkSource("https://files.example.org/clip.mp4", true, head(200, { "content-type": ct })); assert.equal(r.permission, "NOT_SUPPORTED", ct); assert.equal(r.options.length, 0);
  }
});
await ok("direct link: expired / forbidden / missing are explained", async () => {
  for (const [s, re] of [[404, /no longer available/], [410, /no longer available/], [403, /refused access/], [401, /refused access/], [500, /unexpected status/]]) {
    const r = await checkSource("https://files.example.org/clip.mp4", true, head(s, {})); assert.equal(r.permission, "NOT_SUPPORTED"); assert.match(r.reason, re);
  }
});
await ok("direct link redirecting to another platform's video servers is refused", async () => {
  const r = await checkSource("https://files.example.org/clip.mp4", true, head(200, { "content-type": "video/mp4" }, "rr1---sn-abc.googlevideo.com")); assert.equal(r.permission, "NOT_SUPPORTED"); assert.equal(r.options.length, 0);
});
await ok("octet-stream is accepted only for real media extensions", async () => {
  const good = await checkSource("https://files.example.org/clip.mp4", true, head(200, { "content-type": "application/octet-stream" })); assert.equal(good.permission, "UNVERIFIED");
  const d = { probe: async () => ({ finalUrl: new URL("https://files.example.org/clip.exe"), status: 200, headers: { "content-type": "application/octet-stream" } }), fetchJson: async () => null };
  const bad = await checkSource("https://files.example.org/clip.mp4", true, d); assert.equal(bad.permission, "NOT_SUPPORTED");
});
// ---- browser helper (stubs for fetch / document / URL.createObjectURL) ----
const clicks = []; globalThis.document = { createElement: () => ({ click() { clicks.push(this); }, remove() {} }), body: { appendChild() {} } };
URL.createObjectURL = () => "blob:test"; URL.revokeObjectURL = () => {}; const realTimeout = globalThis.setTimeout; globalThis.setTimeout = (f, ms) => (ms === 60000 ? 0 : realTimeout(f, ms));
const resp = (body, type, extra = {}) => new Response(body, { status: 200, headers: { "content-type": type, ...extra } });
await ok("filenames: real extension kept, otherwise taken from the content type (never forced .mp4)", () => {
  assert.equal(withExtension("clip", "video/webm"), "clip.webm"); assert.equal(withExtension("clip.mov", "video/quicktime"), "clip.mov");
  assert.equal(withExtension("My Film", "video/mp4; codecs=avc1"), "My Film.mp4"); assert.equal(withExtension("song", "audio/mpeg"), "song.mp3");
  assert.equal(safeFilename("a/b\\c:d*?.mp4"), "a b c d .mp4"); assert.equal(safeFilename(""), "authorized-video");
});
await ok("downloadMedia: saves a small video with the right name", async () => {
  clicks.length = 0; globalThis.fetch = async () => resp(new Uint8Array(1000), "video/webm", { "content-length": "1000" });
  await downloadMedia("https://files.example.org/a", "My clip"); assert.equal(clicks.at(-1).download, "My clip.webm"); assert.equal(clicks.at(-1).href, "blob:test");
});
await ok("downloadMedia: refuses non-media, bad status and non-http links", async () => {
  globalThis.fetch = async () => resp("<html>", "text/html"); await assert.rejects(downloadMedia("https://a.example/x", "f"), (e) => e instanceof DownloadError && e.reason === "type");
  globalThis.fetch = async () => new Response("no", { status: 404, headers: { "content-type": "video/mp4" } }); await assert.rejects(downloadMedia("https://a.example/x", "f"), (e) => e.reason === "http");
  await assert.rejects(downloadMedia("ftp://a.example/x", "f"), (e) => e.reason === "other"); await assert.rejects(downloadMedia("nope", "f"), (e) => e.reason === "other");
});
await ok("downloadMedia: CORS / network failure is reported so the page can fall back to a link", async () => {
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); }; await assert.rejects(downloadMedia("https://a.example/x", "f"), (e) => e.reason === "cors");
});
await ok("downloadMedia: files over 100 MB are stopped by header and by streaming, without being kept", async () => {
  globalThis.fetch = async () => resp("x", "video/mp4", { "content-length": String(MAX_BLOB_BYTES + 1) }); await assert.rejects(downloadMedia("https://a.example/x", "f"), (e) => e.reason === "size");
  let pulled = 0; const chunk = new Uint8Array(8 * 1024 * 1024);
  const stream = new ReadableStream({ pull(c) { pulled++; if (pulled > 40) return c.close(); c.enqueue(chunk); } });
  globalThis.fetch = async () => resp(stream, "video/mp4"); await assert.rejects(downloadMedia("https://a.example/x", "f"), (e) => e.reason === "size");
  assert.ok(pulled <= 15, `read too much: ${pulled} chunks`);
});
console.log(`\n${n} test groups passed${process.exitCode ? ", SOME FAILED" : ""}`);
