import { cookies } from "next/headers";
import { passLead } from "@/lib/crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sameOrigin } from "@/lib/guard";

export async function POST(request: Request) {
  const id = passLead((await cookies()).get("academy_join")?.value, env.authSecret);
  if (id && sameOrigin(request)) {
    try {
      await db().lead.updateMany({ where: { id: BigInt(id), clicked_at: null }, data: { clicked_at: new Date() } });
    } catch (error) { console.error("[clicked]", error); }
  }
  return new Response(null, { status: 204 });
}
