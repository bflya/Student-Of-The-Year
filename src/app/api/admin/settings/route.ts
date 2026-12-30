import { findDuplicates } from "@/lib/server/admin";
import { HttpError, audit, getSettings, json, readJson, requireAdmin, route, setSetting } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const PATCH = route(async (req: Request) => {
  requireAdmin(req);
  const body = await readJson<{ votingOpen?: unknown; resultsDate?: unknown }>(req);
  if (typeof body.votingOpen === "boolean") {
    if (body.votingOpen) {
      const d = await findDuplicates();
      if (d.candidates.length || d.voters.length) {
        throw new HttpError(
          409,
          `Voting cannot open while repeated names are not distinguished: ${[...new Set([...d.candidates, ...d.voters])].join(", ")}. Add a label (e.g. a surname initial).`,
        );
      }
    }
    await setSetting("voting_open", body.votingOpen ? "true" : "false");
    await audit(body.votingOpen ? "voting_opened" : "voting_closed", {});
  }
  if (body.resultsDate !== undefined) {
    let v = "";
    if (typeof body.resultsDate === "string" && body.resultsDate.trim()) {
      const d = new Date(body.resultsDate);
      if (Number.isNaN(d.getTime())) throw new HttpError(400, "Invalid date.");
      v = d.toISOString();
    }
    await setSetting("results_date", v);
    await audit("results_date_set", { value: v || null });
  }
  return json({ settings: await getSettings() });
});
