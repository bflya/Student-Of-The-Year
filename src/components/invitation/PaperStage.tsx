"use client";

import { motion, type Variants } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import ButterflyEmblem from "../ButterflyEmblem";

const PHASES = ["dark", "env", "crack", "open", "rise", "front", "unfold", "read", "expand", "done"] as const;
type Phase = (typeof PHASES)[number];
const TIMES: Record<Phase, number> = {
  dark: 0,
  env: 700,
  crack: 2700,
  open: 3350,
  rise: 4600,
  front: 6100,
  unfold: 6600,
  read: 8300,
  expand: 10300,
  done: 11900,
};

function WaxSeal({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <defs>
        <radialGradient id="wax" cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f2deaa" />
          <stop offset="0.4" stopColor="#c9a95e" />
          <stop offset="1" stopColor="#6f5321" />
        </radialGradient>
      </defs>
      <path
        d="M50 3 C60 2 66 8 74 9 C84 11 90 20 91 29 C93 38 98 43 96 53 C95 63 90 68 86 76 C80 85 72 89 63 92 C54 98 44 97 36 93 C26 91 18 85 13 76 C8 68 4 60 5 50 C3 41 8 33 12 25 C17 15 27 10 36 8 C42 6 45 3 50 3 Z"
        fill="url(#wax)"
        stroke="#5a431a"
        strokeWidth="1"
      />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#6f5321" strokeWidth="1.2" opacity="0.7" />
      <circle cx="50" cy="50" r="30" fill="none" stroke="#f6e7b8" strokeWidth="0.6" opacity="0.5" />
      <g transform="translate(22 28) scale(0.28)" opacity="0.85">
        <ButterflyEmblem tone="dark" />
      </g>
    </svg>
  );
}

function Block({ part, pw, ph }: { part: "top" | "mid" | "bottom"; pw: number; ph: number }) {
  const u = Math.min(pw / 20, ph / 3 / 7.5);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-center text-[#17140f]" style={{ padding: u }}>
      {part === "top" && (
        <>
          <span className="block h-px w-1/4 bg-[#9c8040]/70" style={{ marginBottom: u * 0.7 }} />
          <p className="font-display font-semibold" style={{ fontSize: u * 1.25, letterSpacing: "0.28em", paddingLeft: "0.28em", lineHeight: 1.5 }}>
            YOUR PRESENCE
            <br />
            IS REQUESTED
          </p>
        </>
      )}
      {part === "mid" && (
        <>
          <div style={{ height: u * 2.1, width: u * 2.8 }}>
            <ButterflyEmblem tone="dark" className="h-full w-full" />
          </div>
          <p className="font-wordmark" style={{ fontSize: u * 1.9, letterSpacing: "0.3em", paddingLeft: "0.3em", marginTop: u * 0.3 }}>
            SOTY AWARD
          </p>
        </>
      )}
      {part === "bottom" && (
        <>
          <p className="font-display italic" style={{ fontSize: u * 1.45 }}>
            Your selection begins now.
          </p>
          <span className="block h-px w-1/4 bg-[#9c8040]/70" style={{ marginTop: u * 0.8 }} />
        </>
      )}
    </div>
  );
}

