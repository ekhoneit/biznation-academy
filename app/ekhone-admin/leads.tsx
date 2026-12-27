"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Filter, Lead, LeadPage } from "@/lib/leads";
import { api, message } from "./api";
import type { Notify } from "./dashboard";
import { JoinedCheck } from "./joined";

const filterNames: Record<Filter, string> = { all: "সব", joined: "Joined", waiting: "Join করেনি", noclick: "Click-ও করেনি" };
const reminder = (lead: Lead, groupUrl: string) => `https://wa.me/88${lead.phone}?text=${encodeURIComponent(
  `আসসালামু আলাইকুম ${lead.name}, আপনি আমাদের প্রোগ্রামে রেজিস্ট্রেশন করেছেন। গ্রুপে এখনো জয়েন না হয়ে থাকলে এই লিংকে জয়েন করুন:\n${groupUrl}\n\nআগেই জয়েন হয়ে থাকলে মেসেজটি উপেক্ষা করুন।`)}`;

const time = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });

export function Leads({ initial, groupUrl, notify, active }: { initial: LeadPage; groupUrl: string; notify: Notify; active: boolean }) {
  const [data, setData] = useState(initial);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<Filter>("all");
  const request = useRef(0);
  const pending = useRef(0);

  const load = useCallback(async (quiet = false) => {
    if (quiet && pending.current) return;
    const id = ++request.current;
    try {
      const next = await api<LeadPage>(`leads?${new URLSearchParams({ q: search, page: String(page), filter })}`);
      if (id === request.current) setData(next); // purono response ignore
    } catch (error) { if (!quiet) notify(message(error), true); }
  }, [search, page, filter, notify]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => load(), 250);
    return () => clearTimeout(id);
  }, [load]);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => { if (!document.hidden) load(true); }, 15_000);
    return () => clearInterval(id);
  }, [load, active]);

  // Age screen-e change, tarpor server. Fail korle abar ager obostha.
  async function change(apply: (page: LeadPage) => LeadPage, send: () => Promise<unknown>) {
    request.current++;
    pending.current++;
    setData(apply);
    let failed = false;
    try { await send(); } catch (error) { failed = true; notify(message(error), true); }
    pending.current--;
    if (failed) load();
  }
  const toggle = (lead: Lead) => change(
    (d) => ({ ...d, leads: d.leads.map((l) => (l.id === lead.id ? { ...l, contacted: !lead.contacted } : l)) }),
    () => api(`leads/${lead.id}`, { method: "PATCH", json: { contacted: !lead.contacted } }),
  );
  const toggleJoined = (lead: Lead) => change(
    (d) => ({ ...d, leads: d.leads.map((l) => (l.id === lead.id ? { ...l, joined_at: lead.joined_at ? null : new Date().toISOString() } : l)) }),
    () => api(`leads/${lead.id}`, { method: "PATCH", json: { joined: !lead.joined_at } }),
  );
  const remove = (lead: Lead) => confirm(`"${lead.name}" (${lead.phone}) চিরতরে মুছে ফেলবেন?`) && change(
    (d) => ({ ...d, total: d.total - 1, leads: d.leads.filter((l) => l.id !== lead.id) }),
    () => api(`leads/${lead.id}`, { method: "DELETE" }),
  );

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  return (
    <section>
      <JoinedCheck notify={notify} onDone={() => load()} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className="field max-w-[340px]" type="search" placeholder="নাম, ফোন বা ইমেইল খুঁজুন" aria-label="খুঁজুন" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="field max-w-[180px]" aria-label="ফিল্টার" value={filter} onChange={(e) => { setFilter(e.target.value as Filter); setPage(1); }}>
          {(Object.keys(filterNames) as Filter[]).map((key) => <option key={key} value={key}>{filterNames[key]}</option>)}
        </select>
        <span className="text-muted">মোট {data.total}</span>
        <a className="small-btn ml-auto" href="/api/admin/leads/export" download>CSV ডাউনলোড</a>
      </div>
      {data.leads.length === 0 ? <p className="rounded-xl border border-line p-8 text-center text-muted">{search || filter !== "all" ? "কিছু পাওয়া যায়নি" : "এখনো কোনো lead আসেনি"}</p> : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[1060px] text-left text-[15px]">
            <thead className="bg-page-card text-muted"><tr>{["নাম", "ফোন", "ইমেইল", "সাবমিট", "প্রথম সাবমিট", "WhatsApp গ্রুপ", "যোগাযোগ", ""].map((h, i) => <th key={i} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {data.leads.map((lead) => (
                <tr key={lead.id} className="border-t border-line">
                  <td className="px-4 py-2.5 font-semibold">{lead.name}</td>
                  <td className="px-4 py-2.5"><a href={`tel:${lead.phone}`}>{lead.phone}</a></td>
                  <td className="px-4 py-2.5 text-soft">{lead.email}</td>
                  <td className="px-4 py-2.5" title={`শেষ সাবমিট: ${time(lead.last_submitted_at)}`}>{lead.submit_count} বার</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{time(lead.created_at)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <label className="flex items-center gap-2"><input type="checkbox" className="size-5 accent-flame" checked={!!lead.joined_at} onChange={() => toggleJoined(lead)} aria-label={`${lead.name}: গ্রুপে জয়েন হয়েছে`} />
                      {lead.joined_at ? <b title={time(lead.joined_at)}>Joined</b> : lead.clicked_at ? <span title={time(lead.clicked_at)}>Click করেছে</span> : <span className="text-muted">Click করেনি</span>}</label>
                    {!lead.joined_at && groupUrl && <a href={reminder(lead, groupUrl)} target="_blank" rel="noopener noreferrer" className="text-sm">Reminder পাঠান</a>}
                  </td>
                  <td className="px-4 py-2.5"><label className="flex items-center gap-2"><input type="checkbox" className="size-5 accent-flame" checked={lead.contacted} onChange={() => toggle(lead)} aria-label={`${lead.name}: যোগাযোগ করা হয়েছে`} />{lead.contacted ? "হয়েছে" : ""}</label></td>
                  <td className="px-4 py-2.5"><button className="text-alert hover:underline" onClick={() => remove(lead)}>মুছুন</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && <div className="mt-4 flex items-center justify-center gap-3">
        <button className="small-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>আগের</button><span>{page} / {pages}</span>
        <button className="small-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>পরের</button></div>}
    </section>
  );
}
