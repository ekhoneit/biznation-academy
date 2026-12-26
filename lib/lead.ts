import { z } from "zod";

/** ০১৭…, +880 17…, 88017… shob-i 01XXXXXXXXX hoye jay, tai duplicate dhora pore. */
export function normalizePhone(input: string): string {
  const digits = input
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\s\-().]/g, "");
  return digits.replace(/^(?:\+|00)?880?(?=1)/, "0").replace(/^1(?=\d{9}$)/, "01");
}

export const leadSchema = z.object({
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(100, "নাম অনেক বড় হয়ে গেছে"),
  phone: z.string().max(30, "সঠিক মোবাইল নম্বর দিন").transform(normalizePhone)
    .pipe(z.string().regex(/^01[3-9]\d{8}$/, "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন")),
  email: z.string().trim().toLowerCase().max(254, "সঠিক ইমেইল দিন").pipe(z.email("সঠিক ইমেইল দিন")),
  website: z.string().max(200).optional(), // bot-er jonno lukano field
});

/** Excel-e formula hisebe cholte pare emon value ke text baniye dey. */
export function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
