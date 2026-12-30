"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import type { Candidate, Category } from "@/lib/client/api";
import ButterflyEmblem from "./ButterflyEmblem";

export type Alloc = Record<number, number>;

export const CATEGORY_META: Record<Category, { title: string; blurb: string; numeral: string; short: string }> = {
  boy: { title: "BOY OF THE YEAR", blurb: "Choose your three votes.", numeral: "I", short: "Boy" },
  girl: { title: "GIRL OF THE YEAR", blurb: "Choose your three votes.", numeral: "II", short: "Girl" },
  student: {
    title: "STUDENT OF THE YEAR",
    blurb: "Choose three different candidates for the most prestigious award.",
    numeral: "III",
    short: "Student",
  },
};

export const sumAlloc = (a: Alloc) => Object.values(a).reduce((x, y) => x + y, 0);

function Silhouette() {
  return (
    <svg viewBox="0 0 100 125" className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="sil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a39270" />
          <stop offset="1" stopColor="#7d6e4e" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="46" r="17" fill="url(#sil)" opacity="0.85" />
      <path d="M12 125 C12 93 28 78 50 78 C72 78 88 93 88 125 Z" fill="url(#sil)" opacity="0.85" />
      <path d="M50 8 L52 10 L50 12 L48 10 Z" fill="#8f7f5c" opacity="0.4" />
    </svg>
  );
}

