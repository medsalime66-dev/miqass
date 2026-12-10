import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import { I18nProvider, LangSwitch } from "@/lib/i18n";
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
          <div className="mx-auto min-h-dvh max-w-[430px] px-5 pb-24">{children}</div>
          <LangSwitch />
        </I18nProvider>
      </body>
    </html>
  );
}
