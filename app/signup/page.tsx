import Header from "@/components/SiteHeader";
import Footer from "@/components/SiteFooter";
import SignUpForm from "@/components/SignUpForm";
import { getSetting, GENERAL_DEFAULTS } from "@/lib/settings";
export const revalidate = 60;
export const metadata = { title: "Create account – MediaAura", robots: { index: false } };
export default async function SignUp() {
  const g = await getSetting("general", GENERAL_DEFAULTS);
  return (<><Header /><main className="wrap toolpage cx cx-auth"><div className="cx-head"><h1>Create your account</h1><p className="lead">{g.registration_enabled ? "It’s free and only takes a minute." : "Account registration is currently closed."}</p></div>
    {g.registration_enabled && <SignUpForm />}</main><Footer /></>);
}
