import { computeTotals } from "@/lib/server/admin";
import { json, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  requireAdmin(req);
  return json(await computeTotals());
});
