import { sql } from "drizzle-orm";
import { db } from "@/db";
import { findDuplicates } from "@/lib/server/admin";
import { getSettings, json, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  requireAdmin(req);
  const s = await getSettings();
  const r = await db.execute<{ total: number; completed: number; incomplete: number; candidates: number; votes_cast: number }>(sql`
    select
      (select count(*)::int from voters) as total,
      (select count(*)::int from ballots) as completed,
      (select count(*)::int from voters v where v.first_login_at is not null and not exists (select 1 from ballots b where b.voter_id = v.id)) as incomplete,
      (select count(*)::int from candidates where active) as candidates,
      (select coalesce(sum(votes),0)::int from votes) as votes_cast
  `);
  const t = r.rows[0];
  const dups = await findDuplicates();
  return json({
    settings: s,
    stats: {
      totalVoters: t.total,
      completed: t.completed,
      incomplete: t.incomplete,
      notStarted: t.total - t.completed - t.incomplete,
      participation: t.total ? Math.round((t.completed / t.total) * 1000) / 10 : 0,
      activeCandidates: t.candidates,
      votesCast: t.votes_cast,
    },
    duplicates: dups,
  });
});
