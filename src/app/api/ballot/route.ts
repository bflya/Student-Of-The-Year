import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ballots, candidates, votes } from "@/db/schema";
import { HttpError, getSettings, json, readJson, requireVoter, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

type Alloc = { candidateId: number; votes: number };

function parseAllocs(raw: unknown, label: string): Alloc[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 3) {
    throw new HttpError(400, `Invalid selection for ${label}.`);
  }
  const merged = new Map<number, number>();
  for (const item of raw) {
    const o = item as { candidateId?: unknown; votes?: unknown };
    const id = Number(o?.candidateId);
    const n = Number(o?.votes);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(n) || n < 1 || n > 3) {
      throw new HttpError(400, `Invalid selection for ${label}.`);
    }
    if (merged.has(id)) throw new HttpError(400, `Duplicate candidate in ${label}.`);
    merged.set(id, n);
  }
  return [...merged].map(([candidateId, v]) => ({ candidateId, votes: v }));
}

export const POST = route(async (req: Request) => {
  const voter = await requireVoter(req);
  const body = await readJson<{ boy?: unknown; girl?: unknown; student?: unknown }>(req);

  const s = await getSettings();
  if (!s.votingOpen) throw new HttpError(403, "Voting is currently closed.");

  const boy = parseAllocs(body.boy, "Boy of the Year");
  const girl = parseAllocs(body.girl, "Girl of the Year");
  const student = parseAllocs(body.student, "Student of the Year");

  for (const [name, list] of [
    ["Boy of the Year", boy],
    ["Girl of the Year", girl],
    ["Student of the Year", student],
  ] as const) {
    const total = list.reduce((a, b) => a + b.votes, 0);
    if (total !== 3) throw new HttpError(400, `${name} requires exactly three votes.`);
  }
  if (student.length !== 3 || student.some((a) => a.votes !== 1)) {
    throw new HttpError(400, "Student of the Year requires three different candidates.");
  }

  const ids = [...new Set([...boy, ...girl, ...student].map((a) => a.candidateId))];
  const rows = await db
    .select({ id: candidates.id, grp: candidates.grp, active: candidates.active })
    .from(candidates)
    .where(inArray(candidates.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const check = (list: Alloc[], grp: "boy" | "girl" | null) => {
    for (const a of list) {
      const c = byId.get(a.candidateId);
      if (!c || !c.active || (grp && c.grp !== grp)) throw new HttpError(400, "One of the selected candidates is not eligible.");
    }
  };
  check(boy, "boy");
  check(girl, "girl");
  check(student, null);

  const [existing] = await db.select({ id: ballots.id }).from(ballots).where(eq(ballots.voterId, voter.id)).limit(1);
  if (existing) throw new HttpError(409, "You have already submitted your ballot.");

  try {
    await db.transaction(async (tx) => {
      const [b] = await tx.insert(ballots).values({ voterId: voter.id }).returning({ id: ballots.id });
      const rowsToInsert = (
        [
          ["boy", boy],
          ["girl", girl],
          ["student", student],
        ] as const
      ).flatMap(([category, list]) =>
        list.map((a) => ({
          ballotId: b.id,
          voterId: voter.id,
          candidateId: a.candidateId,
          category,
          votes: a.votes,
        })),
      );
      await tx.insert(votes).values(rowsToInsert);
    });
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string; message?: string }; message?: string };
    const code = err.code ?? err.cause?.code;
    if (code === "23505") throw new HttpError(409, "You have already submitted your ballot.");
    if (code === "P0001" || code === "23514") {
      throw new HttpError(400, err.cause?.message || "Your ballot could not be validated.");
    }
    throw e;
  }
  return json({ ok: true });
});
