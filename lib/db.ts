import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import { env } from "./env";
import { SUPABASE_CA } from "./supabase-ca.mjs";

const create = () => {
  const { hostname } = new URL(env.databaseUrl);
  const supabase = hostname.endsWith(".supabase.com") || hostname.endsWith(".supabase.co");
  const adapter = new PrismaPg(
    {
      connectionString: env.databaseUrl,
      ssl: supabase ? { ca: SUPABASE_CA } : undefined,
      max: 8,
      idleTimeoutMillis: 60_000,
      connectionTimeoutMillis: 8_000,
      keepAlive: true,
    },
    { schema: "academy" },
  );
  return new PrismaClient({ adapter });
};

const store = globalThis as unknown as { academyPrisma?: ReturnType<typeof create> };
export const db = () => (store.academyPrisma ??= create());
