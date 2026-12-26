"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { blank, type Json } from "@/lib/conform";
import { defaultContent, type SiteContent } from "@/lib/default-content";
import { fieldLabel, sectionLabels } from "@/lib/labels";
import { photoUrl } from "@/components/photo";
import { api, message } from "./api";
import type { Notify } from "./dashboard";

type FieldProps = { name: string; value: Json; template: Json; onChange: (value: Json) => void; notify: Notify };

function ImageField({ name, value, onChange, notify }: Omit<FieldProps, "value" | "template"> & { value: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  const latest = useRef(onChange);
  useEffect(() => { latest.current = onChange; });

  async function upload(file: File) {
    const local = URL.createObjectURL(file);
    setPreview(local);
    try {
      const form = new FormData();
      form.set("file", file);
      const { url } = await api<{ url: string }>("upload", { method: "POST", body: form });
      latest.current(url);
      notify("ছবি আপলোড হয়েছে। এখন সেভ করুন।");
    } catch (error) { notify(message(error), true); }
    setPreview(null);
    URL.revokeObjectURL(local);
  }
  const src = preview ?? value;
  return (
    <div>
      <div className="mb-1 text-[15px] font-semibold text-soft">{fieldLabel(name)}</div>
      <div className="flex flex-wrap items-center gap-3">
        {src && <img src={photoUrl(src, 200)} alt="" className={`h-24 max-w-[160px] rounded-lg border border-line bg-page object-contain ${preview ? "opacity-50" : ""}`} />}
        <label className="small-btn cursor-pointer focus-within:border-flame">{preview ? "আপলোড হচ্ছে…" : src ? "ছবি বদলান" : "ছবি দিন"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={!!preview}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload(file); }} /></label>
        {value && !preview && <button type="button" className="text-[15px] text-alert" onClick={() => onChange("")}>সরান</button>}
      </div>
    </div>
  );
}

// datetime-local <-> Bangladesh time (+06:00, DST nai)
const toLocal = (iso: string) => new Date(Date.parse(iso) + 6 * 3600_000).toISOString().slice(0, 16);

