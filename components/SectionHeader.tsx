"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";

export type SectionAccent = "violet" | "rose" | "amber" | "emerald";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  accent?: SectionAccent;
  layout?: "split" | "stacked" | "center";
  titleClassName?: string;
  className?: string;
}

const ACCENT_CONFIG: Record<
  SectionAccent,
  {
    eyebrowText: string;
    dotBg: string;
    barGradient: string;
    waveTop: string;
    waveMid: string;
    waveBottom: string;
    backWave: string;
  }
> = {
  violet: {
    eyebrowText: "text-violet-600 dark:text-violet-400",
    dotBg: "bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.75)]",
    barGradient: "from-violet-500 via-indigo-500 to-blue-500",
    waveTop: "#c084fc",
    waveMid: "#7c3aed",
    waveBottom: "#2563eb",
    backWave: "#a78bfa",
  },
  rose: {
    eyebrowText: "text-rose-600 dark:text-rose-400",
    dotBg: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]",
    barGradient: "from-rose-500 via-pink-500 to-fuchsia-500",
    waveTop: "#fda4af",
    waveMid: "#e11d48",
    waveBottom: "#db2777",
    backWave: "#fb7185",
  },
  amber: {
    eyebrowText: "text-amber-600 dark:text-amber-400",
    dotBg: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.75)]",
    barGradient: "from-amber-400 via-amber-500 to-orange-500",
    waveTop: "#fde047",
    waveMid: "#f59e0b",
    waveBottom: "#ea580c",
    backWave: "#fbbf24",
  },
  emerald: {
    eyebrowText: "text-emerald-600 dark:text-emerald-400",
    dotBg: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]",
    barGradient: "from-emerald-400 via-emerald-500 to-teal-500",
    waveTop: "#6ee7b7",
    waveMid: "#10b981",
    waveBottom: "#0d9488",
    backWave: "#34d399",
  },
};

function buildLiquidWaveDataUri(accent: SectionAccent): string {
  const cfg = ACCENT_CONFIG[accent];
  const gradId = `waveGrad-${accent}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" preserveAspectRatio="none" shape-rendering="geometricPrecision"><defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="48%" stop-color="${cfg.waveTop}"/><stop offset="72%" stop-color="${cfg.waveMid}"/><stop offset="100%" stop-color="${cfg.waveBottom}"/></linearGradient></defs><path d="M 0 136 C 40 148, 80 124, 120 136 C 160 148, 200 124, 240 136 L 240 240 L 0 240 Z" fill="${cfg.backWave}" fill-opacity="0.45"/><path d="M 0 136 C 40 124, 80 148, 120 136 C 160 124, 200 148, 240 136 L 240 240 L 0 240 Z" fill="url(#${gradId})"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}"), linear-gradient(var(--liquid-title-base), var(--liquid-title-base))`;
}

export default function SectionHeader({
  eyebrow,
  title,
  description,
  accent = "violet",
  layout = "split",
  titleClassName = "text-3xl sm:text-4xl font-bold",
  className = "",
}: SectionHeaderProps) {
  const [isTouchFilled, setIsTouchFilled] = useState(false);
  const theme = ACCENT_CONFIG[accent];
  const waveBackgroundImage = useMemo(() => buildLiquidWaveDataUri(accent), [accent]);

  const containerLayoutClass =
    layout === "split"
      ? "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-16"
      : layout === "center"
      ? "flex flex-col items-center text-center gap-4"
      : "flex flex-col gap-3";

  const titleBlock = (
    <div
      className={`liquid-wave-group group/title relative inline-block w-fit select-none ${
        layout === "center" ? "mx-auto" : ""
      } ${isTouchFilled ? "is-filled" : ""}`}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") {
          setIsTouchFilled((prev) => !prev);
        }
      }}
    >
      {eyebrow && (
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-flex items-center gap-2 mb-2 ${
            layout === "center" ? "justify-center" : ""
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${theme.dotBg}`} />
          <span className={`text-xs font-semibold uppercase tracking-wider ${theme.eyebrowText}`}>
            {eyebrow}
          </span>
          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className={`h-px w-6 origin-left bg-gradient-to-r ${theme.barGradient} opacity-70`}
          />
        </motion.div>
      )}

      <div className="transition-transform duration-300 group-hover/title:-translate-y-0.5">
        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className={`relative leading-[1.3] tracking-tight ${titleClassName}`}
        >
          {/* Single-Layer Anti-Aliased Liquid Wave Text */}
          <span
            className="liquid-wave-text inline-block py-1.5 -my-1.5 px-0.5 -mx-0.5"
            style={{ backgroundImage: waveBackgroundImage }}
          >
            {title}
          </span>
        </motion.h2>
      </div>

      {/* Subtle Expanding Accent Bar on Hover */}
      <div
        className={`mt-2.5 h-[2px] rounded-full bg-gradient-to-r ${theme.barGradient} transition-all duration-500 ease-out w-8 opacity-45 group-hover/title:w-24 group-hover/title:opacity-100 ${
          isTouchFilled ? "w-24 opacity-100" : ""
        } ${layout === "center" ? "mx-auto" : ""}`}
      />
    </div>
  );

  return (
    <div className={`${containerLayoutClass} ${className}`}>
      {titleBlock}

      {description && (
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className={`text-zinc-600 dark:text-zinc-400 max-w-md text-sm sm:text-base font-light ${
            layout === "center" ? "text-sm mx-auto" : ""
          }`}
        >
          {description}
        </motion.p>
      )}
    </div>
  );
}
