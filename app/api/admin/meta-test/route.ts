import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { admin, body, json } from "@/lib/guard";
import { leadEvent, sendToMeta } from "@/lib/meta";
import { getSetting } from "@/lib/settings";
import { visitOf } from "@/lib/visit";

const schema = z.object({ code: z.string().trim().regex(/^TEST\w{1,20}$/i, "Test code thik nai (TEST12345 er moto)") });

/** Test Events tab-e ekta nokol Lead pathay. Test code chara kokhono jay na. */
export const POST = admin(async (request) => {
  const parsed = schema.safeParse(await body(request, 500));
  if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 422);
  const [pixel, token] = await Promise.all([getSetting("pixelId"), getSetting("capiToken")]);
  if (!pixel || !token) return json({ error: "Age Pixel ID ar Access Token save korun" }, 400);
  const event = leadEvent({ name: "Test User", phone: "01700000000", email: "test@example.com" }, `test.${randomUUID()}`, { ...(await visitOf(request)), url: `${env.appUrl}/` });
  const failed = await sendToMeta(pixel, token, event, parsed.data.code, []);
  return failed ? json({ error: `Meta: ${failed}` }, 502) : json({ ok: true });
});
