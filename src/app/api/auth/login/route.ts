import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ballots, voters } from "@/db/schema";
import { hashCode, safeEqual, signToken } from "@/lib/server/auth";
import { HttpError, displayName, json, readJson, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 6;
const LOCK_MINUTES = 10;

export const POST = route(async (req: Request) => {
  const body = await readJson<{ voterId?: unknown; code?: unknown }>(req);
  const voterId = Number(body.voterId);
  const code = typeof body.code === "string" ? body.code : "";
  if (!Number.isInteger(voterId) || voterId <= 0 || code.trim().length < 6) {
    throw new HttpError(400, "Please select your name and enter your personal access code.");
  }
  const [v] = await db.select().from(voters).where(eq(voters.id, voterId)).limit(1);
  if (!v) throw new HttpError(403, "This name is not on the registry.");

  if (v.lockedUntil && v.lockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((v.lockedUntil.getTime() - Date.now()) / 60000);
    throw new HttpError(429, `Too many incorrect attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`);
  }
  if (!v.codeHash) {
    throw new HttpError(403, "No access code has been issued for this name yet. Please contact the organiser.");
  }
  if (!safeEqual(hashCode(code), v.codeHash)) {
    const attempts = v.failedAttempts + 1;
    if (attempts >= MAX_ATTEMPTS) {
      await db
        .update(voters)
        .set({ failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) })
        .where(eq(voters.id, v.id));
      throw new HttpError(429, `Too many incorrect attempts. This name is locked for ${LOCK_MINUTES} minutes.`);
    }
    await db.update(voters).set({ failedAttempts: attempts }).where(eq(voters.id, v.id));
    throw new HttpError(401, "That access code is not correct.");
  }

  await db
    .update(voters)
    .set({
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      firstLoginAt: sql`coalesce(${voters.firstLoginAt}, now())`,
    })
    .where(eq(voters.id, v.id));
  const [b] = await db.select({ id: ballots.id }).from(ballots).where(eq(ballots.voterId, v.id)).limit(1);
  return json({
    token: signToken({ t: "voter", id: v.id }, 12 * 3600),
    voter: { id: v.id, name: displayName(v.name, v.label) },
    hasVoted: !!b,
  });
});
