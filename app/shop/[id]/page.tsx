"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase, type Shop, type Barber } from "@/lib/supabase";
import { TopBar } from "@/components/Header";
import { Avatar, BarberStatus } from "@/components/BarberStatus";
import { useT } from "@/lib/i18n";

export default function ShopPage() {
  const { id } = useParams<{ id: string }>();
  const [shop, setShop] = useState<Shop | null>(null);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const { t } = useT();

  useEffect(() => {
    const load = async () => {
      const [s, b] = await Promise.all([
        supabase.from("shops").select("*").eq("id", id).single(),
        supabase.from("barbers").select("*").eq("active", true).eq("shop_id", id).order("chair_no"),
      ]);
      setShop(s.data); setBarbers(b.data ?? []);
    };
    load();
    const ch = supabase.channel(`shop-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "barbers", filter: `shop_id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  return (
    <main>
      <TopBar title="Barbershop" />
      <div className="card overflow-hidden">
        <div className="h-[170px] bg-cover bg-center" style={{ backgroundImage: shop ? `url(${shop.photo_url})` : undefined }} />
        <div className="p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-[22px] font-bold tracking-tight">{shop ? t(shop.name) : " "}</h1>
            {shop && <span className={`chip ${shop.is_open ? "chip-free" : "chip-gray"}`}>{shop.is_open ? t("Open") : t("Closed")}</span>}
          </div>
          <p className="mt-1 text-[13px] muted">📍 {t(shop?.location_text ?? "")}</p>
        </div>
      </div>
      <div className="mt-6 mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">{t("Barbers")}</h2>
        <span className="text-[13px] muted">{t("Tap one to book · live")}</span>
      </div>
      <div className="flex flex-col gap-3">
        {barbers.map((b) => {
          const ring = !b.accepting ? "off" : b.in_chair || b.waiting_count ? "busy" : "free";
          const row = (
            <div className={`card flex items-center gap-3 p-4 ${b.accepting ? "" : "opacity-60"}`}>
              <Avatar src={b.photo_url} ring={ring} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{t(b.name)}</div>
                <div className="text-[12px] muted">{t("Chair {n}", { n: b.chair_no ?? "" })} · ★ {Number(b.rating_avg).toFixed(1)} · {t("{n} cuts", { n: b.completed_count })}</div>
              </div>
              <BarberStatus b={b} />
            </div>
          );
          return b.accepting && shop?.is_open ? <Link key={b.id} href={`/b/${b.id}`}>{row}</Link> : <div key={b.id}>{row}</div>;
        })}
      </div>
    </main>
  );
}
