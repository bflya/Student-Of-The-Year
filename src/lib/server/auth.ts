import crypto from "node:crypto";

function secret(): string {
  return (
    process.env.SESSION_SECRET ||
    crypto
      .createHash("sha256")
      .update(`soty:${process.env.ADMIN_PASSWORD ?? ""}:${process.env.DATABASE_URL ?? ""}`)
      .digest("hex")
  );
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export type TokenPayload = { t: "voter" | "admin"; id: number; exp: number };

export function signToken(p: Omit<TokenPayload, "exp">, ttlSeconds: number): string {
  const body = b64(JSON.stringify({ ...p, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token: string | null | undefined): TokenPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as TokenPayload;
    if (typeof p.exp !== "number" || p.exp < Date.now() / 1000) return null;
    return p;
  } catch {
    return null;
  }
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Human friendly one-time access code, e.g. K7QM-4TXD-9HBC (60 bits of entropy). */
export function generateCode(): string {
  const bytes = crypto.randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashCode(code: string): string {
  return crypto.createHmac("sha256", secret()).update(`code:${normalizeCode(code)}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const hits = new Map<string, { n: number; reset: number }>();
/** Tiny in-memory throttle (per process) used for admin login attempts. */
export function throttle(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  h.n += 1;
  return h.n <= max;
}
