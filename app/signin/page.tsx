import { Suspense } from "react";
import Header from "@/components/SiteHeader";
import Footer from "@/components/SiteFooter";
import SignInForm from "@/components/SignInForm";
export const metadata = { title: "Sign in – MediaAura", robots: { index: false } };
export default function SignIn() { return (<><Header /><Suspense><SignInForm /></Suspense><Footer /></>); }
