import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { json, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = route(async (req: Request) => {
  requireAdmin(req);
  const rows = await db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(200);
  return json({ entries: rows });
});
