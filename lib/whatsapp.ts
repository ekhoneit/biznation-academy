import { normalizePhone } from "./lead.ts";

export type Joined = { who: string; phone: string | null; at: string | null };

const pad = (n: number | string) => String(n).padStart(2, "0");
const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NATIVE = /^\[?(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]\.?m\.?)?\]?\s*(?:-\s*)?(.*)$/i;

/** Export-er shomoy Bangladesh-er dhora hoy */
function when(day: string, hour: string, minute: string, half?: string): string | null {
  let h = Number(hour);
  if (half) h = (h % 12) + (/^p/i.test(half) ? 12 : 0);
  const date = new Date(`${day}T${pad(h)}:${minute}:00+06:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Group export theke ekhon ke ke group-e ache. Sudhu WhatsApp-er nijer "joined/added/left" line dhore, customer-er message na. */
export function readExport(text: string): { joined: Joined[]; left: string[] } {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/[\u202f\u00a0]/g, " ").trim());
  const plain = (l: string) => l.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
  // 26/12 na 12/26: file-er kono line-e 2nd number 12-r beshi hole oita din
  const monthFirst = lines.some((l) => Number(plain(l).match(NATIVE)?.[2]) > 12);
  const people = new Map<string, Joined & { inside: boolean }>();
  let day = "";

  for (const line of lines) {
    const heading = line.match(/^#+\s+([a-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})$/i);
    if (heading) { day = `${heading[3]}-${pad(months.indexOf(heading[1].toLowerCase()) + 1)}-${pad(heading[2])}`; continue; }

    let at: string | null, event: string;
    const marked = line.match(/^\[(\d{1,2}):(\d{2})\s*([ap]m)?\]\s+__(.+)__$/i);
    if (marked) {
      at = when(day, marked[1], marked[2], marked[3]);
      event = plain(marked[4]);
    } else {
      const native = plain(line).match(NATIVE);
      if (!native) continue;
      const [, a, b, year, hour, minute, half, rest] = native;
      at = when(`${year.length === 2 ? `20${year}` : year}-${pad(monthFirst ? a : b)}-${pad(monthFirst ? b : a)}`, hour, minute, half);
      // iPhone-e system line: "Group nam: <lukano chinho>+880... joined"
      event = line.includes(": \u200e") ? plain(line.slice(line.lastIndexOf(": \u200e") + 2)) : rest;
      if (event.includes(": ")) continue;
    }

    const inside = event.match(/^(.+?) joined (?:via|using|from|the group|this group)\b/) ?? event.match(/^.+? added (.+?)\.?$/) ?? event.match(/^(.+?) was added\b/);
    const outside = inside ? null : event.match(/^(.+?) left\.?$/) ?? event.match(/^.+? removed (.+?)\.?$/);
    for (const raw of (inside ?? outside)?.[1].split(/, | and /) ?? []) {
      const who = raw.replace(/^~\s*/, "").trim().slice(0, 100);
      if (!who || /^you$/i.test(who)) continue;
      const digits = /^\+?[\d\s\-()]+$/.test(who) ? normalizePhone(who) : "";
      const phone = /^01[3-9]\d{8}$/.test(digits) ? digits : null;
      people.set(phone ?? who, { who, phone, at, inside: !!inside });
    }
  }
  const all = [...people.values()];
  return {
    joined: all.filter((p) => p.inside).map(({ who, phone, at }) => ({ who, phone, at })),
    left: all.flatMap((p) => (!p.inside && p.phone ? [p.phone] : [])),
  };
}

/** Join howar thik age (20 minute-er moddhe) je lead submit ba click korechilo */
export function likely<T extends { times: number[] }>(at: string, leads: T[]): T[] {
  const end = new Date(at).getTime() + 60_000; // export-e second thake na
  return leads
    .map((lead) => ({ lead, gap: Math.min(...lead.times.map((t) => end - t).filter((g) => g > 0 && g < 21 * 60_000)) }))
    .filter((x) => Number.isFinite(x.gap)).sort((a, b) => a.gap - b.gap).slice(0, 3).map((x) => x.lead);
}
