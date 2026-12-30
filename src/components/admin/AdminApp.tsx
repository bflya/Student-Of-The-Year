"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api, tokenStore } from "@/lib/client/api";

type Tab = "overview" | "candidates" | "voters" | "results" | "audit";

type Overview = {
  settings: { votingOpen: boolean; resultsDate: string | null };
  stats: {
    totalVoters: number;
    completed: number;
    incomplete: number;
    notStarted: number;
    participation: number;
    activeCandidates: number;
    votesCast: number;
  };
  duplicates: { candidates: string[]; voters: string[] };
};
type Cand = {
  id: number;
  name: string;
  label: string | null;
  grp: "boy" | "girl";
  active: boolean;
  photo: string | null;
  voteCount: number;
};
type VoterRow = {
  id: number;
  name: string;
  label: string | null;
  hasCode: boolean;
  codeIssuedAt: string | null;
  lastLoginAt: string | null;
  lockedUntil: string | null;
  submittedAt: string | null;
  status: "completed" | "incomplete" | "not_started";
};
type ResultRow = { id: number; name: string; label: string | null; grp: string; votes: number; voters: number };
type Results = { boy: ResultRow[]; girl: ResultRow[]; student: ResultRow[] };
type AuditEntry = { id: number; at: string; actor: string; action: string; detail: unknown };

const adm = <T,>(path: string, opts: Parameters<typeof api>[1] = {}) => api<T>(path, { ...opts, who: "admin" });
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString() : "—");
const dn = (n: string, l: string | null) => (l ? `${n} ${l}` : n);

const btn =
  "inline-flex min-h-10 items-center justify-center border border-[#d6bd83]/50 px-4 text-xs font-medium uppercase tracking-[0.18em] text-[#d6bd83] transition-colors hover:bg-[#d6bd83] hover:text-[#08090c] disabled:cursor-not-allowed disabled:opacity-40";
const btnSolid =
  "inline-flex min-h-10 items-center justify-center bg-[#d6bd83] px-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#08090c] transition-colors hover:bg-[#e8d5a3] disabled:cursor-not-allowed disabled:opacity-40";
const input =
  "min-h-10 w-full border border-white/15 bg-[#0e0f13] px-3 text-sm text-[#f4f0e7] outline-none placeholder:text-white/30 focus:border-[#d6bd83]";

