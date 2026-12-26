import { query } from "@/lib/db";
import { admin, body, json } from "@/lib/guard";

type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^\d{1,18}$/.test(id);

export const PATCH = admin<Context>(async (request, { params }) => {
  const { id } = await params;
  const input = (await body(request, 1_000)) as { contacted?: unknown } | null;
  if (!validId(id) || typeof input?.contacted !== "boolean") return json({ error: "Data thik nai" }, 400);
  const rows = await query("update academy.leads set contacted = $2 where id = $1 returning id", [id, input.contacted]);
  return rows.length ? json({ ok: true }) : json({ error: "Lead paoa jay nai" }, 404);
});

export const DELETE = admin<Context>(async (_request, { params }) => {
  const { id } = await params;
  if (!validId(id)) return json({ error: "Data thik nai" }, 400);
  await query("delete from academy.leads where id = $1", [id]);
  return json({ ok: true });
});
