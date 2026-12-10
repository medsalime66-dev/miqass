"use client";
import type { Barber } from "@/lib/supabase";
import { useT } from "@/lib/i18n";

export function BarberStatus({ b }: { b: Barber }) {
  const { t } = useT();
  if (!b.accepting) return <span className="chip chip-gray">{t("Off")}</span>;
  if (b.in_chair || b.waiting_count > 0) return <span className="chip chip-busy">{t("Busy · {n} waiting", { n: b.waiting_count })}</span>;
  return <span className="chip chip-free">{t("Free now")}</span>;
}

export function Avatar({ src, size = 48, ring }: { src: string | null; size?: number; ring?: "busy" | "free" | "off" }) {
  const color = ring === "busy" ? "#2c6b78" : ring === "free" ? "#2e7d4f" : "#d9d4cd";
  return (
    <span className="shrink-0 rounded-full p-[3px]" style={{ width: size, height: size, background: ring ? color : "transparent" }}>
      <span className="block h-full w-full rounded-full border-2 border-white bg-[#e6e1da] bg-cover bg-center" style={{ backgroundImage: src ? `url(${src})` : undefined }} />
    </span>
  );
}
