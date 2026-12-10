"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#1e1d1b] text-[#c8a986]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/></svg>
      </span>
      <span className="text-[20px] font-bold tracking-tight">Miqass</span>
    </Link>
  );
}

export function TopBar({ title, back = "/" }: { title: string; back?: string }) {
  const { t } = useT();
  return (
    <div className="flex h-16 items-center justify-between">
      <Link href={back} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(70,50,30,.08)]">
        <svg className="flip" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
      </Link>
      <span className="text-[18px] font-semibold">{t(title)}</span>
      <span className="w-11" />
    </div>
  );
}
