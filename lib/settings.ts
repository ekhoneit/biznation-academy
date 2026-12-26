import "server-only";
import { z } from "zod";
import { decrypt, encrypt } from "./crypto";
import { query } from "./db";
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
    const [row] = await query<{ value: string }>("select value from academy.settings where name = $1", [name]);
    if (!row) return null;
    value = row.value;
    await cacheSet(`setting:${name}`, value);
  }
  return decrypt(value, env.encryptionKey, name);
}

export async function saveSettings(values: z.infer<typeof settingsSchema>) {
  const entries = Object.entries(values).filter((e): e is [SettingName, string] => typeof e[1] === "string");
  if (!entries.length) return;
  await query(
    `insert into academy.settings (name, value) select * from unnest($1::text[], $2::text[])
     on conflict (name) do update set value = excluded.value, updated_at = now()`,
    [entries.map(([n]) => n), entries.map(([n, v]) => encrypt(v, env.encryptionKey, n))],
  );
  await Promise.all(entries.map(([n]) => cacheDelete(`setting:${n}`)));
}

export async function settingsView() {
  return { whatsappUrl: (await getSetting("whatsappUrl")) ?? "" };
}
export type SettingsView = Awaited<ReturnType<typeof settingsView>>;
