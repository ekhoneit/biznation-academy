import type { Metadata } from "next";
import { connection } from "next/server";
import { Countdown, CountdownBar } from "@/components/countdown";
import { JoinForm } from "@/components/join-form";
import { Photo, photoUrl } from "@/components/photo";
import { Rich } from "@/components/rich";
import { hasText } from "@/lib/conform";
import { getContent } from "@/lib/content";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { seo } = await getContent();
  return {
    metadataBase: new URL(env.appUrl),
    title: seo.title, description: seo.description, alternates: { canonical: "/" },
    openGraph: { title: seo.title, description: seo.description, url: "/", locale: "bn_BD", type: "website",
      images: seo.shareImage ? [photoUrl(seo.shareImage, 1200)] : undefined },
  };
}

const wide = "mx-auto max-w-[1200px] px-[18px] lp:px-6";
const mid = "mx-auto max-w-[1100px] px-[18px] lp:px-6";
const pad = "py-12 lp:py-16";
const raised = "border-line bg-page-raised";
const card = "rounded-[20px] border border-line bg-page-card";

const icons = {
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  alert: <><path d="M12 4 2.8 20h18.4z" /><path d="M12 10v4.5M12 17.2v.1" /></>,
  gift: <><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" /><path d="M12 7S9 2.5 7 4.5 12 7 12 7s3-4.5 5-2.5S12 7 12 7" /></>,
  video: <path d="M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7" /></>,
  lock: <><path d="M5 11h14v10H5z" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" /></>,
};
function Icon({ name, className = "" }: { name: keyof typeof icons; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}>{icons[name]}</svg>
  );
}

function Cta({ children, top, note, main, pulse, className = "" }: {
  children: string; top?: string; note?: string; main?: boolean; pulse?: boolean; className?: string;
}) {
  if (!children) return null;
  return (
    <a href="#offer" className={`btn min-h-16 min-w-[240px] max-w-[370px] rounded-[10px] px-8 py-3 ${main ? "btn-main" : "btn-steel"} ${pulse ? "pulse-main" : ""} ${className}`}>
      {top && <span className="text-xs font-bold tracking-[2px] opacity-85"><Rich text={top} /></span>}
      <span className="font-heading text-[18px] leading-[1.35] lp:text-[20px]"><Rich text={children} /></span>
      {note && <span className="text-sm leading-[1.4] opacity-90"><Rich text={note} /></span>}
    </a>
  );
}

function Portrait({ src, glow, height, alt }: { src: string; glow: string; height: string; alt: string }) {
  return (
    <div className="relative flex justify-center">
      <div aria-hidden="true" className="absolute inset-x-[10%] bottom-0 top-[15%] rounded-full" style={{ background: `radial-gradient(closest-side, ${glow}, transparent)` }} />
      <Photo src={src} width={640} alt={alt}
        className={`relative h-auto w-auto max-w-full object-contain object-bottom [mask-image:linear-gradient(to_bottom,#000_65%,transparent)] ${height}`} />
    </div>
  );
}

