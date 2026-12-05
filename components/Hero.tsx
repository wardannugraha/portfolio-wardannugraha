"use client";

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowDown, Code, Camera, BookOpen, Award, ArrowUpRight } from "lucide-react";

const HeroThreeScene = dynamic(() => import("@/components/HeroThreeScene"), {
  ssr: false,
});

const HeroHeadlineParticles = dynamic(
  () => import("@/components/HeroHeadlineParticles"),
  { ssr: false }
);

const ROTATING_WORDS = [
  "Modern Web Apps",
  "Intuitive UI/UX",
  "Cinematic Videos",
  "Creative Visuals",
];

const HERO_LINE_1_WORDS = ["Bringing", "Digital"];
const HERO_LINE_2_WORDS = ["Dreamscapes", "to", "Life,"];

const badges = [
  { 
    name: "Creative Media", 
    desc: "Photo, Video & Design", 
    icon: Camera, 
    color: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
    backDesc: "Producing high-quality visual content through landscape photography, creative video editing, and graphic design.",
    href: "#gallery"
  },
  { 
    name: "Creative Tech", 
    desc: "Apps, UI/UX & AI", 
    icon: Code, 
    color: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    backDesc: "Building modern web applications, designing intuitive UI/UX layouts, and integrating intelligent machine learning models.",
    href: "#work"
  },
  { 
    name: "Credentials", 
    desc: "Education & Certs", 
    icon: Award, 
    color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    backDesc: "Academic background in computer science along with verified professional certifications and leadership achievements.",
    href: "#credentials"
  },
  { 
    name: "Achievements", 
    desc: "Awards & Milestones", 
    icon: BookOpen, 
    color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    backDesc: "A history of competitive honors, leadership awards, and notable milestones earned across multiple disciplines.",
    href: "#achievements"
  },
];

