import Header from "@/components/SiteHeader";
import Footer from "@/components/SiteFooter";
import ContactForm from "@/components/ContactForm";
import { getSetting, GENERAL_DEFAULTS } from "@/lib/settings";
export const revalidate = 60;
export const metadata = { title: "Contact – MediaAura", description: "Questions, feedback, a problem with a tool, or a copyright request? Send a message to the MediaAura team." };
const ways: [string, string, string][] = [
  ["✦", "Questions and feedback", "Tell us what you’d like to see or what could work better."],
  ["⚠", "Problem with a tool", "Name the tool, what you did and what happened."],
  ["©", "Copyright and DMCA", "Choose “Copyright or DMCA request” in the form."],
  ["★", "Business and partnerships", "Ads, integrations and collaborations are welcome."],
];
const faq: [string, string][] = [
  ["Do I need an account to use the tools?", "No. The tools work without signing up."],
  ["Does MediaAura download videos from other sites?", "The link tools check your link and point you to the platform’s official ways to save content. Video to MP3 converts files you already have, right in your browser."],
  ["Is the file I convert uploaded anywhere?", "No. Video to MP3 runs in your browser, so your file stays on your device."],
  ["How do I report content that infringes my copyright?", "Use the form and choose “Copyright or DMCA request”, or read our DMCA policy for the details we need."],
];
export default async function Contact() {
  const g = await getSetting("general", GENERAL_DEFAULTS);
  return (<><Header /><main className="wrap toolpage cx">
    <div className="cx-head"><span className="badge">Contact</span><h1>Let’s talk</h1><p className="lead">Questions, feedback, a problem with a tool, or a copyright request? Send us a message and we’ll reply by email.</p></div>
    {g.contact_enabled ? <ContactForm /> : <div className="cx-form"><h2>Contact form unavailable</h2><p className="cx-note">The contact form is currently unavailable.{g.support_email && <> You can email <a href={`mailto:${g.support_email}`} style={{ textDecoration: "underline" }}>{g.support_email}</a> instead.</>}</p></div>}
    <section className="cx-sec" aria-labelledby="cxa"><h2 id="cxa">Before you write</h2>
      <p>The quickest way to get a useful reply is to be specific. If a tool isn’t working, tell us which tool it is, what you did, and what you saw on the screen. A short description and the page address are usually enough for us to find the cause. Please don’t include passwords, payment details or private files in your message.</p>
      <p>If you’re contacting us about copyright, choose “Copyright or DMCA request” in the form and tell us which page or content is affected, who owns the rights, and how we can reach you. You can read the full details on our DMCA policy page.</p>
      <p>Your message goes straight to our inbox and we reply to the email address you give us. We use your name and email only to answer you, as described in our privacy policy.</p></section>
    <section className="cx-sec" aria-labelledby="cxw"><h2 id="cxw">Other ways to reach us</h2>
      <div className="cx-info">
        {g.support_email && <div className="cx-item"><span className="cx-ic" aria-hidden="true">✉</span><div><h3>Email us</h3><p><a href={`mailto:${g.support_email}`} style={{ textDecoration: "underline" }}>{g.support_email}</a></p></div></div>}
        {ways.map(([i, t, d]) => <div className="cx-item" key={t}><span className="cx-ic" aria-hidden="true">{i}</span><div><h3>{t}</h3><p>{d}</p></div></div>)}
      </div></section>
    <section className="cx-sec cx-faq" aria-labelledby="cxf"><h2 id="cxf">Quick answers</h2>
      {faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  </main><Footer /></>);
}
