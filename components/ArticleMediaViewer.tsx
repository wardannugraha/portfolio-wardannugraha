"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { ZoomIn } from "lucide-react";
import { parseEmbedUrl } from "@/lib/embedParser";
import type { ArticleGalleryImage } from "@/lib/articleMedia";
import CoverflowLightbox, {
  isMeaningfulCaption,
  type CoverflowSlide,
} from "@/components/CoverflowLightbox";

export type DetailAccent = "violet" | "amber" | "emerald";

interface ArticleGalleryContextValue {
  images: ArticleGalleryImage[];
  openAt: (index: number) => void;
  accent: DetailAccent;
}

const ArticleGalleryContext = createContext<ArticleGalleryContextValue>({
  images: [],
  openAt: () => {},
  accent: "violet",
});

const ACCENT_STYLES: Record<
  DetailAccent,
  {
    link: string;
    blockquote: string;
  }
> = {
  violet: {
    link: "text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300",
    blockquote: "border-violet-500",
  },
  amber: {
    link: "text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300",
    blockquote: "border-amber-500",
  },
  emerald: {
    link: "text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300",
    blockquote: "border-emerald-500",
  },
};

interface ArticleGalleryProviderProps {
  images: ArticleGalleryImage[];
  accent?: DetailAccent;
  children: React.ReactNode;
}

export function ArticleGalleryProvider({
  images,
  accent = "violet",
  children,
}: ArticleGalleryProviderProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const openAt = useCallback(
    (index: number) => {
      if (images.length === 0) return;
      const clamped = Math.max(0, Math.min(index, images.length - 1));
      setActiveIndex(clamped);
    },
    [images.length]
  );

  const close = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const slides: CoverflowSlide[] = useMemo(
    () =>
      images.map((img) => ({
        src: img.src,
        thumbSrc: img.src,
        title: img.alt,
        badge: img.isFeatured ? "Featured Cover" : undefined,
      })),
    [images]
  );

  return (
    <ArticleGalleryContext.Provider value={{ images, openAt, accent }}>
      {children}
      <CoverflowLightbox
        slides={slides}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
        onClose={close}
        accent={accent}
      />
    </ArticleGalleryContext.Provider>
  );
}

interface ClickableFeaturedImageProps {
  src: string;
  alt: string;
  variant?: "ambient" | "card";
}

export function ClickableFeaturedImage({
  src,
  alt,
  variant = "card",
}: ClickableFeaturedImageProps) {
  const { openAt, images } = useContext(ArticleGalleryContext);

  if (variant === "ambient") {
    return (
      <button
        type="button"
        onClick={() => openAt(0)}
        className="group/img rounded-3xl overflow-hidden border border-zinc-200/80 dark:border-white/5 bg-zinc-100/90 dark:bg-zinc-950/80 relative w-full max-h-[560px] min-h-[260px] sm:min-h-[380px] flex items-center justify-center shadow-lg dark:shadow-2xl backdrop-blur-md cursor-zoom-in text-left outline-none"
        title="Klik untuk memperbesar tampilan galeri"
      >
        {/* Blurred ambient backdrop */}
        <div
          className="absolute inset-0 scale-110 blur-2xl opacity-45 dark:opacity-30 pointer-events-none bg-cover bg-center"
          style={{ backgroundImage: `url(${src})` }}
        />
        <div className="absolute inset-0 bg-black/[0.04] dark:bg-black/30 pointer-events-none z-0" />
        {/* Main Sharp Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="relative z-10 max-h-[560px] w-full h-auto object-contain mx-auto transition-transform duration-500 group-hover/img:scale-[1.015] drop-shadow-md"
        />
        {/* Subtle Zoom / Gallery Indicator */}
        <div className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 text-white border border-white/15 backdrop-blur-md text-[11px] font-semibold opacity-0 group-hover/img:opacity-100 transition-all duration-300 translate-y-1 group-hover/img:translate-y-0 shadow-lg">
          <ZoomIn className="w-3.5 h-3.5" />
          <span>{images.length > 1 ? `Buka Galeri (${images.length} foto)` : "Perbesar"}</span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openAt(0)}
      className="group/img rounded-3xl overflow-hidden border border-zinc-200/80 dark:border-white/5 bg-zinc-100 dark:bg-zinc-950 relative aspect-video w-full shadow-lg dark:shadow-2xl cursor-zoom-in block outline-none"
      title="Klik untuk memperbesar tampilan galeri"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="object-cover w-full h-full transition-transform duration-500 group-hover/img:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/15 transition-colors duration-300" />
      <div className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 text-white border border-white/15 backdrop-blur-md text-[11px] font-semibold opacity-0 group-hover/img:opacity-100 transition-all duration-300 translate-y-1 group-hover/img:translate-y-0 shadow-lg">
        <ZoomIn className="w-3.5 h-3.5" />
        <span>{images.length > 1 ? `Buka Galeri (${images.length} foto)` : "Perbesar"}</span>
      </div>
    </button>
  );
}

