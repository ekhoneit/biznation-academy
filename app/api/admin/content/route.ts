import { ContentError } from "@/lib/conform";
import { saveContent } from "@/lib/content";
import { admin, body, json } from "@/lib/guard";

export const PUT = admin(async (request) => {
  const input = (await body(request, 500_000)) as { content?: unknown; version?: unknown } | null;
  if (!input?.content || !Number.isInteger(input.version)) return json({ error: "Data thik nai" }, 400);
  try {
    const version = await saveContent(input.content, input.version as number);
    return version === null
      ? json({ error: "Onno tab/device theke content change hoyeche. Page refresh kore abar korun." }, 409)
      : json({ version });
  } catch (error) {
    if (error instanceof ContentError) return json({ error: error.message }, 422);
    throw error;
  }
});
