import { env } from "@/lib/env";
import { admin, json } from "@/lib/guard";

const MAX = 8 * 1024 * 1024;

/** File-er nam na, ashol byte dekhe type thik kore. SVG bad, karon te script thakte pare. */
function imageType(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 12))) return "image/avif";
  return null;
}

export const POST = admin(async (request) => {
  if (Number(request.headers.get("content-length") ?? 0) > MAX + 10_000) return json({ error: "Chobi 8MB-er kom hote hobe" }, 413);
  const { cloudinary } = env;
  if (!cloudinary) return json({ error: ".env-e CLOUDINARY_CLOUD_NAME ar CLOUDINARY_UPLOAD_PRESET din" }, 400);

  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size > MAX) return json({ error: "Chobi 8MB-er kom hote hobe" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return json({ error: "Sudhu JPG, PNG, WebP ba AVIF chobi deya jabe" }, 415);

  const form = new FormData();
  form.set("upload_preset", cloudinary.preset);
  form.set("file", new Blob([bytes], { type }), "upload");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/upload`, {
    method: "POST", body: form, signal: AbortSignal.timeout(60_000),
  });
  const result = (await response.json().catch(() => null)) as { secure_url?: string; error?: { message?: string } } | null;
  if (!response.ok || !result?.secure_url) {
    console.error("[cloudinary]", response.status, result?.error?.message);
    return json({ error: `Cloudinary upload hoy nai: ${result?.error?.message ?? response.status}` }, 502);
  }
  return json({ url: result.secure_url });
});
