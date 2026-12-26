import { admin, json } from "@/lib/guard";
import { listLeads } from "@/lib/leads";

export const GET = admin(async (request) => {
  const params = new URL(request.url).searchParams;
  const page = Math.min(100_000, Math.max(1, Math.trunc(Number(params.get("page"))) || 1));
  return json(await listLeads((params.get("q") ?? "").trim().slice(0, 100), page));
});
