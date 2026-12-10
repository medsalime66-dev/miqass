import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import { I18nProvider, LangSwitch } from "@/lib/i18n";
import { DesktopAside } from "@/components/DesktopAside";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-ar" });

export const metadata: Metadata = {
  title: "Miqass — skip the wait at the barber",
  description:
    "Join your barber's queue from your phone in Nouakchott. See who is free, send a request, and walk in when it's your turn. Live queues powered by Supabase.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf6f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${arabic.variable}`}>
        <I18nProvider>
          <div className="lg:flex lg:min-h-dvh lg:items-center lg:justify-center lg:gap-20 lg:px-10">
            <DesktopAside />
            <div className="phone mx-auto min-h-dvh max-w-[430px] px-5 pb-24 lg:mx-0 lg:h-[min(860px,calc(100dvh-48px))] lg:min-h-0 lg:w-[410px] lg:shrink-0 lg:overflow-y-auto lg:rounded-[48px] lg:border-[10px] lg:border-[#1e1d1b] lg:bg-[#faf6f1] lg:px-5 lg:pt-6 lg:shadow-[0_40px_80px_rgba(70,50,30,.25)]">{children}</div>
          </div>
          <LangSwitch />
        </I18nProvider>
      </body>
    </html>
  );
}
