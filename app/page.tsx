"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase, ensureSession, type Shop, type Barber } from "@/lib/supabase";
import { Logo } from "@/components/Header";
import { useT, LangSwitch } from "@/lib/i18n";
import { Tour, TourButton, useTour } from "@/components/Tour";

export default function Home() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [live, setLive] = useState<{ barber: string; pos: number | null; status: string } | null>(null);
  const tour = useTour();
  const { t, lang } = useT();
  const dirDeg = lang === "ar" ? "270deg" : "90deg";

  useEffect(() => {
    const load = async () => {
      const [s, b] = await Promise.all([
        supabase.from("shops").select("*").order("is_open", { ascending: false }).order("name"),
        supabase.from("barbers").select("*").eq("active", true),
      ]);
      setShops(s.data ?? []); setBarbers(b.data ?? []);
    };
    load();
    const mine = async () => {
      await ensureSession();
      const { data } = await supabase.from("requests").select("barber_id,status").in("status", ["pending", "accepted", "in_chair"]).limit(1).maybeSingle();
      if (!data) return setLive(null);
      const [{ data: b }, { data: q }] = await Promise.all([
        supabase.from("barbers").select("name").eq("id", data.barber_id).single(),
        supabase.rpc("queue_snapshot", { p_barber: data.barber_id }),
      ]);
      setLive({ barber: b?.name ?? "", pos: q?.my_position ?? null, status: data.status });
    };
    mine().catch(() => {});
    const ch = supabase.channel("home")
      .on("postgres_changes", { event: "*", schema: "public", table: "barbers" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "shops" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => mine().catch(() => {}))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const free = (shopId: string) => barbers.filter((b) => b.shop_id === shopId && b.accepting && !b.in_chair && b.waiting_count === 0).length;
  const count = (shopId: string) => barbers.filter((b) => b.shop_id === shopId).length;

  return (
    <main>
      <div className="flex h-16 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <TourButton onClick={tour.show} />
          <Link href="/barber" className="chip chip-gray h-8 px-3 text-[13px]">{t("I'm a barber")}</Link>
          <LangSwitch />
        </div>
      </div>

      {live && (
        <Link href="/queue" className="mb-3 flex items-center justify-between rounded-[16px] bg-[#1e1d1b] px-4 py-3 text-white shadow-lg">
          <span><span className="block text-[12px] text-[#c8a986]">{t("You're in {name}'s queue", { name: t(live.barber).split(" ")[0] })}</span>
            <b className="text-[16px]">{live.status === "pending" ? t("Waiting for him to accept") : live.status === "in_chair" ? t("You're in the chair") : t("#{n} in line", { n: live.pos ?? "–" })}</b></span>
          <span className="flip text-[20px]" aria-hidden>→</span>
        </Link>
      )}
      <section className="relative mt-2 h-[200px] overflow-hidden rounded-[20px] bg-cover bg-center" style={{ backgroundImage: `linear-gradient(${dirDeg}, rgba(20,16,12,.85), rgba(20,16,12,.15)), url(/img/hero.jpg)` }}>
        <div className="absolute bottom-5 left-5 right-5 text-white" style={{ textShadow: "0 1px 8px rgba(0,0,0,.4)" }}>
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-tight">{t("Skip the wait")}<br />{t("at the barber.")}</h1>
          <p className="mt-2 text-[14px] text-white/85">{t("Join your barber's queue from your phone. Walk in when it's your turn.")}</p>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px]">
        {["Pick an open shop", "Choose barber & service", "Get your place in line"].map((label, i) => (
          <div key={label} className="card px-2 py-3"><div className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#f8ebe0] text-[12px] font-bold text-[#9a5f31]">{i + 1}</div>{t(label)}</div>
        ))}
      </div>

      <div className="card mt-3 flex items-center gap-3 px-4 py-3 text-[14px]">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute h-full w-full animate-ping rounded-full bg-[#2e7d4f] opacity-60" /><span className="h-2.5 w-2.5 rounded-full bg-[#2e7d4f]" /></span>
        <span>{t("{n} people in queues right now · {f} barbers free", { n: barbers.reduce((n, b) => n + b.waiting_count + (b.in_chair ? 1 : 0), 0), f: barbers.filter((b) => b.accepting && !b.in_chair && !b.waiting_count).length })}</span>
      </div>

      <div className="mt-6 mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">{t("Barbershops near you")}</h2>
        <span className="text-[13px] font-semibold text-[#9a5f31]">{t("Open first")}</span>
      </div>

      <div className="flex flex-col gap-3">
        {shops.map((s) => {
          const body = (
            <div className={`card overflow-hidden ${s.is_open ? "" : "opacity-60"}`}>
              <div className="h-[120px] bg-cover bg-center" style={{ backgroundImage: `url(${s.photo_url})`, filter: s.is_open ? undefined : "grayscale(1)" }} />
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="font-semibold">{t(s.name)}</div>
                  <div className="truncate text-[13px] muted">{t(s.location_text ?? "")} · {t("{n} barbers", { n: count(s.id) })}</div>
                </div>
                {s.is_open ? (
                  <span className={`chip ${free(s.id) ? "chip-free" : "chip-busy"}`}>{free(s.id) ? t("{n} free now", { n: free(s.id) }) : t("All busy")}</span>
                ) : <span className="chip chip-gray">{t("Closed")}</span>}
              </div>
            </div>
          );
          return s.is_open ? <Link key={s.id} href={`/shop/${s.id}`}>{body}</Link> : <div key={s.id}>{body}</div>;
        })}
        {!shops.length && <div className="card h-[180px] animate-pulse" />}
      </div>
      <Tour open={tour.open} close={tour.close} />
      <p className="mt-8 text-center text-[12px] muted">{t("No payment in the app — you pay at the salon after your cut.")}</p>
    </main>
  );
}
