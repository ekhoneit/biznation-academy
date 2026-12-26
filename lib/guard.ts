import "server-only";
import { auth } from "./auth";
import { env } from "./env";

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export const sameOrigin = (request: Request) => request.headers.get("origin") === env.appUrl;

export const clientIp = (request: Request) =>
  request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Protita admin API ei guard-er bhitor diye jay: session + CSRF check. */
export function admin<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      const session = await auth().api.getSession({ headers: request.headers });
      if (!session) return json({ error: "Abar login korun" }, 401);
      if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "Request block kora hoyeche" }, 403);
      return await handler(request, context);
    } catch (error) {
      console.error("[admin]", error);
      return json({ error: "Server-e shomossa hoyeche, abar try korun" }, 500);
    }
  };
}

export async function body(request: Request, maxBytes: number): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return null;
  const raw = await request.text();
  if (raw.length > maxBytes) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
