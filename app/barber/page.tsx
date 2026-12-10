"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, friendlyError, type Barber, type Request, type Service, type Shop } from "@/lib/supabase";
import { Logo } from "@/components/Header";
import { Avatar } from "@/components/BarberStatus";
import { useGrace, mmss } from "@/components/Countdown";
import { useT } from "@/lib/i18n";

export default function BarberDashboard() {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Barber | null>(null);
  const [reqs, setReqs] = useState<Request[]>([]);
  const [services, setServices] = useState<Record<string, Service>>({});
  const [email, setEmail] = useState("barber@miqass.demo");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [shop, setShop] = useState<Shop & { owner_id: string | null } | null>(null);
  const [uid, setUid] = useState("");
  const { t } = useT();

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous) { setMe(null); setReady(true); return; }
    const { data: b } = await supabase.from("barbers").select("*").eq("user_id", user.id).maybeSingle();
    setMe(b); setReady(true); setUid(user.id);
    if (!b) return;
    supabase.from("shops").select("*").eq("id", b.shop_id).single().then(({ data }) => setShop(data));
    const [r, s] = await Promise.all([
      supabase.from("requests").select("*").eq("barber_id", b.id).in("status", ["pending", "accepted", "in_chair"]).order("created_at"),
      supabase.from("services").select("*").eq("barber_id", b.id),
    ]);
    setReqs(r.data ?? []);
    setServices(Object.fromEntries((s.data ?? []).map((x) => [x.id, x])));
  }, []);

  useEffect(() => {
    load();
    const ch = supabase.channel("barber-dash")
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  async function login() {
    setMsg("");
    await supabase.auth.signOut();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg(error.message); else load();
  }
  async function act(fn: string, id: string) {
    setMsg("");
    const { error } = await supabase.rpc(fn, { p_id: id });
    if (error) setMsg(friendlyError(error, t)); else load();
  }
  async function toggle() {
    if (!me) return;
    await supabase.from("barbers").update({ accepting: !me.accepting }).eq("id", me.id);
    load();
  }

  async function toggleShop() {
    if (!shop) return;
    const { error } = await supabase.from("shops").update({ is_open: !shop.is_open }).eq("id", shop.id);
    if (error) setMsg(error.message); else setShop({ ...shop, is_open: !shop.is_open });
  }

  if (!ready) return <main><div className="h-16" /><div className="card h-[300px] animate-pulse" /></main>;

  if (!me)
    return (
      <main>
        <div className="flex h-16 items-center"><Logo /></div>
        <div className="card mt-4 p-5">
          <h1 className="text-[22px] font-bold">{t("Barber sign in")}</h1>
          <p className="mt-1 text-[13px] muted">{t("See your requests and run your queue live.")}</p>
          <div className="mt-4 flex flex-col gap-3">
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
            <input className="field" type="password" placeholder={t("Password")} value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Password" />
            <button className="btn btn-dark" onClick={login}>{t("Sign in")}</button>
            <button className="btn btn-soft" onClick={async () => { setMsg(""); await supabase.auth.signOut(); const { error } = await supabase.auth.signInWithPassword({ email: "barber@miqass.demo", password: "Miqass2026!" }); if (error) setMsg(error.message); else load(); }}>{t("Use demo account")}</button>
            {msg && <p className="text-[14px] text-[#a63a33]">{msg}</p>}
            <p className="text-[12px] muted">Demo: barber@miqass.demo / Miqass2026!</p>
          </div>
        </div>
      </main>
    );

  const pending = reqs.filter((r) => r.status === "pending");
  const queue = reqs.filter((r) => r.status === "accepted").sort((a, b) => (a.accepted_at ?? "").localeCompare(b.accepted_at ?? ""));
  const current = reqs.find((r) => r.status === "in_chair");
  const svc = (r: Request) => services[r.service_id];

  return (
    <main>
      <div className="flex h-20 items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar src={me.photo_url} size={48} />
          <div><div className="text-[18px] font-bold">{t(me.name)}</div><div className="text-[12px] muted">{t("Chair {n} · {q}/{s} in queue", { n: me.chair_no ?? "", q: queue.length, s: me.slots })}</div></div>
        </div>
        <button onClick={toggle} className={`chip h-9 px-4 text-[13px] ${me.accepting ? "chip-free" : "chip-gray"}`}>{me.accepting ? `● ${t("Taking requests")}` : t("Paused")}</button>
      </div>
      {shop && shop.owner_id === uid && (
        <div className="card mb-4 flex items-center justify-between p-4">
          <div><div className="text-[15px] font-semibold">{t(shop.name)} · <a href="/owner" className="text-[13px] text-[#9a5f31] underline">{t("Manage my shop")}</a></div><div className="text-[12px] muted">{t("You own this shop · customers see it {state}", { state: t(shop.is_open ? "open" : "closed") })}</div></div>
          <button onClick={toggleShop} role="switch" aria-checked={shop.is_open} aria-label="Shop open" className={`relative h-8 w-14 rounded-full ${shop.is_open ? "bg-[#1e1d1b]" : "bg-[#d9d4cd]"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full transition-all ${shop.is_open ? "right-1 bg-[#c8a986]" : "left-1 bg-white"}`} />
          </button>
        </div>
      )}
      {msg && <p className="mb-3 rounded-xl bg-[#fbe5e3] p-3 text-[14px] text-[#a63a33]">{msg}</p>}

      <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide muted">{t("Now")}</h2>
      {current ? (
        <div className="card p-4">
          <div className="flex items-center justify-between"><div><div className="font-semibold">{current.customer_name}</div><div className="text-[13px] muted">{t(svc(current)?.name ?? "")} · {svc(current)?.price} {t("MRU")}</div></div><span className="chip chip-busy">{t("In the chair")}</span></div>
          <button className="btn btn-dark mt-3 h-11" onClick={() => act("finish_request", current.id)}>✓ {t("Finish")}</button>
        </div>
      ) : <div className="card p-4 text-[14px] muted">{t("Chair is free. Start the next client.")}</div>}

      <h2 className="mt-5 mb-2 text-[13px] font-semibold uppercase tracking-wide muted">{t("New requests · {n}", { n: pending.length })}</h2>
      <div className="flex flex-col gap-3">
        {pending.map((r) => (
          <div key={r.id} className="card p-4 shadow-[inset_0_0_0_1.5px_#ecdcf5]">
            <div className="flex items-center justify-between"><div><div className="font-semibold">{r.customer_name}</div><div className="text-[13px] muted">{t(svc(r)?.name ?? "")} · {svc(r)?.price} {t("MRU")} · <span dir="ltr">{r.phone}</span></div></div><span className="chip chip-new">{t("New")}</span></div>
            <div className="mt-3 flex gap-2"><button className="btn btn-soft h-10 text-[14px]" onClick={() => act("decline_request", r.id)}>{t("Decline")}</button><button className="btn btn-dark h-10 text-[14px]" onClick={() => act("accept_request", r.id)}>{t("Accept")}</button></div>
          </div>
        ))}
        {!pending.length && <div className="card p-4 text-[14px] muted">{t("No new requests. They appear here instantly.")}</div>}
      </div>

      <h2 className="mt-5 mb-2 text-[13px] font-semibold uppercase tracking-wide muted">{t("Waiting · {n} of {s}", { n: queue.length, s: me.slots })}</h2>
      <div className="card px-4 py-1">
        {queue.map((r, i) => (
          <div key={r.id} className="flex h-[56px] items-center gap-3 border-b border-[var(--line)] last:border-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f8ebe0] text-[12px] font-bold text-[#9a5f31]">{i + 1}</span>
            <div className="flex-1"><div className="text-[15px] font-semibold">{r.customer_name}</div><div className="text-[12px] muted">{t(svc(r)?.name ?? "")}</div></div>
            {i === 0 && <TurnBadge r={r} />}
            {i === 0 && !r.turn_at && <button className="chip chip-gray h-8 px-3" onClick={async () => { const { error } = await supabase.rpc("call_next", { p_barber: me.id }); if (error) setMsg(friendlyError(error, t)); else load(); }}>📣 {t("Call")}</button>}
            {i === 0 && !current && <button className="chip chip-tan h-8 px-3" onClick={() => act("start_request", r.id)}>✂ {t("Start")}</button>}
          </div>
        ))}
        {Array.from({ length: Math.max(0, me.slots - queue.length) }).map((_, i) => (
          <div key={`f${i}`} className="flex h-[48px] items-center gap-3 border-b border-[var(--line)] text-[13px] text-[#a19c95] last:border-0"><span className="h-7 w-7 rounded-full border-[1.5px] border-dashed border-[#d9d4cd]" />{t("Free slot")}</div>
        ))}
      </div>
      <button className="mt-6 w-full text-center text-[13px] muted" onClick={async () => { await supabase.auth.signOut(); load(); }}>{t("Sign out")}</button>
    </main>
  );
}

function TurnBadge({ r }: { r: Request }) {
  const { t } = useT();
  const left = useGrace(r.turn_at);
  if (left === null) return null;
  if (left > 0) return <span className="chip chip-busy">{t("Called · {t}", { t: mmss(left) })}</span>;
  return (
    <button className="chip chip-red h-8 px-3" onClick={async () => { await supabase.rpc("skip_request", { p_id: r.id }); }}>{t("Missed · Skip")}</button>
  );
}
