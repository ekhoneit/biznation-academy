import "server-only";
import { Pool, type QueryResultRow } from "pg";
import { env } from "./env";
import { SUPABASE_CA } from "./supabase-ca.mjs";

const store = globalThis as unknown as { academyPool?: Pool };

export function db(): Pool {
  if (!store.academyPool) {
    const { hostname } = new URL(env.databaseUrl);
    const supabase = hostname.endsWith(".supabase.com") || hostname.endsWith(".supabase.co");
    store.academyPool = new Pool({
      connectionString: env.databaseUrl,
      ssl: supabase ? { ca: SUPABASE_CA } : undefined,
      max: 8,
      idleTimeoutMillis: 60_000,
      connectionTimeoutMillis: 8_000,
      keepAlive: true,
    });
    store.academyPool.on("error", (e) => console.error("[db]", e.message));
  }
  return store.academyPool;
}

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await db().query<T>(text, params)).rows;
}
