"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase, ensureSession, friendlyError, type Barber, type Request, type Service } from "@/lib/supabase";
import { TopBar } from "@/components/Header";
import { Avatar } from "@/components/BarberStatus";
import { useGrace, mmss } from "@/components/Countdown";
import { useT } from "@/lib/i18n";

type Snap = { in_chair: boolean; waiting: number; slots: number; my_position: number | null };

export default function QueuePage() {
  const [req, setReq] = useState<Request | null | undefined>(undefined);
  const [barber, setBarber] = useState<Barber | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [rated, setRated] = useState(false);
  const [msg, setMsg] = useState("");
  const { t } = useT();

  const load = useCallback(async () => {
    const user = await ensureSession();
    const { data } = await supabase.from("requests").select("*").eq("customer_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    setReq(data);
    if (data) {
      const [b, s, q] = await Promise.all([
        supabase.from("barbers").select("*").eq("id", data.barber_id).single(),
        supabase.from("services").select("*").eq("id", data.service_id).single(),
        supabase.rpc("queue_snapshot", { p_barber: data.barber_id }),
      ]);
      setBarber(b.data); setService(s.data); setSnap(q.data);
    }
  }, []);

  useEffect(() => {
    load();
    const ch = supabase.channel("my-queue")
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, load)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "barbers" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  async function leave() {
    if (!req) return;
    const { error } = await supabase.rpc("cancel_request", { p_id: req.id });
    setMsg(error ? friendlyError(error, t) : t("You left the queue. You can send a new request in 2 minutes."));
    load();
  }
  async function rate() {
    if (!req || !stars) return;
    const { error } = await supabase.rpc("rate_request", { p_id: req.id, p_stars: stars, p_comment: comment });
    if (error) setMsg(friendlyError(error, t)); else setRated(true);
  }

  const first = barber ? t(barber.name).split(" ")[0] : "";
  const left = useGrace(req?.status === "accepted" ? req.turn_at : null);

  if (req === undefined) return <main><TopBar title="My queue" /><div className="card h-[320px] animate-pulse" /></main>;
  if (!req || req.status === "cancelled")
    return (
      <main><TopBar title="My queue" />
        <div className="card p-6 text-center"><p className="text-[17px] font-semibold">{t("You're not in any queue")}</p>
          {msg && <p className="mt-2 text-[14px] muted">{msg}</p>}
          <Link href="/" className="btn btn-dark mt-5">{t("Find a barber")}</Link></div>
      </main>
    );

  const pos = snap?.my_position ?? null;
  const header: Record<string, [string, string]> = {
    pending: ["chip-new", t("Waiting for {name} to accept", { name: first })],
    accepted: ["chip-free", t("Accepted by {name}", { name: first })],
    in_chair: ["chip-busy", t("You're in the chair")],
    declined: ["chip-red", t("Request declined")],
    done: ["chip-free", t("Done — thanks!")],
  };
  const [chipClass, chipText] = header[req.status] ?? ["chip-gray", req.status];

  return (
    <main>
      <TopBar title="My queue" />
      <div className="card relative overflow-hidden p-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className={`chip ${chipClass}`}>{chipText}</span>
          <div className="flex items-center gap-3 pt-2">
            <Avatar src={barber?.photo_url ?? null} size={48} />
            <div className="text-left"><div className="font-semibold">{barber ? t(barber.name) : ""}</div><div className="text-[12px] muted">{t("Chair {n}", { n: barber?.chair_no ?? "" })}</div></div>
          </div>
        </div>
        <div className="my-5 border-t-2 border-dashed border-[#e6e1da]" />
        {req.status === "pending" && (
          <div className="text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#efebe6] border-t-[#1e1d1b]" />
            <p className="mt-3 text-[14px] muted">{t("{name} will accept or decline. This page updates by itself.", { name: first })}</p></div>
        )}
        {req.status === "accepted" && left !== null && (
          <div className="text-center">
            <span className="chip chip-tan">🔔 {t("It's your turn")}</span>
            <div className="relative mx-auto mt-4 h-44 w-44 rounded-full p-2" style={{ background: `conic-gradient(#2c6b78 ${(left / 300) * 100}%, #efebe6 0)` }}>
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                <span className="text-[44px] font-bold tracking-tight">{mmss(left)}</span><span className="text-[12px] muted">{t("left to arrive")}</span>
              </div>
            </div>
            <p className="mt-4 text-[15px] font-semibold">{t("{name} is ready for you", { name: first })}</p>
            <p className="mt-1 text-[13px] muted">{t("Get to Chair {n} within 5 minutes, or your spot goes to the next customer.", { n: barber?.chair_no ?? "" })}</p>
          </div>
        )}
        {req.status === "accepted" && left === null && (
          <div className="text-center">
            <div className="text-[12px] muted">{t("Your place in line")}</div>
            <div className="text-[72px] font-bold leading-none tracking-tight">{pos ?? "–"}</div>
            <p className="mt-1 text-[14px] muted">{pos && pos > 1 ? (pos - 1 === 1 ? t("1 person ahead of you") : t("{n} people ahead of you", { n: pos - 1 })) : snap?.in_chair ? t("You're next — head to the shop") : t("It's your turn — go now")}</p>
            <div className="mt-4 flex justify-center gap-1.5" aria-label="Queue">
              {Array.from({ length: snap?.slots ?? 5 }).map((_, i) => (
                <span key={i} className="h-2 w-10 rounded-full" style={{ background: pos && i + 1 === pos ? "#c08a5b" : i < (snap?.waiting ?? 0) ? "#1e1d1b" : "#e6e1da" }} />
              ))}
            </div>
          </div>
        )}
        {req.status === "in_chair" && <p className="text-center text-[17px] font-semibold">✂️ {t("{name} is cutting your hair now.", { name: first })}</p>}
        {req.status === "declined" && (
          <div className="text-center"><p className="text-[17px] font-semibold">{t("{name} can't take you right now.", { name: first })}</p>
            <p className="mt-1 text-[14px] muted">{t("No problem — pick another barber who's free.")}</p>
            <Link href={`/shop/${barber?.shop_id}`} className="btn btn-dark mt-4">{t("See other barbers")}</Link></div>
        )}
        {req.status === "done" && (rated ? (
          <p className="text-center text-[17px] font-semibold">{t("Thanks for your rating! 🙏")}</p>
        ) : (
          <div className="text-center">
            <p className="text-[17px] font-semibold">{t("How was your cut with {name}?", { name: first })}</p>
            <div className="mt-3 flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} aria-label={`${n} stars`} onClick={() => setStars(n)} className="text-[36px] leading-none" style={{ color: n <= stars ? "#e8b33f" : "#dfd9d1" }}>★</button>
              ))}
            </div>
            <textarea className="field mt-4 h-24 py-3" placeholder={t("Help him get better next time (optional)")} value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn btn-dark mt-3" disabled={!stars} onClick={rate}>{t("Send rating")}</button>
          </div>
        ))}
        <div className="mt-5 flex justify-between border-t border-[var(--line)] pt-4 text-[14px]">
          <span className="muted">{service ? t(service.name) : ""}</span><b>{service?.price} {t("MRU")} <span className="font-normal muted">· {t("pay at salon")}</span></b>
        </div>
      </div>
      {msg && <p className="mt-4 text-center text-[14px] muted">{msg}</p>}
      <p className="mt-4 text-center text-[12px] muted">🔒 {t("Other customers never see your name.")}</p>
      {(req.status === "pending" || req.status === "accepted") && (
        <button className="btn btn-red mt-4" onClick={leave}>{t("Leave queue")}</button>
      )}
      {(req.status === "done" || req.status === "declined") && <Link href="/" className="btn btn-soft mt-4">{t("Back to shops")}</Link>}
    </main>
  );
}
