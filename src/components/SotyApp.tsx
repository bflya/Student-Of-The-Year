"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api, tokenStore, type Candidate, type Category } from "@/lib/client/api";
import Ballot, { sumAlloc, type Alloc } from "./Ballot";
import ButterflyEmblem from "./ButterflyEmblem";
import FinalScreen from "./FinalScreen";
import IdentifyScreen, { type VoterRef } from "./IdentifyScreen";
import IntroScreen from "./intro/IntroScreen";
import PaperStage from "./invitation/PaperStage";

const VolcanoTransition = dynamic(() => import("./transitions/VolcanoTransition"), { ssr: false });

type Stage = "intro" | "identify" | "paper" | "closed" | "final";
type Info = { votingOpen: boolean; resultsDate: string | null; voters: VoterRef[] };
type Votes = Record<Category, Alloc>;
const EMPTY: Votes = { boy: {}, girl: {}, student: {} };
const ORDER: Category[] = ["boy", "girl", "student"];

function EmberFade({ onCover, onDone }: { onCover: () => void; onDone: () => void }) {
  useEffect(() => {
    const a = window.setTimeout(onCover, 600);
    const b = window.setTimeout(onDone, 1300);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.div
      className="fixed inset-0 z-[60]"
      style={{ background: "radial-gradient(90% 80% at 50% 50%, #ffc067 0%, #d4380a 100%)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.3, times: [0, 0.4, 0.5, 1] }}
    />
  );
}

export default function SotyApp() {
  const reduced = !!useReducedMotion();
  const [stage, setStage] = useState<Stage>("intro");
  const [info, setInfo] = useState<Info | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existing, setExisting] = useState<(VoterRef & { hasVoted: boolean }) | null>(null);
  const [voter, setVoter] = useState<VoterRef | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [category, setCategory] = useState<Category>("boy");
  const [votes, setVotes] = useState<Votes>(EMPTY);
  const [volcano, setVolcano] = useState<Category | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const votesRef = useRef(votes);
  votesRef.current = votes;

  const refreshInfo = useCallback(async () => {
    try {
      const s = await api<Info>("/api/state");
      setInfo(s);
      setLoadError(null);
      return s;
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : "Unable to load the registry.");
      return null;
    }
  }, []);

  useEffect(() => {
    refreshInfo();
    if (tokenStore.get("voter")) {
      api<{ voter: VoterRef; hasVoted: boolean }>("/api/auth/me", { who: "voter" })
        .then((r) => setExisting({ ...r.voter, hasVoted: r.hasVoted }))
        .catch(() => tokenStore.clear("voter"));
    }
  }, [refreshInfo]);

  useEffect(() => {
    document.body.style.overflow = stage === "paper" || stage === "intro" || stage === "identify" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [stage]);

  const draftKey = voter ? `soty.draft.${voter.id}` : null;
  useEffect(() => {
    if (!draftKey || stage !== "paper") return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ votes, category }));
    } catch {}
  }, [votes, category, draftKey, stage]);

  const signOut = useCallback(() => {
    tokenStore.clear("voter");
    setExisting(null);
    setVoter(null);
    setVotes(EMPTY);
    setCategory("boy");
    setError(null);
    setFinishing(false);
    setStage("identify");
    refreshInfo();
  }, [refreshInfo]);

  const onVerified = async (v: VoterRef, hasVoted: boolean) => {
    setVoter(v);
    if (hasVoted) {
      setAlreadyVoted(true);
      const s = await refreshInfo();
      if (s) setInfo(s);
      setStage("final");
      return;
    }
    const s = await refreshInfo();
    if (s && !s.votingOpen) {
      setStage("closed");
      return;
    }
    try {
      const r = await api<{ votingOpen: boolean; candidates: Candidate[] }>("/api/ballot/candidates", { who: "voter" });
      if (!r.votingOpen) {
        setStage("closed");
        return;
      }
      setCandidates(r.candidates);
      try {
        const raw = sessionStorage.getItem(`soty.draft.${v.id}`);
        if (raw) {
          const d = JSON.parse(raw) as { votes: Votes; category: Category };
          const ids = new Set(r.candidates.map((c) => c.id));
          const clean = (a: Alloc) => Object.fromEntries(Object.entries(a ?? {}).filter(([id]) => ids.has(Number(id))));
          setVotes({ boy: clean(d.votes.boy), girl: clean(d.votes.girl), student: clean(d.votes.student) });
          if (ORDER.includes(d.category)) setCategory(d.category);
        } else {
          setVotes(EMPTY);
          setCategory("boy");
        }
      } catch {
        setVotes(EMPTY);
        setCategory("boy");
      }
      setStage("paper");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) tokenStore.clear("voter");
      setLoadError(e instanceof ApiError ? e.message : "Unable to load the ballot.");
      setStage("identify");
    }
  };

  const submitBallot = async () => {
    setSubmitting(true);
    setError(null);
    const v = votesRef.current;
    const toList = (a: Alloc) => Object.entries(a).map(([id, n]) => ({ candidateId: Number(id), votes: n }));
    try {
      await api("/api/ballot", { who: "voter", body: { boy: toList(v.boy), girl: toList(v.girl), student: toList(v.student) } });
      try {
        if (draftKey) sessionStorage.removeItem(draftKey);
      } catch {}
      setFinishing(true);
      const s = await refreshInfo();
      if (s) setInfo(s);
      window.setTimeout(() => {
        setStage("final");
        setFinishing(false);
        setSubmitting(false);
      }, reduced ? 200 : 1500);
    } catch (e) {
      setSubmitting(false);
      if (e instanceof ApiError) {
        if (e.status === 409 && /already/i.test(e.message)) {
          setAlreadyVoted(true);
          setStage("final");
          return;
        }
        if (e.status === 401) {
          tokenStore.clear("voter");
          setLoadError("Your session expired. Please identify yourself again.");
          setStage("identify");
          return;
        }
        setError(e.message);
      } else setError("Something went wrong. Please try again.");
    }
  };

  const onSubmitCategory = () => {
    if (sumAlloc(votes[category]) !== 3 || volcano || submitting) return;
    const idx = ORDER.indexOf(category);
    if (idx < 2) {
      setError(null);
      setVolcano(ORDER[idx + 1]);
    } else submitBallot();
  };

  const target = volcano;
  const onCover = () => {
    if (target) setCategory(target);
    document.getElementById("ballot-scroll")?.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-[100dvh] bg-ink">
      {stage === "intro" && <IntroScreen reduced={reduced} onStart={() => setStage("identify")} />}

      <AnimatePresence>
        {stage === "identify" && (
          <IdentifyScreen
            key="identify"
            voters={info?.voters ?? []}
            votingOpen={info?.votingOpen ?? true}
            loadError={loadError}
            existing={existing}
            onSignOut={signOut}
            onVerified={onVerified}
          />
        )}
      </AnimatePresence>

      {stage === "paper" && voter && (
        <PaperStage reduced={reduced}>
          <Ballot
            category={category}
            candidates={candidates}
            alloc={votes[category]}
            onChange={(a) => setVotes((p) => ({ ...p, [category]: a }))}
            onSubmit={onSubmitCategory}
            submitting={submitting}
            error={error}
            voterName={voter.name}
            locked={!!volcano || finishing}
          />
        </PaperStage>
      )}

      {volcano &&
        (reduced ? (
          <EmberFade onCover={onCover} onDone={() => setVolcano(null)} />
        ) : (
          <VolcanoTransition onCover={onCover} onDone={() => setVolcano(null)} />
        ))}

      {stage === "closed" && (
        <main className="fixed inset-0 flex flex-col items-center justify-center bg-ink px-6 text-center">
          <ButterflyEmblem className="h-14 w-20" animated />
          <h1 className="font-display mt-8 text-3xl text-ivory sm:text-4xl">Voting is not open right now</h1>
          <p className="font-display mt-3 max-w-md text-lg italic text-ivory/65">
            The ballot is closed. Please return when the organiser announces that voting has opened.
          </p>
          <button onClick={signOut} className="mt-10 min-h-11 px-4 text-[0.68rem] uppercase tracking-[0.3em] text-gold/80 hover:text-gold">
            Back
          </button>
        </main>
      )}

      {stage === "final" && (
        <FinalScreen resultsDate={info?.resultsDate ?? null} alreadyVoted={alreadyVoted} reduced={reduced} onLeave={signOut} />
      )}

      <AnimatePresence>
        {finishing && (
          <motion.div
            key="finish"
            className="pointer-events-auto fixed inset-0 z-[70]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ background: "radial-gradient(60% 50% at 50% 40%, rgba(214,189,131,0.35) 0%, #08090c 70%)" }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
