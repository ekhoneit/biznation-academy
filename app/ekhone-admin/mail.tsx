"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MailView, Person } from "@/lib/mail";
import { mailSubject, mailText } from "@/lib/mail-text";
import { api, message } from "./api";
import type { Notify } from "./dashboard";

const MAX = 300; // server-er schema-teo ek-i shima
const DRAFT = "academy_mail";
const groups = {
  waiting: ["Join করেনি", (p: Person) => !p.joined],
  noclick: ["Click-ও করেনি", (p: Person) => !p.joined && !p.clicked],
  all: ["সবাই", () => true],
} as const;
const mailed = {
  no: ["পাঠানো হয়নি", (p: Person) => !p.sentAt],
  yes: ["পাঠানো হয়েছে", (p: Person) => !!p.sentAt],
  any: ["পাঠানো ও না পাঠানো সব", () => true],
} as const;
const day = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });

const Pill = ({ good, children }: { good?: boolean; children: React.ReactNode }) => (
  <span className={`inline-block rounded-full border px-3 py-0.5 text-sm font-semibold ${good ? "border-[#0b7a3b] bg-[#e7f6ec] text-[#0b7a3b]" : "border-alert bg-danger-bg text-danger-soft"}`}>{children}</span>
);

export function Mail({ groupUrl, email, active, notify }: { groupUrl: string; email: string; active: boolean; notify: Notify }) {
  const [view, setView] = useState<MailView | null>(null);
  const [problem, setProblem] = useState("");
  const [group, setGroup] = useState<keyof typeof groups>("waiting");
  const [status, setStatus] = useState<keyof typeof mailed>("no");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [count, setCount] = useState(String(MAX));
  const [draft, setDraft] = useState({ subject: mailSubject, text: mailText(groupUrl) });
  const [testTo, setTestTo] = useState(email);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setView(await api<MailView>("mail")); setProblem(""); } catch (error) { setProblem(message(error)); }
  }, []);
  useEffect(() => { if (active) load(); }, [active, load]);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(DRAFT) ?? "null"); if (typeof saved?.subject === "string" && typeof saved.text === "string") setDraft(saved); } catch { /* default lekha */ }
  }, []);
  const edit = (next: typeof draft) => { setDraft(next); try { localStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* save na holeo cholbe */ } };

  const shown = useMemo(() => (view?.people ?? []).filter((p) => groups[group][1](p) && mailed[status][1](p)), [view, group, status]);
  const free = shown.filter((p) => !p.off);
  const limit = Math.min(MAX, view?.left ?? 0, view?.credits ?? MAX);
  // Filter bodlale lukiye thaka keu jeno mail na pay
  const chosen = free.filter((p) => picked.has(p.id));

  async function post(json: object, done: (r: { sent: number; warning?: string }) => void) {
    setBusy(true);
    try { done(await api("mail", { method: "POST", json: { ...draft, ...json } })); } catch (error) { notify(message(error), true); }
    setBusy(false);
  }
  async function send() {
    const old = chosen.filter((p) => p.sentAt).length;
    if (!confirm(`${chosen.length} জনকে ইমেইল পাঠাবেন?${old ? `\n${old} জনকে আগেও পাঠানো হয়েছে।` : ""}`)) return;
    await post({ ids: chosen.map((p) => p.id), again: old > 0 }, (r) => {
      setPicked(new Set());
      notify(r.warning ?? `${r.sent} জনকে ইমেইল পাঠানো হয়েছে`, !!r.warning);
    });
    load();
  }

  if (problem) return <p role="alert" className="rounded-xl border border-alert bg-danger-bg p-5 text-danger-soft">{problem} <button className="small-btn ml-2" onClick={load}>আবার দেখুন</button></p>;
  if (!view) return <p className="p-5 text-muted">লোড হচ্ছে...</p>;
  const box = "flex flex-col gap-4 rounded-2xl border border-line bg-page-card p-5";
  return (
    <div className="grid grid-cols-1 gap-5">
      {!view.hasKey && <p className="rounded-xl border border-alert bg-danger-bg p-4 text-danger-soft">⚠ আগে সেটিংসে Brevo API key দিন।</p>}
      {view.problem && <p className="rounded-xl border border-alert bg-danger-bg p-4 text-danger-soft">⚠ Brevo: {view.problem}</p>}
      <section className={box}>
        <h2 className="font-heading text-[20px]">১. ইমেইলের লেখা</h2>
        <label className="text-[15px]">Subject<input className="field mt-1" maxLength={200} value={draft.subject} onChange={(e) => edit({ ...draft, subject: e.target.value })} /></label>
        <label className="text-[15px]">লেখা<textarea className="field mt-1" rows={14} maxLength={10_000} value={draft.text} onChange={(e) => edit({ ...draft, text: e.target.value })} /></label>
        <p className="text-[15px] text-muted">WhatsApp লিংক আলাদা লাইনে থাকলে সবুজ বাটন হবে। **লেখা** দিলে বোল্ড হবে। নিচে ইমেইল বন্ধ করার লিংক নিজে নিজে যোগ হয়।</p>
        <div className="flex flex-wrap gap-2">
          <input className="field max-w-[300px]" type="email" aria-label="টেস্ট ইমেইল" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
          <button className="small-btn" disabled={busy || !view.hasKey || !testTo || limit === 0} onClick={() => post({ to: testTo.trim() }, () => { notify("টেস্ট ইমেইল পাঠানো হয়েছে"); load(); })}>নিজেকে টেস্ট পাঠান</button>
          <button className="small-btn" disabled={busy} onClick={() => confirm("লেখা আগের মতো করবেন?") && edit({ subject: mailSubject, text: mailText(groupUrl) })}>শুরুর লেখা ফেরত আনুন</button>
        </div>
      </section>
      <section className={box}>
        <h2 className="font-heading text-[20px]">২. কাদের পাঠাবেন</h2>
        <div className="flex flex-wrap items-center gap-3">
          <select className="field max-w-[180px]" aria-label="কারা" value={group} onChange={(e) => setGroup(e.target.value as keyof typeof groups)}>
            {(Object.keys(groups) as (keyof typeof groups)[]).map((key) => <option key={key} value={key}>{groups[key][0]}</option>)}
          </select>
          <select className="field max-w-[240px]" aria-label="ইমেইল পাঠানো হয়েছে কিনা" value={status} onChange={(e) => setStatus(e.target.value as keyof typeof mailed)}>
            {(Object.keys(mailed) as (keyof typeof mailed)[]).map((key) => <option key={key} value={key}>{mailed[key][0]}</option>)}
          </select>
          <span className="text-muted">{shown.length} জন</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input className="field max-w-[100px]" type="number" min={1} max={MAX} aria-label="কত জন" value={count} onChange={(e) => setCount(e.target.value)} />
          <button className="small-btn" onClick={() => setPicked(new Set(free.slice(0, Math.max(0, Math.min(limit, Math.trunc(Number(count)) || 0))).map((p) => p.id)))}>জন সিলেক্ট করুন</button>
          <button className="small-btn" disabled={!chosen.length} onClick={() => setPicked(new Set())}>সব বাদ দিন</button>
          <span className="text-[15px] text-muted">২৪ ঘণ্টায় সর্বোচ্চ ৩০০টি। এখন বাকি: <b>{limit}টি</b></span>
        </div>
        {shown.length === 0 ? <p className="rounded-xl border border-line bg-page p-6 text-center text-muted">কেউ নেই</p> : (
          <div className="max-h-[480px] overflow-auto rounded-xl border border-line bg-page">
            <table className="w-full min-w-[820px] text-left text-[15px]">
              <thead className="sticky top-0 bg-page-card text-muted"><tr>{["", "নাম", "ইমেইল ঠিকানা", "WhatsApp গ্রুপ", "ইমেইল"].map((h, i) => <th key={i} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-2"><input type="checkbox" className="size-5 accent-flame" aria-label={`${p.name} সিলেক্ট`} disabled={p.off} checked={!p.off && picked.has(p.id)}
                      onChange={() => setPicked((old) => { const next = new Set(old); if (!next.delete(p.id)) next.add(p.id); return next; })} /></td>
                    <td className="px-4 py-2 font-semibold">{p.name}</td>
                    <td className="px-4 py-2 text-soft">{p.email}</td>
                    <td className="whitespace-nowrap px-4 py-2">{p.joined ? <Pill good>✓ Joined</Pill> : p.clicked ? <Pill good>Click করেছে</Pill> : <Pill>Click করেনি</Pill>}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {p.off ? <Pill>ইমেইল বন্ধ করেছেন</Pill> : p.sentAt ? <Pill good>✓ পাঠানো হয়েছে</Pill> : <Pill>পাঠানো হয়নি</Pill>}
                      {p.sentAt && <span className="ml-2 text-sm text-muted">{day(p.sentAt)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {limit === 0 && <p role="alert" className="rounded-xl border border-alert bg-danger-bg p-4 font-semibold text-danger-soft">৩০০টি ইমেইলের সীমা শেষ, তাই পাঠানো বন্ধ আছে।{view.nextAt && ` আবার পাঠানো যাবে: ${day(view.nextAt)}`}</p>}
        <button className="main-btn self-start" disabled={busy || !view.hasKey || !chosen.length || chosen.length > limit} onClick={send}>{busy ? "পাঠানো হচ্ছে..." : `${chosen.length} জনকে ইমেইল পাঠান`}</button>
        {limit > 0 && chosen.length > limit && <p className="text-alert">একবারে সর্বোচ্চ {limit} জন।</p>}
      </section>
    </div>
  );
}
