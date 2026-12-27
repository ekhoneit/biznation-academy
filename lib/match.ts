/** Meta-r customer info: browser ar server duijon-i eta babohar kore, tai hash hubohu ek hoy. */
export function matchData({ name, phone, email }: { name: string; phone: string; email: string }): Record<string, string> {
  const words = name.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{M}\p{N}]/gu, "")).filter(Boolean);
  return {
    em: email.trim().toLowerCase(),
    ph: `88${phone}`, // 01XXXXXXXXX -> 8801XXXXXXXXX
    ...(words.length > 0 && { fn: words[0] }),
    ...(words.length > 1 && { ln: words[words.length - 1] }),
    country: "bd",
  };
}
