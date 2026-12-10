"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";

const STEPS = [
  { icon: "🏪", title: "Pick an open shop", text: "Open barbershops come first. You see live who is busy and who is free." },
  { icon: "✂️", title: "Choose barber & service", text: "Each barber has his own prices. Add your name and phone — no account needed." },
  { icon: "✅", title: "He accepts — you get your place", text: "The barber accepts or declines. Once accepted you see your place in line, live." },
  { icon: "🔔", title: "Your turn: 5 minutes", text: "When it's your turn you get 5 minutes to reach the chair. Pay at the salon after the cut, then rate him." },
  { icon: "💈", title: "For barbers", text: "Barbers accept requests and press Start and Finish. The queue moves for everyone instantly." },
];

export function useTour() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem("miqass:toured")) setOpen(true); } catch {}
  }, []);
  const close = () => { setOpen(false); try { localStorage.setItem("miqass:toured", "1"); } catch {} };
  return { open, show: () => setOpen(true), close };
}

export function TourButton({ onClick }: { onClick: () => void }) {
  const { t } = useT();
  return (
    <button onClick={onClick} title={t("How it works")} aria-label={t("How it works")}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[16px] font-bold text-[#1e1d1b] shadow-[0_2px_10px_rgba(70,50,30,.12)]">?</button>
  );
}

export function Tour({ open, close }: { open: boolean; close: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const [i, setI] = useState(0);
  useEffect(() => { if (open) setI(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, close]);
  if (!open) return null;
  const s = STEPS[i];
  const last = i === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgba(28,27,25,.28)] p-4 backdrop-blur-[2px] sm:items-center" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label={t("How it works")} onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[400px] rounded-[24px] border border-white/60 bg-[rgba(255,255,255,.86)] p-6 shadow-[0_20px_50px_rgba(70,50,30,.22)] backdrop-blur-xl animate-[tourIn_.25s_ease-out]">
        <button onClick={close} aria-label={t("Close")} className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-[#6f6b66] hover:bg-black/5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <div className="text-[12px] font-semibold uppercase tracking-wide text-[#9a5f31]">{t("How it works")} · {i + 1}/{STEPS.length}</div>
        <div className="mt-4 flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#f8ebe0] text-[32px]" aria-hidden>{s.icon}</div>
        <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-tight">{t(s.title)}</h2>
        <p className="mt-2 min-h-[66px] text-[15px] leading-relaxed text-[#55514c]">{t(s.text)}</p>
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {STEPS.map((_, n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-[#1e1d1b]" : "w-1.5 bg-[#d9d4cd]"}`} />)}
        </div>
        {!last ? (
          <div className="mt-5 flex gap-2">
            {i > 0 && <button className="btn btn-soft h-12 w-[40%]" onClick={() => setI(i - 1)}>{t("Back")}</button>}
            <button className="btn btn-dark h-12" onClick={() => setI(i + 1)}>{t("Next")}</button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            <button className="btn btn-dark h-12" onClick={close}>{t("Book a barber")}</button>
            <button className="btn btn-soft h-12" onClick={() => { close(); router.push("/barber"); }}>💈 {t("Try as barber")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
