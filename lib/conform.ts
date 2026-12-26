export type Json = string | Json[] | { [key: string]: Json };

export class ContentError extends Error {}

function text(template: string, input: unknown, key: string, strict: boolean): string {
  const fail = (why: string) => {
    if (strict) throw new ContentError(`${key}: ${why}`);
    return template;
  };
  if (typeof input !== "string") return fail("text lagbe");
  if (!input.trim() && !/(Date|Toggle|Number)$/.test(key)) return ""; // shudhu space = khali
  if (input.length > 20_000) return fail("text onek boro");
  if (/Image$/.test(key) && input && !/^\/(?!\/)[\w./-]+$/.test(input) && !/^https:\/\/res\.cloudinary\.com\/[^\s"'<>\\]+$/.test(input))
    return fail("chobi upload korte hobe");
  if (/Url$/.test(key) && input && !/^https:\/\/[^\s"'<>\\]+$/.test(input)) return fail("link https:// diye shuru hote hobe");
  if (/Number$/.test(key) && !/^\d{1,3}$/.test(input)) return fail("0 theke 999 er moddhe number lagbe");
  if (/Toggle$/.test(key) && input !== "on" && input !== "off") return fail("on ba off hote hobe");
  if (/Date$/.test(key) && Number.isNaN(Date.parse(input))) return fail("date thik nai");
  return input;
}

/**
 * Input-ke template-er shape-e ane. Ojana field bad jay, notun field default pay.
 * strict = admin save (bhul thakle error), na hole read (bhul thakle default).
 */
export function conform<T extends Json>(template: T, input: unknown, strict = false, key = "content"): T {
  if (typeof template === "string") return text(template, input, key, strict) as T;
  if (Array.isArray(template)) {
    if (!Array.isArray(input)) {
      if (strict) throw new ContentError(`${key}: list lagbe`);
      return template;
    }
    if (input.length > 60) {
      if (strict) throw new ContentError(`${key}: 60 tar beshi item deya jabe na`);
      input = input.slice(0, 60);
    }
    return (input as unknown[]).map((item) => conform(template[0], item, strict, key)) as unknown as T;
  }
  const source = (input && typeof input === "object" && !Array.isArray(input) ? input : {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(template).map(([k, value]) => [k, k in source ? conform(value, source[k], strict, k) : value]),
  ) as T;
}

/** Kono lekha ache? (chobi ar on/off dhora hoy na) */
export function hasText(value: Json): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.some(hasText);
  return Object.entries(value).some(([key, v]) => !/(Image|Toggle)$/.test(key) && hasText(v));
}

/** "Add" button-er jonno khali item */
export function blank(template: Json): Json {
  if (typeof template === "string") return "";
  if (Array.isArray(template)) return [];
  return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, blank(v)]));
}
