"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase, friendlyError, type Barber, type Service, type Shop } from "@/lib/supabase";
import { TopBar } from "@/components/Header";
import { Avatar } from "@/components/BarberStatus";
import { useT } from "@/lib/i18n";

type B = Barber & { active: boolean };

export default function OwnerPage() {
  const { t } = useT();
  const [shop, setShop] = useState<Shop | null>(null);
  const [uid, setUid] = useState("");
  const [team, setTeam] = useState<B[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState("");
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous) { setReady(true); return; }
    setUid(user.id);
    const { data: s } = await supabase.from("shops").select("*").eq("owner_id", user.id).limit(1).maybeSingle();
    setShop(s); setReady(true);
    if (!s) return;
    const { data: b } = await supabase.from("barbers").select("*").eq("shop_id", s.id).eq("active", true).order("chair_no");
    setTeam(b ?? []);
    const { data: sv } = await supabase.from("services").select("*").in("barber_id", (b ?? []).map((x) => x.id)).order("price");
    setServices(sv ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function rpc(fn: string, args: Record<string, unknown>) {
    setMsg("");
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setMsg(friendlyError(error, t)); return null; }
    load(); return data;
  }
  async function invite() {
    if (!shop) return;
    const tok = await rpc("create_invite", { p_shop: shop.id });
    if (tok) setLink(`${location.origin}/join/${tok}`);
  }

  if (!ready) return <main><TopBar title="My shop" back="/barber" /><div className="card h-[300px] animate-pulse" /></main>;
  if (!shop) return <main><TopBar title="My shop" back="/barber" /><div className="card p-5 text-[14px] muted">{t("Sign in as a shop owner first.")} <Link className="font-semibold text-[#9a5f31]" href="/barber">{t("Sign in")}</Link></div></main>;
  const me = team.find((b) => b.user_id === uid);

  return (
    <main>
      <TopBar title="My shop" back="/barber" />
      <div className="card flex items-center justify-between p-4">
        <div><div className="text-[17px] font-bold">{t(shop.name)}</div><div className="text-[12px] muted">📍 {t(shop.location_text ?? "")}</div></div>
        <span className={`chip ${shop.is_open ? "chip-free" : "chip-gray"}`}>{shop.is_open ? t("Open") : t("Closed")}</span>
      </div>

      <div className="card mt-4 p-4">
        <div className="text-[16px] font-semibold">{t("Invite a barber")}</div>
        <p className="mt-1 text-[13px] muted">{t("The link works once and expires in 24 hours.")}</p>
        {link ? (
          <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#efebe6] p-2 ps-3">
            <span className="flex-1 truncate text-[13px] font-semibold" dir="ltr">{link}</span>
            <button className="chip chip-tan h-9 px-3" onClick={() => { navigator.clipboard?.writeText(link).catch(() => {}); setMsg(t("Link copied")); }}>{t("Copy")}</button>
          </div>
        ) : <button className="btn btn-dark mt-3 h-11" onClick={invite}>🔗 {t("Create invite link")}</button>}
      </div>

      <div className="card mt-4 flex items-center justify-between p-4">
        <div><div className="text-[15px] font-semibold">{t("I also cut hair")}</div><div className="text-[12px] muted">{t("Customers can request me too")}</div></div>
        <button role="switch" aria-checked={!!me} aria-label={t("I also cut hair")} onClick={() => rpc("set_owner_barber", { p_shop: shop.id, p_on: !me })}
          className={`relative h-8 w-14 rounded-full ${me ? "bg-[#1e1d1b]" : "bg-[#d9d4cd]"}`}><span className={`absolute top-1 h-6 w-6 rounded-full ${me ? "end-1 bg-[#c8a986]" : "start-1 bg-white"}`} /></button>
      </div>

      {msg && <p className="mt-3 rounded-xl bg-[#f8ebe0] p-3 text-[14px] text-[#6b4a2e]">{msg}</p>}

      <h2 className="mt-6 mb-2 text-[13px] font-semibold uppercase tracking-wide muted">{t("Team · {n}", { n: team.length })}</h2>
      <div className="flex flex-col gap-3">
        {team.map((b) => (
          <div key={b.id} className="card p-4">
            <button className="flex w-full items-center gap-3 text-start" onClick={() => setOpen(open === b.id ? null : b.id)} aria-expanded={open === b.id}>
              <Avatar src={b.photo_url} size={44} />
              <div className="flex-1"><div className="font-semibold">{t(b.name)}{b.user_id === uid ? ` · ${t("you")}` : ""}</div><div className="text-[12px] muted">{t("Chair {n}", { n: b.chair_no ?? "" })} · {t("{n} cuts", { n: b.completed_count })} · ★ {Number(b.rating_avg).toFixed(1)} · {b.slots} {t("slots")}</div></div>
              <span className="text-[#a19c95]">{open === b.id ? "▲" : "▼"}</span>
            </button>
            {open === b.id && (
              <div className="mt-3 border-t border-[var(--line)] pt-3">
                <div className="mb-2 text-[12px] font-semibold muted">{t("Prices (MRU)")}</div>
                {services.filter((s) => s.barber_id === b.id).map((s) => (
                  <label key={s.id} className="flex h-12 items-center gap-3">
                    <span className="flex-1 text-[14px]">{t(s.name)}</span>
                    <input type="number" min={0} step={10} defaultValue={s.price} className="field h-10 text-end" style={{ width: 96 }}
                      onBlur={(e) => { const v = parseInt(e.target.value, 10); if (!isNaN(v) && v !== s.price) rpc("set_price", { p_service: s.id, p_price: v }); }} aria-label={t(s.name)} />
                  </label>
                ))}
                {b.user_id !== uid && (
                  <button className="btn btn-red mt-3 h-11" onClick={() => { if (window.confirm?.(t("Remove {name} from the shop?", { name: t(b.name) })) !== false) rpc("remove_barber", { p_barber: b.id }); }}>🗑 {t("Remove from shop")}</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