interface ArticleMarkdownRendererProps {
  content: string | null;
  startImageIndex?: number;
}

export function ArticleMarkdownRenderer({
  content,
  startImageIndex = 0,
}: ArticleMarkdownRendererProps) {
  const { openAt, images, accent } = useContext(ArticleGalleryContext);
  const accentStyle = ACCENT_STYLES[accent];

  if (!content) return null;

  const parseInline = (text: string): React.ReactNode[] => {
    const regex = /(\*\*.*?\*\*|\*[^*\n]+?\*|\[.*?\]\(.*?\))/g;
    const matches = text.split(regex);

    return matches.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <strong key={i} className="font-semibold text-zinc-950 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return (
          <em key={i} className="italic text-zinc-800 dark:text-zinc-200">
            {part.slice(1, -1)}
          </em>
        );
      } else if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
        const labelEnd = part.indexOf("]");
        const urlStart = part.indexOf("(") + 1;
        const label = part.substring(1, labelEnd);
        const url = part.substring(urlStart, part.length - 1);
        return (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${accentStyle.link} underline font-medium inline-flex items-center gap-0.5 md:cursor-none`}
          >
            {label} <span className="text-[10px]">&#8599;</span>
          </a>
        );
      }
      return part;
    });
  };

  const lines = content.split("\n");
  const listItems: React.ReactNode[] = [];
  const elements: React.ReactNode[] = [];
  let currentImageIdx = startImageIndex;

  const pushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul
          key={`list-${elements.length}`}
          className="list-disc pl-6 my-4 space-y-2 text-zinc-700 dark:text-zinc-300 text-sm sm:text-base"
        >
          {[...listItems]}
        </ul>
      );
      listItems.length = 0;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith("### ")) {
      pushList();
      elements.push(
        <h3
          key={`h3-${i}`}
          className="text-lg sm:text-xl font-bold mt-8 mb-3 text-zinc-950 dark:text-white tracking-tight"
        >
          {parseInline(line.substring(4))}
        </h3>
      );
    } else if (line.startsWith("## ")) {
      pushList();
      elements.push(
        <h2
          key={`h2-${i}`}
          className="text-xl sm:text-2xl font-extrabold mt-10 mb-4 text-zinc-950 dark:text-white border-b border-zinc-200 dark:border-white/5 pb-2 tracking-tight"
        >
          {parseInline(line.substring(3))}
        </h2>
      );
    } else if (line.startsWith("# ")) {
      pushList();
      elements.push(
        <h1
          key={`h1-${i}`}
          className="text-2xl sm:text-3xl font-extrabold mt-12 mb-6 text-zinc-950 dark:text-white tracking-tight"
        >
          {parseInline(line.substring(2))}
        </h1>
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(
        <li key={`li-${i}`} className="leading-relaxed font-light">
          {parseInline(line.substring(2))}
        </li>
      );
    } else if (line.startsWith("> ")) {
      pushList();
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className={`border-l-2 ${accentStyle.blockquote} pl-4 italic text-zinc-600 dark:text-zinc-400 my-5 text-sm sm:text-base`}
        >
          {parseInline(line.substring(2))}
        </blockquote>
      );
    } else if (line.startsWith("![") && line.includes("](") && line.endsWith(")")) {
      pushList();
      const altStart = 2;
      const altEnd = line.indexOf("]");
      const urlStart = line.indexOf("(") + 1;
      const urlEnd = line.length - 1;
      const alt = line.substring(altStart, altEnd);
      const url = line.substring(urlStart, urlEnd).trim();

      if (!url) continue;

      const embedInfo = parseEmbedUrl(url);

      if (embedInfo.isExternal && embedInfo.embedUrl) {
        const isVertical = embedInfo.type === "instagram" || embedInfo.type === "tiktok";
        const aspectClass = isVertical ? "aspect-[9/16] max-w-sm mx-auto" : "aspect-video";

        elements.push(
          <div
            key={`embed-${i}`}
            className={`my-8 rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/5 bg-zinc-100 dark:bg-zinc-950/40 relative ${aspectClass} w-full flex items-center justify-center shadow-lg`}
          >
            <iframe
              src={embedInfo.embedUrl}
              title={alt}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-none"
            />
          </div>
        );
      } else if (embedInfo.type === "direct") {
        elements.push(
          <div
            key={`video-${i}`}
            className="my-8 rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/5 bg-zinc-100 dark:bg-zinc-950/40 relative aspect-video w-full flex items-center justify-center shadow-lg"
          >
            <video src={url} controls className="w-full h-full object-contain" />
          </div>
        );
      } else {
        const targetIndex = currentImageIdx;
        currentImageIdx += 1;

        elements.push(
          <figure
            key={`img-${i}`}
            onClick={() => openAt(targetIndex)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openAt(targetIndex);
              }
            }}
            className="group/fig my-8 rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/5 hover:border-zinc-400/60 dark:hover:border-white/20 bg-zinc-100/50 dark:bg-zinc-950/40 relative w-full flex flex-col items-center justify-center shadow-md cursor-zoom-in transition-all duration-300 outline-none"
            title="Klik untuk memperbesar tampilan galeri"
          >
            <div className="relative w-full overflow-hidden flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={alt}
                className="w-full h-auto max-h-[650px] object-contain mx-auto rounded-t-2xl transition-transform duration-500 group-hover/fig:scale-[1.015]"
                loading="lazy"
              />
              {/* Hover Zoom / Gallery Pill */}
              <div className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 text-white border border-white/15 backdrop-blur-md text-[11px] font-semibold opacity-0 group-hover/fig:opacity-100 transition-all duration-300 translate-y-1 group-hover/fig:translate-y-0 shadow-lg">
                <ZoomIn className="w-3.5 h-3.5" />
                <span>
                  {images.length > 1
                    ? `${targetIndex + 1}/${images.length} · Perbesar`
                    : "Perbesar"}
                </span>
              </div>
            </div>

            {isMeaningfulCaption(alt) && (
              <figcaption className="text-xs text-zinc-500 dark:text-zinc-400 py-2 px-4 text-center font-normal w-full border-t border-zinc-200/60 dark:border-white/5 bg-zinc-100/40 dark:bg-white/[0.01]">
                {alt}
              </figcaption>
            )}
          </figure>
        );
      }
    } else if (line === "") {
      pushList();
      elements.push(<div key={`space-${i}`} className="h-4" />);
    } else {
      pushList();
      elements.push(
        <p
          key={`p-${i}`}
          className="text-zinc-700 dark:text-zinc-300 text-sm sm:text-base leading-relaxed mb-6 font-light"
        >
          {parseInline(line)}
        </p>
      );
    }
  }

  pushList();
  return <>{elements}</>;
}
