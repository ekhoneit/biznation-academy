import "server-only";
import { Redis } from "ioredis";
import { env } from "./env";

const store = globalThis as unknown as {
  academyRedis?: Redis;
  academyHits?: Map<string, { count: number; until: number }>;
};

function client(): Redis | null {
  if (!env.redisUrl) return null;
  if (!store.academyRedis) {
    // Redis bondho thakle request atkabe na, sathe sathe database-e chole jabe.
    store.academyRedis = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2_000,
      commandTimeout: 1_000,
      keyPrefix: "academy:",
    });
    let last = 0;
    store.academyRedis.on("error", (e: Error) => {
      if (Date.now() - last > 60_000) { last = Date.now(); console.error("[redis]", e.message); }
    });
  }
  return store.academyRedis;
}

export async function cacheGet(key: string): Promise<string | null> {
  try { return (await client()?.get(key)) ?? null; } catch { return null; }
}

export async function cacheSet(key: string, value: string, seconds = 300) {
  try { await client()?.set(key, value, "EX", seconds); } catch { /* cache optional */ }
}

export async function cacheDelete(key: string) {
  try { await client()?.del(key); } catch { /* TTL-e nijei muche jabe */ }
}

const HIT = "local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end return n";

/** true = limit-er moddhe ache */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const redis = client();
  if (redis) {
    try { return Number(await redis.eval(HIT, 1, `rl:${key}`, seconds)) <= max; } catch { /* niche memory limiter */ }
  }
  const hits = (store.academyHits ??= new Map());
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const hit = hits.get(key);
  if (!hit || hit.until < now) { hits.set(key, { count: 1, until: now + seconds * 1000 }); return true; }
  return ++hit.count <= max;
}