export default async function Page() {
  await connection();
  const c = await getContent();
  const clock = { deadline: c.countdown.deadlineDate, before: c.countdown.beforeText, after: c.countdown.afterText };
  const logo = (className: string, eager = false) => <Photo src={c.brand.logoImage} width={192} alt={c.brand.name} eager={eager} className={`object-contain ${className}`} />;

  const days = c.learn.days.filter(hasText), quiz = c.quiz.items.filter(hasText);

  // Kono point-e ekadhik line thakle: prothom line card-er shironam, bakigula bullet
  const topics = (d: (typeof c.learn.days)[number], key: number) => (
    <div key={key}>
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        {hasText([d.number, d.date]) && <div className="rounded-full bg-flame-gradient px-5 py-1 font-bold text-navy"><Rich text={[d.number && `${c.learn.dayLabel} ${d.number}`, d.date].filter(Boolean).join(" · ")} /></div>}
        <div className="rounded-full border border-flame/60 bg-flame-bg px-5 py-1 font-bold text-flame-deep"><Rich text={d.skill} /></div>
        <h3 className="t-h3 lp:text-[30px]"><Rich text={d.title} /></h3>
      </div>
      <div className="grid grid-cols-1 gap-4 lp:grid-cols-2 lp:gap-5">
        {d.points.filter(hasText).map((point, i) => {
          const [title, ...lines] = point.split("\n").map((line) => line.replace(/^\s*[-–—•]\s*/, "").trim()).filter(Boolean);
          return (
            <div key={i} className="rounded-[20px] border border-line bg-page p-5 shadow-[0_10px_30px_rgba(43,55,71,.07)] lp:p-7 lp:last:odd:col-span-full">
              <div className="flex items-center gap-4">
                <div aria-hidden="true" className="flex size-12 flex-none items-center justify-center rounded-[14px] bg-flame-gradient font-heading text-[22px] leading-none text-navy">{String(i + 1).replace(/\d/g, (n) => "০১২৩৪৫৬৭৮৯"[+n])}</div>
                <h4 className="font-heading text-[20px] leading-[1.35] text-strong lp:text-[22px]"><Rich text={title} /></h4>
              </div>
              {lines.length > 0 && <ul className="mt-4 flex flex-col gap-3 border-t border-line pt-4 text-soft">
                {lines.map((line, n) => <li key={n} className="flex gap-3 leading-[1.6]"><Icon name="check" className="mt-1 text-flame-deep" /><span><Rich text={line} bold="text-strong" /></span></li>)}
              </ul>}
            </div>
          );
        })}
      </div>
      {d.outcome && <div className="mt-5 flex items-center justify-center gap-3 rounded-[20px] bg-slate-gradient px-5 py-5 text-center font-heading text-[19px] leading-[1.4] text-white lp:text-[22px]"><Icon name="gift" className="text-flame-light" /><span><Rich text={d.outcome} /></span></div>}
    </div>
  );

  const day = (d: (typeof c.learn.days)[number], key: number) => d.points.some((point) => point.trim().includes("\n")) ? topics(d, key) : (
    <div key={key} className="grid grid-cols-1 pair gap-6 rounded-3xl border border-line bg-page p-5 lp:grid-cols-[130px_minmax(0,1fr)] lp:p-7">
      {hasText([d.number, d.date]) && <div className="self-start rounded-[18px] bg-flame-gradient p-[18px] text-center text-navy">
        <div className="font-bold"><Rich text={c.learn.dayLabel} /></div>
        <div className="font-heading text-[48px] leading-none"><Rich text={d.number} /></div>
        <div className="text-[15px] font-semibold"><Rich text={d.date} /></div>
      </div>}
      <div>
        <div className="font-bold text-flame-deep"><Rich text={d.skill} /></div>
        <h3 className="t-h3 mb-4 mt-1 lp:text-[26px]"><Rich text={d.title} /></h3>
        {d.points.filter(hasText).map((point, i) => (
          <div key={i} className="mb-2.5 flex gap-2.5 text-soft"><Icon name="check" className="mt-1 text-flame-deep" /><span><Rich text={point} bold="text-strong" /></span></div>
        ))}
        {d.outcome && <div className="mt-3 rounded-xl border border-dashed border-flame px-4 py-3 font-bold text-flame-deep"><Rich text={d.outcome} /></div>}
      </div>
    </div>
  );

  return (
    <>
      <div className="no-gaps sticky top-0 z-50 flex items-center justify-center gap-x-3.5 overflow-hidden whitespace-nowrap bg-slate-gradient px-3 py-[5px] text-center text-sm font-semibold leading-[1.4] text-white">
        <CountdownBar {...clock} />
      </div>
      <header className={`${wide} flex items-center justify-between gap-4 py-1.5`}>
        {logo("size-16", true)}
        {c.brand.headerButton && <a href="#offer" className="btn btn-main min-h-11 rounded-full px-5 py-2.5 text-[15px] font-bold"><Rich text={c.brand.headerButton} /></a>}
      </header>

      <main className="no-gaps">
        <section className={`${mid} flex flex-col items-center gap-[22px] pb-14 pt-6 text-center lp:pb-16`}>
          {c.hero.badge && <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-flame bg-flame-bg px-4 py-2 text-base font-extrabold text-flame-deep lp:px-[22px] lp:text-lg"><Icon name="gift" /><Rich text={c.hero.badge} /></div>}
          {c.hero.pictureToggle === "on" && (c.hero.pictureImage
            ? <Photo src={c.hero.pictureImage} width={640} alt="" eager className="h-auto max-h-[260px] w-auto max-w-full rounded-2xl object-contain lp:max-h-[360px]" />
            : logo("size-36 lp:size-48", true))}
          <h1 className="t-h1"><Rich text={c.hero.title} /></h1>
          {c.hero.alert && <p className="inline-flex items-center gap-2 rounded-full border border-danger-line bg-danger-bg px-[18px] py-2 text-[17px] font-semibold text-danger-soft"><Icon name="alert" /><span><Rich text={c.hero.alert} /></span></p>}
          <p className="t-lead"><Rich text={c.hero.subtitle} bold="text-strong" /></p>
          <h2 className="font-heading text-[22px] leading-[1.4] text-strong lp:text-[24px]"><Rich text={c.hero.problemsTitle} /></h2>
          <div className="-mt-2 grid w-full max-w-[1052px] grid-cols-1 gap-4 lp:grid-cols-3">
            {c.hero.problems.filter(hasText).map((p, i) => (
              <div key={i} className={`${card} flex flex-col items-center p-6`}>
                <Photo src={p.iconImage} width={96} className="size-24 object-contain" />
                <div className="t-h3 mt-3"><Rich text={p.title} /></div>
                <div className="font-bold text-alert"><Rich text={p.problem} /></div>
                <div className="mt-3 rounded-full border border-flame/60 bg-flame-bg px-4 py-1 text-[15px] font-bold text-flame-deep"><Rich text={p.solution} /></div>
              </div>
            ))}
          </div>
          <p className="max-w-[640px] text-xl"><Rich text={c.hero.scheduleIntro} /></p>
          <div className="grid w-full max-w-[820px] grid-cols-1 gap-4 lp:grid-cols-3">
            {c.hero.schedule.filter(hasText).map((s, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-flame-line bg-page-card pb-4">
                <div className="bg-flame-gradient py-1 text-base font-bold text-navy"><Rich text={s.month} /></div>
                <div className="mt-3 font-heading text-[52px] leading-none text-strong"><Rich text={s.day} /></div>
                <div className="text-[15px] text-muted"><Rich text={s.weekday} /></div>
                <div className="mt-2 font-bold text-flame-deep"><Rich text={s.topic} /></div>
                <div className="text-[15px] text-soft"><Rich text={s.time} /></div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-soft">
            {c.hero.facts.filter(hasText).map((fact, i) => <span key={i} className="inline-flex items-center gap-2"><Icon name={(["video", "user", "gift"] as const)[i % 3]} className="text-flame-deep" /><Rich text={fact} /></span>)}
          </div>
          {hasText([c.brand.regularPrice, c.hero.freeText]) && <div className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-2">
            {c.brand.regularPrice && <s className="text-[22px] text-dim decoration-alert"><Rich text={c.brand.regularPrice} /></s>}
            <span className="font-heading text-[clamp(40px,5vw,52px)] leading-none text-flame-deep"><Rich text={c.hero.freeText} /></span>
          </div>}
          <p className="-mt-2.5 text-[17px] text-soft"><Rich text={c.hero.freeNote} bold="text-strong" /></p>
          <Countdown {...clock} box="w-[68px] border border-flame-line py-2" />
          <Cta main pulse top={c.hero.buttonTop} note={c.hero.buttonNote}>{c.hero.button}</Cta>
          <p className="-mt-2 text-sm text-muted"><Rich text={c.hero.footnote} /></p>
        </section>

        {hasText(c.quote) && <section className={`border-y ${raised}`}>
          <div className={`${wide} grid grid-cols-1 items-center gap-10 py-14 lp:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lp:py-16`}>
            <div className="lp:-mb-16 lp:self-end"><Portrait src={c.quote.photoImage} alt={c.quote.author} glow="rgba(255,138,0,.28)" height="max-h-[460px] lp:max-h-[560px]" /></div>
            <figure>
              <svg viewBox="0 0 48 36" width="44" height="34" fill="#ff8a00" aria-hidden="true"><path d="M0 0h20v16c0 11-6 18-16 20v-7c4-2 6-5 6-9H0zM27 0h20v16c0 11-6 18-16 20v-7c4-2 6-5 6-9H27z" /></svg>
              <blockquote className="mb-4 mt-2 font-heading text-[clamp(22px,3vw,34px)] leading-[1.4] text-flame-deep"><Rich text={c.quote.text} /></blockquote>
              <figcaption className="text-xl text-soft"><Rich text={c.quote.author} /></figcaption>
            </figure>
          </div>
        </section>}

        {hasText(c.how) && <section className={`${mid} ${pad} text-center`}>
          <p className="t-eyebrow"><Rich text={c.how.eyebrow} /></p>
          <h2 className="t-h2 mb-8 mt-2"><Rich text={c.how.title} /></h2>
          <div className="grid grid-cols-1 items-center pair gap-4 lp:grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)]">
            {hasText([c.how.leftTitle, c.how.leftText]) && <div className={`${card} p-7`}><Photo src={c.how.leftImage} width={112} className="mx-auto size-28 object-contain" /><div className="t-h3 mt-3"><Rich text={c.how.leftTitle} /></div><div className="mt-1 text-soft"><Rich text={c.how.leftText} /></div></div>}
            {hasText([c.how.leftTitle, c.how.leftText]) && hasText([c.how.rightTitle, c.how.rightText]) && <div className="hidden text-[44px] font-extrabold text-flame-deep lp:block" aria-hidden="true">→</div>}
            {hasText([c.how.rightTitle, c.how.rightText]) && <div className={`${card} p-7`}><Photo src={c.how.rightImage} width={112} className="mx-auto size-28 object-contain" /><div className="t-h3 mt-3"><Rich text={c.how.rightTitle} /></div><div className="mt-1 text-soft"><Rich text={c.how.rightText} /></div></div>}
          </div>
          {hasText([c.how.boxTop, c.how.boxTitle, c.how.boxQuestion]) && <div className="mx-auto mt-12 max-w-[720px] rounded-3xl border-2 border-flame bg-flame-bg px-[18px] py-8 lp:px-6">
            <div className="text-xl font-bold text-flame-deep"><Rich text={c.how.boxTop} /></div>
            <div className="my-2 text-balance font-heading text-[clamp(28px,4.2vw,40px)] leading-[1.28] text-strong"><Rich text={c.how.boxTitle} /></div>
            <div className="text-[22px] font-bold text-alert"><Rich text={c.how.boxQuestion} /></div>
          </div>}
          <p className="mb-3 mt-8 text-soft"><Rich text={c.how.buttonIntro} /></p>
          <Cta top={c.how.buttonTop}>{c.how.button}</Cta>
        </section>}

        {c.redBand.text && <div className="bg-slate-gradient px-[18px] py-10 text-center lp:px-6"><p className="font-heading text-[clamp(22px,3vw,34px)] leading-[1.4] text-white"><Rich text={c.redBand.text} bold="text-flame-light" /></p></div>}

        {hasText(c.fear) && <section className="bg-danger-deep">
          <div className={`${wide} ${pad} grid grid-cols-1 items-start gap-12 lp:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]`}>
            <div>
              <h2 className="t-h2"><Rich text={c.fear.title} /></h2>
              <p className="mb-2 mt-4 text-[22px] font-bold text-strong"><Rich text={c.fear.subtitle} /></p>
              <p className="t-lead mb-6"><Rich text={c.fear.lead} /></p>
              <ul className="flex flex-col gap-3">
                {c.fear.items.filter(hasText).map((item, i) => <li key={i} className="flex items-start gap-3.5 rounded-xl bg-danger-bg px-4 py-3.5"><Icon name="cross" className="mt-1 text-alert" /><span><Rich text={item} /></span></li>)}
              </ul>
            </div>
            <div className="flex flex-col gap-5">
              <Portrait src={c.fear.photoImage} alt="" glow="rgba(212,32,39,.25)" height="max-h-[340px] lp:max-h-[380px]" />
              {hasText([c.fear.boxTitle, c.fear.boxText]) && <div className="rounded-[20px] border-2 border-alert p-6">
                <p className="mb-2.5 font-heading text-[22px] leading-[1.4] lp:text-[24px]"><Rich text={c.fear.boxTitle} /></p>
                <p className="text-soft"><Rich text={c.fear.boxText} /></p>
              </div>}
              <p className="text-[19px]"><Rich text={c.fear.note} /></p>
              <Cta main>{c.fear.button}</Cta>
            </div>
          </div>
        </section>}

        {hasText(c.causes) && <section className={`${wide} ${pad}`}>
          <h2 className="t-h2 mb-3 text-center"><Rich text={c.causes.title} /></h2>
          <p className="t-lead mx-auto mb-10 max-w-[720px] text-center"><Rich text={c.causes.lead} /></p>
          <div className="grid grid-cols-1 gap-5 lp:grid-cols-3">
            {c.causes.items.filter(hasText).map((item, i) => (
              <div key={i} className={`${card} flex flex-col gap-3 p-7`}>
                {item.problem && <div className="t-label"><Rich text={c.causes.problemLabel} /></div>}<div className="t-h3 -mt-1.5"><Rich text={item.problem} /></div>
                {item.cause && <div className="t-label"><Rich text={c.causes.causeLabel} /></div>}<div className="-mt-1.5 font-semibold text-alert"><Rich text={item.cause} /></div>
                <div className="mt-auto rounded-xl border border-flame/60 bg-flame-bg px-4 py-3 font-heading text-[22px] text-flame-deep"><Rich text={item.solution} /></div>
              </div>
            ))}
          </div>
          <p className="mt-10 text-center font-display text-[21px] font-bold text-flame-deep lp:text-[24px]"><Rich text={c.causes.closing} /></p>
        </section>}

        {hasText([c.learn, c.quiz, c.value]) && <section className={`border-t ${raised}`}>
          <div className={`mx-auto max-w-[1000px] px-[18px] lp:px-6 ${pad}`}>
            <p className="t-eyebrow text-center"><Rich text={c.learn.eyebrow} /></p>
            <h2 className="t-h2 mb-8 mt-2 text-center"><Rich text={c.learn.title} /></h2>
            {days.slice(0, 1).map(day)}
            {hasText(c.quiz) && <div className="my-10 text-center">
              <h3 className="t-h2 mb-6"><Rich text={c.quiz.title} /></h3>
              <div className="grid grid-cols-1 gap-4 lp:grid-cols-3">
                {quiz.map((q, i) => i === quiz.length - 1 ? (
                  <div key={i} className="rounded-2xl border-2 border-alert bg-danger-bg p-5"><div className="text-danger-soft"><Rich text={q.question} /></div><div className="text-[24px] font-extrabold text-alert"><Rich text={q.answer} /></div></div>
                ) : (
                  <div key={i} className="rounded-2xl border border-line bg-page-card p-5"><div className="text-muted"><Rich text={q.question} /></div><div className="text-[22px] font-bold"><Rich text={q.answer} /></div></div>
                ))}
              </div>
              <Cta className="mt-6">{c.quiz.button}</Cta>
            </div>}
            {hasText(c.value) && <div className="mb-12 rounded-[28px] border-2 border-flame bg-page px-4 py-12 text-center lp:px-6">
              <div className="text-xs font-bold tracking-[2px] text-muted lp:text-sm lp:tracking-[4px]"><Rich text={c.value.eyebrow} /></div>
              <div className="my-3 font-heading text-[clamp(36px,8vw,64px)] leading-[1.1] text-flame-deep"><Rich text={c.value.big} /></div>
              <div className="inline-block rounded-full bg-steel px-5 py-1.5 text-xl font-bold text-white"><Rich text={c.value.badge} /></div>
              <p className="mx-auto mb-1 mt-5 max-w-[640px] text-xl"><Rich text={c.value.lead} /></p>
              <p className="mx-auto max-w-[640px] text-soft"><Rich text={c.value.text} /></p>
              <p className="mb-4 mt-5 font-heading text-[22px] lp:text-[26px]"><Rich text={c.value.closing} /></p>
              <Cta top={c.value.buttonTop}>{c.value.button}</Cta>
            </div>}
            <div className="flex flex-col gap-6">{days.slice(1).map(day)}</div>
            <div className="mt-10 text-center"><Cta main pulse>{c.learn.button}</Cta></div>
          </div>
        </section>}

        {c.goldBand.text && <div className="border-y border-flame/40 bg-flame-bg px-6 py-10 text-center"><p className="font-heading text-[clamp(22px,3vw,34px)] leading-[1.4] text-strong"><Rich text={c.goldBand.text} /></p></div>}

        {hasText(c.story) && <section className={`${wide} ${pad} grid grid-cols-1 items-center gap-12 lp:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]`}>
          <Portrait src={c.story.photoImage} alt="" glow="rgba(255,138,0,.25)" height="max-h-[420px] lp:max-h-[600px]" />
          <div>
            <p className="t-eyebrow"><Rich text={c.story.eyebrow} /></p>
            <h2 className="t-h2 mb-6 mt-1.5"><Rich text={c.story.title} /></h2>
            <div className="mb-6 grid grid-cols-3 gap-3">
              {c.story.stats.filter(hasText).map((s, i) => <div key={i} className="rounded-2xl border border-line bg-page-card p-4 text-center"><div className={`font-heading text-[clamp(26px,3vw,36px)] leading-none ${i === 2 ? "text-alert" : "text-flame-deep"}`}><Rich text={s.value} /></div><div className="text-soft"><Rich text={s.label} /></div></div>)}
            </div>
            <p className="mb-4 text-soft"><Rich text={c.story.text} bold="text-strong" /></p>
            {hasText([c.story.fromText, c.story.toText]) && <div className="my-5 flex flex-wrap items-center gap-3 font-heading text-[22px] lp:text-[24px]"><span className="text-dim line-through decoration-alert"><Rich text={c.story.fromText} /></span>{c.story.fromText && c.story.toText && <span className="text-flame-deep">→</span>}<span className="text-flame-deep"><Rich text={c.story.toText} /></span></div>}
            <p className="mb-4 text-soft"><Rich text={c.story.text2} bold="text-strong" /></p>
            <p className="mb-6 text-xl font-bold"><Rich text={c.story.closing} /></p>
            <Cta>{c.story.button}</Cta>
          </div>
        </section>}

        {hasText(c.mentor) && <section className={`border-y ${raised}`}>
          <div className={`${wide} ${pad}`}>
            <div className="grid grid-cols-1 items-center gap-12 lp:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)]">
              <Photo src={c.mentor.photoImage} width={600} alt={c.mentor.name} className="h-[460px] w-full rounded-3xl border-[3px] border-flame object-cover object-top" />
              <div>
                <p className="t-eyebrow"><Rich text={c.mentor.eyebrow} /></p>
                <h2 className="t-h2 mb-2.5 mt-1.5"><Rich text={c.mentor.name} /></h2>
                <p className="t-lead mb-5"><Rich text={c.mentor.bio} /></p>
                <div className="mb-5 grid grid-cols-2 gap-3 lp:grid-cols-4">
                  {c.mentor.stats.filter(hasText).map((s, i) => <div key={i} className="rounded-[14px] bg-page p-3.5"><div className="font-heading text-[26px] leading-[1.1] text-flame-deep"><Rich text={s.value} /></div><div className="text-[15px] text-soft"><Rich text={s.label} /></div></div>)}
                </div>
                {hasText(c.mentor.tags) && <><p className="mb-2.5 text-soft"><Rich text={c.mentor.tagsTitle} /></p>
                  <div className="mb-5 flex flex-wrap gap-2">{c.mentor.tags.filter(hasText).map((tag, i) => <span key={i} className="rounded-full border border-line bg-page px-3.5 py-1.5"><Rich text={tag} /></span>)}</div></>}
                <p className="text-xl font-bold"><Rich text={c.mentor.closing} /></p>
              </div>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-4 lp:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <Photo src={c.mentor.galleryOneImage} width={680} className="h-[360px] w-full rounded-[20px] object-cover" />
              <Photo src={c.mentor.galleryTwoImage} width={680} className="h-[360px] w-full rounded-[20px] object-cover" />
            </div>
          </div>
        </section>}

        {hasText(c.fit) && <section className={`${mid} ${pad}`}>
          <h2 className="t-h2 mb-8 text-center"><Rich text={c.fit.title} /></h2>
          <div className="grid grid-cols-1 pair gap-5 lp:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
            {hasText([c.fit.yesTitle, c.fit.yes]) && <div className="rounded-[20px] border-2 border-flame bg-page-card p-7"><div className="mb-3.5 text-[22px] font-extrabold text-flame-deep"><Rich text={c.fit.yesTitle} /></div>
              {c.fit.yes.filter(hasText).map((x, i) => <div key={i} className="mb-2.5 flex gap-2.5"><Icon name="check" className="mt-1 text-flame-deep" /><span><Rich text={x} /></span></div>)}</div>}
            {hasText([c.fit.noTitle, c.fit.no]) && <div className="rounded-[20px] border border-line bg-page-deep p-7 text-muted"><div className="mb-3.5 text-[22px] font-extrabold text-soft"><Rich text={c.fit.noTitle} /></div>
              {c.fit.no.filter(hasText).map((x, i) => <div key={i} className="mb-2.5 flex gap-2.5"><Icon name="cross" className="mt-1" /><span><Rich text={x} /></span></div>)}</div>}
          </div>
        </section>}

        {hasText(c.versus) && <section className={`${mid} pb-12 lp:pb-16`}>
          <h2 className="t-h2 mb-7 text-center"><Rich text={c.versus.title} /></h2>
          <div className="grid grid-cols-1 pair gap-5 lp:grid-cols-2">
            {hasText([c.versus.leftLabel, c.versus.leftTitle, c.versus.leftText]) && <div className="rounded-3xl bg-page-raised p-9 text-center text-muted"><div className="t-label"><Rich text={c.versus.leftLabel} /></div><div className="t-h3 my-3 lp:text-[28px]"><Rich text={c.versus.leftTitle} /></div><div className="text-[22px] font-bold text-alert"><Rich text={c.versus.leftText} /></div></div>}
            {hasText([c.versus.rightLabel, c.versus.rightTitle, c.versus.rightText]) && <div className="rounded-3xl border-2 border-flame bg-flame-bg p-9 text-center shadow-[0_0_60px_rgba(255,138,0,.12)]"><div className="t-eyebrow"><Rich text={c.versus.rightLabel} /></div><div className="t-h3 my-3 lp:text-[28px]"><Rich text={c.versus.rightTitle} /></div><div className="text-[22px] font-bold text-flame-deep"><Rich text={c.versus.rightText} /></div></div>}
          </div>
          <div className="mt-7 text-center"><Cta top={c.versus.buttonTop}>{c.versus.button}</Cta></div>
        </section>}

        {hasText(c.faq) && <section className={`border-t ${raised}`}>
          <div className={`mx-auto max-w-[860px] px-[18px] lp:px-6 ${pad}`}>
            <h2 className="t-h2 mb-7 text-center"><Rich text={c.faq.title} /></h2>
            <div className="flex flex-col gap-3">
              {c.faq.items.filter(hasText).map((f, i) => (
                <details key={i} className="group rounded-[14px] border border-line bg-page px-5 py-4">
                  <summary className="flex justify-between gap-3 text-[19px] font-bold"><Rich text={f.question} /><span aria-hidden="true" className="text-2xl leading-none text-flame-deep transition-transform group-open:rotate-45">+</span></summary>
                  <p className="mt-3 text-soft"><Rich text={f.answer} /></p>
                </details>
              ))}
            </div>
          </div>
        </section>}

        <section className={`${mid} ${pad}`}>
          <h2 className="t-h2 mb-7 text-center"><Rich text={c.offer.title} /></h2>
          <div className="mb-12 grid grid-cols-1 pair gap-5 lp:grid-cols-2">
            {hasText([c.offer.leftTitle, c.offer.leftText]) && <div className={`${card} p-7 text-muted`}><div className="mb-2 text-xl font-extrabold text-soft"><Rich text={c.offer.leftTitle} /></div><p><Rich text={c.offer.leftText} /></p></div>}
            {hasText([c.offer.rightTitle, c.offer.rightText]) && <div className="rounded-[20px] border-2 border-flame bg-flame-bg p-7"><div className="mb-2 text-xl font-extrabold text-flame-deep"><Rich text={c.offer.rightTitle} /></div><p><Rich text={c.offer.rightText} /></p></div>}
          </div>
          <p className="mb-7 text-center text-[22px] font-bold"><Rich text={c.offer.question} /></p>
          <div className="relative mx-auto max-w-[620px] rounded-[28px] border-2 border-flame bg-page px-5 py-8 shadow-[0_0_80px_rgba(255,138,0,.15)] lp:px-7">
            <div className="mb-4 flex items-center gap-4">{logo("size-[84px] rounded-xl")}<div><div className="font-heading text-[22px] leading-[1.25]"><Rich text={c.offer.cardTitle} /></div><div className="text-[15px] text-muted"><Rich text={c.offer.cardNote} /></div></div></div>
            {hasText([c.offer.cardItem, c.brand.regularPrice]) && <div className="flex justify-between gap-3 border-y border-line py-4"><span><Rich text={c.offer.cardItem} /></span>{c.brand.regularPrice && <s className="whitespace-nowrap text-dim"><Rich text={c.brand.regularPrice} /></s>}</div>}
            <div className="mb-2 mt-5 text-center"><div className="text-muted"><Rich text={c.offer.giftNote} /></div><div className="font-heading text-[56px] leading-[1.05] text-flame-deep"><Rich text={c.brand.offerPrice} /></div></div>
            <div id="offer" className="mb-5 mt-3 scroll-mt-14"><Countdown {...clock} box="w-[72px] py-2.5" /></div>
            <JoinForm text={c.offer} />
            {c.offer.safeNote && <p className="mt-3.5 flex items-center justify-center gap-2 text-center text-[15px] text-soft"><Icon name="lock" className="text-flame-deep" /><Rich text={c.offer.safeNote} /></p>}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-page-raised px-6 pb-28 pt-8 text-center text-[15px] text-dim lp:pb-10">
        {logo("mx-auto size-[120px]")}
        <div><Rich text={c.footer.text} />{c.footer.linkUrl && <> · <a href={c.footer.linkUrl} rel="noopener" className="text-dim"><Rich text={c.footer.linkText} /></a></>}</div>
        <nav className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm" aria-label="নীতিমালা"><a href="/privacy" className="text-dim"><Rich text={c.footer.privacyLabel} /></a><a href="/terms" className="text-dim"><Rich text={c.footer.termsLabel} /></a></nav>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-[60] flex items-center gap-2.5 border-t-2 border-flame bg-page px-3 py-2.5 lp:hidden">
        {logo("size-12 flex-none")}
        <div className="min-w-0 flex-1 leading-[1.3]"><div className="text-lg font-extrabold text-flame-deep"><Rich text={c.brand.offerPrice} /> {c.brand.regularPrice && <s className="text-sm font-medium text-dim"><Rich text={c.brand.regularPrice} /></s>}</div><div className="text-[13px] text-muted"><Rich text={c.brand.stickyNote} /></div></div>
        <a href="#offer" className="inline-flex min-h-11 items-center rounded-xl bg-flame-gradient px-4 py-3 text-base font-extrabold text-navy hover:text-navy"><Rich text={c.brand.stickyButton} /></a>
      </div>
    </>
  );
}
