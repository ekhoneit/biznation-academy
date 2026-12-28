import "server-only";
import { db } from "./db";
import type { Prisma } from "./generated/prisma/client";
import { DAILY, room, type Entry } from "./mail-room";

const NAME = "mailCount"; // settings table-e sudhu shomoy ar shongkha thake, gopon kichu na
type Tx = Prisma.TransactionClient;

async function read(tx: Tx, batch: string | null) {
  const since = new Date(Date.now() - 24 * 3600_000);
  const [row, log] = await Promise.all([
    tx.setting.findUnique({ where: { name: NAME } }),
    // Hishab shuru howar age pathano mail-o dhora hoy
    tx.mailLog.findMany({ where: { sent_at: { gt: since }, OR: [{ batch: null }, ...(batch ? [{ batch: { not: batch } }] : [{ batch: { not: null } }])] }, select: { sent_at: true } }),
  ]);
  let entries: Entry[] = [];
  try { entries = JSON.parse(row?.value ?? "[]"); } catch { /* notun kore shuru */ }
  entries = entries.filter((e) => e.at > since.getTime());
  return { entries, ...room(entries, log.map((l) => l.sent_at!.getTime())) };
}

const save = (tx: Tx, entries: Entry[]) => {
  const value = JSON.stringify(entries);
  return tx.setting.upsert({ where: { name: NAME }, create: { name: NAME, value }, update: { value } });
};
/** Ek shomoy ekta-i hishab, tai duita tab theke chapleo shima par hoy na */
const locked = <T>(run: (tx: Tx) => Promise<T>) => db().$transaction(async (tx) => {
  await tx.$executeRaw`select pg_advisory_xact_lock(hashtext('academy.mailCount'))`;
  return run(tx);
}, { maxWait: 10_000, timeout: 15_000 });

export const mailRoom = async () => {
  const { left, nextAt } = await read(db(), null);
  return { left, nextAt: nextAt ? new Date(nextAt).toISOString() : null };
};

/** Jayga thakle dhore rakhe (null), na thakle keno pathano jabe na ta bole. */
export const reserve = (batch: string, n: number) => locked(async (tx): Promise<string | null> => {
  const { entries, left } = await read(tx, batch);
  if (n > left) return left ? `২৪ ঘণ্টায় সর্বোচ্চ ${DAILY}টি ইমেইল। এখন আর ${left}টি পাঠানো যাবে` : `২৪ ঘণ্টায় ${DAILY}টি ইমেইলের সীমা শেষ। পরে আবার পাঠান`;
  await save(tx, [...entries, { id: batch, at: Date.now(), n }]);
  return null;
});

export const release = (batch: string) => locked(async (tx) => {
  const { entries } = await read(tx, batch);
  await save(tx, entries.filter((e) => e.id !== batch));
});
