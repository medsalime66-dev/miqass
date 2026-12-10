import type { Barber } from "@/lib/supabase";

export function BarberStatus({ b }: { b: Barber }) {
  if (!b.accepting) return <span className="chip chip-gray">Off</span>;
  if (b.in_chair || b.waiting_count > 0) return <span className="chip chip-busy">Busy · {b.waiting_count} waiting</span>;
  return <span className="chip chip-free">Free now</span>;
}

export function Avatar({ src, size = 48, ring }: { src: string | null; size?: number; ring?: "busy" | "free" | "off" }) {
  const color = ring === "busy" ? "#2c6b78" : ring === "free" ? "#2e7d4f" : "#d9d4cd";
  return (
    <span className="shrink-0 rounded-full p-[3px]" style={{ width: size, height: size, background: ring ? color : "transparent" }}>
      <span className="block h-full w-full rounded-full border-2 border-white bg-[#e6e1da] bg-cover bg-center" style={{ backgroundImage: src ? `url(${src})` : undefined }} />
    </span>
  );
}
