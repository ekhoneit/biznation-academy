import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Photo } from "@/components/photo";
import { Rich } from "@/components/rich";
import { getContent } from "@/lib/content";
import { checkPass } from "@/lib/crypto";
import { env } from "@/lib/env";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Join() {
  // Form submit na kore ei page khula jay na
  if (!checkPass((await cookies()).get("academy_join")?.value, env.authSecret)) redirect("/#offer");
  const [{ join, brand }, link] = await Promise.all([getContent(), getSetting("whatsappUrl")]);
  return (
    <main className="flex min-h-dvh items-center justify-center px-[18px] py-12">
      <div className="flex w-full max-w-[620px] flex-col items-center gap-5 rounded-[28px] border-2 border-gold bg-ink px-5 py-10 text-center shadow-[0_0_80px_rgba(212,175,55,.15)] lp:px-10">
        <Photo src={brand.logoImage} width={192} alt={brand.name} eager className="size-32 object-contain" />
        <div className="rounded-full border border-gold bg-gold-bg px-5 py-1.5 font-bold text-gold">✓ {join.badge}</div>
        <h1 className="t-h2"><Rich text={join.title} /></h1>
        {link ? (
          <>
            <p className="t-lead"><Rich text={join.text} /></p>
            <a href={link} rel="noopener noreferrer" className="btn min-h-16 w-full max-w-[400px] rounded-[10px] bg-[#0b7a3b] px-6 py-4 font-heading text-[20px] text-white hover:text-white">{join.button}</a>
            <p className="text-sm text-muted">{join.note}</p>
          </>
        ) : <p className="t-lead">{join.missing}</p>}
      </div>
    </main>
  );
}
