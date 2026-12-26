"use client";
import { useState, type FormEvent } from "react";
import type { SettingsView } from "@/lib/settings";
import { api, message } from "./api";
import type { Notify } from "./dashboard";

export function Settings({ initial, notify, onSaved }: { initial: SettingsView; notify: Notify; onSaved: () => void }) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(event.currentTarget)].filter(([, v]) => String(v).trim()));
    if (!Object.keys(values).length) return;
    setBusy(true);
    try {
      setView(await api<SettingsView>("settings", { method: "PUT", json: values }));
      onSaved();
      notify("সেভ হয়েছে");
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }
  const box = "flex flex-col gap-4 rounded-2xl border border-line bg-page-card p-5";
  return (
    <div className="grid max-w-[900px] grid-cols-1 gap-5">
      <form onSubmit={submit} className={box}>
        <h2 className="font-heading text-[20px]">WhatsApp গ্রুপ</h2>
        <label className="text-[15px]">গ্রুপের লিংক<input className="field mt-1" name="whatsappUrl" type="url" placeholder="https://chat.whatsapp.com/..." defaultValue={view.whatsappUrl} required /></label>
        <p className="text-[15px] text-muted">শুধু ফর্ম সাবমিট করলেই customer এই লিংক পাবে।</p>
        <button className="main-btn self-start" disabled={busy}>সেভ করুন</button>
      </form>
    </div>
  );
}
