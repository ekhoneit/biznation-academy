import "server-only";
import { z } from "zod";
import { decrypt, encrypt } from "./crypto";
import { db } from "./db";
import { env } from "./env";
import { lastGood } from "./last-good";
import { cacheDelete, cacheGet, cacheSet } from "./redis";

export const settingsSchema = z.object({
  whatsappUrl: z.string().trim().max(300)
    .regex(/^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com|wa\.me)\/[^\s"'<>\\]+$/, "WhatsApp link thik nai"),
  // Khali = pixel bondho
  pixelId: z.string().trim().regex(/^(\d{8,20})?$/, "Pixel ID-te sudhu number hobe"),
  capiToken: z.string().trim().regex(/^([\w|.-]{40,1000})?$/, "Access Token thik nai, abar copy korun"),
  brevoKey: z.string().trim().max(300).regex(/^(xkeysib-[\w-]{20,})?$/, "Brevo API key thik nai. xkeysib- diye shuru hoy (SMTP key na)"),
}).partial().strict();

export type SettingName = keyof z.infer<typeof settingsSchema>;

export async function getSetting(name: SettingName): Promise<string | null> {
  // Redis-eo sudhu encrypted value thake
  let value = await cacheGet(`setting:${name}`);
  if (!value) {
    const row = await db().setting.findUnique({ where: { name } });
    if (!row) return null;
    value = row.value;
    await cacheSet(`setting:${name}`, value);
  }
  return decrypt(value, env.encryptionKey, name);
}

export async function saveSettings(input: z.infer<typeof settingsSchema>) {
  const values = { ...input };
  // Token ekta pixel-er jonno. Pixel bodlale purono token-e event jeto na, tai muche dei.
  if (values.pixelId !== undefined && !values.capiToken && values.pixelId !== ((await getSetting("pixelId")) ?? "")) values.capiToken = "";
  const entries = Object.entries(values).filter((e): e is [SettingName, string] => typeof e[1] === "string");
  if (!entries.length) return;
  await db().$transaction(entries.map(([name, plain]) => {
    const value = encrypt(plain, env.encryptionKey, name);
    return db().setting.upsert({ where: { name }, create: { name, value }, update: { value } });
  }));
  await Promise.all(entries.map(([n]) => cacheDelete(`setting:${n}`)));
  if (values.whatsappUrl) whatsapp.set(values.whatsappUrl);
  if (values.pixelId !== undefined) store.academyPixel = { id: values.pixelId, until: Date.now() + 60_000 };
}

/** Customer page-er jonno: Redis/database bondho thakleo shesh link ta dekhay. */
const whatsapp = lastGood(() => getSetting("whatsappUrl"));
export async function whatsappLink(): Promise<string | null> {
  try { return await whatsapp.get(); } catch (error) { console.error("[whatsapp]", error); return null; }
}

/** Landing page-er pixel. Database slow thakleo page 1.5 second-er beshi atkay na. */
const store = globalThis as unknown as { academyPixel?: { id: string; until: number } };
export async function pixelId(): Promise<string> {
  const known = store.academyPixel;
  if (known && known.until > Date.now()) return known.id;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const id = await Promise.race([
      getSetting("pixelId"),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), 1_500); }),
    ]);
    store.academyPixel = { id: id ?? "", until: Date.now() + 60_000 };
  } catch (error) {
    console.error("[pixel]", error);
    store.academyPixel = { id: known?.id ?? "", until: Date.now() + 5_000 };
  } finally { clearTimeout(timer); }
  return store.academyPixel.id;
}

/** Token kokhono browser-e pathano hoy na, sudhu ache kina. */
export async function settingsView() {
  const [whatsappUrl, pixel, token, brevo] = await Promise.all([getSetting("whatsappUrl"), getSetting("pixelId"), getSetting("capiToken"), getSetting("brevoKey")]);
  return { whatsappUrl: whatsappUrl ?? "", pixelId: pixel ?? "", hasToken: !!token, hasBrevo: !!brevo };
}
export type SettingsView = Awaited<ReturnType<typeof settingsView>>;
