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

  async function saveMeta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    const pixelId = String(data.get("pixelId")).trim(), capiToken = String(data.get("capiToken")).trim();
    setBusy(true);
    try {
      const saved = await api<SettingsView>("settings", { method: "PUT", json: { pixelId, ...(capiToken && { capiToken }) } });
      setView(saved);
      (form.elements.namedItem("capiToken") as HTMLInputElement).value = "";
      if (saved.pixelId && !saved.hasToken) notify("Pixel সেভ হয়েছে। এবার এই Pixel-এর Access Token দিন", true);
      else notify("সেভ হয়েছে");
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }

  async function testMeta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await api("meta-test", { method: "POST", json: { code: new FormData(event.currentTarget).get("code") } });
      notify("Meta টেস্ট ইভেন্ট পেয়েছে। Test Events ট্যাবে দেখুন");
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }
  async function saveBrevo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("brevoKey") as HTMLInputElement;
    setBusy(true);
    try {
      setView(await api<SettingsView>("settings", { method: "PUT", json: { brevoKey: field.value.trim() } }));
      field.value = "";
      notify("সেভ হয়েছে");
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }
  const ready = view.pixelId && view.hasToken;
  const box = "flex flex-col gap-4 rounded-2xl border border-line bg-page-card p-5";
  return (
    <div className="grid max-w-[900px] grid-cols-1 gap-5">
      <form onSubmit={submit} className={box}>
        <h2 className="font-heading text-[20px]">WhatsApp গ্রুপ</h2>
        <label className="text-[15px]">গ্রুপের লিংক<input className="field mt-1" name="whatsappUrl" type="url" placeholder="https://chat.whatsapp.com/..." defaultValue={view.whatsappUrl} required /></label>
        <p className="text-[15px] text-muted">শুধু ফর্ম সাবমিট করলেই customer এই লিংক পাবে।</p>
        <button className="main-btn self-start" disabled={busy}>সেভ করুন</button>
      </form>
      <section className={box}>
        <h2 className="font-heading text-[20px]">Meta Pixel ও Conversions API</h2>
        <p className={`font-semibold ${ready ? "text-soft" : "text-alert"}`}>{ready ? "✓ Pixel ও Conversions API দুটোই চালু" : view.pixelId ? "⚠ শুধু Pixel চালু। Access Token দেওয়া হয়নি" : "বন্ধ আছে"}</p>
        <form onSubmit={saveMeta} className="flex flex-col gap-4">
          <label className="text-[15px]">Pixel ID (Dataset ID)<input className="field mt-1" name="pixelId" inputMode="numeric" autoComplete="off" placeholder="123456789012345" defaultValue={view.pixelId} /></label>
          <label className="text-[15px]">Conversions API Access Token<input className="field mt-1" name="capiToken" type="password" autoComplete="new-password" placeholder={view.hasToken ? "সেভ করা আছে। বদলাতে চাইলে নতুনটা দিন" : "EAA..."} /></label>
          <p className="text-[15px] text-muted">ফর্ম ঠিকভাবে জমা হলেই Lead ইভেন্ট যায়। Pixel ID খালি করে সেভ করলে সব বন্ধ হবে।</p>
          <button className="main-btn self-start" disabled={busy}>সেভ করুন</button>
        </form>
        {ready && (
          <form onSubmit={testMeta} className="flex flex-col gap-3 border-t border-line pt-4">
            <label className="text-[15px]">Test code (Events Manager → Test Events)<input className="field mt-1" name="code" autoComplete="off" placeholder="TEST12345" required /></label>
            <button className="small-btn self-start" disabled={busy}>টেস্ট ইভেন্ট পাঠান</button>
          </form>
        )}
      </section>
      <form onSubmit={saveBrevo} className={box}>
        <h2 className="font-heading text-[20px]">ইমেইল (Brevo)</h2>
        <p className={`font-semibold ${view.hasBrevo ? "text-soft" : "text-alert"}`}>{view.hasBrevo ? "✓ API key সেভ করা আছে" : "API key দেওয়া হয়নি"}</p>
        <label className="text-[15px]">Brevo API key<input className="field mt-1" name="brevoKey" type="password" autoComplete="new-password" placeholder={view.hasBrevo ? "বদলাতে চাইলে নতুনটা দিন" : "xkeysib-..."} required /></label>
        <p className="text-[15px] text-muted">ইমেইল যাবে info@biznationbd.com থেকে। Brevo-তে biznationbd.com ডোমেইন ভেরিফাই করা থাকতে হবে।</p>
        <button className="main-btn self-start" disabled={busy}>সেভ করুন</button>
      </form>
    </div>
  );
}
