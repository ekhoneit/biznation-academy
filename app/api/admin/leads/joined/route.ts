import { z } from "zod";
import { admin, body, json } from "@/lib/guard";
import { markJoined } from "@/lib/leads";

const phone = z.string().regex(/^01[3-9]\d{8}$/);
const schema = z.object({
  joined: z.array(z.object({ who: z.string().max(100), phone: phone.nullable(), at: z.iso.datetime().nullable() })).min(1).max(5_000),
  left: z.array(phone).max(5_000),
});

export const POST = admin(async (request) => {
  const parsed = schema.safeParse(await body(request, 1_000_000));
  if (!parsed.success) return json({ error: "Export file thik nai" }, 422);
  return json(await markJoined(parsed.data.joined, parsed.data.left));
});
