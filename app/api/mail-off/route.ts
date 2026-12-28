import { mailOffLead } from "@/lib/crypto";
import { env } from "@/lib/env";
import { stopMail } from "@/lib/mail";

export async function POST(request: Request) {
  const token = (await request.formData().catch(() => null))?.get("t");
  const lead = mailOffLead(typeof token === "string" ? token : undefined, env.authSecret);
  let state = "bad";
  if (lead) try { await stopMail(lead); state = "done"; } catch (error) { console.error("[mail-off]", error); state = "error"; }
  return new Response(null, { status: 303, headers: { Location: `/mail-off?s=${state}` } });
}
