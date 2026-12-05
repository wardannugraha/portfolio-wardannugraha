"use client";

import { useEffect, useRef } from "react";

interface HeroHeadlineParticlesProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  headlineWrapRef: React.RefObject<HTMLDivElement | null>;
  headlineRef: React.RefObject<HTMLHeadingElement | null>;
  rotatingWords: readonly string[];
  currentWord: string;
  displayText: string;
  settled: boolean;
}

interface TextParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  seedAngle: number;
  seedColor: number;
  seedPhase: number;
  noiseFactor: number;
  scatterMag: number;
  driftFreq: number;
  rotSpeed: number;
  isShard: boolean;
  tone: "silver" | "accent";
}

interface DynamicPhraseCache {
  particles: TextParticle[];
  charBounds: number[];
}

const CANVAS_BLEED = 48;
const SHATTER_PUSH_RADIUS = 88;
const MASK_REACH_RADIUS = 62;

/**
 * Localized Cursor-Radius Text Particle Shatter:
 * - Pre-samples crisp DOM typography glyphs once fonts & entrance settle
 * - Pre-caches all rotating words so Line 3 (typewriter) shatters smoothly with zero typing re-samples
 * - Applies a matching radial CSS mask hole at cursor position and simulates spring-return particles
 */
export default function HeroHeadlineParticles({
  sectionRef,
  headlineWrapRef,
  headlineRef,
  rotatingWords,
  currentWord,
  displayText,
  settled,
}: HeroHeadlineParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const staticParticlesRef = useRef<TextParticle[]>([]);
  const throughParticlesRef = useRef<TextParticle[]>([]);
  const dynamicCacheRef = useRef<Record<string, DynamicPhraseCache>>({});

  const throughOriginXRef = useRef(0);
  const throughOriginYRef = useRef(0);
  const dynamicOriginXRef = useRef(0);
  const dynamicOriginYRef = useRef(0);

  const currentWordRef = useRef(currentWord);
  const displayLenRef = useRef(displayText.length);

  // Sync dynamic Line 3 word/length refs & live origin coordinates whenever typing updates
  useEffect(() => {
    currentWordRef.current = currentWord;
    displayLenRef.current = displayText.length;

    const wrapEl = headlineWrapRef.current;
    const h1El = headlineRef.current;
    if (!wrapEl || !h1El) return;

    const throughEl = h1El.querySelector<HTMLElement>("[data-through-word]");
    const dynamicEl = h1El.querySelector<HTMLElement>("[data-dynamic-word]");
    const wrapRect = wrapEl.getBoundingClientRect();

    if (throughEl) {
      const r = throughEl.getBoundingClientRect();
      throughOriginXRef.current = r.left - wrapRect.left;
      throughOriginYRef.current = r.top - wrapRect.top;
    }
    if (dynamicEl) {
      const r = dynamicEl.getBoundingClientRect();
      dynamicOriginXRef.current = r.left - wrapRect.left;
      dynamicOriginYRef.current = r.top - wrapRect.top;
    }
  }, [displayText, currentWord, settled, headlineWrapRef, headlineRef]);

  useEffect(() => {
    if (!settled) return;

    const section = sectionRef.current;
    const wrapEl = headlineWrapRef.current;
    const h1El = headlineRef.current;
    const canvas = canvasRef.current;
    if (!section || !wrapEl || !h1El || !canvas) return;

    // Disable on coarse touch devices / small viewports without cursor hover
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let wrapW = 0;
    let wrapH = 0;
    let isDark = document.documentElement.classList.contains("dark");
    let animId = 0;
    let isRunning = false;
    let pointerNearHeadline = false;
    let mouseX = -9999;
    let mouseY = -9999;
    let lastMouseX = -9999;
    let lastMouseY = -9999;
    let mouseVx = 0;
    let mouseVy = 0;
    let clickX = -9999;
    let clickY = -9999;
    let clickAge = -1;
    let lastTickMs = performance.now();

    const createParticle = (
      hx: number,
      hy: number,
      tone: "silver" | "accent"
    ): TextParticle => ({
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
      vx: 0,
      vy: 0,
      size: 0.9 + Math.random() * 0.95,
      seedAngle: Math.random() * Math.PI * 2,
      seedColor: Math.random(),
      seedPhase: Math.random() * Math.PI * 2,
      noiseFactor: 0.78 + Math.random() * 0.68,
      scatterMag: Math.random(),
      driftFreq: 1.8 + Math.random() * 2.8,
      rotSpeed: (Math.random() - 0.5) * 4.5,
      isShard: Math.random() < 0.24,
      tone,
    });

    const sampleWordPixels = (
      text: string,
      fontStr: string,
      letterSpacing: string,
      boxWidth: number,
      boxHeight: number,
      padBottom: number,
      tone: "silver" | "accent"
    ): TextParticle[] => {
      const w = Math.max(Math.ceil(boxWidth) + 8, 8);
      const h = Math.max(Math.ceil(boxHeight) + 8, 8);
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return [];

      octx.clearRect(0, 0, w, h);
      octx.font = fontStr;
      (octx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
        letterSpacing;
      octx.fillStyle = "#ffffff";
      octx.textAlign = "left";
      octx.textBaseline = "middle";

      const textCenterY = Math.max((boxHeight - padBottom) * 0.52, 4);
      octx.fillText(text, 0, textCenterY);

      const data = octx.getImageData(0, 0, w, h).data;
      const step = 2;
      const pts: TextParticle[] = [];

      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const alpha = data[(py * w + px) * 4 + 3];
          if (alpha > 110) {
            pts.push(createParticle(px, py, tone));
          }
        }
      }
      return pts;
    };

    const sampleAll = async () => {
      if ("fonts" in document) {
        await document.fonts.ready;
      }

      const wrapRect = wrapEl.getBoundingClientRect();
      wrapW = Math.max(wrapRect.width, 1);
      wrapH = Math.max(wrapRect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round((wrapW + CANVAS_BLEED * 2) * dpr);
      canvas.height = Math.round((wrapH + CANVAS_BLEED * 2) * dpr);
      canvas.style.width = `${wrapW + CANVAS_BLEED * 2}px`;
      canvas.style.height = `${wrapH + CANVAS_BLEED * 2}px`;

      const h1Style = window.getComputedStyle(h1El);
      const fontStr = `${h1Style.fontWeight} ${h1Style.fontSize} ${h1Style.fontFamily}`;
      const letterSpacing = h1Style.letterSpacing;

      // 1. Sample static Line 1 & Line 2 words in exact headlineWrapRef coordinates
      const staticSpans = Array.from(
        h1El.querySelectorAll<HTMLElement>("[data-static-word]")
      );
      const nextStatic: TextParticle[] = [];
      for (const span of staticSpans) {
        const rect = span.getBoundingClientRect();
        const padBottom = parseFloat(window.getComputedStyle(span).paddingBottom) || 0;
        const text = span.dataset.staticWord || span.textContent || "";
        const relLeft = rect.left - wrapRect.left;
        const relTop = rect.top - wrapRect.top;
        const sampled = sampleWordPixels(
          text,
          fontStr,
          letterSpacing,
          rect.width,
          rect.height,
          padBottom,
          "silver"
        );
        for (const p of sampled) {
          p.homeX += relLeft;
          p.homeY += relTop;
          p.x = p.homeX;
          p.y = p.homeY;
          nextStatic.push(p);
        }
      }
      staticParticlesRef.current = nextStatic;

      // 2. Sample "Through" relative to its own dynamic left origin
      const throughEl = h1El.querySelector<HTMLElement>("[data-through-word]");
      if (throughEl) {
        const rect = throughEl.getBoundingClientRect();
        const padBottom = parseFloat(window.getComputedStyle(throughEl).paddingBottom) || 0;
        throughOriginXRef.current = rect.left - wrapRect.left;
        throughOriginYRef.current = rect.top - wrapRect.top;
        throughParticlesRef.current = sampleWordPixels(
          "Through",
          fontStr,
          letterSpacing,
          rect.width,
          rect.height,
          padBottom,
          "silver"
        );
      }

      // 3. Pre-sample all rotating phrases ONCE so typing & deleting Line 3 stays 60 FPS smooth
      const dynamicEl = h1El.querySelector<HTMLElement>("[data-dynamic-word]");
      if (dynamicEl) {
        const rect = dynamicEl.getBoundingClientRect();
        const padBottom = parseFloat(window.getComputedStyle(dynamicEl).paddingBottom) || 0;
        dynamicOriginXRef.current = rect.left - wrapRect.left;
        dynamicOriginYRef.current = rect.top - wrapRect.top;

        const mCanvas = document.createElement("canvas");
        const mCtx = mCanvas.getContext("2d");
        const nextCache: Record<string, DynamicPhraseCache> = {};

        for (const word of rotatingWords) {
          let totalW = Math.max(rect.width, 240);
          const charBounds: number[] = [0];

          if (mCtx) {
            mCtx.font = fontStr;
            (mCtx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
              letterSpacing;
            totalW = Math.ceil(mCtx.measureText(word).width) + 12;
            for (let k = 1; k <= word.length; k++) {
              charBounds.push(mCtx.measureText(word.slice(0, k)).width + 1.5);
            }
          }

          const sampled = sampleWordPixels(
            word,
            fontStr,
            letterSpacing,
            totalW,
            rect.height,
            padBottom,
            "accent"
          );
          nextCache[word] = { particles: sampled, charBounds };
        }
        dynamicCacheRef.current = nextCache;
      }
    };

    void sampleAll();

    const applyMask = (active: boolean, nowSec: number) => {
      const extStyle = h1El.style as CSSStyleDeclaration & { webkitMaskComposite?: string };
      if (!active) {
        h1El.style.webkitMaskImage = "";
        h1El.style.maskImage = "";
        extStyle.webkitMaskComposite = "";
        h1El.style.maskComposite = "";
        return;
      }

      // Asymmetric jagged multi-lobe cutout (0% solid core leaves zero text ghost underneath)
      const wobbleX = Math.sin(nowSec * 1.9) * 5;
      const wobbleY = Math.cos(nowSec * 1.6) * 4;
      const lobe1X = mouseX + 16 + wobbleX;
      const lobe1Y = mouseY - 10 + wobbleY;
      const lobe2X = mouseX - 18 - wobbleY * 0.8;
      const lobe2Y = mouseY + 12 + wobbleX * 0.7;

      const mask = [
        `radial-gradient(46px 38px at ${mouseX.toFixed(1)}px ${mouseY.toFixed(1)}px, transparent 0px, transparent 34px, black 58px)`,
        `radial-gradient(42px 30px at ${lobe1X.toFixed(1)}px ${lobe1Y.toFixed(1)}px, transparent 0px, transparent 22px, black 48px)`,
        `radial-gradient(38px 44px at ${lobe2X.toFixed(1)}px ${lobe2Y.toFixed(1)}px, transparent 0px, transparent 22px, black 46px)`,
      ].join(", ");

      h1El.style.webkitMaskImage = mask;
      extStyle.webkitMaskComposite = "source-in";
      h1El.style.maskImage = mask;
      h1El.style.maskComposite = "intersect";
    };

    const getParticleFill = (p: TextParticle, energy: number, twinkle: number) => {
      const alphaMod = (1 - energy * 0.16) * twinkle;
      if (p.tone === "accent") {
        if (isDark) {
          return p.seedColor > 0.5
            ? `rgba(167, 139, 250, ${(0.92 * alphaMod).toFixed(3)})`
            : `rgba(56, 189, 248, ${(0.94 * alphaMod).toFixed(3)})`;
        }
        return p.seedColor > 0.5
          ? `rgba(124, 58, 237, ${(0.90 * alphaMod).toFixed(3)})`
          : `rgba(37, 99, 235, ${(0.90 * alphaMod).toFixed(3)})`;
      }

      if (isDark) {
        if (p.seedColor > 0.76) return `rgba(125, 211, 252, ${(0.94 * alphaMod).toFixed(3)})`;
        if (p.seedColor > 0.58) return `rgba(196, 181, 253, ${(0.92 * alphaMod).toFixed(3)})`;
        return `rgba(244, 244, 245, ${(0.95 * alphaMod).toFixed(3)})`;
      }

      if (p.seedColor > 0.72) return `rgba(79, 70, 229, ${(0.88 * alphaMod).toFixed(3)})`;
      return `rgba(24, 24, 27, ${(0.90 * alphaMod).toFixed(3)})`;
    };

    const stepGroup = (
      particles: TextParticle[],
      offsetX: number,
      offsetY: number,
      maxRelX: number | null,
      dtScale: number,
      nowSec: number
    ): boolean => {
      let anyActive = false;
      const shockActive = clickAge >= 0 && clickAge < 0.85;
      const waveFront = clickAge * 440;
      const waveDecay = shockActive ? 1 - clickAge / 0.85 : 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (maxRelX !== null && p.homeX > maxRelX) {
          // Reset hidden/untyped characters cleanly to home
          p.x = p.homeX;
          p.y = p.homeY;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        const worldHomeX = p.homeX + offsetX;
        const worldHomeY = p.homeY + offsetY;
        const dx = worldHomeX - mouseX;
        const dy = worldHomeY - mouseY;
        const dist = Math.hypot(dx, dy);
        const effectiveRadius = SHATTER_PUSH_RADIUS * p.noiseFactor;

        if (pointerNearHeadline && dist < effectiveRadius) {
          const rawFalloff = 1 - dist / effectiveRadius;
          const force = Math.max(Math.pow(rawFalloff, 1.25), dist < MASK_REACH_RADIUS ? 0.34 : 0);
          const normX = dist > 0.01 ? dx / dist : Math.cos(p.seedAngle);
          const normY = dist > 0.01 ? dy / dist : Math.sin(p.seedAngle);
          const swirlX = -normY;
          const swirlY = normX;

          // Chaotic outward scatter + continuous buoyant eddy turbulence (stays alive even when cursor is still)
          const eddyX =
            Math.sin(nowSec * p.driftFreq + p.seedPhase) * (10 + p.scatterMag * 12) * force;
          const eddyY =
            Math.cos(nowSec * p.driftFreq * 0.84 + p.seedAngle) * (10 + p.scatterMag * 12) * force;

          const scatterX =
            (normX * (24 + p.scatterMag * 28) +
              swirlX * (16 + p.scatterMag * 18) +
              Math.cos(p.seedAngle) * 34) *
              force +
            mouseVx * 1.65 * force +
            eddyX;
          const scatterY =
            (normY * (24 + p.scatterMag * 28) +
              swirlY * (16 + p.scatterMag * 18) +
              Math.sin(p.seedAngle) * 34) *
              force +
            mouseVy * 1.65 * force +
            eddyY;
          const targetX = p.homeX + scatterX;
          const targetY = p.homeY + scatterY;

          p.vx += (targetX - p.x) * 0.16 * dtScale;
          p.vy += (targetY - p.y) * 0.16 * dtScale;
        } else {
          p.vx += (p.homeX - p.x) * 0.13 * dtScale;
          p.vy += (p.homeY - p.y) * 0.13 * dtScale;
        }

        // Synchronized expanding shockwave when clicking Hero
        if (shockActive) {
          const cdx = worldHomeX - clickX;
          const cdy = worldHomeY - clickY;
          const cdist = Math.hypot(cdx, cdy);
          const bandDelta = (cdist - waveFront) / 42;
          const ringBand = Math.exp(-(bandDelta * bandDelta)) * waveDecay;
          if (ringBand > 0.04) {
            const cNormX = cdist > 0.01 ? cdx / cdist : Math.cos(p.seedAngle);
            const cNormY = cdist > 0.01 ? cdy / cdist : Math.sin(p.seedAngle);
            const cSwirlX = -cNormY;
            const cSwirlY = cNormX;
            p.vx += (cNormX * 6.5 + cSwirlX * 3.5) * ringBand * dtScale;
            p.vy += (cNormY * 6.5 + cSwirlY * 3.5) * ringBand * dtScale;
          }
        }

        const damping = Math.pow(0.77, dtScale);
        p.vx *= damping;
        p.vy *= damping;
        p.x += p.vx;
        p.y += p.vy;

        const disp = Math.hypot(p.x - p.homeX, p.y - p.homeY);
        const insideFractureZone = pointerNearHeadline && dist < MASK_REACH_RADIUS;

        if (disp > 0.35 || insideFractureZone) {
          anyActive = true;
          const drawX = p.x + offsetX + CANVAS_BLEED;
          const drawY = p.y + offsetY + CANVAS_BLEED;
          const energy = Math.min(disp / 52, 1);
          const twinkle =
            energy > 0.08
              ? 0.78 + 0.22 * Math.sin(nowSec * 5.2 + p.seedPhase * 6.0)
              : 1;

          ctx.fillStyle = getParticleFill(p, energy, twinkle);
          if (p.isShard && energy > 0.08) {
            // Broken angular micro-shard chip
            const s = p.size * (1.25 + energy * 0.65);
            ctx.save();
            ctx.translate(drawX, drawY);
            ctx.rotate(p.seedAngle + nowSec * p.rotSpeed);
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.85, s * 0.2);
            ctx.lineTo(-s * 0.45, s * 0.95);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * (1 + energy * 0.42), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      return anyActive;
    };

    const tick = (now: number) => {
      const nowSec = now * 0.001;
      const elapsedSec = Math.min((now - lastTickMs) / 1000, 0.05);
      lastTickMs = now;
      const dtScale = Math.max(elapsedSec * 60, 0.25);

      if (clickAge >= 0) {
        clickAge += elapsedSec;
        if (clickAge >= 0.85) {
          clickAge = -1;
        }
      }

      mouseVx *= Math.pow(0.84, dtScale);
      mouseVy *= Math.pow(0.84, dtScale);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, wrapW + CANVAS_BLEED * 2, wrapH + CANVAS_BLEED * 2);

      let keepRunning = false;
      keepRunning =
        stepGroup(staticParticlesRef.current, 0, 0, null, dtScale, nowSec) ||
        keepRunning;

      keepRunning =
        stepGroup(
          throughParticlesRef.current,
          throughOriginXRef.current,
          throughOriginYRef.current,
          null,
          dtScale,
          nowSec
        ) || keepRunning;

      const activeCache = dynamicCacheRef.current[currentWordRef.current];
      if (activeCache) {
        const lenIdx = Math.min(
          displayLenRef.current,
          Math.max(activeCache.charBounds.length - 1, 0)
        );
        const maxRelX = activeCache.charBounds[lenIdx] ?? 0;
        keepRunning =
          stepGroup(
            activeCache.particles,
            dynamicOriginXRef.current,
            dynamicOriginYRef.current,
            maxRelX,
            dtScale,
            nowSec
          ) || keepRunning;
      }

      if (pointerNearHeadline || clickAge >= 0 || keepRunning) {
        applyMask(pointerNearHeadline, nowSec);
        animId = requestAnimationFrame(tick);
      } else {
        applyMask(false, nowSec);
        isRunning = false;
      }
    };

    const startLoop = () => {
      if (!isRunning) {
        isRunning = true;
        lastTickMs = performance.now();
        animId = requestAnimationFrame(tick);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const wrapRect = wrapEl.getBoundingClientRect();
      const lx = e.clientX - wrapRect.left;
      const ly = e.clientY - wrapRect.top;
      const inside =
        lx >= -SHATTER_PUSH_RADIUS &&
        lx <= wrapRect.width + SHATTER_PUSH_RADIUS &&
        ly >= -SHATTER_PUSH_RADIUS &&
        ly <= wrapRect.height + SHATTER_PUSH_RADIUS;

      if (inside) {
        if (pointerNearHeadline && lastMouseX > -9000) {
          const dvx = Math.max(-36, Math.min(36, lx - lastMouseX));
          const dvy = Math.max(-36, Math.min(36, ly - lastMouseY));
          mouseVx = mouseVx * 0.45 + dvx * 0.55;
          mouseVy = mouseVy * 0.45 + dvy * 0.55;
        }
        lastMouseX = lx;
        lastMouseY = ly;
        mouseX = lx;
        mouseY = ly;
        pointerNearHeadline = true;
        startLoop();
      } else if (pointerNearHeadline) {
        pointerNearHeadline = false;
        mouseX = -9999;
        mouseY = -9999;
        lastMouseX = -9999;
        lastMouseY = -9999;
        startLoop();
      }
    };

    const handleMouseLeave = () => {
      if (pointerNearHeadline) {
        pointerNearHeadline = false;
        mouseX = -9999;
        mouseY = -9999;
        lastMouseX = -9999;
        lastMouseY = -9999;
        startLoop();
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.closest("a") || target.closest("button"))) return;

      const wrapRect = wrapEl.getBoundingClientRect();
      clickX = e.clientX - wrapRect.left;
      clickY = e.clientY - wrapRect.top;
      clickAge = 0;
      startLoop();
    };

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        void sampleAll();
      }, 90);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      if (
        Math.abs(entry.contentRect.width - wrapW) > 1 ||
        Math.abs(entry.contentRect.height - wrapH) > 1
      ) {
        handleResize();
      }
    });
    resizeObserver.observe(wrapEl);

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    section.addEventListener("mousemove", handleMouseMove);
    section.addEventListener("mouseleave", handleMouseLeave);
    section.addEventListener("click", handleClick);
    window.addEventListener("scroll", handleMouseLeave, { passive: true });
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      section.removeEventListener("mousemove", handleMouseMove);
      section.removeEventListener("mouseleave", handleMouseLeave);
      section.removeEventListener("click", handleClick);
      window.removeEventListener("scroll", handleMouseLeave);
      window.removeEventListener("resize", handleResize);
      applyMask(false, 0);
    };
  }, [settled, sectionRef, headlineWrapRef, headlineRef, rotatingWords]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute -inset-12 z-20"
      aria-hidden="true"
    />
  );
}
