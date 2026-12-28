import "server-only";
import { randomUUID } from "node:crypto";
import { mailOffToken } from "./crypto";
import { db } from "./db";
import { env } from "./env";
import { mailRoom, release, reserve } from "./mail-limit";
import { mailBody } from "./mail-text";
import { getSetting } from "./settings";

const API = "https://api.brevo.com/v3";
const sender = { email: "info@biznationbd.com", name: "Biznation Academy" };

export type Person = { id: string; name: string; email: string; joined: boolean; clicked: boolean; sentAt: string | null; off: boolean };
export type MailView = { people: Person[]; hasKey: boolean; credits: number | null; problem: string | null; left: number; nextAt: string | null };
type Send = { sent: number; warning?: string } | { error: string };

/** `sure: false` = gese kina jana jay nai (network kete geche) */
async function brevo(key: string, path: string, payload?: unknown): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; sure: boolean; reason: string }> {
  try {
    const response = await fetch(API + path, {
      method: payload ? "POST" : "GET",
      headers: { "api-key": key, accept: "application/json", ...(payload ? { "content-type": "application/json" } : {}) },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(payload ? 60_000 : 8_000),
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (response.ok) return { ok: true, data };
    return { ok: false, sure: response.status < 500, reason: String(data.message ?? data.code ?? `HTTP ${response.status}`) };
  } catch (error) {
    return { ok: false, sure: false, reason: error instanceof Error ? error.message : "network" };
  }
}

/** Free plan-e aj ar koyta mail baki. Onno plan-e ba na jana gele null. */
async function quota(key: string): Promise<{ credits: number | null; problem: string | null }> {
  const result = await brevo(key, "/account");
  // Shimito permission-er key: baki koyta jana jay na, kintu mail pathano jay
  if (!result.ok && result.sure && /not authorized for resource/i.test(result.reason)) return { credits: null, problem: null };
  if (!result.ok) return { credits: null, problem: result.reason };
  const plans = Array.isArray(result.data.plan) ? (result.data.plan as { type?: string; credits?: number }[]) : [];
  const free = plans.find((p) => p.type === "free");
  return { credits: typeof free?.credits === "number" ? Math.max(0, Math.floor(free.credits)) : null, problem: null };
}

export async function mailView(): Promise<MailView> {
  const [leads, log, key, room] = await Promise.all([
    db().lead.findMany({ orderBy: [{ created_at: "desc" }, { id: "desc" }], select: { id: true, name: true, email: true, joined_at: true, clicked_at: true } }),
    db().mailLog.findMany({ select: { email: true, sent_at: true, off_at: true } }),
    getSetting("brevoKey"),
    mailRoom(),
  ]);
  const logs = new Map(log.map((l) => [l.email, l]));
  const people = new Map<string, Person>(); // ek email = ek jon
  for (const lead of leads) {
    const seen = people.get(lead.email);
    if (seen) { seen.joined ||= !!lead.joined_at; seen.clicked ||= !!lead.clicked_at; continue; }
    const past = logs.get(lead.email);
    people.set(lead.email, {
      id: String(lead.id), name: lead.name, email: lead.email, joined: !!lead.joined_at, clicked: !!lead.clicked_at,
      sentAt: past?.sent_at?.toISOString() ?? null, off: !!past?.off_at,
    });
  }
  return { people: [...people.values()], hasKey: !!key, ...room, ...(key ? await quota(key) : { credits: null, problem: null }) };
}

export async function sendTest(to: string, subject: string, text: string): Promise<Send> {
  const key = await getSetting("brevoKey");
  if (!key) return { error: "সেটিংসে Brevo API key দিন" };
  const id = randomUUID(), full = await reserve(id, 1);
  if (full) return { error: full };
  const result = await brevo(key, "/smtp/email", { sender, to: [{ email: to }], subject: `[Test] ${subject}`, ...mailBody(text, `${env.appUrl}/mail-off`) });
  if (!result.ok && result.sure) await release(id);
  return result.ok ? { sent: 1 } : { error: `Brevo: ${result.reason}` };
}

/** `again` na dile jader age mail gese tader abar jay na. Email bondho kora lok-ra kokhono pay na. */
export async function sendMail(ids: string[], subject: string, text: string, again: boolean): Promise<Send> {
  const key = await getSetting("brevoKey");
  if (!key) return { error: "সেটিংসে Brevo API key দিন" };
  const leads = await db().lead.findMany({ where: { id: { in: ids.map(BigInt) } }, select: { id: true, email: true } });
  const byEmail = new Map(leads.map((l) => [l.email, l.id]));
  const { credits, problem } = await quota(key);
  if (problem) return { error: `Brevo: ${problem}` };
  if (credits !== null && credits < byEmail.size) return { error: `Brevo-তে আজ আর ${credits}টি ইমেইল বাকি। ${credits} জন বা কম সিলেক্ট করুন` };

  // Pathanor agei "pathano" lekha hoy, tai double click ba duita tab theke ek jon 2 bar pay na
  const emails = [...byEmail.keys()], batch = randomUUID();
  const before = await db().mailLog.findMany({ where: { email: { in: emails } }, select: { email: true, sent_at: true } });
  const claimed = await db().$queryRaw<{ email: string }[]>`
    insert into academy.mail_log as m (email, sent_at, batch)
    select e, now(), ${batch}::uuid from unnest(${emails}::text[]) as e
    on conflict (email) do update set sent_at = excluded.sent_at, batch = excluded.batch
    where m.off_at is null and (m.sent_at is null or (${again}::boolean and m.sent_at < now() - interval '10 minutes'))
    returning email`;
  if (!claimed.length) return { error: "সিলেক্ট করা সবাইকে আগেই পাঠানো হয়েছে, অথবা তারা ইমেইল বন্ধ করেছেন" };

  // Kichu na gele ager obosthay ferot
  const undo = () => {
    const old = new Map(before.map((b) => [b.email, b.sent_at?.toISOString() ?? null]));
    return db().$executeRaw`update academy.mail_log m set sent_at = v.at::timestamptz
      from unnest(${claimed.map((c) => c.email)}::text[], ${claimed.map((c) => old.get(c.email) ?? null)}::text[]) as v(email, at)
      where m.email = v.email and m.batch = ${batch}::uuid`;
  };
  let full: string | null;
  try { full = await reserve(batch, claimed.length); } catch (error) { await undo(); throw error; }
  if (full) { await undo(); return { error: full }; }

  const result = await brevo(key, "/smtp/email", {
    sender, subject, ...mailBody(text, "{{params.off}}"),
    headers: { idempotencyKey: batch },
    // Protyek-er alada mail: keu onno karo email dekhe na
    messageVersions: claimed.map(({ email }) => ({
      to: [{ email }], params: { off: `${env.appUrl}/mail-off?t=${mailOffToken(byEmail.get(email)!, env.authSecret)}` },
    })),
  });
  if (result.ok) return { sent: claimed.length };
  console.error("[mail]", result.reason);
  if (!result.sure) return { sent: claimed.length, warning: `Brevo থেকে নিশ্চিত উত্তর আসেনি (${result.reason})। আবার পাঠানোর আগে Brevo → Transactional → Logs দেখুন` };

  await undo(); // Brevo ney nai
  await release(batch);
  return { error: `Brevo: ${result.reason}` };
}

export async function stopMail(leadId: string) {
  const lead = await db().lead.findUnique({ where: { id: BigInt(leadId) }, select: { email: true } });
  if (lead) await db().mailLog.upsert({ where: { email: lead.email }, create: { email: lead.email, off_at: new Date() }, update: { off_at: new Date() } });
}
