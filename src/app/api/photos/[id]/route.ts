import { eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { ensureDb } from "@/lib/server/ensure";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n)) return new Response("Not found", { status: 404 });
  await ensureDb();
  const [c] = await db
    .select({ photo: candidates.photo, mime: candidates.photoMime })
    .from(candidates)
    .where(eq(candidates.id, n))
    .limit(1);
  if (!c?.photo || !c.mime) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(c.photo), {
    headers: { "Content-Type": c.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
