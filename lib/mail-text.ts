const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const URLS = /https?:\/\/[^\s<>"']+/g;

export const mailSubject = "আপনার ফ্রি সেশনের WhatsApp গ্রুপে জয়েন করেছেন তো?";
export const mailText = (groupUrl: string) => `আসসালামু আলাইকুম,

আমাদের **Online Business Mastery** ফ্রি সেশনে জয়েন করতে আগ্রহ দেখানোর জন্য আপনাকে ধন্যবাদ।

সেশনের সময়সূচি, ক্লাসের লিংক ও সব আপডেট আমাদের WhatsApp গ্রুপে জানানো হবে। আপনি যদি এখনো গ্রুপে জয়েন না হয়ে থাকেন, নিচের লিংকে ক্লিক করে জয়েন করুন:

${groupUrl}

আগেই জয়েন হয়ে থাকলে আপনাকে আর কিছু করতে হবে না।

ধন্যবাদ,
**Biznation Academy টিম**`;

const reason = "আপনি আমাদের ওয়েবসাইটে রেজিস্ট্রেশন করেছিলেন বলে এই ইমেইলটি পেয়েছেন।";

/** Shada lekha theke email. **bold** hoy, ar ek line-e sudhu WhatsApp link thakle button hoy. */
export function mailBody(text: string, offUrl: string) {
  const inline = (line: string) => {
    let html = "", last = 0;
    for (const m of line.matchAll(URLS)) {
      html += `${escape(line.slice(last, m.index))}<a href="${escape(m[0])}" style="color:#c24100">${escape(m[0])}</a>`;
      last = m.index + m[0].length;
    }
    return (html + escape(line.slice(last))).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  };
  const blocks = text.trim().split(/\n\s*\n/).map((block) => {
    const url = /^https:\/\/chat\.whatsapp\.com\/\S+$/.test(block.trim()) ? escape(block.trim()) : null;
    return url
      ? `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#0b7a3b;color:#ffffff;padding:14px 24px;border-radius:8px;font-weight:bold;text-decoration:none">WhatsApp গ্রুপে জয়েন করুন</a></p><p style="margin:0 0 16px;font-size:14px"><a href="${url}" style="color:#c24100">${url}</a></p>`
      : `<p style="margin:0 0 16px">${block.split("\n").map(inline).join("<br>")}</p>`;
  });
  return {
    htmlContent: `<!doctype html><html lang="bn"><body style="margin:0;background:#f1f4f8"><div style="max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;color:#1f2a3a;font-family:Arial,sans-serif;font-size:16px;line-height:1.7">${blocks.join("")}<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #dbe1e9;font-size:13px;color:#566375">${reason}<br><a href="${offUrl}" style="color:#566375">আর ইমেইল পেতে চাই না</a></p></div></body></html>`,
    textContent: `${text.trim().replace(/\*\*(.+?)\*\*/g, "$1")}\n\n---\n${reason}\nআর ইমেইল পেতে না চাইলে: ${offUrl}`,
  };
}