function BentoCard({ badge }: { badge: typeof badges[0] }) {
  const Icon = badge.icon;
  const cardRef = useRef<HTMLDivElement>(null);
  const [glareCoords, setGlareCoords] = useState({ x: 0, y: 0, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setGlareCoords({ x, y, opacity: 1 });
  };

  const handleMouseLeave = () => {
    setGlareCoords(prev => ({ ...prev, opacity: 0 }));
  };

  return (
    <a 
      href={badge.href} 
      className="flip-card w-full h-28 sm:h-44 relative block cursor-pointer group"
    >
      <div className="flip-card-inner w-full h-full">
        
        {/* Front Face of Card (True iOS Frosted Glass) */}
        <div 
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="flip-card-front ios-glass absolute inset-0 p-3 sm:p-5 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 sm:gap-3 hover:border-white/90 dark:hover:border-white/25 overflow-hidden"
        >
          {/* Specular glass glare overlay */}
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              opacity: glareCoords.opacity,
              background: `radial-gradient(160px circle at ${glareCoords.x}px ${glareCoords.y}px, rgba(255, 255, 255, 0.18), rgba(139, 92, 246, 0.10) 45%, transparent 80%)`,
            }}
          />

          <div className={`p-1.5 sm:p-3 rounded-lg sm:rounded-xl border ${badge.color}`}>
            <Icon className="w-4 h-4 sm:w-5 h-5" />
          </div>
          <span className="font-bold text-xs sm:text-base text-zinc-900 dark:text-zinc-100 tracking-tight whitespace-nowrap">{badge.name}</span>
          <span className="text-[9px] sm:text-xs text-zinc-600 dark:text-zinc-300 font-normal">{badge.desc}</span>
        </div>

        {/* Back Face of Card */}
        <div className="flip-card-back ios-glass absolute inset-0 p-3 sm:p-5 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 sm:gap-3 border-violet-500/20 dark:border-white/20 hover:border-violet-500/35 dark:hover:border-white/30 overflow-hidden">
          <span className="text-[9px] sm:text-xs font-bold tracking-wider uppercase text-violet-600 dark:text-violet-400">
            {badge.name}
          </span>
          <p className="text-[8px] sm:text-xs text-zinc-700 dark:text-zinc-200 leading-tight sm:leading-relaxed font-normal px-1">
            {badge.backDesc}
          </p>
          <span className="text-[8px] sm:text-[10px] text-violet-600 dark:text-sky-400 font-semibold tracking-wide mt-1 group-hover:underline">
            Explore Section &rarr;
          </span>
        </div>

      </div>
    </a>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const headlineWrapRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const [headlineSettled, setHeadlineSettled] = useState(false);

  // Dynamic Typewriter state
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentFullWord = ROTATING_WORDS[currentWordIdx];
    let timer: NodeJS.Timeout;

    if (!isDeleting) {
      if (displayText.length < currentFullWord.length) {
        timer = setTimeout(() => {
          setDisplayText(currentFullWord.slice(0, displayText.length + 1));
        }, 85);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 2100);
      }
    } else {
      if (displayText.length > 0) {
        timer = setTimeout(() => {
          setDisplayText(currentFullWord.slice(0, displayText.length - 1));
        }, 40);
      } else {
        setIsDeleting(false);
        setCurrentWordIdx((prev) => (prev + 1) % ROTATING_WORDS.length);
      }
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, currentWordIdx]);

  // Zero-rerender Grid Spotlight tracking
  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    if (!section || !grid) return;

    const handleMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const mask = `radial-gradient(360px circle at ${x.toFixed(0)}px ${y.toFixed(0)}px, black 15%, transparent 100%)`;
      grid.style.maskImage = mask;
      grid.style.webkitMaskImage = mask;
      grid.style.opacity = "0.55";

      if (headlineRef.current) {
        const words = Array.from(
          headlineRef.current.querySelectorAll<HTMLElement>("[data-hero-word]")
        );
        const coords = words.map((word) => {
          const wRect = word.getBoundingClientRect();
          return {
            x: (e.clientX - wRect.left).toFixed(1),
            y: (e.clientY - wRect.top).toFixed(1),
          };
        });
        words.forEach((word, i) => {
          word.style.setProperty("--hx", `${coords[i].x}px`);
          word.style.setProperty("--hy", `${coords[i].y}px`);
        });
      }
    };

    const handleLeave = () => {
      grid.style.opacity = "0";
      if (headlineRef.current) {
        const words = headlineRef.current.querySelectorAll<HTMLElement>("[data-hero-word]");
        words.forEach((word) => {
          word.style.setProperty("--hx", "-999px");
          word.style.setProperty("--hy", "-999px");
        });
      }
    };

    section.addEventListener("mousemove", handleMove);
    section.addEventListener("mouseleave", handleLeave);
    return () => {
      section.removeEventListener("mousemove", handleMove);
      section.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  const sentence = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.1,
        staggerChildren: 0.05,
      },
    },
  };

  const wordVariants = {
    hidden: { opacity: 0, y: 25 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring" as const,
        damping: 15,
        stiffness: 120,
      },
    },
  };

  return (
    <section 
      ref={sectionRef}
      className="relative min-h-screen flex items-center justify-center pt-24 pb-12 overflow-hidden bg-transparent"
    >
      {/* Interactive Three.js WebGL 3D Shader Sculpture */}
      <HeroThreeScene containerRef={sectionRef} />

      {/* Center Soft Contrast Vignette (focused behind headline so bottom glass cards refract full 3D glow) */}
      <div
        className="absolute inset-0 pointer-events-none z-[1] bg-[radial-gradient(ellipse_48%_36%_at_50%_37%,rgba(248,249,250,0.82)_0%,rgba(248,249,250,0.40)_48%,transparent_100%)] dark:bg-[radial-gradient(ellipse_48%_36%_at_50%_37%,rgba(3,3,3,0.78)_0%,rgba(3,3,3,0.38)_50%,transparent_100%)]"
        aria-hidden="true"
      />

      {/* Dynamic Aurora Blobs + Lower Horizon Ribbon (gives frosted Bento glass rich light refraction) */}
      <motion.div
        animate={{
          x: [0, 60, -30, 0],
          y: [0, -40, 50, 0],
          scale: [1, 1.15, 0.9, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute top-1/4 left-1/4 w-[380px] h-[380px] bg-violet-600/12 dark:bg-violet-600/16 rounded-full blur-[110px] pointer-events-none z-0"
      />
      <motion.div
        animate={{
          x: [0, -50, 40, 0],
          y: [0, 60, -30, 0],
          scale: [1, 0.9, 1.1, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute bottom-1/4 right-1/4 w-[420px] h-[420px] bg-sky-500/12 dark:bg-blue-600/16 rounded-full blur-[120px] pointer-events-none z-0"
      />
      <div
        className="absolute bottom-12 left-1/2 -translate-x-1/2 w-[min(92vw,58rem)] h-36 bg-gradient-to-r from-violet-500/18 via-fuchsia-500/14 to-sky-500/18 dark:from-violet-600/20 dark:via-indigo-500/15 dark:to-cyan-500/20 rounded-full blur-[70px] pointer-events-none z-0"
        aria-hidden="true"
      />

      {/* Spotlight revealed background Grid Mesh */}
      <div
        ref={gridRef}
        className="absolute inset-0 pointer-events-none z-0 bg-grid-pattern opacity-0 transition-opacity duration-300"
      />

      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center flex flex-col items-center">
        <motion.div
          variants={sentence}
          initial="hidden"
          animate="visible"
          className="w-full flex flex-col items-center gap-6 sm:gap-7"
        >
          {/* Role Category Eyebrow */}
          <motion.div variants={wordVariants} className="z-10">
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-700 dark:text-zinc-200 ios-glass px-4 py-1.5 rounded-full font-semibold inline-block">
              Full-Stack Developer & Creative Designer
            </span>
          </motion.div>

          {/* Personal Identity Name (Refined Editorial Layout) */}
          <motion.div variants={wordVariants} className="flex items-center gap-3 sm:gap-4 z-10 -mt-2">
            <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-zinc-400 dark:to-white/25" />
            <p className="text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase text-zinc-800 dark:text-zinc-200">
              Wardan Nugraha Ahmad
            </p>
            <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-zinc-400 dark:from-white/25 to-transparent" />
          </motion.div>

          {/* Dynamic Headline (Bold 3-Line Editorial Stack + Localized Cursor-Radius Particle Shatter) */}
          <div ref={headlineWrapRef} className="relative w-full max-w-5xl z-10">
            <HeroHeadlineParticles
              sectionRef={sectionRef}
              headlineWrapRef={headlineWrapRef}
              headlineRef={headlineRef}
              rotatingWords={ROTATING_WORDS}
              currentWord={ROTATING_WORDS[currentWordIdx]}
              displayText={displayText}
              settled={headlineSettled}
            />
            <motion.h1
              ref={headlineRef}
              variants={wordVariants}
              onAnimationComplete={() => setHeadlineSettled(true)}
              className="w-full text-[clamp(1.32rem,5.4vw,3.75rem)] font-extrabold tracking-[-0.03em] leading-[1.22] text-zinc-950 dark:text-white drop-shadow-[0_2px_18px_rgba(248,249,250,0.85)] dark:drop-shadow-[0_6px_26px_rgba(0,0,0,0.95)]"
            >
              <span className="flex flex-nowrap items-baseline justify-center gap-x-[0.26em] whitespace-nowrap">
                {HERO_LINE_1_WORDS.map((word) => (
                  <span
                    key={word}
                    data-hero-word
                    data-static-word={word}
                    className="hero-kinetic-word inline-block pb-[0.14em] -mb-[0.14em] cursor-default"
                  >
                    {word}
                  </span>
                ))}
              </span>
              <span className="flex flex-nowrap items-baseline justify-center gap-x-[0.26em] whitespace-nowrap mt-0.5 sm:mt-1">
                {HERO_LINE_2_WORDS.map((word) => (
                  <span
                    key={word}
                    data-hero-word
                    data-static-word={word}
                    className="hero-kinetic-word inline-block pb-[0.14em] -mb-[0.14em] cursor-default"
                  >
                    {word}
                  </span>
                ))}
              </span>
              <span className="flex flex-nowrap items-baseline justify-center whitespace-nowrap mt-0.5 sm:mt-1 min-h-[1.28em]">
                <span
                  data-hero-word
                  data-through-word
                  className="hero-kinetic-word inline-block pb-[0.14em] -mb-[0.14em] cursor-default mr-[0.26em]"
                >
                  Through
                </span>
                <span
                  data-dynamic-word
                  className="gradient-text-purple-blue inline-block pb-[0.14em] -mb-[0.14em] cursor-default"
                >
                  {displayText || "\u00A0"}
                </span>
                <span className="inline-block w-[2px] sm:w-[3.5px] h-[0.82em] bg-violet-600 dark:bg-sky-400 ml-1 animate-pulse self-center shadow-[0_0_10px_rgba(167,139,250,0.65)]" />
              </span>
            </motion.h1>
          </div>

          {/* Professional Subheading */}
          <motion.p
            variants={wordVariants}
            className="text-zinc-700 dark:text-zinc-300 text-sm sm:text-base md:text-lg max-w-2xl leading-relaxed font-normal z-10 drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)] dark:drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]"
          >
            Software developer & visual creator with enterprise full-stack experience.
            Architecting performant web platforms, refined user interfaces, and compelling visual media.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={wordVariants} className="flex flex-col sm:flex-row gap-4 mt-2 z-10">
            <a
              href="#work"
              className="bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 font-semibold px-8 py-3 rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-lg inline-flex items-center justify-center gap-2 group cursor-pointer text-sm"
            >
              View Selected Projects
              <ArrowDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
            </a>
            
            <a
              href="#about"
              className="ios-glass hover:scale-[1.02] active:scale-[0.98] hover:border-white/95 dark:hover:border-white/30 text-zinc-900 dark:text-white font-medium px-8 py-3 rounded-xl transition-all duration-300 inline-flex items-center justify-center gap-2 cursor-pointer text-sm group"
            >
              About My Profile
              <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          </motion.div>

          {/* Bento Badges (using 3D Flip Cards Y-Axis) */}
          <motion.div
            variants={wordVariants}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 w-full max-w-4xl mt-7 sm:mt-10 pt-6 sm:pt-7 border-t border-zinc-200 dark:border-white/5 z-10"
          >
            {badges.map((badge) => (
              <BentoCard key={badge.name} badge={badge} />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
