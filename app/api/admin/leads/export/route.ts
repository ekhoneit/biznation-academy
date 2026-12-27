import { db } from "@/lib/db";
import { admin } from "@/lib/guard";
import { csvCell } from "@/lib/lead";

const time = (value: Date) => value.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" });

export const GET = admin(async () => {
  const leads = await db().lead.findMany({ orderBy: [{ created_at: "desc" }, { id: "desc" }] });
  const rows = [
    ["Name", "Phone", "Email", "Submit count", "Contacted", "Clicked WhatsApp", "Joined group", "First submit", "Last submit"],
    ...leads.map((l) => [l.name, l.phone, l.email, l.submit_count, l.contacted ? "Yes" : "No", l.clicked_at ? time(l.clicked_at) : "No", l.joined_at ? time(l.joined_at) : "No", time(l.created_at), time(l.last_submitted_at)]),
  ];
  // Phone-er shurur 0 jeno Excel muche na fele (phone sudhu digit, tai nirapod)
  return new Response("\uFEFF" + rows.map((r, n) => r.map((c, i) => (i === 1 && n > 0 ? `"=""${c}"""` : csvCell(c))).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
});
