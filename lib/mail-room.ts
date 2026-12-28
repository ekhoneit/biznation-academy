export const DAILY = 300; // Brevo free plan
export type Entry = { id: string; at: number; n: number };

/** Shesh 24 ghontar hishab. `logged` = mail_log-er shomoy; duitar moddhe jeta beshi seta dhori. */
export function room(entries: Entry[], logged: number[]) {
  const used = Math.max(entries.reduce((sum, e) => sum + e.n, 0), logged.length);
  const times = [...entries.map((e) => e.at), ...logged];
  const left = Math.max(0, DAILY - used);
  return { left, nextAt: left || !times.length ? null : Math.min(...times) + 24 * 3600_000 };
}
