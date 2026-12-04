"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Images, Play } from "lucide-react";

export type LightboxAccent = "violet" | "amber" | "emerald" | "rose";

export interface CoverflowSlide {
  src: string;
  thumbSrc?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  isVideo?: boolean;
  isExternalVideo?: boolean;
  embedUrl?: string;
  isVerticalVideo?: boolean;
}

interface CoverflowLightboxProps {
  slides: CoverflowSlide[];
  activeIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
  accent?: LightboxAccent;
}

export const ACCENT_RING_AND_BADGE: Record<
  LightboxAccent,
  {
    badge: string;
    ring: string;
  }
> = {
  violet: {
    badge: "bg-violet-600/90 text-white border-violet-400/30",
    ring: "ring-2 ring-violet-400 border-violet-400",
  },
  amber: {
    badge: "bg-amber-500/90 text-zinc-950 border-amber-300/40",
    ring: "ring-2 ring-amber-400 border-amber-400",
  },
  emerald: {
    badge: "bg-emerald-500/90 text-zinc-950 border-emerald-300/40",
    ring: "ring-2 ring-emerald-400 border-emerald-400",
  },
  rose: {
    badge: "bg-rose-500/90 text-white border-rose-300/40",
    ring: "ring-2 ring-rose-400 border-rose-400",
  },
};

export function isMeaningfulCaption(alt?: string) {
  if (!alt) return false;
  const normalized = alt.trim().toLowerCase();
  return (
    normalized.length > 0 &&
    normalized !== "image" &&
    normalized !== "gambar" &&
    normalized !== "article image"
  );
}