export default function PaperStage({ children, reduced, onSkip }: { children: ReactNode; reduced: boolean; onSkip?: () => void }) {
  const [phase, setPhase] = useState<Phase>(reduced ? "done" : "dark");
  const [flapBehind, setFlapBehind] = useState(false);
  const [dims, setDims] = useState({ w: 390, h: 800 });
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const set = () => setDims({ w: window.innerWidth, h: window.innerHeight });
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const ts = timers.current;
    for (const p of PHASES.slice(1)) ts.push(window.setTimeout(() => setPhase(p), TIMES[p]));
    ts.push(window.setTimeout(() => setFlapBehind(true), TIMES.open + 600));
    return () => ts.forEach(clearTimeout);
  }, [reduced]);

  const skip = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("expand");
    timers.current.push(window.setTimeout(() => setPhase("done"), 1600));
    onSkip?.();
  };

  const at = (p: Phase) => PHASES.indexOf(phase) >= PHASES.indexOf(p);

  const g = useMemo(() => {
    const vw = dims.w;
    const vh = dims.h;
    let pw = Math.min(vw * 0.78, 340, vh * 0.86);
    pw = Math.max(pw, 200);
    const ph = Math.min(vh * 0.64, pw * 1.5);
    const ew = pw / 0.8;
    const eh = ew * 0.66;
    return { pw, ph, ew, eh, seal: ew * 0.19 };
  }, [dims]);
  const { pw, ph, ew, eh, seal } = g;

  const envV: Variants = useMemo(
    () => ({
      hidden: { opacity: 0, y: 70, scale: 0.9 },
      shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 1.5, ease: [0.2, 0.7, 0.2, 1] } },
      gone: { opacity: 0, y: eh * 0.9, scale: 0.93, transition: { duration: 1.1, ease: [0.6, 0, 0.9, 0.5] } },
    }),
    [eh],
  );
  const paperV: Variants = useMemo(
    () => ({
      hidden: { opacity: 0, y: 70, scale: 0.9 },
      shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 1.5, ease: [0.2, 0.7, 0.2, 1] } },
      gone: { opacity: 1, y: 0, scale: 1 },
    }),
    [],
  );
  const envState = at("front") ? "gone" : at("env") ? "shown" : "hidden";

  const y0 = eh / 2 - ph / 6 - eh * 0.04;
  const y1 = -eh * 0.74;
  const paperY = at("front") ? 0 : at("rise") ? y1 : y0;

  const expanding = at("expand");
  const done = phase === "done";
  const folded = !at("unfold");

  const gold = "rgba(214,189,131,";

  return (
    <div className="fade-in fixed inset-0 z-30 overflow-hidden bg-[#050506]">
      {/* dark cinematic environment */}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: expanding ? 0 : 1 }}
        transition={{ duration: 1.2 }}
        style={{
          background: `radial-gradient(60% 55% at 50% ${at("rise") ? 40 : 55}%, ${gold}${at("open") ? 0.2 : 0.09}) 0%, rgba(5,5,6,0) 70%), radial-gradient(120% 90% at 50% 50%, #0d0c0a 0%, #050506 75%)`,
          transition: "background 1.6s ease",
        }}
      />
      {!reduced && !expanding && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-gold"
              style={{
                left: `${(i * 37 + 11) % 100}%`,
                bottom: `-${(i * 13) % 20}%`,
                width: 2 + (i % 3),
                height: 2 + (i % 3),
                opacity: 0.25,
                filter: "blur(0.5px)",
                animation: `dust ${12 + (i % 5) * 3}s linear ${-(i * 1.7)}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {!expanding && !reduced && (
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div initial="hidden" animate={envState} style={{ width: ew, height: eh, position: "relative" }}>
            {/* envelope back */}
            <motion.div variants={envV} className="absolute inset-0" style={{ zIndex: 0, filter: "drop-shadow(0 40px 50px rgba(0,0,0,0.75))" }}>
              <svg viewBox="0 0 100 66" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
                <defs>
                  <linearGradient id="eback" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#1d1b16" />
                    <stop offset="1" stopColor="#0a0a0c" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="100" height="66" fill="url(#eback)" stroke="#d6bd83" strokeOpacity="0.55" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
              </svg>
            </motion.div>

            {/* flap */}
            <motion.div
              variants={envV}
              className="absolute left-0 top-0 w-full"
              style={{ height: eh * 0.52, zIndex: flapBehind ? 1 : 4, perspective: 1600 }}
            >
              <motion.div
                className="relative h-full w-full"
                style={{ transformOrigin: "50% 0%", transformStyle: "preserve-3d" }}
                animate={{ rotateX: at("open") ? 180 : 0 }}
                transition={{ duration: 1.25, ease: [0.45, 0, 0.2, 1] }}
              >
                <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
                  <svg viewBox="0 0 100 52" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
                    <defs>
                      <linearGradient id="fflap" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#26231b" />
                        <stop offset="1" stopColor="#101012" />
                      </linearGradient>
                    </defs>
                    <polygon points="0,0 100,0 50,52" fill="url(#fflap)" stroke="#d6bd83" strokeOpacity="0.8" strokeWidth="0.7" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateX(180deg)" }}>
                  <svg viewBox="0 0 100 52" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
                    <defs>
                      <linearGradient id="fflapb" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0" stopColor="#3a3322" />
                        <stop offset="1" stopColor="#15130d" />
                      </linearGradient>
                    </defs>
                    <polygon points="0,0 100,0 50,52" fill="url(#fflapb)" stroke="#d6bd83" strokeOpacity="0.6" strokeWidth="0.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  </svg>
                </div>
              </motion.div>
            </motion.div>

            {/* paper (folded inside the envelope) */}
            <motion.div
              variants={paperV}
              className="absolute"
              style={{ left: (ew - pw) / 2, top: eh / 2 - ph / 2, width: pw, height: ph, zIndex: at("front") ? 8 : 2, perspective: 1600 }}
            >
              <motion.div
                className="relative h-full w-full"
                style={{ transformStyle: "preserve-3d" }}
                initial={{ y: y0, scale: 1 }}
                animate={{ y: paperY, scale: at("front") ? 1 : 0.96 }}
                transition={
                  at("front")
                    ? { duration: 1.0, ease: [0.5, 0, 0.2, 1] }
                    : { duration: at("rise") ? 1.5 : 0.01, ease: [0.4, 0, 0.2, 1] }
                }
              >
                {/* top panel — folds down over the front */}
                <motion.div
                  className="absolute left-0 w-full"
                  style={{ top: 0, height: ph / 3, transformOrigin: "50% 100%", transformStyle: "preserve-3d", zIndex: 3 }}
                  initial={{ rotateX: -180, z: 1.5 }}
                  animate={{ rotateX: folded ? -180 : 0, z: folded ? 1.5 : 0 }}
                  transition={{ duration: 1.35, ease: [0.45, 0, 0.2, 1] }}
                >
                  <div className="paper-surface absolute inset-0" style={{ backfaceVisibility: "hidden", boxShadow: "inset 0 -1px 0 rgba(120,95,50,0.25), 0 18px 40px rgba(0,0,0,0.5)" }}>
                    <Block part="top" pw={pw} ph={ph} />
                  </div>
                  <div className="paper-back absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateX(180deg)" }} />
                </motion.div>
                {/* middle panel */}
                <div className="paper-surface absolute left-0 w-full" style={{ top: ph / 3, height: ph / 3, boxShadow: "0 18px 40px rgba(0,0,0,0.5)" }}>
                  <Block part="mid" pw={pw} ph={ph} />
                </div>
                {/* bottom panel — folds behind */}
                <motion.div
                  className="absolute left-0 w-full"
                  style={{ top: (2 * ph) / 3, height: ph / 3, transformOrigin: "50% 0%", transformStyle: "preserve-3d" }}
                  initial={{ rotateX: -180, z: -1.5 }}
                  animate={{ rotateX: folded ? -180 : 0, z: folded ? -1.5 : 0 }}
                  transition={{ duration: 1.35, delay: 0.35, ease: [0.45, 0, 0.2, 1] }}
                >
                  <div className="paper-surface absolute inset-0" style={{ backfaceVisibility: "hidden", boxShadow: "inset 0 1px 0 rgba(120,95,50,0.25), 0 24px 44px rgba(0,0,0,0.5)" }}>
                    <Block part="bottom" pw={pw} ph={ph} />
                  </div>
                  <div className="paper-back absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateX(180deg)" }} />
                </motion.div>
              </motion.div>
            </motion.div>

            {/* front pocket */}
            <motion.div variants={envV} className="absolute inset-0" style={{ zIndex: 3, filter: "drop-shadow(0 -6px 14px rgba(0,0,0,0.45))" }}>
              <svg viewBox="0 0 100 66" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
                <defs>
                  <linearGradient id="epocket" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#1f1d17" />
                    <stop offset="0.6" stopColor="#121214" />
                    <stop offset="1" stopColor="#09090b" />
                  </linearGradient>
                </defs>
                <polygon points="0,0 50,34.3 100,0 100,66 0,66" fill="url(#epocket)" stroke="#d6bd83" strokeOpacity="0.8" strokeWidth="0.7" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                <polyline points="3,63 3,3" fill="none" stroke="#d6bd83" strokeOpacity="0" />
                <rect x="2.2" y="2.2" width="95.6" height="61.6" fill="none" stroke="#d6bd83" strokeOpacity="0.16" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
              </svg>
            </motion.div>

            {/* wax seal */}
            <div className="absolute" style={{ left: "50%", top: "52%", width: seal, height: seal, marginLeft: -seal / 2, marginTop: -seal / 2, zIndex: 6 }}>
              <motion.div
                className="absolute inset-0"
                variants={envV}
              >
                {/* ring flash on break */}
                <motion.span
                  className="absolute inset-0 rounded-full border border-gold"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={at("crack") ? { opacity: [0, 0.9, 0], scale: [0.8, 2.6, 3.4] } : { opacity: 0 }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                />
                <motion.div
                  className="absolute inset-0"
                  style={{ clipPath: "polygon(0 0, 52% 0, 46% 18%, 55% 34%, 47% 52%, 54% 70%, 48% 86%, 50% 100%, 0 100%)", filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.6))" }}
                  animate={at("crack") ? { x: -seal * 0.45, y: seal * 2.4, rotate: -38, opacity: [1, 1, 0] } : { x: 0, y: 0, rotate: 0 }}
                  transition={{ duration: 1.15, ease: [0.5, 0, 0.9, 0.6] }}
                >
                  <WaxSeal size={seal} />
                </motion.div>
                <motion.div
                  className="absolute inset-0"
                  style={{ clipPath: "polygon(52% 0, 100% 0, 100% 100%, 50% 100%, 48% 86%, 54% 70%, 47% 52%, 55% 34%, 46% 18%)", filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.6))" }}
                  animate={at("crack") ? { x: seal * 0.5, y: seal * 2.1, rotate: 32, opacity: [1, 1, 0] } : { x: 0, y: 0, rotate: 0 }}
                  transition={{ duration: 1.1, delay: 0.05, ease: [0.5, 0, 0.9, 0.6] }}
                >
                  <WaxSeal size={seal} />
                </motion.div>
                {!at("crack") && (
                  <span className="pointer-events-none absolute inset-0 rounded-full" style={{ animation: "seal-pulse 2.4s ease-in-out infinite" }} />
                )}
              </motion.div>
            </div>
          </motion.div>
        </div>
      )}

      {/* the paper itself becomes the voting interface */}
      {(expanding || reduced) && (
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="paper-surface relative flex-none overflow-hidden"
            initial={reduced ? { width: dims.w, height: dims.h, opacity: 0 } : { width: pw, height: ph, opacity: 1 }}
            animate={{ width: dims.w, height: dims.h, opacity: 1 }}
            transition={done || reduced ? { duration: reduced ? 0.6 : 0 } : { duration: 1.6, ease: [0.76, 0, 0.24, 1] }}
            style={{ boxShadow: done ? "none" : "0 30px 80px rgba(0,0,0,0.65)" }}
          >
            {!reduced && (
              <motion.div
                className="pointer-events-none absolute left-1/2 top-1/2"
                style={{ width: pw, height: ph, marginLeft: -pw / 2, marginTop: -ph / 2 }}
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.7, delay: 0.25 }}
              >
                <div style={{ height: ph / 3 }}>
                  <Block part="top" pw={pw} ph={ph} />
                </div>
                <div style={{ height: ph / 3 }}>
                  <Block part="mid" pw={pw} ph={ph} />
                </div>
                <div style={{ height: ph / 3 }}>
                  <Block part="bottom" pw={pw} ph={ph} />
                </div>
              </motion.div>
            )}
            <motion.div
              id="ballot-scroll"
              className="ballot-scroll absolute left-1/2 top-1/2 overflow-y-auto overflow-x-hidden"
              style={{ width: dims.w, height: dims.h, marginLeft: -dims.w / 2, marginTop: -dims.h / 2, pointerEvents: done || reduced ? "auto" : "none" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0.4 : 0.9, delay: reduced ? 0 : 0.7 }}
            >
              {children}
            </motion.div>
          </motion.div>
        </div>
      )}

      {!done && !reduced && !expanding && (
        <button
          onClick={skip}
          className="absolute bottom-5 right-5 z-20 min-h-11 px-3 text-[0.65rem] uppercase tracking-[0.3em] text-ivory/35 transition-colors hover:text-gold"
        >
          Skip
        </button>
      )}
    </div>
  );
}
