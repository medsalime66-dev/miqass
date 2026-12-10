"use client";
import { createBrowserClient } from "@supabase/ssr";

// The URL and anon key are public by design (row level security protects the data).
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xaoafkotxvsnqbdifjui.supabase.co";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhhb2Fma290eHZzbnFiZGlmanVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4OTkzMTgsImV4cCI6MjExMjQ3NTMxOH0.nFufkTRnr8RFART0vBRJC8hJY-A672DpF4XkXU69GX8";

export const supabase = createBrowserClient(URL, ANON);

/** Customers never fill a sign-up form: they get an anonymous session on first visit. */
export async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return anon.user!;
}

const MESSAGES: Record<string, string> = {
  ALREADY_IN_QUEUE: "You're already in a queue. Leave it first to book someone else.",
  SHOP_CLOSED: "This barber isn't taking requests right now.",
  QUEUE_FULL: "His queue is full. Pick another barber.",
  BAD_SERVICE: "That service isn't offered by this barber.",
  NOT_ALLOWED: "That action isn't allowed anymore.",
  CHAIR_BUSY: "Finish the current client first.",
  INVITE_INVALID: "This invite link has expired or was already used.",
};
export function friendlyError(e: { message?: string } | null, t: (k: string, v?: Record<string, string | number>) => string = (k) => k): string {
  const msg = e?.message ?? "Something went wrong";
  if (msg.includes("COOLDOWN:")) return t("You just cancelled. Wait {n}s before a new request.", { n: msg.split("COOLDOWN:")[1] });
  const code = Object.keys(MESSAGES).find((k) => msg.includes(k));
  return code ? t(MESSAGES[code]) : msg;
}

export type Shop = { id: string; name: string; location_text: string | null; photo_url: string | null; is_open: boolean };
export type Barber = {
  id: string; shop_id: string; name: string; photo_url: string | null; chair_no: number | null;
  accepting: boolean; slots: number; completed_count: number; rating_avg: number;
  waiting_count: number; in_chair: boolean; user_id: string | null;
};
export type Service = { id: string; barber_id: string; name: string; price: number };
export type Request = {
  id: string; barber_id: string; service_id: string; customer_name: string; phone: string;
  status: "pending" | "accepted" | "declined" | "in_chair" | "done" | "cancelled";
  created_at: string; accepted_at: string | null; turn_at: string | null;
};
