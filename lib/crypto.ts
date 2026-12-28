import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

const derive = (secret: string, purpose: string) => Buffer.from(hkdfSync("sha256", secret, "academy", purpose, 32));

/** AES-256-GCM. `name` jure deya, tai ek setting-er value onno setting-e boshano jay na. */
export function encrypt(plain: string, secret: string, name: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(secret, "settings"), iv).setAAD(Buffer.from(name));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function decrypt(packed: string, secret: string, name: string): string {
  const raw = Buffer.from(packed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", derive(secret, "settings"), raw.subarray(0, 12), { authTagLength: 16 })
    .setAAD(Buffer.from(name))
    .setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

const mac = (value: string, secret: string) =>
  createHmac("sha256", derive(secret, "join-pass")).update(value).digest("base64url");

/** Ek phone = ek id: keu bar bar submit korleo Meta 48 ghontay ekta Lead dhore. Id theke phone ber kora jay na. */
export const leadEventId = (phone: string, secret: string) =>
  `lead.${createHmac("sha256", derive(secret, "meta-lead")).update(phone).digest("hex").slice(0, 32)}`;

/** Form submit-er proman: eta chara WhatsApp page khule na. */
export function createPass(secret: string, seconds: number, leadId: bigint | string, now = Date.now()): string {
  const value = `${now + seconds * 1000}.${leadId}`;
  return `${value}.${mac(value, secret)}`;
}

export function checkPass(pass: string | undefined, secret: string, now = Date.now()): boolean {
  const parts = pass?.split(".") ?? [];
  if (parts.length !== 3) return false;
  const expected = Buffer.from(mac(`${parts[0]}.${parts[1]}`, secret));
  const given = Buffer.from(parts[2]);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(parts[0]) > now;
}

/** Pass ta kon lead-er. Purono dhoroner pass-e id nai, tokhon null. */
export function passLead(pass: string | undefined, secret: string, now = Date.now()): string | null {
  const id = pass?.split(".")[1] ?? "";
  return checkPass(pass, secret, now) && /^\d{1,18}$/.test(id) ? id : null;
}

const offMac = (id: string, secret: string) => createHmac("sha256", derive(secret, "mail-off")).update(id).digest("base64url");

/** Email-er nicher "bondho korun" link: id bodlale onno karo mail bondho kora jay na. */
export const mailOffToken = (leadId: bigint | string, secret: string) => `${leadId}.${offMac(String(leadId), secret)}`;

export function mailOffLead(token: string | undefined, secret: string): string | null {
  const [id = "", mark = ""] = token?.split(".") ?? [];
  const given = Buffer.from(mark), expected = Buffer.from(offMac(id, secret));
  return /^\d{1,18}$/.test(id) && given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
