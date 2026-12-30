import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { json, requireVoter, route, getSettings } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  await requireVoter(req);
  const [rows, s] = await Promise.all([
    db
      .select({
        id: candidates.id,
        name: candidates.name,
        label: candidates.label,
        grp: candidates.grp,
        photoMime: candidates.photoMime,
        photoVersion: candidates.photoVersion,
      })
      .from(candidates)
      .where(eq(candidates.active, true))
      .orderBy(asc(candidates.sortOrder), asc(candidates.id)),
    getSettings(),
  ]);
  return json({
    votingOpen: s.votingOpen,
    candidates: rows.map((c) => ({
      id: c.id,
      name: c.name,
      label: c.label,
      group: c.grp,
      photo: c.photoMime ? `/api/photos/${c.id}?v=${c.photoVersion}` : null,
    })),
  });
});
