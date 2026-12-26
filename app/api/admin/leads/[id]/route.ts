import { db } from "@/lib/db";
import { admin, body, json } from "@/lib/guard";

type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^\d{1,18}$/.test(id);

export const PATCH = admin<Context>(async (request, { params }) => {
  const { id } = await params;
  const input = (await body(request, 1_000)) as { contacted?: unknown } | null;
  if (!validId(id) || typeof input?.contacted !== "boolean") return json({ error: "Data thik nai" }, 400);
  const { count } = await db().lead.updateMany({ where: { id: BigInt(id) }, data: { contacted: input.contacted } });
  return count ? json({ ok: true }) : json({ error: "Lead paoa jay nai" }, 404);
});

export const DELETE = admin<Context>(async (_request, { params }) => {
  const { id } = await params;
  if (!validId(id)) return json({ error: "Data thik nai" }, 400);
  await db().lead.deleteMany({ where: { id: BigInt(id) } });
  return json({ ok: true });
});
