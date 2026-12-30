import { safeEqual, signToken, throttle } from "@/lib/server/auth";
import { HttpError, json, readJson, route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const POST = route(async (req: Request) => {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (!throttle(`admin:${ip}`, 8, 10 * 60 * 1000)) {
    throw new HttpError(429, "Too many attempts. Please wait a few minutes.");
  }
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new HttpError(503, "ADMIN_PASSWORD is not configured on the server.");
  const { password } = await readJson<{ password?: unknown }>(req);
  if (typeof password !== "string" || !safeEqual(password, expected)) {
    throw new HttpError(401, "Incorrect administrator password.");
  }
  return json({ token: signToken({ t: "admin", id: 0 }, 8 * 3600) });
});
