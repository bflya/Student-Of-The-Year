export type Candidate = {
  id: number;
  name: string;
  label: string | null;
  group: "boy" | "girl";
  photo: string | null;
};

export type Category = "boy" | "girl" | "student";

const KEYS = { voter: "soty.voter.token", admin: "soty.admin.token" } as const;
export type Who = keyof typeof KEYS;

export const tokenStore = {
  get(who: Who): string | null {
    try {
      return sessionStorage.getItem(KEYS[who]);
    } catch {
      return null;
    }
  },
  set(who: Who, t: string) {
    try {
      sessionStorage.setItem(KEYS[who], t);
    } catch {}
  },
  clear(who: Who) {
    try {
      sessionStorage.removeItem(KEYS[who]);
    } catch {}
  },
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; form?: FormData; who?: Who } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.who) {
    const t = tokenStore.get(opts.who);
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(path, { method: opts.method ?? (body ? "POST" : "GET"), headers, body, cache: "no-store" });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please check your connection and try again.");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error ?? "Something went wrong. Please try again.";
    throw new ApiError(res.status, msg);
  }
  return data as T;
}
