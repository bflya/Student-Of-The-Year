import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ballots } from "@/db/schema";
import { displayName, json, requireVoter, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  const v = await requireVoter(req);
  const [b] = await db.select({ id: ballots.id }).from(ballots).where(eq(ballots.voterId, v.id)).limit(1);
  return json({ voter: { id: v.id, name: displayName(v.name, v.label) }, hasVoted: !!b });
});
