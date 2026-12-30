import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, voters, votes } from "@/db/schema";
import { computeTotals, csvEscape } from "@/lib/server/admin";
import { HttpError, audit, displayName, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  requireAdmin(req);
  const type = new URL(req.url).searchParams.get("type") ?? "totals";
  let rows: unknown[][];
  if (type === "totals") {
    const t = await computeTotals();
    rows = [["category", "rank", "candidate_id", "candidate", "total_votes", "voters_who_chose"]];
    for (const cat of ["boy", "girl", "student"] as const) {
      t[cat].forEach((c, i) => rows.push([cat, i + 1, c.id, displayName(c.name, c.label), c.votes, c.voters]));
    }
  } else if (type === "ballots") {
    const data = await db
      .select({
        voterId: votes.voterId,
        vName: voters.name,
        vLabel: voters.label,
        candidateId: votes.candidateId,
        cName: candidates.name,
        cLabel: candidates.label,
        category: votes.category,
        n: votes.votes,
        at: votes.submittedAt,
      })
      .from(votes)
      .innerJoin(voters, eq(voters.id, votes.voterId))
      .innerJoin(candidates, eq(candidates.id, votes.candidateId))
      .orderBy(asc(votes.submittedAt), asc(votes.id));
    rows = [["voter_id", "voter", "candidate_id", "candidate", "category", "votes", "submitted_at"]];
    for (const r of data) {
      rows.push([r.voterId, displayName(r.vName, r.vLabel), r.candidateId, displayName(r.cName, r.cLabel), r.category, r.n, r.at.toISOString()]);
    }
  } else {
    throw new HttpError(400, "Unknown export type.");
  }
  await audit("results_exported", { type });
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="soty-${type}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
