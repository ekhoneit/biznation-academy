import "server-only";
import { z } from "zod";
import { decrypt, encrypt } from "./crypto";
import { db } from "./db";
import { env } from "./env";
import { cacheDelete, cacheGet, cacheSet } from "./redis";

export const settingsSchema = z.object({
  whatsappUrl: z.string().trim().max(300)
    .regex(/^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com|wa\.me)\/[^\s"'<>\\]+$/, "WhatsApp link thik nai"),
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

export async function saveSettings(values: z.infer<typeof settingsSchema>) {
  const entries = Object.entries(values).filter((e): e is [SettingName, string] => typeof e[1] === "string");
  if (!entries.length) return;
  await db().$transaction(entries.map(([name, plain]) => {
    const value = encrypt(plain, env.encryptionKey, name);
    return db().setting.upsert({ where: { name }, create: { name, value }, update: { value } });
  }));
  await Promise.all(entries.map(([n]) => cacheDelete(`setting:${n}`)));
}

export async function settingsView() {
  return { whatsappUrl: (await getSetting("whatsappUrl")) ?? "" };
}
export type SettingsView = Awaited<ReturnType<typeof settingsView>>;
