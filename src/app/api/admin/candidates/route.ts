import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { candidates, votes } from "@/db/schema";
import { HttpError, audit, json, readJson, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

async function voteCount(id: number) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(votes).where(eq(votes.candidateId, id));
  return r.n;
}

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  const b = await readJson<{ name?: unknown; label?: unknown; grp?: unknown; active?: unknown }>(req);
  const [cur] = await db.select().from(candidates).where(eq(candidates.id, id)).limit(1);
  if (!cur) throw new HttpError(404, "Candidate not found.");
  const set: Partial<typeof candidates.$inferInsert> = {};
  if (typeof b.name === "string") {
    const n = b.name.trim();
    if (!n || n.length > 80) throw new HttpError(400, "A name is required (max 80 characters).");
    set.name = n;
  }
  if (b.label !== undefined) {
    set.label = typeof b.label === "string" && b.label.trim() ? b.label.trim().slice(0, 20) : null;
  }
  if (b.grp !== undefined) {
    if (b.grp !== "boy" && b.grp !== "girl") throw new HttpError(400, "Group must be boy or girl.");
    if (b.grp !== cur.grp && (await voteCount(id)) > 0) {
      throw new HttpError(409, "This candidate already has recorded votes; the list cannot be changed.");
    }
    set.grp = b.grp;
  }
  if (typeof b.active === "boolean") set.active = b.active;
  if (!Object.keys(set).length) throw new HttpError(400, "Nothing to update.");
  await db.update(candidates).set(set).where(eq(candidates.id, id));
  await audit("candidate_updated", { id, before: { name: cur.name, label: cur.label, grp: cur.grp, active: cur.active }, after: set });
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  const [cur] = await db.select({ id: candidates.id, name: candidates.name, label: candidates.label }).from(candidates).where(eq(candidates.id, id)).limit(1);
  if (!cur) throw new HttpError(404, "Candidate not found.");
  if ((await voteCount(id)) > 0) {
    throw new HttpError(409, "This candidate has recorded votes and cannot be deleted. Archive them instead.");
  }
  await db.delete(candidates).where(eq(candidates.id, id));
  await audit("candidate_deleted", cur);
  return json({ ok: true });
});
