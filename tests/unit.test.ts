import assert from "node:assert/strict";
import { test } from "node:test";
import { conform, blank, hasText } from "../lib/conform.ts";
import { checkPass, createPass, decrypt, encrypt, leadEventId, mailOffLead, mailOffToken, passLead } from "../lib/crypto.ts";
import { defaultContent } from "../lib/default-content.ts";
import { lastGood } from "../lib/last-good.ts";
import { csvCell, leadSchema, normalizePhone } from "../lib/lead.ts";
import { room } from "../lib/mail-room.ts";
import { mailBody } from "../lib/mail-text.ts";
import { matchData } from "../lib/match.ts";
import { clickId, leadEvent, sendToMeta } from "../lib/meta.ts";
import { extraLeft, split } from "../lib/timer.ts";
import { likely, readExport } from "../lib/whatsapp.ts";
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
  const pass = createPass("s", 60, 42n, 1000);
  assert.equal(checkPass(pass, "s", 2000), true);
  assert.equal(checkPass(pass, "other", 2000), false);
  assert.equal(passLead(pass, "s", 2000), "42");
  assert.equal(passLead(pass.replace(".42.", ".43."), "s", 2000), null);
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

test("Meta Lead: format, hash ar click id thik", () => {
  assert.deepEqual(matchData({ name: "Md. Rakib  Hasan", phone: "01712345678", email: "a@b.co" }),
    { em: "a@b.co", ph: "8801712345678", fn: "md", ln: "hasan", country: "bd" });
  assert.deepEqual(matchData({ name: "রাকিব", phone: "01712345678", email: "a@b.co" }).fn, "রাকিব");
  const visit = { url: "https://x.y/?fbclid=AbC", ip: "1.2.3.4", agent: "UA", fbp: "fb.1.1596403881668.1116446470" };
  const event = leadEvent({ name: "John Smith", phone: "01712345678", email: "john_smith@gmail.com" }, "e1", visit, 5_000);
  const data = event.user_data as Record<string, unknown>;
  assert.deepEqual(data.em, ["62a14e44f765419d10fea99367361a727c12365e2520f32218d505ed9aa0f62f"]); // Meta docs-er udahoron
  assert.equal(data.fbc, "fb.1.5000.AbC");
  assert.equal(data.fbp, visit.fbp);
  assert.equal(event.event_time, 5);
  assert.doesNotMatch(JSON.stringify(event), /01712345678|john_smith/);
  assert.equal(clickId("https://x.y/", "fb.1.9.Old"), "fb.1.9.Old");
  assert.equal(clickId("https://x.y/?fbclid=Old", "fb.1.9.Old"), "fb.1.9.Old");
  assert.equal(clickId("https://x.y/?fbclid=New", "fb.1.9.Old", 7), "fb.1.7.New");
  assert.equal("client_ip_address" in leadEvent({ name: "ab", phone: "01712345678", email: "a@b.co" }, "e", { ...visit, ip: "unknown" }).user_data, false);
  assert.equal(leadEventId("01712345678", "s"), leadEventId("01712345678", "s"));
  assert.notEqual(leadEventId("01712345678", "s"), leadEventId("01712345679", "s"));
});

test("Meta pathano: network somossay abar try, vul token-e na", async (t) => {
  const event = leadEvent({ name: "ab", phone: "01712345678", email: "a@b.co" }, "e1", { url: "https://x.y/", ip: "", agent: null });
  const replies: (() => Response)[] = [];
  const mock = t.mock.method(globalThis, "fetch", async () => replies.shift()!());
  replies.push(() => { throw new Error("net"); }, () => new Response("", { status: 503 }), () => Response.json({ events_received: 1 }));
  assert.equal(await sendToMeta("1", "tok", event, undefined, [1, 1]), null);
  assert.equal(mock.mock.callCount(), 3);
  replies.push(() => Response.json({ error: { message: "bad token" } }, { status: 400 }));
  assert.equal(await sendToMeta("1", "tok", event, undefined, [1, 1]), "bad token");
  assert.equal(mock.mock.callCount(), 4);
});

test("WhatsApp export: ke group-e ache", () => {
  const md = readExport("## December 26, 2026\n[3:46 PM] __Boss added You__\n[3:50 PM] __+880 1700-000001 joined via invite link__\n[4:00 PM] __@some.user joined via invite link__\n[5:55 PM] __Boss added +880 1700-000002 and +966 57 000 0000__\n[6:00 PM] Rahim: +880 1700-000009 joined via invite link\n[7:00 PM] __+880 1700-000002 left__\n## December 27, 2026\n[12:04 AM] __+880 1700-000003 joined via invite link__");
  assert.deepEqual(md.joined, [
    { who: "+880 1700-000001", phone: "01700000001", at: "2026-12-26T09:50:00.000Z" },
    { who: "@some.user", phone: null, at: "2026-12-26T10:00:00.000Z" },
    { who: "+966 57 000 0000", phone: null, at: "2026-12-26T11:55:00.000Z" },
    { who: "+880 1700-000003", phone: "01700000003", at: "2026-12-26T18:04:00.000Z" },
  ]);
  assert.deepEqual(md.left, ["01700000002"]);
  const android = readExport("26/12/2026, 3:50\u202fpm - \u200e+880 1700-000001 joined using a group link.\n26/12/2026, 3:51 pm - Rahim: X joined using a group link.");
  assert.deepEqual(android.joined, [{ who: "+880 1700-000001", phone: "01700000001", at: "2026-12-26T09:50:00.000Z" }]);
  assert.equal(readExport("[12/26/26, 3:50:12 PM] My Group: \u200e+880 1700-000001 joined using this group's invite link").joined[0].at, "2026-12-26T09:50:00.000Z");
  const at = "2026-12-26T10:00:00.000Z", t = Date.parse(at);
  assert.deepEqual(likely(at, [{ n: 1, times: [t - 25 * 60_000] }, { n: 2, times: [t - 60_000] }, { n: 3, times: [t + 30_000] }, { n: 4, times: [t + 90_000] }]).map((l) => l.n), [3, 2]);
});

test("email: lekha nirapod, button ar bondho korar link thik", () => {
  const { htmlContent, textContent } = mailBody("**Hi** <b>x</b>\nhttps://a.b/?x=1&y=2 dekhun\n\nhttps://chat.whatsapp.com/Abc", "{{params.off}}");
  assert.match(htmlContent, /<strong>Hi<\/strong> &#60;b&#62;x/);
  assert.match(htmlContent, /href="https:\/\/a\.b\/\?x=1&#38;y=2"/);
  assert.match(htmlContent, /background:#0b7a3b[^>]*>WhatsApp/);
  assert.match(htmlContent, /href="\{\{params\.off\}\}"/);
  assert.match(textContent, /^Hi <b>x/);
  const token = mailOffToken(42n, "s");
  assert.equal(mailOffLead(token, "s"), "42");
  assert.equal(mailOffLead(token.replace("42.", "43."), "s"), null);
  assert.equal(mailOffLead(undefined, "s"), null);
});

test("email shima: 24 ghontay 300", () => {
  assert.deepEqual(room([], []), { left: 300, nextAt: null });
  assert.equal(room([{ id: "a", at: 1000, n: 120 }], [1000, 1001]).left, 180);
  assert.deepEqual(room([{ id: "a", at: 5000, n: 299 }, { id: "b", at: 9000, n: 1 }], []), { left: 0, nextAt: 5000 + 86_400_000 });
  assert.equal(room([], Array(301).fill(7)).left, 0);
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
