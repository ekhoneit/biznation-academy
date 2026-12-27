import { z } from "zod";
import { db } from "@/lib/db";
import { admin, body, json } from "@/lib/guard";

const change = z.object({ contacted: z.boolean(), joined: z.boolean(), at: z.iso.datetime().nullable() }).partial();
type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^\d{1,18}$/.test(id);

export const PATCH = admin<Context>(async (request, { params }) => {
  const { id } = await params;
  const parsed = change.safeParse(await body(request, 1_000));
  if (!validId(id) || !parsed.success) return json({ error: "Data thik nai" }, 400);
  const { contacted, joined, at } = parsed.data;
  const { count } = await db().lead.updateMany({ where: { id: BigInt(id) }, data: { contacted, joined_at: joined === undefined ? undefined : joined ? (at ? new Date(at) : new Date()) : null } });
  return count ? json({ ok: true }) : json({ error: "Lead paoa jay nai" }, 404);
});

export const DELETE = admin<Context>(async (_request, { params }) => {
  const { id } = await params;
  if (!validId(id)) return json({ error: "Data thik nai" }, 400);
  await db().lead.deleteMany({ where: { id: BigInt(id) } });
  return json({ ok: true });
});
