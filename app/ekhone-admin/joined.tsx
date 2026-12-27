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

  async function check(input: string) {
    const found = readExport(input); // Chat browser-ei pora hoy, server-e sudhu join list jay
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
    <div className="mb-5 rounded-xl border-2 border-flame bg-page-card p-4">
      <h2 className="font-heading text-[20px]">কে গ্রুপে জয়েন হয়েছে</h2>
      <div className="mt-2 flex flex-col gap-3">
        <p className="text-[15px] text-muted">WhatsApp গ্রুপের chat export ফাইলটি দিন। যারা জয়েন হয়েছে তাদের পাশে নিজে নিজে Joined দেখাবে। ফাইলটি সেভ হয় না, শুধু মিলিয়ে দেখা হয়।</p>
        <label className={`main-btn inline-flex cursor-pointer items-center self-start focus-within:outline-2 focus-within:outline-navy ${busy ? "pointer-events-none opacity-50" : ""}`}>{busy ? "মিলানো হচ্ছে..." : "Export ফাইল আপলোড করুন"}
          <input type="file" accept=".txt,.md,text/plain" className="sr-only" disabled={busy} onChange={async (e) => {
            const input = e.target, file = input.files?.[0];
            if (file) await check(await file.text());
            input.value = ""; // ek-i file abar dewa jabe
          }} /></label>
        <textarea className="field" rows={2} aria-label="Export লেখা" placeholder="অথবা export-এর লেখা এখানে পেস্ট করুন" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="small-btn self-start" disabled={busy || !text.trim()} onClick={() => check(text)}>মিলিয়ে দেখুন</button>
        {result && <p role="status" className="font-semibold">গ্রুপে {result.group} জন। Lead-এর সাথে মিলেছে {result.matched} জন, মেলেনি {result.unmatched.length} জন।</p>}
        {!!result?.unmatched.length && (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-page">
            {result.unmatched.map((u, i) => (
              <li key={`${u.who}${u.at}`} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[15px]">
                <span className="font-semibold">{u.who}</span>{u.at && <span className="text-muted">{time(u.at)}</span>}
                {u.leads.length ? <><span className="text-muted">সম্ভবত:</span>{u.leads.map((l) => <button key={l.id} className="small-btn" disabled={busy} onClick={() => confirm(`${u.who} = ${l.name} (${l.phone})? Joined হিসেবে সেভ হবে।`) && pick(i, l.id, u.at)}>✓ {l.name} · {l.phone}</button>)}</>
                  : <span className="text-muted">কাছাকাছি সময়ের কোনো lead নেই</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
