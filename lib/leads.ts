import "server-only";
import { db } from "./db";

export const PAGE_SIZE = 50;
export type Lead = {
  id: string; name: string; phone: string; email: string;
  submit_count: number; contacted: boolean; created_at: string; last_submitted_at: string;
};
export type LeadPage = { leads: Lead[]; total: number; page: number; pageSize: number };

export async function listLeads(search: string, page: number): Promise<LeadPage> {
  const contains = search.replace(/[\\%_]/g, "\\$&"); // % ar _ jeno shadharon okkhor hishebe khoje
  const match = { contains, mode: "insensitive" as const };
  const where = search ? { OR: [{ name: match }, { phone: match }, { email: match }] } : {};
  const [leads, total] = await Promise.all([
    db().lead.findMany({ where, orderBy: [{ created_at: "desc" }, { id: "desc" }], take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
    db().lead.count({ where }),
  ]);
  return {
    leads: leads.map((l) => ({
      ...l, id: String(l.id), created_at: l.created_at.toISOString(), last_submitted_at: l.last_submitted_at.toISOString(),
    })),
    total, page, pageSize: PAGE_SIZE,
  };
}
