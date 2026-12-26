import { admin, body, json } from "@/lib/guard";
import { saveSettings, settingsSchema, settingsView } from "@/lib/settings";

export const PUT = admin(async (request) => {
  const parsed = settingsSchema.safeParse(await body(request, 4_000));
  if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 422);
  await saveSettings(parsed.data);
  return json(await settingsView());
});
