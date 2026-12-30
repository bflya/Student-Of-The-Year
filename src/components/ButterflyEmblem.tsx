"use client";

import { useId } from "react";

/**
 * Original SOTY butterfly emblem (vector). Wings are drawn as swept, veined forms with a
 * swallow-tail hindwing — deliberately not an emoji or stock glyph.
 */
export default function ButterflyEmblem({
  className,
  animated = false,
  tone = "gold",
}: {
  className?: string;
  animated?: boolean;
  tone?: "gold" | "dark";
}) {
  const id = useId().replace(/:/g, "");
  const g1 = tone === "gold" ? "#f7e9bd" : "#3a3022";
  const g2 = tone === "gold" ? "#d6bd83" : "#1f1a12";
  const g3 = tone === "gold" ? "#8d7237" : "#0b0a08";
  const vein = tone === "gold" ? "rgba(8,9,12,0.55)" : "rgba(244,240,231,0.35)";
  const Wing = ({ cls, flip }: { cls: string; flip?: boolean }) => (
    <g transform={flip ? "translate(200 0) scale(-1 1)" : undefined}>
      <g className={cls}>
        {/* forewing */}
        <path
          d="M101 74 C108 40 142 10 188 8 C198 8 196 30 182 54 C168 78 138 90 101 83 Z"
          fill={`url(#${id}a)`}
        />
        {/* hindwing with swallow tail */}
        <path
          d="M101 84 C130 88 156 92 162 114 C166 132 148 142 136 134 L132 154 C124 150 118 138 112 128 C104 116 101 100 101 84 Z"
          fill={`url(#${id}b)`}
        />
        <g fill="none" stroke={vein} strokeWidth="0.9" strokeLinecap="round">
          <path d="M102 76 C128 56 156 34 186 12" />
          <path d="M102 79 C130 66 160 52 182 40" />
          <path d="M102 82 C128 78 152 70 172 62" />
          <path d="M102 86 C128 94 148 104 158 116" />
          <path d="M102 90 C118 100 126 116 134 138" />
        </g>
        <g fill={tone === "gold" ? "#08090c" : "#f4f0e7"} opacity="0.75">
          <circle cx="176" cy="26" r="2.1" />
          <circle cx="184" cy="40" r="1.5" />
          <circle cx="150" cy="106" r="2" />
          <circle cx="146" cy="122" r="1.4" />
        </g>
      </g>
    </g>
  );
  return (
    <svg
      viewBox="0 0 200 160"
      className={`${className ?? ""} ${animated ? "emblem-flap" : ""}`}
      role="img"
      aria-label="SOTY butterfly emblem"
    >
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={g3} />
          <stop offset="0.45" stopColor={g2} />
          <stop offset="1" stopColor={g1} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={g1} />
          <stop offset="0.55" stopColor={g2} />
          <stop offset="1" stopColor={g3} />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={g1} />
          <stop offset="1" stopColor={g3} />
        </linearGradient>
      </defs>
      <Wing cls="wing-r" />
      <Wing cls="wing-l" flip />
      <ellipse cx="100" cy="82" rx="3.4" ry="26" fill={`url(#${id}c)`} />
      <circle cx="100" cy="52" r="4" fill={`url(#${id}c)`} />
      <path d="M99 49 C94 36 86 28 78 24 M101 49 C106 36 114 28 122 24" fill="none" stroke={g2} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="77.5" cy="23.5" r="1.6" fill={g1} />
      <circle cx="122.5" cy="23.5" r="1.6" fill={g1} />
    </svg>
  );
}
