"use client";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export function Login() {
  const [step, setStep] = useState<"password" | "code">("password");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      let failed: { status: number } | null;
      if (step === "password") {
        const result = await authClient.signIn.email({ email: get("email"), password: String(data.get("password")) });
        failed = result.error;
        if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) {
          setStep("code");
          setBusy(false);
          return;
        }
      } else {
        const code = get("code");
        const result = /^\d{6}$/.test(code)
          ? await authClient.twoFactor.verifyTotp({ code })
          : await authClient.twoFactor.verifyBackupCode({ code });
        failed = result.error;
      }
      if (!failed) return location.reload();
      setError(failed.status === 429 ? "অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।"
        : failed.status >= 500 ? "সার্ভারে সমস্যা হয়েছে।"
        : step === "password" ? "ইমেইল বা পাসওয়ার্ড ভুল।" : "কোড সঠিক নয়।");
    } catch {
      setError("ইন্টারনেট সংযোগ দেখুন।");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 rounded-2xl border border-line bg-page-card p-6">
        <h1 className="font-heading text-[26px]">অ্যাডমিন লগইন</h1>
        {step === "password" ? (
          <>
            <label className="text-[15px]">ইমেইল<input className="field mt-1" name="email" type="email" autoComplete="username" required /></label>
            <label className="text-[15px]">পাসওয়ার্ড<input className="field mt-1" name="password" type="password" autoComplete="current-password" required /></label>
          </>
        ) : (
          <label key="code" className="text-[15px]">Authenticator অ্যাপের কোড (অথবা backup code)<input className="field mt-1" name="code" autoComplete="one-time-code" autoFocus required /></label>
        )}
        {error && <p role="alert" className="text-[15px] text-alert">{error}</p>}
        <button className="main-btn" disabled={busy}>{busy ? "অপেক্ষা করুন…" : "লগইন"}</button>
      </form>
    </main>
  );
}
