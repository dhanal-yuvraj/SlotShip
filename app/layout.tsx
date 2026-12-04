import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/session";
import { getPendingInboxCount } from "@/lib/queries";
import { appUrl } from "@/lib/utils";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { PostHogProvider } from "@/components/analytics/PostHogProvider";
import { ClarityScript } from "@/components/analytics/ClarityScript";
import { SignupTracker } from "@/components/analytics/SignupTracker";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "SlotShip — open team slots and available builders",
    template: "%s · SlotShip",
  },
  description:
    "Hackathon teams and side projects post the exact roles they're missing. Builders post when they're free. Every listing expires, so the board stays live.",
  openGraph: { siteName: "SlotShip", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#F6F5F0",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const inboxCount = user ? await getPendingInboxCount(user.id) : 0;
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body suppressHydrationWarning>
        <PostHogProvider user={user ? { id: user.id, primaryRole: user.primaryRole, city: user.city } : null}>
          <SignupTracker />
          <SiteHeader user={user} inboxCount={inboxCount} />
          <main className="min-h-[60vh]">{children}</main>
          <SiteFooter />
        </PostHogProvider>
        <ClarityScript />
      </body>
      {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
    </html>
  );
}
