"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api, tokenStore } from "@/lib/client/api";
import ButterflyEmblem from "./ButterflyEmblem";

export type VoterRef = { id: number; name: string };

export default function IdentifyScreen({
  voters,
  votingOpen,
  loadError,
  existing,
  onSignOut,
  onVerified,
}: {
  voters: VoterRef[];
  votingOpen: boolean;
  loadError: string | null;
  existing: (VoterRef & { hasVoted: boolean }) | null;
  onSignOut: () => void;
  onVerified: (voter: VoterRef, hasVoted: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<VoterRef | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? voters.filter((v) => v.name.toLowerCase().includes(q)) : voters;
  }, [voters, query]);

  useEffect(() => {
    if (selected) codeRef.current?.focus();
  }, [selected]);

  const pick = (v: VoterRef) => {
    setSelected(v);
    setQuery(v.name);
    setListOpen(false);
    setError(null);
  };

  const submit = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ token: string; voter: VoterRef; hasVoted: boolean }>("/api/auth/login", {
        body: { voterId: selected.id, code },
      });
      tokenStore.set("voter", r.token);
      onVerified(r.voter, r.hasVoted);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong.");
      setBusy(false);
    }
  };

  const closed = !votingOpen;

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.9 }}
      className="fixed inset-0 overflow-y-auto"
      style={{ background: "radial-gradient(80% 60% at 50% 0%, #17130c 0%, #0a0a0c 60%, #08090c 100%)" }}
    >
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center px-6 py-14 text-center">
        <ButterflyEmblem className="mb-6 h-10 w-14" animated />
        <h2 className="font-display text-4xl font-medium text-ivory sm:text-5xl">Before we begin...</h2>
        <p className="font-display mt-4 max-w-md text-lg italic text-ivory/70 sm:text-xl text-balance">
          Please identify yourself to participate in the SOTY Awards.
        </p>
        <div className="shimmer-line mt-8 h-px w-40" />

        {loadError && (
          <p role="alert" className="mt-8 border border-red-400/30 bg-red-950/30 px-4 py-3 text-sm text-red-200">
            {loadError}
          </p>
        )}

        {existing && !selected && (
          <div className="mt-10 w-full border border-gold/25 bg-white/[0.02] p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-gold/80">Session found</p>
            <p className="font-display mt-2 text-2xl">Welcome back, {existing.name}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={() => onVerified(existing, existing.hasVoted)}
                className="min-h-12 bg-gold px-8 text-xs font-semibold uppercase tracking-[0.3em] text-ink transition-colors hover:bg-[#e6d3a1]"
              >
                Continue
              </button>
              <button onClick={onSignOut} className="min-h-12 px-6 text-xs uppercase tracking-[0.25em] text-ivory/60 hover:text-gold">
                Not me
              </button>
            </div>
          </div>
        )}

        {!(existing && !selected) && (
          <div className="mt-10 w-full text-left">
            <label htmlFor="voter-search" className="text-[0.68rem] uppercase tracking-[0.3em] text-gold/80">
              Your name
            </label>
            <div className="relative mt-2">
              <input
                id="voter-search"
                role="combobox"
                aria-expanded={listOpen}
                aria-controls="voter-list"
                autoComplete="off"
                value={query}
                disabled={busy}
                placeholder="Search for your name"
                onFocus={() => setListOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(null);
                  setCode("");
                  setListOpen(true);
                }}
                className="w-full border-b border-gold/40 bg-transparent px-1 py-3 text-lg text-ivory outline-none placeholder:text-ivory/30 focus:border-gold"
                style={{ fontSize: 18 }}
              />
              <AnimatePresence>
                {listOpen && (
                  <motion.ul
                    id="voter-list"
                    role="listbox"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="ballot-scroll absolute z-20 mt-1 max-h-64 w-full overflow-y-auto border border-gold/25 bg-[#0e0e11] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
                  >
                    {filtered.length === 0 && <li className="px-4 py-4 text-sm text-ivory/50">No registered name matches.</li>}
                    {filtered.map((v) => (
                      <li key={v.id} role="option" aria-selected={selected?.id === v.id}>
                        <button
                          onClick={() => pick(v)}
                          className="flex min-h-12 w-full items-center justify-between px-4 py-2 text-left text-base text-ivory/90 transition-colors hover:bg-gold/10 active:bg-gold/15"
                        >
                          <span>{v.name}</span>
                          {selected?.id === v.id && <span className="text-gold">✓</span>}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {selected && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <label htmlFor="voter-code" className="mt-8 block text-[0.68rem] uppercase tracking-[0.3em] text-gold/80">
                    Personal access code
                  </label>
                  <input
                    id="voter-code"
                    ref={codeRef}
                    value={code}
                    disabled={busy}
                    autoComplete="one-time-code"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="XXXX-XXXX-XXXX"
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === "Enter" && code.trim().length >= 6 && submit()}
                    className="mt-2 w-full border-b border-gold/40 bg-transparent px-1 py-3 font-mono tracking-[0.3em] text-ivory outline-none placeholder:text-ivory/25 focus:border-gold"
                    style={{ fontSize: 18 }}
                  />
                  <p className="mt-2 text-xs text-ivory/45">
                    Your code was issued to you privately by the organiser. Selecting a name alone does not grant access.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <p role="alert" className="mt-5 text-sm text-red-300">
                {error}
              </p>
            )}
            {closed && !error && (
              <p role="status" className="mt-5 text-sm text-gold/80">
                Voting is not open at the moment. You can still identify yourself to see your status.
              </p>
            )}

            <button
              onClick={submit}
              disabled={!selected || code.trim().length < 6 || busy}
              className="mt-8 flex min-h-13 w-full items-center justify-center gap-3 bg-gold py-4 text-xs font-semibold uppercase tracking-[0.35em] text-ink transition-all hover:bg-[#e8d5a3] disabled:cursor-not-allowed disabled:bg-gold/15 disabled:text-ivory/30"
            >
              {busy ? (
                <>
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />
                  Verifying
                </>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        )}
      </div>
    </motion.main>
  );
}
