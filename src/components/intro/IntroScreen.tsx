"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import ButterflyEmblem from "../ButterflyEmblem";

const ButterflyIntro = dynamic(() => import("./ButterflyIntro"), { ssr: false });

export default function IntroScreen({ onStart, reduced }: { onStart: () => void; reduced: boolean }) {
  const [title, setTitle] = useState(reduced);
  const [playing, setPlaying] = useState(!reduced);

  useEffect(() => {
    if (reduced) {
      setTitle(true);
      setPlaying(false);
    }
  }, [reduced]);

  const skip = () => {
    setTitle(true);
    setPlaying(false);
  };

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ background: "radial-gradient(70% 60% at 50% 45%, #14110b 0%, #0a0a0c 55%, #08090c 100%)" }}
    >
      {playing && <ButterflyIntro onFlash={() => setTitle(true)} onDone={() => setPlaying(false)} />}

      {title && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(45% 38% at 50% 46%, rgba(214,189,131,0.16) 0%, rgba(214,189,131,0.05) 50%, transparent 80%)",
            }}
          />
          <ButterflyEmblem animated className="rise-in mb-5 h-12 w-16 sm:h-14 sm:w-[4.5rem]" />
          <h1
            className="rise-in gold-text font-wordmark leading-none"
            style={{
              fontSize: "clamp(5.2rem, 26vw, 15rem)",
              letterSpacing: "0.06em",
              paddingLeft: "0.06em",
              animationDelay: "0.15s",
              filter: "drop-shadow(0 0 40px rgba(214,189,131,0.25))",
            }}
          >
            SOTY
          </h1>
          <div className="rise-in shimmer-line mt-6 h-px w-48 sm:w-72" style={{ animationDelay: "0.5s" }} />
          <p
            className="rise-in font-display mt-6 text-[0.95rem] uppercase text-ivory/85 sm:text-xl"
            style={{ letterSpacing: "0.5em", paddingLeft: "0.5em", animationDelay: "0.7s" }}
          >
            Student of the Year
          </p>
          <button
            onClick={onStart}
            className="rise-in group relative mt-14 min-h-12 overflow-hidden border border-gold/60 px-12 py-3.5 text-[0.72rem] font-medium uppercase text-gold transition-colors duration-500 hover:text-ink focus-visible:text-ink"
            style={{ letterSpacing: "0.45em", paddingLeft: "calc(3rem + 0.45em)", animationDelay: "1.1s" }}
          >
            <span className="absolute inset-0 -translate-y-full bg-gold transition-transform duration-500 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0" />
            <span className="relative">Start</span>
          </button>
        </div>
      )}

      {playing && !title && (
        <button
          onClick={skip}
          className="absolute bottom-6 right-6 min-h-11 px-3 text-[0.65rem] uppercase tracking-[0.3em] text-ivory/40 transition-colors hover:text-gold"
        >
          Skip
        </button>
      )}
    </div>
  );
}