function Field({ name, value, template, onChange, notify }: FieldProps) {
  if (typeof value === "string") {
    if (name.endsWith("Image")) return <ImageField name={name} value={value} onChange={onChange} notify={notify} />;
    if (name.endsWith("Toggle")) {
      const on = value === "on";
      return (
        <button type="button" role="switch" aria-checked={on} onClick={() => onChange(on ? "off" : "on")} className="flex items-center gap-3 self-start text-[15px] font-semibold text-soft">
          <span aria-hidden="true" className={`flex h-7 w-12 flex-none rounded-full p-1 transition-colors ${on ? "bg-flame" : "bg-line-strong"}`}><span className={`size-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} /></span>
          {fieldLabel(name)}: {on ? "চালু" : "বন্ধ"}
        </button>
      );
    }
    return (
      <label className="block text-[15px] font-semibold text-soft">{fieldLabel(name)}
        {name.endsWith("Date")
          ? <input type="datetime-local" className="field mt-1 block max-w-[280px]" value={toLocal(value)} onChange={(e) => e.target.value && onChange(`${e.target.value}:00+06:00`)} />
          : name.endsWith("Number")
          ? <input type="number" min={0} max={999} step={1} className="field mt-1 block max-w-[160px]" value={value} onChange={(e) => onChange(e.target.value)} />
          : <textarea className="field mt-1 block resize-y font-normal [field-sizing:content]" rows={1} value={value} onChange={(e) => onChange(e.target.value)} />}
      </label>
    );
  }
  if (Array.isArray(value)) {
    const shape = (template as Json[])[0];
    const swap = (from: number, to: number) => { const next = [...value]; [next[from], next[to]] = [next[to], next[from]]; onChange(next); };
    return (
      <fieldset className="rounded-xl border border-line p-3 lp:p-4">
        <legend className="px-2 text-[15px] font-bold text-flame-deep">{fieldLabel(name)}</legend>
        <div className="flex flex-col gap-3">
          {value.map((item, i) => (
            <div key={i} className="rounded-lg bg-page p-3">
              <div className="mb-1 flex items-center justify-end gap-1 text-[15px] text-muted"><span className="mr-auto">#{i + 1}</span>
                <button type="button" className="px-2 disabled:opacity-30" disabled={i === 0} aria-label="উপরে নিন" onClick={() => swap(i, i - 1)}>↑</button>
                <button type="button" className="px-2 disabled:opacity-30" disabled={i === value.length - 1} aria-label="নিচে নিন" onClick={() => swap(i, i + 1)}>↓</button>
                <button type="button" className="px-2 text-alert" onClick={() => onChange(value.filter((_, x) => x !== i))}>মুছুন</button></div>
              {typeof item === "string"
                ? <textarea aria-label={`${fieldLabel(name)} ${i + 1}`} className="field block resize-y [field-sizing:content]" rows={1} value={item} onChange={(e) => onChange(value.map((v, x) => (x === i ? e.target.value : v)))} />
                : <Field name="" value={item} template={shape} notify={notify} onChange={(next) => onChange(value.map((v, x) => (x === i ? next : v)))} />}
            </div>
          ))}
          <button type="button" className="small-btn self-start" disabled={value.length >= 60} onClick={() => onChange([...value, blank(shape)])}>+ যোগ করুন</button>
        </div>
      </fieldset>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {Object.entries(value).map(([key, child]) => (
        <Field key={key} name={key} value={child} template={(template as Record<string, Json>)[key]} notify={notify}
          onChange={(next) => onChange({ ...value, [key]: next })} />
      ))}
    </div>
  );
}

export function Editor({ initial, initialVersion, notify }: { initial: SiteContent; initialVersion: number; notify: Notify }) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [section, setSection] = useState<keyof SiteContent>("hero");
  const [busy, setBusy] = useState(false);
  const version = useRef(initialVersion);
  const dirty = draft !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    const previous = saved;
    setSaved(draft); // optimistic
    setBusy(true);
    try {
      version.current = (await api<{ version: number }>("content", { method: "PUT", json: { content: draft, version: version.current } })).version;
      notify("সেভ হয়েছে, সাইটে এখনই দেখা যাবে");
    } catch (error) { setSaved(previous); notify(message(error), true); }
    setBusy(false);
  }

  const update = (value: Json) => setDraft((d) => ({ ...d, [section]: value }));
  const keys = Object.keys(sectionLabels) as (keyof SiteContent)[];
  return (
    <section className="grid grid-cols-1 gap-5 lp:grid-cols-[230px_minmax(0,1fr)]">
      <select className="field lp:hidden" aria-label="কোন অংশ" value={section} onChange={(e) => setSection(e.target.value as keyof SiteContent)}>{keys.map((k) => <option key={k} value={k}>{sectionLabels[k]}</option>)}</select>
      <nav className="hidden flex-col lp:flex">{keys.map((k) => <button key={k} onClick={() => setSection(k)} className={`rounded-lg px-3 py-1.5 text-left text-[15px] ${k === section ? "bg-flame-bg font-bold text-flame-deep" : "text-soft hover:bg-page-card"}`}>{sectionLabels[k]}</button>)}</nav>
      <div className="rounded-2xl border border-line bg-page-card p-4 lp:p-6">
        <h2 className="mb-1 font-heading text-[22px]">{sectionLabels[section]}</h2>
        <p className="mb-5 text-[15px] text-muted">রং দিতে: <code>*কমলা*</code> · <code>~লাল~</code> · <code>**মোটা**</code>। নতুন লাইনের জন্য Enter চাপুন।</p>
        <Field key={section} name={section} value={draft[section] as Json} template={defaultContent[section] as Json} onChange={update} notify={notify} />
      </div>
      {(dirty || busy) && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 border-t border-flame bg-page-raised p-3">
          <span className="text-soft">{busy ? "সেভ হচ্ছে…" : "সেভ করা হয়নি"}</span>
          <button className="small-btn" disabled={busy} onClick={() => setDraft(saved)}>বাতিল</button>
          <button className="main-btn" disabled={busy} onClick={save}>সেভ করুন</button>
        </div>
      )}
    </section>
  );
}
