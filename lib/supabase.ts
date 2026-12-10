"use client";
import { createBrowserClient } from "@supabase/ssr";

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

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
};
export function friendlyError(e: { message?: string } | null): string {
  const msg = e?.message ?? "Something went wrong";
  if (msg.startsWith("COOLDOWN:")) return `You just cancelled. Wait ${msg.split(":")[1]}s before a new request.`;
  const code = Object.keys(MESSAGES).find((k) => msg.includes(k));
  return code ? MESSAGES[code] : msg;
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
  created_at: string; accepted_at: string | null;
};
