import { z } from "zod";
import { admin, body, json } from "@/lib/guard";
import { mailView, sendMail, sendTest } from "@/lib/mail";

const text = { subject: z.string().trim().min(1, "Subject লিখুন").max(200), text: z.string().trim().min(1, "ইমেইলের লেখা দিন").max(10_000) };
const schema = z.union([
  z.object({ ...text, to: z.email("Test email ঠিক নেই") }),
  z.object({ ...text, ids: z.array(z.string().regex(/^\d{1,18}$/)).min(1, "কাউকে সিলেক্ট করা হয়নি").max(300, "একবারে সর্বোচ্চ ৩০০ জন"), again: z.boolean() }),
]);

/** mail_log table na thakle Prisma P2021 dey */
const guarded = (run: () => Promise<Response>) => run().catch((error: { code?: string; message?: string }) => {
  if (error.code !== "P2021" && !/mail_log.*does not exist/.test(error.message ?? "")) throw error;
  return json({ error: "Supabase-এ mail_log টেবিল এখনো বানানো হয়নি" }, 409);
});

export const GET = admin(() => guarded(async () => json(await mailView())));

export const POST = admin((request) => guarded(async () => {
  const parsed = schema.safeParse(await body(request, 60_000));
  if (!parsed.success) return json({ error: "Subject, লেখা অথবা সিলেকশন ঠিক নেই (একবারে সর্বোচ্চ ৩০০ জন)" }, 422);
  const input = parsed.data;
  const result = "to" in input ? await sendTest(input.to, input.subject, input.text) : await sendMail(input.ids, input.subject, input.text, input.again);
  return json(result, "error" in result ? 400 : 200);
}));
