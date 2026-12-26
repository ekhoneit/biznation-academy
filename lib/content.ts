import "server-only";
import { cache } from "react";
import { db } from "./db";
import { Prisma } from "./generated/prisma/client";
import { cacheDelete, cacheGet, cacheSet } from "./redis";
import { conform } from "./conform";
import { defaultContent, type SiteContent } from "./default-content";

const KEY = "content";
let lastGood: SiteContent | null = null;

export async function readContent(): Promise<{ content: SiteContent; version: number }> {
  const row = await db().siteContent.findUnique({ where: { id: "landing" } });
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
  const data = conform(defaultContent, input, true);
  if (version === 0) {
    try {
      await db().siteContent.create({ data: { id: "landing", data } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
      throw error;
    }
  } else {
    const { count } = await db().siteContent.updateMany({
      where: { id: "landing", version },
      data: { data, version: { increment: 1 } },
    });
    if (!count) return null;
  }
  await cacheDelete(KEY);
  await cacheSet(KEY, JSON.stringify(data));
  return version + 1;
}
