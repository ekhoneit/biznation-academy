"use client";
import { useState } from "react";
import type { JoinResult } from "@/lib/leads";
import { readExport } from "@/lib/whatsapp";
import { api, message } from "./api";
import type { Notify } from "./dashboard";

const time = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });

export function JoinedCheck({ notify, onDone }: { notify: Notify; onDone: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<JoinResult | null>(null);

  async function check() {
    const found = readExport(text); // Chat browser-ei pora hoy, server-e sudhu join list jay
    if (!found.joined.length) return notify("এই লেখায় কারো join হওয়ার তথ্য পাওয়া যায়নি", true);
    setBusy(true);
    try {
      setResult(await api<JoinResult>("leads/joined", { method: "POST", json: found }));
      setText("");
      onDone();
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }
  async function pick(index: number, id: string, at: string | null) {
    setBusy(true);
    try {
      await api(`leads/${id}`, { method: "PATCH", json: { joined: true, at } });
      setResult((r) => r && { ...r, matched: r.matched + 1, unmatched: r.unmatched.filter((_, i) => i !== index)
        .map((u) => ({ ...u, leads: u.leads.filter((l) => l.id !== id) })) });
      onDone();
    } catch (error) { notify(message(error), true); }
    setBusy(false);
  }

  return (
    <details className="mb-4 rounded-xl border border-line bg-page-card p-4">
      <summary className="cursor-pointer font-semibold">গ্রুপে কে জয়েন হয়েছে মিলিয়ে দেখুন</summary>
      <div className="mt-4 flex flex-col gap-3">
        <p className="text-[15px] text-muted">WhatsApp গ্রুপের chat export করে ফাইলটি দিন, অথবা লেখাটা নিচে পেস্ট করুন। customer-এর মেসেজ সেভ হয় না।</p>
        <input type="file" accept=".txt,.md,text/plain" aria-label="Export ফাইল" className="text-[15px]" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setText(await file.text()); }} />
        <textarea className="field" rows={4} aria-label="Export লেখা" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="main-btn self-start" disabled={busy || !text.trim()} onClick={check}>মিলিয়ে দেখুন</button>
        {result && <p role="status" className="font-semibold">গ্রুপে {result.group} জন। Lead-এর সাথে মিলেছে {result.matched} জন, মেলেনি {result.unmatched.length} জন।</p>}
        {!!result?.unmatched.length && (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-page">
            {result.unmatched.map((u, i) => (
              <li key={`${u.who}${u.at}`} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[15px]">
                <span className="font-semibold">{u.who}</span>{u.at && <span className="text-muted">{time(u.at)}</span>}
                {u.leads.length ? <><span className="text-muted">সম্ভবত:</span>{u.leads.map((l) => <button key={l.id} className="small-btn" disabled={busy} onClick={() => pick(i, l.id, u.at)}>✓ {l.name} · {l.phone}</button>)}</>
                  : <span className="text-muted">কাছাকাছি সময়ের কোনো lead নেই</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
