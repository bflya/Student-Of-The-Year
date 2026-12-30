import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, settings, voters } from "@/db/schema";
import { verifyToken } from "./auth";
import { ensureDb } from "./ensure";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function route<C = unknown>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      await ensureDb();
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) {
        return Response.json({ error: e.message }, { status: e.status, headers: { "Cache-Control": "no-store" } });
      }
      console.error("[soty] unhandled error", e);
      return Response.json(
        { error: "Something went wrong. Please try again." },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      );
    }
  };
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}

function bearer(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (!h || !h.toLowerCase().startsWith("bearer ")) return null;
  return h.slice(7).trim();
}

export async function requireVoter(req: Request) {
  const p = verifyToken(bearer(req));
  if (!p || p.t !== "voter") throw new HttpError(401, "Your session has expired. Please identify yourself again.");
  const [v] = await db.select().from(voters).where(eq(voters.id, p.id)).limit(1);
  if (!v) throw new HttpError(401, "Voter not found.");
  return v;
}

export function requireAdmin(req: Request) {
  const p = verifyToken(bearer(req));
  if (!p || p.t !== "admin") throw new HttpError(401, "Administrator authentication required.");
  return p;
}

export async function getSettings() {
  const rows = await db.select().from(settings);
  const m = new Map(rows.map((r) => [r.key, r.value]));
  return {
    votingOpen: m.get("voting_open") === "true",
    resultsDate: m.get("results_date") || null,
  };
}

export async function setSetting(key: string, value: string) {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

export async function audit(action: string, detail: unknown, actor = "admin") {
  await db.insert(auditLog).values({ actor, action, detail: detail as object });
}

export const displayName = (name: string, label: string | null) => (label ? `${name} ${label}` : name);
