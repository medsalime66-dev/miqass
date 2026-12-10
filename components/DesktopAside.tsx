"use client";
import { QRCodeSVG } from "qrcode.react";
import { useT } from "@/lib/i18n";

const FEATURES = [
  ["Postgres + RLS", "Customers only ever see their own request."],
  ["Database functions", "Every queue rule runs inside Postgres."],
  ["Realtime", "Queues update on every phone instantly."],
  ["Auth", "Anonymous for customers, email for barbers."],
];

/** Shown only on wide screens, next to the live phone. */
export function DesktopAside() {
  const { t } = useT();
  return (
    <aside className="hidden lg:flex lg:max-w-[520px] lg:flex-col lg:justify-center lg:py-8">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#1e1d1b] text-[#c8a986]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/></svg>
        </span>
        <span className="text-[28px] font-bold tracking-tight">Miqass</span>
        <span className="chip chip-tan ms-2">Nouakchott 🇲🇷</span>
      </div>
      <h1 className="mt-6 text-[52px] font-bold leading-[1.02] tracking-[-0.03em]">{t("Skip the wait")}<br /><span className="text-[#9a5f31]">{t("at the barber.")}</span></h1>
      <p className="mt-4 max-w-[460px] text-[18px] leading-relaxed text-[#55514c]">{t("Join your barber's queue from your phone. Walk in when it's your turn.")}</p>

      <ol className="mt-6 grid grid-cols-3 gap-3">
        {["Pick an open shop", "Choose barber & service", "Get your place in line"].map((s, i) => (
          <li key={s} className="card px-4 py-3"><div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#f8ebe0] text-[13px] font-bold text-[#9a5f31]">{i + 1}</div><div className="text-[14px] font-semibold leading-snug">{t(s)}</div></li>
        ))}
      </ol>

      <div className="mt-6 flex items-center gap-5 rounded-[20px] bg-[#1e1d1b] p-5 text-white">
        <div className="rounded-[12px] bg-white p-2"><QRCodeSVG value="https://miqass.vercel.app" size={92} fgColor="#1e1d1b" /></div>
        <div>
          <div className="text-[13px] font-semibold uppercase tracking-wide text-[#c8a986]">{t("Try it on your phone")}</div>
          <div className="mt-1 text-[20px] font-bold">miqass.vercel.app</div>
          <div className="mt-1 text-[14px] text-white/70">{t("Book Ahmed, then watch your place in line move live.")}</div>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#6f6b66]">{t("Built on Supabase")}</div>
        <div className="grid grid-cols-2 gap-3">
          {FEATURES.map(([h, d]) => (
            <div key={h} className="card px-4 py-3"><div className="text-[14px] font-semibold">{h}</div><div className="mt-0.5 text-[12px] leading-snug text-[#6f6b66]">{t(d)}</div></div>
          ))}
        </div>
      </div>
    </aside>
  );
}
