"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import type { Notify } from "./dashboard";

export function Security({ email, enabled, notify }: { email: string; enabled: boolean; notify: Notify }) {
  const [on, setOn] = useState(enabled);
  const [setup, setSetup] = useState<{ qr: string; key: string; codes: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = (work: (data: FormData) => Promise<{ status: number } | null | undefined>) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      const error = await work(new FormData(form));
      if (error) notify(error.status === 429 ? "অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পর করুন" : "পাসওয়ার্ড বা কোড সঠিক নয়", true);
      else form.reset();
    } catch { notify("ইন্টারনেট সংযোগ দেখুন", true); }
    setBusy(false);
  };

  const changePassword = run(async (data) => {
    const newPassword = String(data.get("next"));
    if (newPassword !== data.get("again")) { notify("নতুন পাসওয়ার্ড দুইবার একরকম হয়নি", true); return; }
    const { error } = await authClient.changePassword({ currentPassword: String(data.get("current")), newPassword, revokeOtherSessions: true });
    if (!error) notify("পাসওয়ার্ড বদলেছে, অন্য সব device লগআউট হয়েছে");
    return error;
  });
  const start = run(async (data) => {
    const { data: result, error } = await authClient.twoFactor.enable({ password: String(data.get("password")) });
    if (error || !result || !("totpURI" in result)) return error ?? { status: 400 };
    const { toDataURL } = await import("qrcode");
    setSetup({ qr: await toDataURL(result.totpURI, { margin: 1, width: 220 }), key: new URL(result.totpURI).searchParams.get("secret") ?? "", codes: result.backupCodes });
  });
  const confirmCode = run(async (data) => {
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(data.get("code")).trim() });
    if (!error) { setOn(true); setSetup(null); notify("2FA চালু হয়েছে"); }
    return error;
  });
  const disable = run(async (data) => {
    const { error } = await authClient.twoFactor.disable({ password: String(data.get("password")) });
    if (!error) { setOn(false); notify("2FA বন্ধ হয়েছে"); }
    return error;
  });

  const box = "flex flex-col gap-4 rounded-2xl border border-line bg-page-card p-5";
  const password = (name: string, label: string, complete: string, min?: number) => (
    <label className="text-[15px]">{label}<input className="field mt-1" name={name} type="password" autoComplete={complete} minLength={min} maxLength={128} required /></label>
  );
  return (
    <div className="grid max-w-[900px] grid-cols-1 gap-5">
      <p className="text-muted">লগইন: {email}</p>
      <div className={box}>
        <h2 className="font-heading text-[20px]">2FA (দুই ধাপের লগইন): <span className={on ? "text-flame-deep" : "text-alert"}>{on ? "চালু" : "বন্ধ"}</span></h2>
        <p className="text-[15px] text-muted">চালু থাকলে পাসওয়ার্ড ফাঁস হলেও ফোনের কোড ছাড়া কেউ ঢুকতে পারবে না। চালু রাখা উচিত।</p>
        {setup ? (
          <form onSubmit={confirmCode} className="flex flex-col gap-4">
            <p>১। Google Authenticator দিয়ে QR scan করুন:</p>
            <img src={setup.qr} alt="2FA QR code" width={220} height={220} className="rounded-lg" />
            <p className="break-all text-[15px] text-muted">অথবা key লিখুন: {setup.key}</p>
            <div>২। এই backup code গুলো নিরাপদ জায়গায় রাখুন। ফোন হারালে এগুলো দিয়ে ঢুকবেন:<div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-page p-3 font-mono text-sm">{setup.codes.map((c) => <span key={c}>{c}</span>)}</div></div>
            <label className="text-[15px]">৩। অ্যাপের ৬ ডিজিটের কোড<input className="field mt-1" name="code" inputMode="numeric" pattern="\d{6}" autoComplete="one-time-code" required /></label>
            <button className="main-btn self-start" disabled={busy}>চালু করুন</button>
          </form>
        ) : (
          <form onSubmit={on ? disable : start} className="flex flex-col gap-4">
            {password("password", "বর্তমান পাসওয়ার্ড", "current-password")}
            <button className={`${on ? "small-btn" : "main-btn"} self-start`} disabled={busy}>{on ? "2FA বন্ধ করুন" : "2FA চালু করুন"}</button>
          </form>
        )}
      </div>
      <form onSubmit={changePassword} className={box}>
        <h2 className="font-heading text-[20px]">পাসওয়ার্ড বদলান</h2>
        {password("current", "বর্তমান পাসওয়ার্ড", "current-password")}
        {password("next", "নতুন পাসওয়ার্ড (কমপক্ষে ১২ অক্ষর)", "new-password", 12)}
        {password("again", "নতুন পাসওয়ার্ড আবার", "new-password", 12)}
        <button className="main-btn self-start" disabled={busy}>বদলান</button>
      </form>
    </div>
  );
}
