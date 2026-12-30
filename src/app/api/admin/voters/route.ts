import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { ballots, voters } from "@/db/schema";
import { HttpError, audit, json, readJson, requireAdmin, route } from "@/lib/server/http";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  requireAdmin(req);
  const rows = await db
    .select({
      id: voters.id,
      name: voters.name,
      label: voters.label,
      hasCode: sql<boolean>`${voters.codeHash} is not null`,
      codeIssuedAt: voters.codeIssuedAt,
      firstLoginAt: voters.firstLoginAt,
      lastLoginAt: voters.lastLoginAt,
      lockedUntil: voters.lockedUntil,
      submittedAt: ballots.submittedAt,
    })
    .from(voters)
    .leftJoin(ballots, eq(ballots.voterId, voters.id))
    .orderBy(asc(voters.name), asc(voters.id));
  return json({
    voters: rows.map((r) => ({
      ...r,
      status: r.submittedAt ? "completed" : r.firstLoginAt ? "incomplete" : "not_started",
    })),
  });
});

export const POST = route(async (req: Request) => {
  requireAdmin(req);
  const b = await readJson<{ name?: unknown; label?: unknown }>(req);
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const label = typeof b.label === "string" && b.label.trim() ? b.label.trim().slice(0, 20) : null;
  if (!name || name.length > 80) throw new HttpError(400, "A name is required (max 80 characters).");
  const [row] = await db.insert(voters).values({ name, label }).returning({ id: voters.id });
  await audit("voter_added", { id: row.id, name, label });
  return json({ id: row.id }, 201);
});
