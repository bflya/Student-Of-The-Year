"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import ButterflyEmblem from "./ButterflyEmblem";

function formatDate(iso: string | null): string {
  if (!iso) return "Date to be announced.";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Date to be announced.";
  return d.toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" });
}

function Motes({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);
    const N = window.innerWidth < 700 ? 38 : 70;
    const ps = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      s: 0.01 + Math.random() * 0.03,
      p: Math.random() * 6.28,
      a: 0.25 + Math.random() * 0.6,
    }));
    const draw = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of ps) {
        if (!reduced) {
          p.y -= p.s * 0.016;
          p.x += Math.sin(t / 2500 + p.p) * 0.00025;
          if (p.y < -0.02) {
            p.y = 1.02;
            p.x = Math.random();
          }
        }
        const tw = 0.5 + 0.5 * Math.sin(t / 700 + p.p);
        // brighter inside the spotlight cone
        const cone = Math.max(0, 1 - Math.abs(p.x - 0.5) / (0.12 + p.y * 0.4));
        const al = p.a * (0.25 + 0.75 * cone) * (0.5 + 0.5 * tw);
        const g = ctx.createRadialGradient(p.x * c.width, p.y * c.height, 0, p.x * c.width, p.y * c.height, p.r * 4 * dpr);
        g.addColorStop(0, `rgba(255,238,190,${al})`);
        g.addColorStop(1, "rgba(214,189,131,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x * c.width, p.y * c.height, p.r * 4 * dpr, 0, 6.283);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

export default function FinalScreen({
  resultsDate,
  alreadyVoted,
  reduced,
  onLeave,
}: {
  resultsDate: string | null;
  alreadyVoted: boolean;
  reduced: boolean;
  onLeave: () => void;
}) {
  const d = reduced ? 0.01 : 1;
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.6 * d }}
      className="fixed inset-0 z-40 overflow-y-auto bg-ink"
    >
      <div aria-hidden className="absolute inset-0 bg-[#08090c]" />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-10%] h-[120%] w-full -translate-x-1/2"
        initial={{ opacity: 0, scaleX: 0.3 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 2.6 * d, ease: [0.2, 0.7, 0.2, 1], delay: 0.2 * d }}
        style={{
          background:
            "conic-gradient(from 180deg at 50% -5%, transparent 156deg, rgba(246,226,170,0.0) 160deg, rgba(246,226,170,0.22) 180deg, rgba(246,226,170,0.0) 200deg, transparent 204deg)",
          filter: "blur(18px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(50% 42% at 50% 56%, rgba(214,189,131,0.2) 0%, rgba(214,189,131,0.06) 55%, transparent 80%)" }}
      />
      <Motes reduced={reduced} />

      <div className="relative mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.7, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 2 * d, delay: 0.8 * d, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ filter: "drop-shadow(0 0 36px rgba(214,189,131,0.45))" }}
        >
          <ButterflyEmblem animated={!reduced} className="h-20 w-28 sm:h-24 sm:w-32" />
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.6 * d, delay: 1.8 * d }}
          className="gold-text font-display mt-10 text-[1.7rem] font-medium leading-tight text-balance sm:text-5xl"
          style={{ letterSpacing: "0.22em", paddingLeft: "0.22em" }}
        >
          YOUR VOTES HAVE BEEN RECEIVED
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.6 * d, delay: 2.6 * d }}
          className="font-display mt-6 max-w-md text-xl italic text-ivory/80 sm:text-2xl"
        >
          {alreadyVoted ? "Your ballot is already safely recorded." : "Thank you for participating in the SOTY Awards."}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 1.6 * d, delay: 3.2 * d }}
          className="mt-10 h-px w-56 bg-gradient-to-r from-transparent via-gold to-transparent"
        />
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 * d, delay: 3.8 * d }} className="mt-10">
          <p className="text-[0.72rem] uppercase text-gold sm:text-xs" style={{ letterSpacing: "0.45em", paddingLeft: "0.45em" }}>
            The results will be announced soon.
          </p>
          <p className="font-display mt-4 text-lg text-ivory/90 sm:text-2xl">{formatDate(resultsDate)}</p>
        </motion.div>
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 * d, delay: 5 * d }}
          onClick={onLeave}
          className="mt-16 min-h-11 px-4 text-[0.65rem] uppercase tracking-[0.3em] text-ivory/35 transition-colors hover:text-gold"
        >
          Leave
        </motion.button>
      </div>
    </motion.main>
  );
}
