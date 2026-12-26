"use client";
import { useSyncExternalStore } from "react";
import type { SiteContent } from "@/lib/default-content";
import { extraLeft, split } from "@/lib/timer";
import { Rich } from "./rich";

const KEY = "academy_timer";
const bn = (n: number) => String(n).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
const subscribe = (tick: () => void) => { const id = setInterval(tick, 1000); return () => clearInterval(id); };

// Visitor prothom bar dhukle shesh somoy thik hoy, browser-e thake; refresh ba abar dhukle notun kore shuru hoy na
let visitorEnd = 0;
function endFor(seconds: number, now: number) {
  if (visitorEnd) return visitorEnd;
  try { visitorEnd = Number(localStorage.getItem(KEY)) || 0; } catch { /* storage bondho */ }
  if (!visitorEnd) {
    visitorEnd = now + seconds + Math.floor(Math.random() * 60);
    try { localStorage.setItem(KEY, String(visitorEnd)); } catch { /* ei page-ei shudhu mone thakbe */ }
  }
  return visitorEnd;
}

type Clock = SiteContent["countdown"];

function useClock(clock: Clock) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => null);
  const personal = clock.visitorToggle === "on";
  if (now === null) return { personal, done: false, parts: null, extra: null };
  const end = personal
    ? endFor(Number(clock.hoursNumber) * 3600 + Number(clock.minutesNumber) * 60, now)
    : Math.floor(Date.parse(clock.deadlineDate) / 1000);
  const done = now >= end;
  return { personal, done, parts: split(Math.max(0, end - now), !personal), extra: personal && done ? extraLeft(now - end, Number(clock.extraMinutesNumber) * 60) : null };
}

const minutes = (s: number) => `${bn(Math.floor(s / 60))}:${bn(s % 60)}`;

export function CountdownBar({ clock }: { clock: Clock }) {
  const { personal, done, parts, extra } = useClock(clock);
  const time = extra !== null ? minutes(extra)
    : !parts ? (personal ? "--:--:--" : "-- দিন --:--:--")
    : personal ? parts.map(bn).join(":") : `${bn(parts[0])} দিন ${parts.slice(1).map(bn).join(":")}`;
  return (
    <>
      <span className="font-display"><Rich text={extra !== null ? clock.extraText : done ? clock.afterText : clock.beforeText} /></span>
      {(!done || personal) && <span className="rounded-md bg-navy px-2 py-px font-display font-bold text-flame-light tabular-nums">{time}</span>}
    </>
  );
}

export function Countdown({ clock, box }: { clock: Clock; box: string }) {
  const { personal, done, parts, extra } = useClock(clock);
  const labels = ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"].slice(personal ? 1 : 0);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-center font-bold text-danger-soft"><Rich text={done ? clock.afterText : clock.beforeText} /></div>
      {(!done || personal) && (
        <div className="flex justify-center gap-2" role="timer" aria-live="off">
          {labels.map((label, i) => (
            <div key={label} className={`rounded-xl bg-page-card text-center ${box}`}>
              <div className="font-heading text-[28px] leading-[1.1] text-strong tabular-nums">{parts ? bn(parts[i]) : "--"}</div>
              <div className="text-xs text-muted">{label}</div>
            </div>
          ))}
        </div>
      )}
      {extra !== null && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-flame bg-flame-bg px-4 py-1.5 text-[15px] font-semibold text-flame-deep" role="timer" aria-live="off">
          <span><Rich text={clock.extraText} /></span>
          <span className="font-display text-[17px] font-bold tabular-nums text-strong">{minutes(extra)}</span>
        </div>
      )}
    </div>
  );
}
