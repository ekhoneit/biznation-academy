/** Second -> [din,] ghonta, minute, second. Din na thakle ghonta 24-er beshi hote pare. */
export function split(s: number, days: boolean): number[] {
  const rest = [Math.floor(s / 60) % 60, s % 60];
  return days ? [Math.floor(s / 86400), Math.floor(s / 3600) % 24, ...rest] : [Math.floor(s / 3600), ...rest];
}

/** Main countdown shesh howar por choto countdown: 0 hole abar shuru. length 0 = bondho. */
export function extraLeft(passed: number, length: number): number | null {
  return length > 0 ? length - (passed % (length + 1)) : null;
}
