import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Header from "@/components/SiteHeader";
import Footer from "@/components/SiteFooter";
import ToolClient from "@/components/ToolRunner";
import Mp3Converter from "@/components/Mp3Converter";
import ToolGate from "@/components/ToolGate";
import DirectDownloader from "@/components/DirectDownloader";
import PageHead from "@/components/PageHead";
import Link from "next/link";
import { tools } from "@/lib/tools";
import { adapters } from "@/lib/adapters";
import { getSupabase } from "@/lib/supabase";
import { clean } from "@/lib/sanitize";
import AdSlot from "@/components/AdSlot";
export const revalidate = 60;
export const generateStaticParams = () => tools.map((t) => ({ slug: t.slug }));
type Seo = Record<string, any> | null;
const seoFor = async (scope: string, id: string): Promise<Seo> => {
  const sb = getSupabase();
  return sb ? (await sb.from("seo_settings").select("*").eq("scope", scope).eq("ref_id", id).maybeSingle()).data ?? null : null;
};
// Tool pages: static config + DB overrides. A disabled tool keeps its page; ToolGate swaps the tool for the notice.
const loadTool = cache(async (slug: string) => {
  const tool = tools.find((t) => t.slug === slug);
  if (!tool) return null;
  const sb = getSupabase();
  if (!sb) return { tool, row: null, seo: null as Seo };
  const { data, error } = await sb.from("tools").select("id,name,description,page_content,is_enabled,maintenance_message").eq("slug", slug).maybeSingle();
  // No row (not seeded) or a lookup error: show the built-in page; ToolGate and the API routes check the live status.
  void error;
  return { tool, row: data, seo: data ? await seoFor("tool", data.id) : null };
});
// CMS pages (About, Privacy, custom landing pages): published only.
const loadPage = cache(async (slug: string) => {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.from("pages").select("id,title,content,updated_at").eq("slug", slug).eq("status", "published").maybeSingle();
  return data ? { page: data, seo: await seoFor("page", data.id) } : null;
});
const robots = (s: Seo) => ({ index: s?.robots_index ?? true, follow: s?.robots_follow ?? true });
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const t = await loadTool(params.slug);
  if (t) {
    const name = t.row?.name ?? t.tool.name;
    const description = t.seo?.meta_description ?? t.row?.description ?? `${name}: check a link, see what the platform allows and find official alternatives.`;
    return { title: t.seo?.seo_title ?? `${name} – MediaAura`, description, alternates: t.seo?.canonical_url ? { canonical: t.seo.canonical_url } : undefined, robots: robots(t.seo),
      openGraph: { title: t.seo?.og_title ?? name, description: t.seo?.og_description ?? description, images: t.seo?.og_image ? [t.seo.og_image] : undefined } };
  }
  const p = await loadPage(params.slug);
  if (!p) return {};
  return { title: p.seo?.seo_title ?? `${p.page.title} – MediaAura`, description: p.seo?.meta_description ?? undefined, alternates: p.seo?.canonical_url ? { canonical: p.seo.canonical_url } : undefined, robots: robots(p.seo),
    openGraph: { title: p.seo?.og_title ?? p.page.title, description: p.seo?.og_description ?? undefined, images: p.seo?.og_image ? [p.seo.og_image] : undefined } };
}
export default async function Slug({ params }: { params: { slug: string } }) {
  const t = await loadTool(params.slug);
  if (t) {
    const name = t.row?.name ?? t.tool.name;
    const isMp3 = t.tool.slug === "video-to-mp3", isDirect = t.tool.slug === "authorized-video-downloader";
    const desc = t.row?.description ?? (isMp3 ? "Convert your own video or audio files to MP3 right in your browser." : isDirect ? "Download videos you own or are allowed to download, straight from the source to your device." : `Paste a ${adapters[t.tool.slug].platform} link to check it and see what the platform officially allows.`);
    const platform = isMp3 || isDirect ? "" : adapters[t.tool.slug].platform;
    const steps = isDirect
      ? ["Paste the address of an Internet Archive or Wikimedia Commons item, or a direct link to a media file such as …/video.mp4.", "Tick the confirmation if the file is yours or you have permission, then press Check link.", "If a download is available, choose a format. Your browser downloads it straight from the source."]
      : isMp3
      ? ["Choose a video or audio file from your device.", "Confirm that you own it or have permission, then press Convert to MP3.", "Wait while it is processed in your browser, then download the MP3."]
      : [`Copy the link of a public post or video from ${platform}.`, "Paste it in the box and press Check link.", "Read the result: you’ll see the public preview where the platform provides one, and its official ways to save or share the content."];
    const note = isDirect
      ? "MediaAura never stores or relays the file. We only check the link and show what the source offers; the download goes from the source to your device. Downloads are offered when permission can be shown, such as a Creative Commons or public-domain license, or when you confirm you are authorised. YouTube, Facebook, Instagram, TikTok and X offer no official way to download other people’s videos, so their links are not supported and we point you to their official options instead."
      : isMp3
      ? "Your file is converted on your own device and is never uploaded to our servers. Files up to 300 MB are supported, and larger files can take a few minutes depending on your device. Only convert files you own or have permission to use."
      : `Links are checked on our server and, where ${platform} allows it, a public preview is shown. MediaAura does not host or download content from ${platform}. Please respect the creator’s rights and the platform’s terms, and use the official options shown in the result.`;
    return (<><Header /><main className="wrap toolpage cx"><PageHead badge={isMp3 ? "Free converter" : isDirect ? "Authorized downloads" : "Free tool"} title={name}>{desc}</PageHead>
      <ToolGate slug={t.tool.slug} initial={{ enabled: t.row ? t.row.is_enabled !== false : true, message: t.row?.maintenance_message ?? null }}>
        {isMp3 ? <Mp3Converter /> : isDirect ? <DirectDownloader /> : <ToolClient slug={t.tool.slug} platform={platform} />}
      </ToolGate>
      <AdSlot placement="tool_page" />
      <section className="cx-sec"><h2>How to use it</h2><ol className="cx-steps">{steps.map((x) => <li key={x}>{x}</li>)}</ol></section>
      <section className="cx-sec"><h2>Good to know</h2><p>{note}</p>
        {t.row?.page_content?.split(/\n{2,}/).map((p: string, i: number) => <p key={i}>{p}</p>)}</section>
      <p className="cx-cta">Something not working? <Link href="/contact">Tell us about it</Link>.</p>
    </main><Footer /></>);
  }
  const p = await loadPage(params.slug);
  if (!p) notFound();
  const badge = params.slug === "about" ? "About us" : ["privacy-policy", "terms", "copyright-policy", "dmca"].includes(params.slug) ? "Legal" : undefined;
  return (<><Header /><main className="wrap toolpage cx"><PageHead badge={badge} title={p.page.title} meta>Last updated {new Date(p.page.updated_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</PageHead>
    <article className="cx-doc"><div className="prose" dangerouslySetInnerHTML={{ __html: clean(p.page.content) }} /></article>
    <p className="cx-cta">Questions about this page? <Link href="/contact">Contact us</Link>.</p>
  </main><Footer /></>);
}
