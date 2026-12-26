import assert from "node:assert/strict";
import { test } from "node:test";
import { conform, blank, hasText } from "../lib/conform.ts";
import { checkPass, createPass, decrypt, encrypt } from "../lib/crypto.ts";
import { defaultContent } from "../lib/default-content.ts";
import { lastGood } from "../lib/last-good.ts";
import { csvCell, leadSchema, normalizePhone } from "../lib/lead.ts";
import { extraLeft, split } from "../lib/timer.ts";
import { sectionLabels } from "../lib/labels.ts";

test("phone-er shob format ek hoy", () => {
  for (const p of ["01712345678", "+8801712345678", "8801712345678", "008801712345678", "০১৭১২৩৪৫৬৭৮", "017-1234 5678", "1712345678"])
    assert.equal(normalizePhone(p), "01712345678", p);
  assert.equal(leadSchema.safeParse({ name: "রাকিব", phone: "01212345678", email: "a@b.co" }).success, false);
  assert.equal(leadSchema.parse({ name: " রাকিব ", phone: "+880 1712-345678", email: " A@B.co " }).email, "a@b.co");
});

test("encryption: thik key-te khule, onno key/nam/change-e na", () => {
  const packed = encrypt("গোপন", "k".repeat(32), "a");
  assert.equal(decrypt(packed, "k".repeat(32), "a"), "গোপন");
  assert.throws(() => decrypt(packed, "x".repeat(32), "a"));
  assert.throws(() => decrypt(packed, "k".repeat(32), "b"));
});

test("join pass: nokol ba purono hole bad", () => {
  const pass = createPass("s", 60, 1000);
  assert.equal(checkPass(pass, "s", 2000), true);
  assert.equal(checkPass(pass, "other", 2000), false);
  assert.equal(checkPass(pass, "s", 62_000), false);
  assert.equal(checkPass(pass.replace(/^\d+/, "99999999999999"), "s", 2000), false);
  assert.equal(checkPass(undefined, "s"), false);
});

test("content: default valid, kharap value bad", () => {
  assert.deepEqual(conform(defaultContent, defaultContent, true), defaultContent);
  assert.deepEqual(conform(defaultContent, {}), defaultContent);
  assert.deepEqual(Object.keys(sectionLabels).sort(), Object.keys(defaultContent).sort());
  const t = { linkUrl: "https://a.b", photoImage: "/x.svg", list: [{ a: "1" }] };
  assert.throws(() => conform(t, { linkUrl: "javascript:alert(1)" }, true));
  assert.throws(() => conform(t, { photoImage: "https://evil.com/x.png" }, true));
  assert.throws(() => conform(t, { photoImage: "//evil.com/x.png" }, true));
  assert.deepEqual(conform(t, { list: [{ a: "x", evil: 1 }], more: 2 }, true), { ...t, list: [{ a: "x" }] });
  assert.equal(conform({ aToggle: "on" }, { aToggle: "off" }, true).aToggle, "off");
  assert.equal(conform({ aToggle: "on" }, { aToggle: "x" }).aToggle, "on");
  assert.throws(() => conform({ aToggle: "on" }, { aToggle: "x" }, true));
  assert.equal(conform({ a: "x" }, { a: " \n" }, true).a, "");
  assert.equal(hasText({ photoImage: "/x.svg", aToggle: "on", list: [{ a: " " }] }), false);
  assert.equal(hasText({ list: [{ a: "" }, { a: "x" }] }), true);
  assert.deepEqual(blank(t.list[0]), { a: "" });
});

test("countdown: bhag ar loop thik", () => {
  assert.deepEqual(split(5 * 3600 + 55 * 60 + 7, false), [5, 55, 7]);
  assert.deepEqual(split(90_061, true), [1, 1, 1, 1]);
  assert.deepEqual([0, 1, 600, 601, 602].map((s) => extraLeft(s, 600)), [600, 599, 0, 600, 599]);
  assert.equal(extraLeft(5, 0), null);
  assert.throws(() => conform({ hoursNumber: "5" }, { hoursNumber: "-1" }, true));
  assert.equal(conform({ hoursNumber: "5" }, { hoursNumber: "" }).hoursNumber, "5");
});

test("CSV formula cholbe na", () => {
  assert.equal(csvCell("=cmd()"), `"'=cmd()"`);
  assert.equal(csvCell('a"b'), '"a""b"');
});

test("WhatsApp link: database bondho holeo shesh link thake", async () => {
  let mode: "ok" | "down" = "down";
  let calls = 0;
  const link = lastGood(async () => { calls++; if (mode === "down") throw new Error("db"); return "L1"; }, [1, 1]);
  await assert.rejects(link.get());
  assert.equal(calls, 3);
  mode = "ok"; assert.equal(await link.get(), "L1");
  mode = "down"; assert.equal(await link.get(), "L1");
  link.set("L2"); assert.equal(await link.get(), "L2");
});
