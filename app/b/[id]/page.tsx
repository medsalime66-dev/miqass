"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase, ensureSession, friendlyError, type Barber, type Service, type Shop } from "@/lib/supabase";
import { TopBar } from "@/components/Header";
import { Avatar, BarberStatus } from "@/components/BarberStatus";
import { useT } from "@/lib/i18n";

export default function BarberPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [b, setB] = useState<Barber | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [pick, setPick] = useState<string>("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { t } = useT();

  useEffect(() => {
    ensureSession().catch(() => {});
    try { setName(localStorage.getItem("miqass:name") ?? ""); setPhone(localStorage.getItem("miqass:phone") ?? ""); } catch {}
    const load = async () => {
      const { data: bb } = await supabase.from("barbers").select("*").eq("id", id).single();
      setB(bb);
      if (bb) {
        const [s, sv] = await Promise.all([
          supabase.from("shops").select("*").eq("id", bb.shop_id).single(),
          supabase.from("services").select("*").eq("barber_id", id).order("price"),
        ]);
        setShop(s.data); setServices(sv.data ?? []);
        setPick((p) => p || sv.data?.find((x) => x.name === "Haircut & beard")?.id || sv.data?.[0]?.id || "");
      }
    };
    load();
    const ch = supabase.channel(`barber-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "barbers", filter: `id=eq.${id}` }, (p) => setB(p.new as Barber))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  const service = services.find((s) => s.id === pick);

  async function send() {
    setErr(""); setBusy(true);
    try {
      await ensureSession();
      try { localStorage.setItem("miqass:name", name); localStorage.setItem("miqass:phone", phone); } catch {}
      const { error } = await supabase.rpc("create_request", { p_barber: id, p_service: pick, p_name: name, p_phone: phone });
      if (error) throw error;
      router.push("/queue");
    } catch (e) { setErr(friendlyError(e as { message?: string }, t)); setBusy(false); }
  }

  if (!b) return <main><TopBar title="Barber" /><div className="card h-[300px] animate-pulse" /></main>;
  const ring = b.in_chair || b.waiting_count ? "busy" : "free";

  return (
    <main>
      <TopBar title="Barber" back={`/shop/${b.shop_id}`} />
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <Avatar src={b.photo_url} size={84} ring={ring} />
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-tight">{t(b.name)}</h1>
            <p className="text-[13px] muted">{t("Chair {n}", { n: b.chair_no ?? "" })} · {t(shop?.name ?? "")}</p>
            <div className="mt-2"><BarberStatus b={b} /></div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 border-t border-[var(--line)] pt-4 text-center">
          <div><div className="text-[20px] font-bold">{b.completed_count}</div><div className="text-[12px] muted">{t("Accepted")}</div></div>
          <div><div className="text-[20px] font-bold">★ {Number(b.rating_avg).toFixed(1)}</div><div className="text-[12px] muted">{t("Rating")}</div></div>
          <div><div className="text-[20px] font-bold">{b.waiting_count}<span className="text-[14px] muted">/{b.slots}</span></div><div className="text-[12px] muted">{t("In queue")}</div></div>
        </div>
        <p className="mt-4 text-[13px] muted">📍 {t(shop?.location_text ?? "")}</p>
      </div>

      <h2 className="mt-6 mb-3 text-[17px] font-semibold">{t("Choose a service")} <span className="text-[13px] font-normal muted">· {t("{name}'s prices", { name: t(b.name).split(" ")[0] })}</span></h2>
      <div className="card px-4 py-1">
        {services.map((s) => (
          <label key={s.id} className="flex h-[52px] cursor-pointer items-center gap-3 border-b border-[var(--line)] last:border-0">
            <input type="radio" name="svc" className="h-5 w-5 accent-[#1e1d1b]" checked={pick === s.id} onChange={() => setPick(s.id)} />
            <span className={`flex-1 ${pick === s.id ? "font-semibold" : ""}`}>{t(s.name)}</span>
            <span className="font-semibold">{s.price} <span className="text-[12px] muted">{t("MRU")}</span></span>
          </label>
        ))}
      </div>

      <h2 className="mt-6 mb-3 text-[17px] font-semibold">{t("Your details")}</h2>
      <div className="flex flex-col gap-3">
        <input className="field" placeholder={t("Your name")} value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
        <input className="field" placeholder={t("Phone, e.g. 30 50 04 40")} dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Phone number" />
        <p className="text-[12px] muted">🔒 {t("Only {name}'s shop sees your name and number. Other customers never do.", { name: t(b.name).split(" ")[0] })}</p>
      </div>

      {err && <p className="mt-4 rounded-xl bg-[#fbe5e3] p-3 text-[14px] text-[#a63a33]">{err}</p>}
      <div className="mt-5 flex items-center justify-between text-[15px]">
        <b>{t("Total: {n} MRU", { n: service?.price ?? 0 })}</b><span className="text-[13px] font-semibold text-[#9a5f31]">{t("Pay at the salon")}</span>
      </div>
      <button className="btn btn-dark mt-3" disabled={busy || !pick || name.trim().length < 2 || phone.replace(/\D/g, "").length < 8} onClick={send}>
        {busy ? t("Sending…") : t("Send request to {name}", { name: t(b.name).split(" ")[0] })}
      </button>
      <p className="mt-2 text-center text-[12px] muted">{t("He accepts or declines. You can be in one queue at a time.")}</p>
    </main>
  );
}
