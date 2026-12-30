import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { candidates, voters, votes } from "@/db/schema";
import { displayName } from "./http";

/** Display names that occur more than once (and so cannot be told apart by voters). */
export async function findDuplicates() {
  const [c, v] = await Promise.all([
    db.select({ id: candidates.id, name: candidates.name, label: candidates.label }).from(candidates).where(sql`${candidates.active}`),
    db.select({ id: voters.id, name: voters.name, label: voters.label }).from(voters),
  ]);
  const dup = (rows: { id: number; name: string; label: string | null }[]) => {
    const m = new Map<string, string[]>();
    for (const r of rows) {
      const k = displayName(r.name, r.label).trim().toLowerCase();
      m.set(k, [...(m.get(k) ?? []), displayName(r.name, r.label)]);
    }
    return [...m.values()].filter((x) => x.length > 1).map((x) => x[0]);
  };
  return { candidates: dup(c), voters: dup(v) };
}

export function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function computeTotals() {
  const agg = await db
    .select({
      category: votes.category,
      candidateId: votes.candidateId,
      total: sql<number>`sum(${votes.votes})::int`,
      voters: sql<number>`count(*)::int`,
    })
    .from(votes)
    .groupBy(votes.category, votes.candidateId);
  const cands = await db.select({ id: candidates.id, name: candidates.name, label: candidates.label, grp: candidates.grp, active: candidates.active }).from(candidates).orderBy(asc(candidates.sortOrder));
  const key = new Map(agg.map((a) => [`${a.category}:${a.candidateId}`, a]));
  const build = (category: "boy" | "girl" | "student") =>
    cands
      .filter((c) => (category === "student" ? true : c.grp === category))
      .map((c) => {
        const a = key.get(`${category}:${c.id}`);
        return { id: c.id, name: c.name, label: c.label, grp: c.grp, active: c.active, votes: a?.total ?? 0, voters: a?.voters ?? 0 };
      })
      .filter((c) => c.active || c.votes > 0)
      .sort((x, y) => y.votes - x.votes || x.name.localeCompare(y.name));
  return { boy: build("boy"), girl: build("girl"), student: build("student") };
}

