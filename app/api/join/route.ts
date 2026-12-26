import { cookies } from "next/headers";
import { createPass } from "@/lib/crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { body, clientIp, json, sameOrigin } from "@/lib/guard";
import { leadSchema } from "@/lib/lead";
import { allow } from "@/lib/redis";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, 403);
  // Mobile network-e onek customer ek IP share kore, tai limit khub choto na.
  if (!(await allow(`join:${clientIp(request)}`, 40, 600)))
    return json({ error: "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" }, 429);

  const parsed = leadSchema.safeParse(await body(request, 4_000));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return json({ fields }, 422);
  }
  const { name, phone, email, website } = parsed.data;
  if (website) return json({ error: "আবার চেষ্টা করুন" }, 400);

  try {
    await db().lead.upsert({
      where: { phone },
      create: { phone, name, email },
      update: { name, email, submit_count: { increment: 1 }, last_submitted_at: new Date() },
    });
  } catch (error) {
    console.error("[join]", error);
    return json({ error: "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।" }, 500);
  }

  (await cookies()).set("academy_join", createPass(env.authSecret, 3600), {
    httpOnly: true, sameSite: "lax", secure: env.appUrl.startsWith("https://"), path: "/join", maxAge: 3600,
  });
  return json({ ok: true });
}
