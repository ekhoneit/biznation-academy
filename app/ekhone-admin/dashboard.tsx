"use client";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { SiteContent } from "@/lib/default-content";
import type { LeadPage } from "@/lib/leads";
import type { SettingsView } from "@/lib/settings";
import { Editor } from "./editor";
import { Leads } from "./leads";
import { Mail } from "./mail";
import { Security } from "./security";
import { Settings } from "./settings";

const tabs = { leads: "Leads", mail: "ইমেইল", content: "পেজ এডিট", settings: "সেটিংস", security: "নিরাপত্তা" };
export type Notify = (text: string, bad?: boolean) => void;

export function Dashboard(props: {
  leads: LeadPage; content: SiteContent; version: number; settings: SettingsView; email: string; twoFactor: boolean;
}) {
  const [tab, setTab] = useState<keyof typeof tabs>("leads");
  const [hasLink, setHasLink] = useState(!!props.settings.whatsappUrl);
  const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(null);
  const notify = useCallback<Notify>((text, bad = false) => setToast({ text, bad }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.bad ? 7000 : 3000);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-4 text-base">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-[24px]">অ্যাডমিন প্যানেল</h1>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" className="small-btn">সাইট দেখুন</a>
          <button className="small-btn" onClick={async () => { await authClient.signOut(); location.reload(); }}>লগআউট</button>
        </div>
      </header>
      {!hasLink && <button onClick={() => setTab("settings")} className="mb-5 w-full rounded-xl border border-alert bg-danger-bg px-4 py-3 text-left font-semibold text-danger-soft">⚠ WhatsApp গ্রুপের লিংক দেওয়া হয়নি। customer গ্রুপে জয়েন হতে পারবে না। এখানে ক্লিক করে লিংক দিন।</button>}
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map((key) => (
          <button key={key} onClick={() => setTab(key)} aria-current={tab === key ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 font-semibold ${tab === key ? "border-flame text-flame-deep" : "border-transparent text-muted hover:text-strong"}`}>{tabs[key]}</button>
        ))}
      </nav>
      {/* Tab bodlaleo unsaved lekha jeno na haray, tai shob mounted thake */}
      <div hidden={tab !== "leads"}><Leads initial={props.leads} groupUrl={props.settings.whatsappUrl} notify={notify} active={tab === "leads"} /></div>
      <div hidden={tab !== "mail"}><Mail groupUrl={props.settings.whatsappUrl} email={props.email} active={tab === "mail"} notify={notify} /></div>
      <div hidden={tab !== "content"}><Editor initial={props.content} initialVersion={props.version} notify={notify} /></div>
      <div hidden={tab !== "settings"}><Settings initial={props.settings} notify={notify} onSaved={() => setHasLink(true)} /></div>
      <div hidden={tab !== "security"}><Security email={props.email} enabled={props.twoFactor} notify={notify} /></div>
      {toast && <div role="status" className={`fixed bottom-5 left-1/2 z-[70] w-max max-w-[92vw] -translate-x-1/2 rounded-xl border px-5 py-3 font-semibold ${toast.bad ? "border-alert bg-danger-bg text-danger-soft" : "border-flame bg-flame-bg text-flame-deep"}`}>{toast.text}</div>}
    </div>
  );
}
