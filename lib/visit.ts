import "server-only";
import { cookies } from "next/headers";
import { env } from "./env";
import { clientIp } from "./guard";

/** Lead kon page, browser ar ad click theke elo */
export async function visitOf(request: Request) {
  const jar = await cookies(), referer = request.headers.get("referer") ?? "";
  return {
    url: referer.startsWith(`${env.appUrl}/`) ? referer.split("#")[0] : `${env.appUrl}/`,
    ip: clientIp(request),
    agent: request.headers.get("user-agent"),
    fbp: jar.get("_fbp")?.value,
    fbc: jar.get("_fbc")?.value,
  };
}
