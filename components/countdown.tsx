"use client";
import { useSyncExternalStore } from "react";
import { Rich } from "./rich";

const bn = (n: number) => String(n).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
const subscribe = (tick: () => void) => { const id = setInterval(tick, 1000); return () => clearInterval(id); };

function useLeft(deadline: string) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => null);
  if (now === null) return null;
  const s = Math.max(0, Math.floor(Date.parse(deadline) / 1000) - now);
  return { done: s === 0, parts: [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60] };
}

type Props = { deadline: string; before: string; after: string };

export function CountdownBar({ deadline, before, after }: Props) {
  const left = useLeft(deadline);
  return (
    <>
      <span className="font-display"><Rich text={left?.done ? after : before} /></span>
      {!left?.done && (
        <span className="rounded-md bg-navy px-2 py-px font-display font-bold text-flame-light tabular-nums">
          {left ? `${bn(left.parts[0])} দিন ${left.parts.slice(1).map(bn).join(":")}` : "-- দিন --:--:--"}
        </span>
      )}
    </>
  );
}

export function Countdown({ deadline, before, after, box }: Props & { box: string }) {
  const left = useLeft(deadline);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-center font-bold text-danger-soft"><Rich text={left?.done ? after : before} /></div>
      {!left?.done && (
        <div className="flex justify-center gap-2" role="timer" aria-live="off">
          {["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"].map((label, i) => (
            <div key={label} className={`rounded-xl bg-page-card text-center ${box}`}>
              <div className="font-heading text-[28px] leading-[1.1] text-strong">{left ? bn(left.parts[i]) : "--"}</div>
              <div className="text-xs text-muted">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
