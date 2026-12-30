import { and, eq, inArray, isNull, notExists } from "drizzle-orm";
import { db } from "@/db";
import { ballots, voters } from "@/db/schema";
import { generateCode, hashCode } from "@/lib/server/auth";
import { audit, displayName, json, readJson, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/**
 * Issues fresh personal access codes. Codes are stored only as keyed hashes, so the
 * plaintext is returned exactly once here and can never be retrieved again.
 */
export const POST = route(async (req: Request) => {
  requireAdmin(req);
  const b = await readJson<{ voterIds?: unknown; onlyMissing?: unknown }>(req);
  const noBallot = notExists(db.select({ x: ballots.id }).from(ballots).where(eq(ballots.voterId, voters.id)));
  let targets;
  if (Array.isArray(b.voterIds) && b.voterIds.length) {
    const ids = b.voterIds.map(Number).filter((n) => Number.isInteger(n));
    targets = await db.select().from(voters).where(and(inArray(voters.id, ids), noBallot));
  } else if (b.onlyMissing === true) {
    targets = await db.select().from(voters).where(and(isNull(voters.codeHash), noBallot));
  } else {
    targets = await db.select().from(voters).where(noBallot);
  }
  const out: { id: number; name: string; code: string }[] = [];
  for (const v of targets) {
    const code = generateCode();
    await db
      .update(voters)
      .set({ codeHash: hashCode(code), codeIssuedAt: new Date(), failedAttempts: 0, lockedUntil: null })
      .where(eq(voters.id, v.id));
    out.push({ id: v.id, name: displayName(v.name, v.label), code });
  }
  await audit("codes_issued", { count: out.length, voterIds: out.map((o) => o.id) });
  return json({ codes: out });
});
