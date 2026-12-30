import { asc } from "drizzle-orm";
import { db } from "@/db";
import { voters } from "@/db/schema";
import { displayName, getSettings, json, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const [s, rows] = await Promise.all([
    getSettings(),
    db.select({ id: voters.id, name: voters.name, label: voters.label }).from(voters).orderBy(asc(voters.name), asc(voters.id)),
  ]);
  return json({
    votingOpen: s.votingOpen,
    resultsDate: s.resultsDate,
    voters: rows.map((v) => ({ id: v.id, name: displayName(v.name, v.label) })),
  });
});
