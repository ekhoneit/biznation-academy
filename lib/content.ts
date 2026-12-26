import "server-only";
import { cache } from "react";
import { query } from "./db";
import { cacheDelete, cacheGet, cacheSet } from "./redis";
import { conform } from "./conform";
import { defaultContent, type SiteContent } from "./default-content";

const KEY = "content";
let lastGood: SiteContent | null = null;

export async function readContent(): Promise<{ content: SiteContent; version: number }> {
  const [row] = await query<{ data: unknown; version: number }>(
    "select data, version from academy.site_content where id = 'landing'",
  );
  return { content: conform(defaultContent, row?.data ?? {}), version: row?.version ?? 0 };
}

/** Landing page: Redis -> database -> shesh bhalo copy */
export const getContent = cache(async (): Promise<SiteContent> => {
  const hit = await cacheGet(KEY);
  if (hit) {
    try { return (lastGood = conform(defaultContent, JSON.parse(hit))); } catch { /* database theke nibo */ }
  }
  try {
    const { content } = await readContent();
    await cacheSet(KEY, JSON.stringify(content));
    return (lastGood = content);
  } catch (error) {
    if (lastGood) return lastGood;
    throw error;
  }
});

/** Onno tab-e age save hoye thakle null (overwrite hobe na). */
export async function saveContent(input: unknown, version: number): Promise<number | null> {
  const data = JSON.stringify(conform(defaultContent, input, true));
  const [row] = await query<{ version: number }>(
    version === 0
      ? `insert into academy.site_content (id, data) values ('landing', $1)
         on conflict (id) do nothing returning version`
      : `update academy.site_content set data = $1, version = version + 1, updated_at = now()
         where id = 'landing' and version = $2 returning version`,
    version === 0 ? [data] : [data, version],
  );
  if (!row) return null;
  await cacheDelete(KEY);
  await cacheSet(KEY, data);
  return row.version;
}
