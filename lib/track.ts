import { matchData } from "./match";

/** Browser-er Lead event. Pixel block ba nosto thakleo form jeno na atkay. */
export function trackLead(pixelId: string, eventId: unknown, lead: { name: string; phone: string; email: string }) {
  const { fbq } = window as unknown as { fbq?: (...args: unknown[]) => void };
  if (!fbq || !pixelId || typeof eventId !== "string") return;
  try {
    fbq("init", pixelId, matchData(lead));
    fbq("trackSingle", pixelId, "Lead", {}, { eventID: eventId });
  } catch (error) { console.error("[pixel]", error); }
}
