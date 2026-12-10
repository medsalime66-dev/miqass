import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Miqass — skip the wait at the barber",
  description:
    "Join your barber's queue from your phone in Nouakchott. See who is free, send a request, and walk in when it's your turn. Live queues powered by Supabase.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf6f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="mx-auto min-h-dvh max-w-[430px] px-5 pb-10">{children}</div>
      </body>
    </html>
  );
}
