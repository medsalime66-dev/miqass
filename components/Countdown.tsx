"use client";
import { useEffect, useState } from "react";

/** Seconds left in the 5-minute grace window that starts at `from`. */
export function useGrace(from: string | null, minutes = 5) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!from) return null;
  return Math.max(0, Math.round((new Date(from).getTime() + minutes * 60000 - now) / 1000));
}
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
