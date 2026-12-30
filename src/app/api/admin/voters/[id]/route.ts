import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ballots, voters } from "@/db/schema";
import { HttpError, audit, json, readJson, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  const b = await readJson<{ name?: unknown; label?: unknown }>(req);
  const [cur] = await db.select().from(voters).where(eq(voters.id, id)).limit(1);
  if (!cur) throw new HttpError(404, "Voter not found.");
  const set: Partial<typeof voters.$inferInsert> = {};
  if (typeof b.name === "string") {
    const n = b.name.trim();
    if (!n || n.length > 80) throw new HttpError(400, "A name is required (max 80 characters).");
    set.name = n;
  }
  if (b.label !== undefined) set.label = typeof b.label === "string" && b.label.trim() ? b.label.trim().slice(0, 20) : null;
  if (!Object.keys(set).length) throw new HttpError(400, "Nothing to update.");
  await db.update(voters).set(set).where(eq(voters.id, id));
  await audit("voter_updated", { id, before: { name: cur.name, label: cur.label }, after: set });
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  const [cur] = await db.select().from(voters).where(eq(voters.id, id)).limit(1);
  if (!cur) throw new HttpError(404, "Voter not found.");
  const [b] = await db.select({ id: ballots.id }).from(ballots).where(eq(ballots.voterId, id)).limit(1);
  if (b) throw new HttpError(409, "This voter has a submitted ballot and cannot be removed.");
  await db.delete(voters).where(eq(voters.id, id));
  await audit("voter_removed", { id, name: cur.name, label: cur.label });
  return json({ ok: true });
});
