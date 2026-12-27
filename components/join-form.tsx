"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { leadSchema } from "@/lib/lead";
import { trackLead } from "@/lib/track";
import { Rich } from "./rich";
import type { SiteContent } from "@/lib/default-content";

type Name = "name" | "phone" | "email";

export function JoinForm({ text, pixelId }: { text: SiteContent["offer"]; pixelId: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Partial<Record<Name | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // druto double click-e button bondho howar agei 2nd submit atkay
  useEffect(() => router.prefetch("/privacy"), [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const parsed = leadSchema.safeParse(data);
    if (!parsed.success) {
      const found: typeof errors = {};
      for (const issue of parsed.error.issues) found[issue.path[0] as Name] ??= issue.message;
      setErrors(found);
      document.getElementById(`join-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    sending.current = true;
    try {
      const response = await fetch("/api/join", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok) {
        trackLead(pixelId, result.eventId, parsed.data);
        return router.push("/join");
      }
      setErrors(result.fields ?? { form: result.error ?? "সমস্যা হয়েছে। আবার চেষ্টা করুন।" });
    } catch {
      setErrors({ form: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" });
    }
    setBusy(false);
    sending.current = false;
  }

  const field = (name: Name, label: string, placeholder: string, props: React.InputHTMLAttributes<HTMLInputElement>, note?: string) => (
    <div>
      <label htmlFor={`join-${name}`} className="mb-1.5 block text-[15px] font-semibold text-soft"><Rich text={label} /></label>
      <input id={`join-${name}`} name={name} placeholder={placeholder} required {...props}
        aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `join-${name}-error` : undefined}
        className={`min-h-[52px] w-full rounded-xl border bg-page-card px-4 py-3.5 text-lg text-strong placeholder:text-zinc-500 focus:border-flame focus:outline-none ${errors[name] ? "border-alert" : "border-line-strong"}`} />
      {errors[name] && <p id={`join-${name}-error`} className="mt-1 text-sm text-alert">{errors[name]}</p>}
      {note && <p className="mt-1 text-sm text-muted"><Rich text={note} /></p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
      {field("name", text.nameLabel, text.namePlaceholder, { type: "text", autoComplete: "name", maxLength: 100 })}
      {field("phone", text.phoneLabel, text.phonePlaceholder, { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20 }, text.phoneNote)}
      {field("email", text.emailLabel, text.emailPlaceholder, { type: "email", inputMode: "email", autoComplete: "email", maxLength: 254 })}
      <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      {errors.form && <p role="alert" className="text-center text-sm text-alert">{errors.form}</p>}
      <button type="submit" disabled={busy} className="btn btn-main pulse-main mx-auto w-full max-w-[370px] rounded-[10px] px-8 py-[14px] disabled:cursor-wait disabled:opacity-80">
        <span className="font-heading text-[20px] leading-[1.3]"><Rich text={busy ? text.loadingText : text.button} /></span>
        <span className="text-sm opacity-90"><Rich text={text.buttonNote} /></span>
      </button>
    </form>
  );
}
