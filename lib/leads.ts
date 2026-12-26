import "server-only";
import { query } from "./db";

export const PAGE_SIZE = 50;
export type Lead = {
  id: string; name: string; phone: string; email: string;
  submit_count: number; contacted: boolean; created_at: string; last_submitted_at: string;
};
export type LeadPage = { leads: Lead[]; total: number; page: number; pageSize: number };

export async function listLeads(search: string, page: number): Promise<LeadPage> {
  const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const where = "where $1 = '%%' or name ilike $1 or phone ilike $1 or email ilike $1";
  const [leads, [count]] = await Promise.all([
    query<Lead>(`select * from academy.leads ${where} order by created_at desc, id desc limit $2 offset $3`,
      [like, PAGE_SIZE, (page - 1) * PAGE_SIZE]),
    query<{ n: number }>(`select count(*)::int as n from academy.leads ${where}`, [like]),
  ]);
  return { leads: JSON.parse(JSON.stringify(leads)), total: count.n, page, pageSize: PAGE_SIZE };
}