export default function CoverflowLightbox({
  slides,
  activeIndex,
  onChangeIndex,
  onClose,
  accent = "violet",
}: CoverflowLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const thumbStripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const goPrev = () => {
    if (activeIndex === null || activeIndex <= 0) return;
    onChangeIndex(activeIndex - 1);
  };

  const goNext = () => {
    if (activeIndex === null || activeIndex >= slides.length - 1) return;
    onChangeIndex(activeIndex + 1);
  };

  // Body scroll lock & keyboard navigation while Lightbox is open
  useEffect(() => {
    if (activeIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (activeIndex > 0) onChangeIndex(activeIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (activeIndex < slides.length - 1) onChangeIndex(activeIndex + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow === "hidden" ? "" : prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, slides.length, onChangeIndex, onClose]);

  // Keep active thumbnail centered inside the bottom dock ONLY (never scroll outer overlay/viewport)
  useEffect(() => {
    if (activeIndex === null || !thumbStripRef.current) return;
    const container = thumbStripRef.current;
    const activeThumb = container.children[activeIndex] as HTMLElement | undefined;
    if (!activeThumb) return;

    const targetLeft =
      activeThumb.offsetLeft - container.clientWidth / 2 + activeThumb.offsetWidth / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [activeIndex]);

  if (!mounted) return null;

  const activeItem = activeIndex !== null ? slides[activeIndex] : null;
  const accentStyle = ACCENT_RING_AND_BADGE[accent];
  const backdropThumb = activeItem
    ? activeItem.thumbSrc || (!activeItem.isVideo ? activeItem.src : "")
    : "";

  return createPortal(
    <AnimatePresence>
      {activeIndex !== null && activeItem && (
        <motion.div
          key="coverflow-stage-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[9000] flex flex-col justify-between bg-zinc-950/95 backdrop-blur-2xl text-white select-none overflow-clip"
          onClick={onClose}
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              touchStartRef.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              };
            }
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current || e.changedTouches.length === 0) return;
            const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
            const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
              if (dx < 0) goNext();
              else goPrev();
            }
          }}
        >
          {/* Dynamic Ambient Backdrop Glow matching active item */}
          {backdropThumb && (
            <AnimatePresence mode="wait">
              <motion.div
                key={backdropThumb}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.22 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0 scale-125 blur-3xl pointer-events-none bg-cover bg-center"
                style={{ backgroundImage: `url(${backdropThumb})` }}
              />
            </AnimatePresence>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/85 pointer-events-none" />

          {/* Top Header Bar */}
          <div
            className="relative z-40 flex items-center justify-between px-4 sm:px-8 py-4 sm:py-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 backdrop-blur-md text-xs font-semibold tracking-wider text-zinc-200">
                <Images className="w-3.5 h-3.5 text-zinc-300" />
                <span>
                  {activeIndex + 1} / {slides.length}
                </span>
              </div>
              {activeItem.badge && (
                <span
                  className={`hidden sm:inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${accentStyle.badge}`}
                >
                  {activeItem.badge}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-zinc-200 hover:text-white transition-all cursor-pointer"
              aria-label="Close gallery"
              title="Tutup Galeri (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Coverflow Stage (Active Center + Faded/Dimmed Left & Right Neighbors) */}
          <div className="relative z-30 flex-1 w-full flex items-center justify-center overflow-hidden">
            {/* Left Prev Arrow */}
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="hidden sm:flex absolute left-4 lg:left-8 z-50 w-12 h-12 rounded-full bg-black/60 hover:bg-white/20 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-xl"
                aria-label="Previous item"
                title="Sebelumnya (←)"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Right Next Arrow */}
            {activeIndex < slides.length - 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="hidden sm:flex absolute right-4 lg:right-8 z-50 w-12 h-12 rounded-full bg-black/60 hover:bg-white/20 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-xl"
                aria-label="Next item"
                title="Berikutnya (→)"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            {/* Carousel Slides */}
            <div className="relative w-full h-full flex items-center justify-center">
              {slides.map((slide, idx) => {
                const diff = idx - activeIndex;
                if (Math.abs(diff) > 2) return null;

                const isCenter = diff === 0;
                const isImmediateNeighbor = Math.abs(diff) === 1;

                const xPercent =
                  diff === 0
                    ? "0%"
                    : isImmediateNeighbor
                    ? `${diff * 82}%`
                    : `${Math.sign(diff) * 148}%`;
                const scale = isCenter ? 1 : isImmediateNeighbor ? 0.76 : 0.58;
                const opacity = isCenter ? 1 : isImmediateNeighbor ? 0.36 : 0.12;
                const filter = isCenter
                  ? "brightness(1) blur(0px)"
                  : isImmediateNeighbor
                  ? "brightness(0.55) blur(1px)"
                  : "brightness(0.35) blur(2px)";
                const zIndex = isCenter ? 30 : isImmediateNeighbor ? 20 : 10;

                const previewThumb = slide.thumbSrc || (!slide.isVideo ? slide.src : "");

                return (
                  <motion.div
                    key={`${idx}-${slide.src}`}
                    initial={{
                      x: xPercent,
                      scale: scale * 0.94,
                      opacity: 0,
                    }}
                    animate={{
                      x: xPercent,
                      scale,
                      opacity,
                      filter,
                    }}
                    exit={{ opacity: 0, scale: scale * 0.94 }}
                    transition={{
                      type: "spring",
                      stiffness: 240,
                      damping: 26,
                      mass: 0.9,
                    }}
                    style={{ zIndex }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isCenter) {
                        onChangeIndex(idx);
                      }
                    }}
                    className={`absolute w-[82vw] sm:w-[64vw] lg:w-[56vw] max-w-4xl h-[54vh] sm:h-[62vh] flex items-center justify-center ${
                      isCenter
                        ? "cursor-default"
                        : "cursor-pointer hover:!opacity-75 transition-opacity"
                    }`}
                  >
                    <div
                      className={`relative max-w-full max-h-full flex items-center justify-center rounded-2xl overflow-hidden transition-shadow duration-300 ${
                        isCenter
                          ? "border border-white/20 bg-zinc-950/85 shadow-[0_28px_90px_rgba(0,0,0,0.85)]"
                          : "border border-white/10 bg-zinc-950/60 shadow-xl"
                      } ${
                        isCenter && slide.isExternalVideo
                          ? slide.isVerticalVideo
                            ? "aspect-[9/16] h-[54vh] sm:h-[62vh] max-w-[340px]"
                            : "aspect-video w-full"
                          : isCenter && slide.isVideo
                          ? "w-full h-full"
                          : ""
                      }`}
                    >
                      {isCenter && slide.isExternalVideo && slide.embedUrl ? (
                        <iframe
                          src={slide.embedUrl}
                          title={slide.title || "Embedded Media"}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          className="w-full h-full border-none rounded-2xl"
                        />
                      ) : isCenter && slide.isVideo ? (
                        <video
                          src={slide.src}
                          controls
                          autoPlay
                          className="max-w-full max-h-[54vh] sm:max-h-[62vh] w-full h-full rounded-2xl object-contain"
                        />
                      ) : previewThumb ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={previewThumb}
                            alt={slide.title || ""}
                            draggable={false}
                            className="max-w-full max-h-[54vh] sm:max-h-[62vh] w-auto h-auto object-contain block"
                          />
                          {slide.isVideo && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="p-3.5 rounded-full bg-black/65 border border-white/20 text-white shadow-xl">
                                <Play className="w-6 h-6 fill-white text-white" />
                              </div>
                            </div>
                          )}
                        </>
                      ) : slide.isVideo ? (
                        <div className="relative w-full aspect-video max-h-[54vh] flex items-center justify-center bg-zinc-900">
                          <video
                            src={slide.src}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="p-3.5 rounded-full bg-black/65 border border-white/20 text-white shadow-xl">
                              <Play className="w-6 h-6 fill-white text-white" />
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Bottom Caption + Thumbnail Strip Dock */}
          <div
            className="relative z-40 px-4 pb-5 pt-2 flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center max-w-xl px-4 min-h-[24px]">
              {isMeaningfulCaption(activeItem.title) ? (
                <>
                  <p className="text-sm sm:text-base font-semibold text-white drop-shadow">
                    {activeItem.title}
                  </p>
                  {activeItem.subtitle && (
                    <p className="text-zinc-400 text-xs sm:text-sm mt-1 font-light line-clamp-2">
                      {activeItem.subtitle}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-zinc-400">
                  {slides.length > 1
                    ? "Klik karya di samping atau tekan tombol panah ← / → untuk berpindah"
                    : "Tekan Esc atau klik area gelap untuk menutup"}
                </p>
              )}
            </div>

            {slides.length > 1 && (
              <div
                ref={thumbStripRef}
                className="relative flex items-center gap-2 max-w-full overflow-x-auto px-3 py-1.5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md"
              >
                {slides.map((thumb, idx) => {
                  const isActive = idx === activeIndex;
                  const thumbImg = thumb.thumbSrc || (!thumb.isVideo ? thumb.src : "");
                  return (
                    <button
                      key={`thumb-${idx}-${thumb.src}`}
                      type="button"
                      onClick={() => onChangeIndex(idx)}
                      className={`relative w-12 h-9 sm:w-14 sm:h-10 rounded-lg overflow-hidden flex-shrink-0 transition-all duration-200 cursor-pointer border bg-zinc-900 flex items-center justify-center ${
                        isActive
                          ? `${accentStyle.ring} opacity-100 scale-105 shadow-lg`
                          : "border-white/10 opacity-40 hover:opacity-80"
                      }`}
                      title={
                        isMeaningfulCaption(thumb.title) ? thumb.title : `Item ${idx + 1}`
                      }
                    >
                      {thumbImg ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumbImg}
                            alt={thumb.title || ""}
                            className="w-full h-full object-cover"
                          />
                          {thumb.isVideo && (
                            <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <Play className="w-3 h-3 fill-white text-white" />
                            </span>
                          )}
                        </>
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-white text-white opacity-80" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