function CandidateCard({
  c,
  votes,
  category,
  locked,
  full,
  index,
  onAdd,
  onRemove,
}: {
  c: Candidate;
  votes: number;
  category: Category;
  locked: boolean;
  full: boolean;
  index: number;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const selected = votes > 0;
  const student = category === "student";
  const unavailable = full && !selected;
  const blocked = student ? selected || unavailable : unavailable;
  return (
    <li className="rise-in relative" style={{ animationDelay: `${Math.min(index, 12) * 40}ms`, animationDuration: "0.9s" }}>
      <button
        type="button"
        onClick={onAdd}
        disabled={locked}
        aria-pressed={selected}
        aria-disabled={blocked}
        aria-label={`${c.name}${c.label ? ` ${c.label}` : ""}${selected ? `, ${votes} vote${votes > 1 ? "s" : ""}` : ""}`}
        className={`group block w-full text-left transition-[opacity,filter] duration-500 ${
          unavailable ? "opacity-40 saturate-50" : ""
        } ${blocked ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <div
          className={`candidate-photo relative aspect-[4/5] w-full overflow-hidden transition-all duration-500 ${
            selected
              ? "shadow-[0_0_0_2px_#9c8040,0_14px_30px_-10px_rgba(80,56,10,0.55)]"
              : "shadow-[0_0_0_1px_rgba(120,98,50,0.35),0_10px_24px_-14px_rgba(40,28,6,0.5)] group-hover:shadow-[0_0_0_1px_#9c8040,0_14px_28px_-12px_rgba(80,56,10,0.5)]"
          }`}
        >
          {c.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photo} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <Silhouette />
          )}
          <div
            className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${selected ? "opacity-100" : "opacity-0"}`}
            style={{ background: "linear-gradient(180deg, rgba(214,189,131,0.16), rgba(120,90,20,0.28))" }}
          />
          <div className="pointer-events-none absolute inset-[6px] border border-white/0 transition-colors duration-500 group-hover:border-white/40" />
          <AnimatePresence>
            {selected && (
              <motion.span
                key={votes}
                initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 20 }}
                className="absolute left-2 top-2 flex h-9 min-w-9 items-center justify-center rounded-full bg-[#17140f] px-2 font-display text-base font-semibold text-gold shadow-[0_4px_12px_rgba(0,0,0,0.4)] ring-1 ring-gold sm:h-10 sm:min-w-10 sm:text-lg"
              >
                {student ? "✓" : `×${votes}`}
              </motion.span>
            )}
          </AnimatePresence>
          {student && selected && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#17140f]/85 py-1 text-center text-[0.6rem] uppercase tracking-[0.3em] text-gold">
              Chosen
            </span>
          )}
          {student && unavailable && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[0.58rem] uppercase tracking-[0.25em] text-white/80">
              Unavailable
            </span>
          )}
        </div>
        <div className="px-0.5 pt-2.5 text-center">
          <p className="font-display text-[1.05rem] font-semibold leading-tight text-[#17140f] [overflow-wrap:anywhere] sm:text-xl">
            {c.name}
          </p>
          {c.label && <p className="mt-0.5 text-[0.62rem] uppercase tracking-[0.25em] text-[#7a6535]">{c.label}</p>}
        </div>
      </button>
      {selected && !locked && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove a vote from ${c.name}`}
          className="absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f0e7]/95 text-xl leading-none text-[#17140f] shadow ring-1 ring-[#9c8040]/60 transition-transform active:scale-90 sm:h-9 sm:w-9"
        >
          {student ? "×" : "−"}
        </button>
      )}
    </li>
  );
}

export default function Ballot({
  category,
  candidates,
  alloc,
  onChange,
  onSubmit,
  submitting,
  error,
  voterName,
  locked,
}: {
  category: Category;
  candidates: Candidate[];
  alloc: Alloc;
  onChange: (next: Alloc) => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
  voterName: string;
  locked: boolean;
}) {
  const meta = CATEGORY_META[category];
  const total = sumAlloc(alloc);
  const full = total >= 3;
  const [nudge, setNudge] = useState(false);

  const groups = useMemo(() => {
    if (category === "boy") return [{ title: null as string | null, items: candidates.filter((c) => c.group === "boy") }];
    if (category === "girl") return [{ title: null, items: candidates.filter((c) => c.group === "girl") }];
    return [
      { title: "The Boys", items: candidates.filter((c) => c.group === "boy") },
      { title: "The Girls", items: candidates.filter((c) => c.group === "girl") },
    ];
  }, [candidates, category]);

  const byId = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);

  const add = (id: number) => {
    if (locked) return;
    if (category === "student" && alloc[id]) return;
    if (full) {
      setNudge(true);
      window.setTimeout(() => setNudge(false), 900);
      return;
    }
    onChange({ ...alloc, [id]: (alloc[id] ?? 0) + 1 });
  };
  const remove = (id: number) => {
    const n = (alloc[id] ?? 0) - 1;
    const next = { ...alloc };
    if (n <= 0) delete next[id];
    else next[id] = n;
    onChange(next);
  };

  const summary = Object.entries(alloc)
    .map(([id, n]) => {
      const c = byId.get(Number(id));
      return c ? `${c.name}${c.label ? ` ${c.label}` : ""}${category === "student" ? "" : ` ×${n}`}` : null;
    })
    .filter(Boolean)
    .join("  ·  ");

  let idx = 0;
  return (
    <div className="paper-surface relative flex min-h-full flex-col">
      <header className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-10 text-center sm:pt-14">
        <ButterflyEmblem tone="dark" className="h-9 w-12 sm:h-11 sm:w-14" />
        <p className="font-wordmark mt-3 text-lg text-[#17140f] sm:text-2xl" style={{ letterSpacing: "0.4em", paddingLeft: "0.4em" }}>
          SOTY AWARD
        </p>
        <div className="mt-4 h-px w-24 bg-[#9c8040]/60" />
        <p className="font-display mt-4 max-w-xl text-base italic leading-relaxed text-[#3b3426] sm:text-xl text-balance">
          Welcome to the SOTY Awards. Select your nominees from the names below. You have three votes in each category.
        </p>
        <p className="mt-3 text-[0.62rem] uppercase tracking-[0.3em] text-[#7a6535]">Ballot of {voterName}</p>
      </header>

      <nav aria-label="Categories" className="mx-auto mt-8 flex max-w-md items-center justify-center gap-2 px-6 sm:gap-4">
        {(["boy", "girl", "student"] as Category[]).map((c, i) => {
          const state = c === category ? "current" : ["boy", "girl", "student"].indexOf(category) > i ? "done" : "todo";
          return (
            <div key={c} className="flex items-center gap-2 sm:gap-4">
              <div className={`flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.2em] ${state === "todo" ? "text-[#17140f]/35" : "text-[#17140f]"}`}>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border font-display text-[0.8rem] ${
                    state === "current"
                      ? "border-[#9c8040] bg-[#17140f] text-gold"
                      : state === "done"
                        ? "border-[#9c8040] bg-[#d6bd83]/60"
                        : "border-[#17140f]/25"
                  }`}
                >
                  {state === "done" ? "✓" : CATEGORY_META[c].numeral}
                </span>
                <span className="hidden sm:inline">{CATEGORY_META[c].short}</span>
              </div>
              {i < 2 && <span className="h-px w-5 bg-[#17140f]/25 sm:w-10" />}
            </div>
          );
        })}
      </nav>

      <section className="mx-auto mt-10 w-full max-w-6xl flex-1 px-4 pb-14 sm:px-8" aria-labelledby="cat-title">
        <div className="text-center">
          <h2
            id="cat-title"
            className="font-display text-[1.9rem] font-semibold leading-none text-[#17140f] sm:text-5xl"
            style={{ letterSpacing: "0.12em", paddingLeft: "0.12em" }}
          >
            {meta.title}
          </h2>
          <p className="font-display mt-3 text-lg italic text-[#4a4130] sm:text-xl">{meta.blurb}</p>
          {category === "student" ? (
            <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#6c5d38]">
              Each candidate can be chosen only once. Once chosen, a candidate is locked in your list — remove them with × to choose someone else.
            </p>
          ) : (
            <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#6c5d38]">
              Tap a candidate to give a vote — tap again to add more. All three may go to one person. Use − to take a vote back.
            </p>
          )}
        </div>

        <div className="mt-8 space-y-10">
          {groups.map((g, gi) => (
            <div key={gi}>
              {g.title && (
                <div className="mb-5 flex items-center gap-4">
                  <span className="h-px flex-1 bg-[#9c8040]/40" />
                  <span className="text-[0.65rem] uppercase tracking-[0.4em] text-[#7a6535]">{g.title}</span>
                  <span className="h-px flex-1 bg-[#9c8040]/40" />
                </div>
              )}
              <ul key={category} className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-4">
                {g.items.map((c) => (
                  <CandidateCard
                    key={c.id}
                    c={c}
                    votes={alloc[c.id] ?? 0}
                    category={category}
                    locked={locked || submitting}
                    full={full}
                    index={idx++}
                    onAdd={() => add(c.id)}
                    onRemove={() => remove(c.id)}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div
        className="sticky bottom-0 z-10 border-t border-[#9c8040]/40 bg-[#f4f0e7]/92 backdrop-blur-md"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3 sm:px-8">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-3">
              <motion.span
                animate={nudge ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
                transition={{ duration: 0.4 }}
                className={`font-display text-3xl font-semibold tabular-nums sm:text-4xl ${full ? "text-[#7a5d12]" : "text-[#17140f]"}`}
                aria-live="polite"
                aria-label={`${total} of 3 votes allocated`}
              >
                {total} / 3
              </motion.span>
              <div className="flex gap-1.5" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`h-2 w-2 rotate-45 border transition-colors duration-300 ${i < total ? "border-[#9c8040] bg-[#9c8040]" : "border-[#17140f]/30"}`} />
                ))}
              </div>
            </div>
            <p className="mt-0.5 truncate text-[0.7rem] text-[#4a4130] sm:text-xs">
              {error ? <span className="text-[#9b1c1c]">{error}</span> : summary || (category === "student" ? "Choose three different people." : "No votes placed yet.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!full || submitting || locked}
            className="flex min-h-12 shrink-0 items-center gap-2 bg-[#17140f] px-5 text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-gold transition-all hover:bg-black disabled:cursor-not-allowed disabled:bg-[#17140f]/15 disabled:text-[#17140f]/40 sm:px-8"
          >
            {submitting ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
                Sealing
              </>
            ) : category === "student" ? (
              "Submit ballot"
            ) : (
              "Submit votes"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
