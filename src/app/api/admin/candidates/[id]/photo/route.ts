import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { HttpError, audit, json, requireAdmin, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

function sniff(b: Buffer): string | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

export const POST = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!file || typeof file === "string") throw new HttpError(400, "Please choose an image file.");
  if (file.size > 3 * 1024 * 1024) throw new HttpError(413, "Image is too large (max 3 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) throw new HttpError(415, "Only JPEG, PNG or WebP images are accepted.");
  const res = await db
    .update(candidates)
    .set({ photo: buf, photoMime: mime, photoVersion: sql`${candidates.photoVersion} + 1` })
    .where(eq(candidates.id, id))
    .returning({ id: candidates.id });
  if (!res.length) throw new HttpError(404, "Candidate not found.");
  await audit("candidate_photo_uploaded", { id, bytes: buf.length, mime });
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) throw new HttpError(404, "Not found.");
  await db
    .update(candidates)
    .set({ photo: null, photoMime: null, photoVersion: sql`${candidates.photoVersion} + 1` })
    .where(eq(candidates.id, id));
  await audit("candidate_photo_removed", { id });
  return json({ ok: true });
});
