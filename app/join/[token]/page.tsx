"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase, friendlyError } from "@/lib/supabase";
import { Logo } from "@/components/Header";
import { useT } from "@/lib/i18n";

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { t } = useT();
  const [info, setInfo] = useState<{ shop: string; valid: boolean; expires_at: string } | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { supabase.rpc("invite_info", { p_token: token }).then(({ data }) => setInfo(data ?? null)); }, [token]);

  async function join() {
    setBusy(true); setMsg("");
    await supabase.auth.signOut();
    let { error } = await supabase.auth.signUp({ email, password });
    if (error && /registered/i.test(error.message)) ({ error } = await supabase.auth.signInWithPassword({ email, password }));
    if (error) { setMsg(error.message); setBusy(false); return; }
    const r = await supabase.rpc("accept_invite", { p_token: token, p_name: name });
    if (r.error) { setMsg(friendlyError(r.error, t)); setBusy(false); return; }
    router.push("/barber");
  }

  const hours = info ? Math.max(0, Math.round((new Date(info.expires_at).getTime() - Date.now()) / 3600000)) : 0;
  return (
    <main>
      <div className="flex h-16 items-center"><Logo /></div>
      <div className="card mt-2 p-5">
        <span className="chip chip-tan">🔗 {t("Invitation")}</span>
        {info === undefined && <div className="mt-4 h-24 animate-pulse rounded-xl bg-[#efebe6]" />}
        {info === null && <p className="mt-4 text-[15px]">{t("This invite link has expired or was already used.")}</p>}
        {info && !info.valid && <p className="mt-4 text-[15px]">{t("This invite link has expired or was already used.")}</p>}
        {info && info.valid && (
          <>
            <h1 className="mt-3 text-[24px] font-bold tracking-tight">{t("Join {shop}", { shop: t(info.shop) })}</h1>
            <p className="mt-1 text-[13px] muted">{t("Single use · expires in {h} h", { h: hours })}</p>
            <div className="mt-4 flex flex-col gap-3">
              <input className="field" placeholder={t("Your name")} value={name} onChange={(e) => setName(e.target.value)} aria-label={t("Your name")} />
              <input className="field" type="email" placeholder="Email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
              <input className="field" type="password" placeholder={t("Password")} value={password} onChange={(e) => setPassword(e.target.value)} aria-label={t("Password")} />
              <button className="btn btn-dark" disabled={busy || name.trim().length < 2 || !email.includes("@") || password.length < 6} onClick={join}>{busy ? "…" : t("Create barber account")}</button>
              <p className="text-[12px] muted">{t("The shop owner sets your prices.")}</p>
              {msg && <p className="text-[14px] text-[#a63a33]">{msg}</p>}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
