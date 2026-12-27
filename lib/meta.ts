// Meta Conversions API: https://developers.facebook.com/docs/marketing-api/conversions-api
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { matchData } from "./match.ts";

const API = "https://graph.facebook.com/v27.0";
const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");

type Visit = { url: string; ip: string; agent: string | null; fbp?: string; fbc?: string };

/** Ad-er click id. Pixel block thakle cookie thake na, tokhon URL-er fbclid theke banano hoy. */
export function clickId(url: string, cookie: string | undefined, now = Date.now()): string | undefined {
  const saved = cookie && /^fb\.\d\.\d+\.[^\s;]+$/.test(cookie) ? cookie : undefined;
  const id = new URL(url).searchParams.get("fbclid");
  if (!id || saved?.split(".").slice(3).join(".").startsWith(id)) return saved;
  return `fb.1.${now}.${id}`;
}

export function leadEvent(lead: { name: string; phone: string; email: string }, eventId: string, visit: Visit, now = Date.now()) {
  const fbc = clickId(visit.url, visit.fbc, now);
  return {
    event_name: "Lead",
    event_time: Math.floor(now / 1000),
    event_id: eventId, // browser pixel-eo eki id, tai Meta duita-ke ekta dhore
    event_source_url: visit.url,
    action_source: "website",
    user_data: {
      ...Object.fromEntries(Object.entries(matchData(lead)).map(([key, value]) => [key, [sha256(value)]])),
      ...(isIP(visit.ip) && { client_ip_address: visit.ip }),
      ...(visit.agent && { client_user_agent: visit.agent }),
      ...(visit.fbp && /^fb\.\d\.\d+\.\d+/.test(visit.fbp) && { fbp: visit.fbp }),
      ...(fbc && { fbc }),
    },
  };
}

/** Shomossa hole karon ta string hisebe dey, thik thakle null. */
export async function sendToMeta(
  pixel: string, token: string, event: ReturnType<typeof leadEvent>, testCode?: string, delays = [1_000, 5_000],
): Promise<string | null> {
  for (let i = 0; ; i++) {
    let reason: string, again = true;
    try {
      const response = await fetch(`${API}/${pixel}/events`, {
        method: "POST",
        body: new URLSearchParams({ data: JSON.stringify([event]), access_token: token, ...(testCode && { test_event_code: testCode }) }),
        signal: AbortSignal.timeout(10_000),
      });
      const result = await response.json().catch(() => null) as
        { events_received?: number; error?: { message?: string; error_user_msg?: string; is_transient?: boolean } } | null;
      if (response.ok && result?.events_received === 1) return null;
      reason = result?.error?.error_user_msg ?? result?.error?.message ?? `HTTP ${response.status}`;
      again = response.status >= 500 || response.status === 429 || !!result?.error?.is_transient;
    } catch (error) {
      reason = error instanceof Error ? error.message : "network";
    }
    if (!again || i >= delays.length) return reason;
    await new Promise((resolve) => setTimeout(resolve, delays[i])); // event_id ek, tai abar pathaleo double hoy na
  }
}
