import "server-only";
import { db } from "./db";
import { likely, type Joined } from "./whatsapp";

export const PAGE_SIZE = 50;
export type Lead = {
  id: string; name: string; phone: string; email: string;
  submit_count: number; contacted: boolean; created_at: string; last_submitted_at: string;
  clicked_at: string | null; joined_at: string | null;
};
export type LeadPage = { leads: Lead[]; total: number; page: number; pageSize: number };

const filters = {
  all: {},
  joined: { joined_at: { not: null } },
  waiting: { joined_at: null },
  noclick: { joined_at: null, clicked_at: null },
};
export type Filter = keyof typeof filters;
export const isFilter = (value: string): value is Filter => Object.hasOwn(filters, value);

export async function listLeads(search: string, page: number, filter: Filter = "all"): Promise<LeadPage> {
  const contains = search.replace(/[\\%_]/g, "\\$&"); // % ar _ jeno shadharon okkhor hishebe khoje
  const match = { contains, mode: "insensitive" as const };
  const where = { ...filters[filter], ...(search && { OR: [{ name: match }, { phone: match }, { email: match }] }) };
  const [leads, total] = await Promise.all([
    db().lead.findMany({ where, orderBy: [{ created_at: "desc" }, { id: "desc" }], take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
    db().lead.count({ where }),
  ]);
  return {
    leads: leads.map((l) => ({
      ...l, id: String(l.id), created_at: l.created_at.toISOString(), last_submitted_at: l.last_submitted_at.toISOString(),
      clicked_at: l.clicked_at?.toISOString() ?? null, joined_at: l.joined_at?.toISOString() ?? null,
    })),
    total, page, pageSize: PAGE_SIZE,
  };
}

export type JoinResult = {
  group: number; matched: number;
  unmatched: { who: string; at: string | null; leads: { id: string; name: string; phone: string }[] }[];
};

/** Group export-er list Leads-er sathe melay. */
export async function markJoined(joined: Joined[], left: string[]): Promise<JoinResult> {
  const known = joined.filter((j) => j.phone);
  const phones = known.map((j) => j.phone!);
  await db().$transaction([
    db().$executeRaw`update academy.leads l set joined_at = coalesce(v.at::timestamptz, now())
      from unnest(${phones}::text[], ${known.map((j) => j.at)}::text[]) as v(phone, at)
      where l.phone = v.phone and l.joined_at is null`,
    db().lead.updateMany({ where: { phone: { in: left } }, data: { joined_at: null } }),
  ]);

  const leads = await db().lead.findMany({
    select: { id: true, name: true, phone: true, created_at: true, last_submitted_at: true, clicked_at: true, joined_at: true },
  });
  const inGroup = new Set(phones), leadPhones = new Set(leads.map((l) => l.phone));
  // Username-er lead age hate milano hole tar joined_at ar export-er shomoy ek, tai abar jiggesh kori na
  const picked = leads.filter((l) => l.joined_at && !inGroup.has(l.phone)).map((l) => l.joined_at!.getTime());
  const rest = joined.filter((j) => {
    if (j.phone && leadPhones.has(j.phone)) return false;
    const i = j.at ? picked.indexOf(new Date(j.at).getTime()) : -1;
    if (i >= 0) picked.splice(i, 1);
    return i < 0;
  });
  const open = leads.filter((l) => !l.joined_at)
    .map((l) => ({ id: String(l.id), name: l.name, phone: l.phone, times: [l.created_at, l.last_submitted_at, l.clicked_at].flatMap((t) => (t ? [t.getTime()] : [])) }));
  return {
    group: joined.length, matched: joined.length - rest.length,
    unmatched: rest.map(({ who, at }) => ({ who, at, leads: at ? likely(at, open).map(({ id, name, phone }) => ({ id, name, phone })) : [] })),
  };
}