function Chip({ tone, children }: { tone: "ok" | "warn" | "mute" | "bad"; children: React.ReactNode }) {
  const c = {
    ok: "border-emerald-400/40 text-emerald-300",
    warn: "border-amber-400/40 text-amber-300",
    mute: "border-white/20 text-white/50",
    bad: "border-red-400/40 text-red-300",
  }[tone];
  return <span className={`inline-block border px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.15em] ${c}`}>{children}</span>;
}

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#08090c] px-6">
      <form
        className="w-full max-w-sm border border-[#d6bd83]/30 bg-[#0e0f13] p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            const r = await api<{ token: string }>("/api/admin/login", { body: { password: pw } });
            tokenStore.set("admin", r.token);
            onOk();
          } catch (x) {
            setErr(x instanceof ApiError ? x.message : "Login failed.");
            setBusy(false);
          }
        }}
      >
        <p className="font-wordmark text-lg tracking-[0.35em] text-[#d6bd83]">SOTY</p>
        <h1 className="font-display mt-1 text-3xl text-[#f4f0e7]">Administration</h1>
        <label className="mt-8 block text-[0.68rem] uppercase tracking-[0.25em] text-white/50" htmlFor="pw">
          Administrator password
        </label>
        <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={`${input} mt-2`} />
        {err && (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {err}
          </p>
        )}
        <button disabled={busy || !pw} className={`${btnSolid} mt-6 w-full`}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<{ msg: string; bad?: boolean } | null>(null);

  useEffect(() => {
    if (!tokenStore.get("admin")) {
      setAuthed(false);
      return;
    }
    adm("/api/admin/overview")
      .then(() => setAuthed(true))
      .catch(() => {
        tokenStore.clear("admin");
        setAuthed(false);
      });
  }, []);

  const say = useCallback((msg: string, bad = false) => {
    setToast({ msg, bad });
    window.setTimeout(() => setToast(null), 4500);
  }, []);
  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        tokenStore.clear("admin");
        setAuthed(false);
        return;
      }
      say(e instanceof ApiError ? e.message : "Something went wrong.", true);
    },
    [say],
  );

  if (authed === null) return <main className="min-h-screen bg-[#08090c]" />;
  if (!authed) return <Login onOk={() => setAuthed(true)} />;

  const tabs: [Tab, string][] = [
    ["overview", "Overview"],
    ["candidates", "Candidates"],
    ["voters", "Voters"],
    ["results", "Results"],
    ["audit", "Audit log"],
  ];
  return (
    <main className="min-h-screen bg-[#08090c] text-[#f4f0e7]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#08090c]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="font-wordmark text-base tracking-[0.35em] text-[#d6bd83]">SOTY</span>
            <span className="hidden text-xs uppercase tracking-[0.25em] text-white/40 sm:inline">Administration</span>
          </div>
          <button
            className="text-xs uppercase tracking-[0.2em] text-white/50 hover:text-[#d6bd83]"
            onClick={() => {
              tokenStore.clear("admin");
              setAuthed(false);
            }}
          >
            Sign out
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs uppercase tracking-[0.2em] ${tab === k ? "border-[#d6bd83] text-[#d6bd83]" : "border-transparent text-white/50 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {tab === "overview" && <OverviewTab say={say} fail={fail} />}
        {tab === "candidates" && <CandidatesTab say={say} fail={fail} />}
        {tab === "voters" && <VotersTab say={say} fail={fail} />}
        {tab === "results" && <ResultsTab say={say} fail={fail} />}
        {tab === "audit" && <AuditTab fail={fail} />}
      </div>
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 border px-5 py-3 text-sm shadow-xl ${toast.bad ? "border-red-400/50 bg-[#2a1010] text-red-200" : "border-[#d6bd83]/50 bg-[#17140c] text-[#f4f0e7]"}`}
        >
          {toast.msg}
        </div>
      )}
    </main>
  );
}

type TabProps = { say: (m: string, bad?: boolean) => void; fail: (e: unknown) => void };

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function OverviewTab({ say, fail }: TabProps) {
  const [o, setO] = useState<Overview | null>(null);
  const [date, setDate] = useState("");
  const load = useCallback(async () => {
    try {
      const r = await adm<Overview>("/api/admin/overview");
      setO(r);
      setDate(toLocalInput(r.settings.resultsDate));
    } catch (e) {
      fail(e);
    }
  }, [fail]);
  useEffect(() => {
    load();
  }, [load]);
  if (!o) return <p className="text-white/50">Loading…</p>;
  const s = o.stats;
  const hasDup = o.duplicates.candidates.length + o.duplicates.voters.length > 0;
  const stat = (label: string, v: string | number) => (
    <div className="border border-white/10 bg-[#0e0f13] p-4">
      <p className="text-[0.65rem] uppercase tracking-[0.25em] text-white/45">{label}</p>
      <p className="font-display mt-1 text-4xl text-[#d6bd83]">{v}</p>
    </div>
  );
  return (
    <div className="space-y-8">
      {hasDup && (
        <div role="alert" className="border border-amber-400/40 bg-amber-950/30 p-4 text-sm text-amber-200">
          <p className="font-semibold">Repeated names need to be distinguished before voting opens.</p>
          <p className="mt-1 text-amber-200/80">
            Candidates: {o.duplicates.candidates.join(", ") || "none"} · Voters: {o.duplicates.voters.join(", ") || "none"}. Add a label (e.g. a surname
            initial) in the Candidates and Voters tabs.
          </p>
        </div>
      )}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stat("Registered voters", s.totalVoters)}
        {stat("Completed ballots", s.completed)}
        {stat("Incomplete sessions", s.incomplete)}
        {stat("Not started", s.notStarted)}
        {stat("Participation", `${s.participation}%`)}
        {stat("Active candidates", s.activeCandidates)}
        {stat("Votes cast", s.votesCast)}
      </section>
      <section className="grid gap-6 md:grid-cols-2">
        <div className="border border-white/10 bg-[#0e0f13] p-5">
          <h2 className="font-display text-2xl">Voting</h2>
          <p className="mt-2 text-sm text-white/60">
            Voting is currently <Chip tone={o.settings.votingOpen ? "ok" : "bad"}>{o.settings.votingOpen ? "open" : "closed"}</Chip>. Closing voting blocks new
            ballots on the server.
          </p>
          <button
            className={`${o.settings.votingOpen ? btn : btnSolid} mt-4`}
            onClick={async () => {
              try {
                await adm("/api/admin/settings", { method: "PATCH", body: { votingOpen: !o.settings.votingOpen } });
                say(o.settings.votingOpen ? "Voting closed." : "Voting opened.");
                load();
              } catch (e) {
                fail(e);
              }
            }}
          >
            {o.settings.votingOpen ? "Close voting" : "Open voting"}
          </button>
        </div>
        <div className="border border-white/10 bg-[#0e0f13] p-5">
          <h2 className="font-display text-2xl">Results announcement</h2>
          <p className="mt-2 text-sm text-white/60">Shown on the final screen. Leave empty to display “Date to be announced.”</p>
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className={`${input} mt-4`} />
          <div className="mt-3 flex gap-2">
            <button
              className={btnSolid}
              onClick={async () => {
                try {
                  await adm("/api/admin/settings", { method: "PATCH", body: { resultsDate: date ? new Date(date).toISOString() : "" } });
                  say("Results date saved.");
                  load();
                } catch (e) {
                  fail(e);
                }
              }}
            >
              Save date
            </button>
            <button
              className={btn}
              onClick={async () => {
                try {
                  await adm("/api/admin/settings", { method: "PATCH", body: { resultsDate: "" } });
                  say("Results date cleared.");
                  load();
                } catch (e) {
                  fail(e);
                }
              }}
            >
              Clear
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function CandidateRow({ c, onChanged, say, fail }: { c: Cand; onChanged: () => void } & TabProps) {
  const [name, setName] = useState(c.name);
  const [label, setLabel] = useState(c.label ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = name !== c.name || label !== (c.label ?? "");
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      say(ok);
      onChanged();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`grid grid-cols-[64px_1fr] gap-3 border border-white/10 bg-[#0e0f13] p-3 md:grid-cols-[64px_1fr_120px_auto] ${c.active ? "" : "opacity-60"}`}>
      <div className="relative h-20 w-16 overflow-hidden bg-[#2a261c]">
        {c.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photo} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-[0.6rem] uppercase tracking-widest text-white/30">No photo</span>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
        <input aria-label="Name" className={input} value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Label (e.g. surname initial)" placeholder="Label" className={input} value={label} onChange={(e) => setLabel(e.target.value)} />
        <p className="text-xs text-white/40 sm:col-span-2">
          ID {c.id} · {c.voteCount} vote record{c.voteCount === 1 ? "" : "s"} {c.active ? "" : "· archived"}
        </p>
      </div>
      <div className="col-span-2 flex flex-wrap items-start gap-2 md:col-span-2 md:justify-end">
        <button disabled={!dirty || busy} className={btnSolid} onClick={() => run(() => adm(`/api/admin/candidates/${c.id}`, { method: "PATCH", body: { name, label } }), "Saved.")}>
          Save
        </button>
        <label className={`${btn} cursor-pointer`}>
          Photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const fd = new FormData();
              fd.append("photo", f);
              run(() => adm(`/api/admin/candidates/${c.id}/photo`, { method: "POST", form: fd }), "Photo uploaded.");
            }}
          />
        </label>
        {c.photo && (
          <button disabled={busy} className={btn} onClick={() => run(() => adm(`/api/admin/candidates/${c.id}/photo`, { method: "DELETE" }), "Photo removed.")}>
            Remove photo
          </button>
        )}
        <button disabled={busy} className={btn} onClick={() => run(() => adm(`/api/admin/candidates/${c.id}`, { method: "PATCH", body: { active: !c.active } }), c.active ? "Archived." : "Restored.")}>
          {c.active ? "Archive" : "Restore"}
        </button>
        <button
          disabled={busy || c.voteCount > 0}
          title={c.voteCount > 0 ? "Has recorded votes — archive instead" : ""}
          className={`${btn} border-red-400/50 text-red-300 hover:bg-red-400 hover:text-black`}
          onClick={() => {
            if (confirm(`Delete ${dn(c.name, c.label)}? This cannot be undone.`)) run(() => adm(`/api/admin/candidates/${c.id}`, { method: "DELETE" }), "Deleted.");
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function CandidatesTab({ say, fail }: TabProps) {
  const [list, setList] = useState<Cand[] | null>(null);
  const [nn, setNn] = useState("");
  const [nl, setNl] = useState("");
  const [ng, setNg] = useState<"boy" | "girl">("boy");
  const load = useCallback(async () => {
    try {
      setList((await adm<{ candidates: Cand[] }>("/api/admin/candidates")).candidates);
    } catch (e) {
      fail(e);
    }
  }, [fail]);
  useEffect(() => {
    load();
  }, [load]);
  const dups = useMemo(() => {
    const m = new Map<string, number>();
    (list ?? []).filter((c) => c.active).forEach((c) => m.set(dn(c.name, c.label).toLowerCase(), (m.get(dn(c.name, c.label).toLowerCase()) ?? 0) + 1));
    return m;
  }, [list]);
  if (!list) return <p className="text-white/50">Loading…</p>;
  return (
    <div className="space-y-10">
      <form
        className="grid gap-3 border border-[#d6bd83]/25 bg-[#0e0f13] p-4 sm:grid-cols-[1fr_140px_140px_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adm("/api/admin/candidates", { body: { name: nn, label: nl, grp: ng } });
            setNn("");
            setNl("");
            say("Candidate added.");
            load();
          } catch (x) {
            fail(x);
          }
        }}
      >
        <input className={input} placeholder="New candidate name" value={nn} onChange={(e) => setNn(e.target.value)} />
        <input className={input} placeholder="Label" value={nl} onChange={(e) => setNl(e.target.value)} />
        <select className={input} value={ng} onChange={(e) => setNg(e.target.value as "boy" | "girl")}>
          <option value="boy">Boys</option>
          <option value="girl">Girls</option>
        </select>
        <button className={btnSolid} disabled={!nn.trim()}>
          Add
        </button>
      </form>
      {(["boy", "girl"] as const).map((g) => (
        <section key={g}>
          <h2 className="font-display mb-3 text-2xl">{g === "boy" ? "Boys" : "Girls"}</h2>
          <div className="space-y-2">
            {list
              .filter((c) => c.grp === g)
              .map((c) => (
                <div key={`${c.id}-${c.name}-${c.label}-${c.photo}-${c.active}`}>
                  {c.active && (dups.get(dn(c.name, c.label).toLowerCase()) ?? 0) > 1 && (
                    <p className="mb-1 text-xs text-amber-300">⚠ “{dn(c.name, c.label)}” appears more than once — add or change the label to distinguish it.</p>
                  )}
                  <CandidateRow c={c} onChanged={load} say={say} fail={fail} />
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

type IssuedCode = { id: number; name: string; code: string };

function VotersTab({ say, fail }: TabProps) {
  const [rows, setRows] = useState<VoterRow[] | null>(null);
  const [issued, setIssued] = useState<IssuedCode[] | null>(null);
  const [nn, setNn] = useState("");
  const [nl, setNl] = useState("");
  const [filter, setFilter] = useState<"all" | "completed" | "incomplete" | "not_started">("all");
  const load = useCallback(async () => {
    try {
      setRows((await adm<{ voters: VoterRow[] }>("/api/admin/voters")).voters);
    } catch (e) {
      fail(e);
    }
  }, [fail]);
  useEffect(() => {
    load();
  }, [load]);

  const issue = async (body: object) => {
    try {
      const r = await adm<{ codes: IssuedCode[] }>("/api/admin/voters/codes", { body });
      if (!r.codes.length) say("No voters needed a code.");
      else setIssued(r.codes);
      load();
    } catch (e) {
      fail(e);
    }
  };
  const csv = (codes: IssuedCode[]) => {
    const text = "voter_id,name,access_code\r\n" + codes.map((c) => `${c.id},"${c.name.replace(/"/g, '""')}",${c.code}`).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = "soty-access-codes.csv";
    a.click();
  };
  if (!rows) return <p className="text-white/50">Loading…</p>;
  const shown = rows.filter((r) => filter === "all" || r.status === filter);
  const tone = { completed: "ok", incomplete: "warn", not_started: "mute" } as const;
  return (
    <div className="space-y-6">
      {issued && (
        <div className="border border-[#d6bd83]/50 bg-[#17140c] p-5">
          <h2 className="font-display text-2xl">New access codes</h2>
          <p className="mt-1 text-sm text-amber-200">
            These codes are shown only once and are stored as hashes. Download or copy them now and share each code privately with its owner.
          </p>
          <div className="mt-4 max-h-72 overflow-auto border border-white/10">
            <table className="w-full text-left text-sm">
              <tbody>
                {issued.map((c) => (
                  <tr key={c.id} className="border-b border-white/5">
                    <td className="px-3 py-1.5">{c.name}</td>
                    <td className="px-3 py-1.5 font-mono tracking-widest text-[#d6bd83]">{c.code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={btnSolid} onClick={() => csv(issued)}>
              Download CSV
            </button>
            <button
              className={btn}
              onClick={() => navigator.clipboard?.writeText(issued.map((c) => `${c.name}: ${c.code}`).join("\n")).then(() => say("Copied."))}
            >
              Copy all
            </button>
            <button className={btn} onClick={() => setIssued(null)}>
              I have saved them
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button className={btnSolid} onClick={() => issue({ onlyMissing: true })}>
          Issue codes to voters without one
        </button>
        <button
          className={btn}
          onClick={() => {
            if (confirm("Reset the access code of every voter who has not yet voted? Existing codes will stop working.")) issue({});
          }}
        >
          Reset all codes
        </button>
        <select className={`${input} w-auto`} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="all">All voters</option>
          <option value="completed">Completed</option>
          <option value="incomplete">Incomplete</option>
          <option value="not_started">Not started</option>
        </select>
      </div>
      <form
        className="grid gap-3 border border-white/10 bg-[#0e0f13] p-4 sm:grid-cols-[1fr_140px_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await adm("/api/admin/voters", { body: { name: nn, label: nl } });
            setNn("");
            setNl("");
            say("Voter registered. Issue a code for them.");
            load();
          } catch (x) {
            fail(x);
          }
        }}
      >
        <input className={input} placeholder="Register a voter" value={nn} onChange={(e) => setNn(e.target.value)} />
        <input className={input} placeholder="Label" value={nl} onChange={(e) => setNl(e.target.value)} />
        <button className={btnSolid} disabled={!nn.trim()}>
          Add voter
        </button>
      </form>
      <div className="overflow-x-auto border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#0e0f13] text-[0.65rem] uppercase tracking-[0.2em] text-white/45">
            <tr>
              <th className="px-3 py-3">Voter</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Code</th>
              <th className="px-3 py-3">Last sign-in</th>
              <th className="px-3 py-3">Submitted</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <VoterLine key={`${r.id}-${r.name}-${r.label}`} r={r} tone={tone[r.status]} issue={issue} onChanged={load} say={say} fail={fail} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VoterLine({
  r,
  tone,
  issue,
  onChanged,
  say,
  fail,
}: { r: VoterRow; tone: "ok" | "warn" | "mute"; issue: (b: object) => void; onChanged: () => void } & TabProps) {
  const [name, setName] = useState(r.name);
  const [label, setLabel] = useState(r.label ?? "");
  const dirty = name !== r.name || label !== (r.label ?? "");
  return (
    <tr className="border-t border-white/5 align-top">
      <td className="px-3 py-2">
        <div className="flex gap-2">
          <input aria-label="Voter name" className={`${input} min-w-32`} value={name} onChange={(e) => setName(e.target.value)} />
          <input aria-label="Label" placeholder="Label" className={`${input} w-20`} value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
      </td>
      <td className="px-3 py-3">
        <Chip tone={tone}>{r.status.replace("_", " ")}</Chip>
      </td>
      <td className="px-3 py-3">
        {r.hasCode ? <Chip tone="ok">issued</Chip> : <Chip tone="bad">none</Chip>}
        {r.lockedUntil && new Date(r.lockedUntil) > new Date() && <span className="ml-2 text-xs text-red-300">locked</span>}
      </td>
      <td className="px-3 py-3 text-xs text-white/60">{fmt(r.lastLoginAt)}</td>
      <td className="px-3 py-3 text-xs text-white/60">{fmt(r.submittedAt)}</td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap justify-end gap-2">
          {dirty && (
            <button
              className={btnSolid}
              onClick={async () => {
                try {
                  await adm(`/api/admin/voters/${r.id}`, { method: "PATCH", body: { name, label } });
                  say("Saved.");
                  onChanged();
                } catch (e) {
                  fail(e);
                }
              }}
            >
              Save
            </button>
          )}
          {r.status !== "completed" && (
            <>
              <button className={btn} onClick={() => issue({ voterIds: [r.id] })}>
                {r.hasCode ? "Reset code" : "Issue code"}
              </button>
              <button
                className={`${btn} border-red-400/50 text-red-300 hover:bg-red-400 hover:text-black`}
                onClick={async () => {
                  if (!confirm(`Remove ${dn(r.name, r.label)} from the registry?`)) return;
                  try {
                    await adm(`/api/admin/voters/${r.id}`, { method: "DELETE" });
                    say("Voter removed.");
                    onChanged();
                  } catch (e) {
                    fail(e);
                  }
                }}
              >
                Remove
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function ResultsTab({ say, fail }: TabProps) {
  const [r, setR] = useState<Results | null>(null);
  useEffect(() => {
    adm<Results>("/api/admin/results").then(setR).catch(fail);
  }, [fail]);
  const download = async (type: "totals" | "ballots") => {
    try {
      const token = tokenStore.get("admin");
      const res = await fetch(`/api/admin/export?type=${type}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new ApiError(res.status, "Export failed.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = `soty-${type}.csv`;
      a.click();
      say("Export ready.");
    } catch (e) {
      fail(e);
    }
  };
  if (!r) return <p className="text-white/50">Loading…</p>;
  const titles: [keyof Results, string][] = [
    ["boy", "Boy of the Year"],
    ["girl", "Girl of the Year"],
    ["student", "Student of the Year"],
  ];
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        <button className={btnSolid} onClick={() => download("totals")}>
          Export totals (CSV)
        </button>
        <button className={btn} onClick={() => download("ballots")}>
          Export all ballots (CSV)
        </button>
      </div>
      <p className="text-sm text-white/50">Visible to administrators only. Ordinary voters never receive any result data.</p>
      <div className="grid gap-6 lg:grid-cols-3">
        {titles.map(([k, title]) => (
          <section key={k} className="border border-white/10 bg-[#0e0f13] p-4">
            <h2 className="font-display text-2xl text-[#d6bd83]">{title}</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-[0.62rem] uppercase tracking-[0.2em] text-white/40">
                <tr>
                  <th className="py-1 text-left">#</th>
                  <th className="py-1 text-left">Candidate</th>
                  <th className="py-1 text-right">Votes</th>
                  <th className="py-1 text-right">Voters</th>
                </tr>
              </thead>
              <tbody>
                {r[k].map((c, i) => (
                  <tr key={c.id} className="border-t border-white/5">
                    <td className="py-1.5 text-white/40">{i + 1}</td>
                    <td className="py-1.5">{dn(c.name, c.label)}</td>
                    <td className="py-1.5 text-right tabular-nums text-[#d6bd83]">{c.votes}</td>
                    <td className="py-1.5 text-right tabular-nums text-white/50">{c.voters}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </div>
  );
}

function AuditTab({ fail }: { fail: (e: unknown) => void }) {
  const [e, setE] = useState<AuditEntry[] | null>(null);
  useEffect(() => {
    adm<{ entries: AuditEntry[] }>("/api/admin/audit")
      .then((r) => setE(r.entries))
      .catch(fail);
  }, [fail]);
  if (!e) return <p className="text-white/50">Loading…</p>;
  return (
    <div>
      <p className="mb-4 text-sm text-white/50">
        Every administrative action is recorded. Submitted votes are immutable — the database rejects any update or deletion of ballots.
      </p>
      <div className="overflow-x-auto border border-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <tbody>
            {e.map((x) => (
              <tr key={x.id} className="border-t border-white/5 align-top first:border-t-0">
                <td className="whitespace-nowrap px-3 py-2 text-xs text-white/50">{new Date(x.at).toLocaleString()}</td>
                <td className="px-3 py-2 text-[#d6bd83]">{x.action}</td>
                <td className="px-3 py-2 font-mono text-xs text-white/60">{JSON.stringify(x.detail)}</td>
              </tr>
            ))}
            {!e.length && (
              <tr>
                <td className="px-3 py-6 text-white/40">No actions recorded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
