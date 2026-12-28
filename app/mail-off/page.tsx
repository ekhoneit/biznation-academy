import type { Metadata } from "next";
import { mailOffLead } from "@/lib/crypto";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "ইমেইল বন্ধ করুন", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[]; s?: string | string[] }> }) {
  const { t, s } = await searchParams;
  const token = typeof t === "string" && mailOffLead(t, env.authSecret) ? t : null;
  // Mail scanner link nije khule dekhe, tai button chapar age bondho hoy na
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-center justify-center gap-5 px-[18px] text-center">
      <h1 className="t-h2">{s === "done" ? "ইমেইল বন্ধ করা হয়েছে" : token ? "আর ইমেইল পেতে চান না?" : s === "error" ? "সমস্যা হয়েছে" : "লিংকটি ঠিক নেই"}</h1>
      <p className="t-lead">{s === "done" ? "আপনাকে আর ইমেইল পাঠানো হবে না।" : token ? "নিচের বাটনে চাপলে আমরা আপনাকে আর ইমেইল পাঠাব না।" : s === "error" ? "কিছুক্ষণ পর ইমেইলের লিংকে আবার ক্লিক করুন।" : "ইমেইলের নিচের লিংকে আবার ক্লিক করুন।"}</p>
      {token && <form method="post" action="/api/mail-off"><input type="hidden" name="t" value={token} /><button className="main-btn">ইমেইল বন্ধ করুন</button></form>}
    </main>
  );
}
