"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { ZoomIn, Play } from "lucide-react";
import Image from "next/image";
import { parseEmbedUrl } from "@/lib/embedParser";
import SectionHeader from "@/components/SectionHeader";
import CoverflowLightbox, { type CoverflowSlide } from "@/components/CoverflowLightbox";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Media {
  id: string;
  title: string;
  url: string;
  description: string | null;
  categoryId: string | null;
  category: Category | null;
  isFeatured: boolean;
}

interface PhotographyShowcaseProps {
  initialMedia: Media[];
}

const tabs = [
  { name: "Photography", slug: "photography" },
  { name: "Video Editing", slug: "video-editing" },
  { name: "Design & Visuals", slug: "graphic-design" },
];

const chunkArray = <T,>(arr: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

const getRows = (items: Media[]) => {
  const count = items.length;
  const rows = [];
  for (let i = 0; i < count; i += 4) {
    rows.push(items.slice(i, i + 4));
  }
  return rows;
};

const getFlexWeights = (rowCount: number) => {
  if (rowCount === 4) {
    return [1.2, 0.8, 1.3, 0.7];
  }
  if (rowCount === 3) {
    return [1.2, 0.8, 1.0];
  }
  if (rowCount === 2) {
    return [1.2, 0.8];
  }
  return Array(rowCount).fill(1);
};

const VideoCard = ({ video }: { video: Media }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <div
      onMouseEnter={() => videoRef.current?.play().catch(() => { })}
      onMouseLeave={() => {
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
      }}
      className="w-full h-full relative"
    >
      <video
        ref={videoRef}
        src={video.url}
        muted
        loop
        playsInline
        preload="metadata"
        className="w-full h-full object-cover transition-transform duration-75 ease-out"
      />
      {/* Play Icon overlay */}
      <div className="absolute top-4 right-4 p-2 rounded-full bg-black/60 border border-white/10 text-white z-20 transition-transform duration-300 group-hover:scale-110">
        <Play className="w-4 h-4 fill-white text-white" />
      </div>
    </div>
  );
};

export default function PhotographyShowcase({ initialMedia }: PhotographyShowcaseProps) {
  const [selectedTab, setSelectedTab] = useState("photography");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    // Listen to URL search param on load (e.g. /?tab=video-editing)
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam) {
      setSelectedTab(tabParam);
    }

    const handleFilterChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { slug, sectionId } = customEvent.detail;
      if (sectionId === "gallery") {
        setSelectedTab(slug);
        setActiveIndex(null);
      }
    };

    window.addEventListener("filter-change", handleFilterChange);
    return () => {
      window.removeEventListener("filter-change", handleFilterChange);
    };
  }, []);

  // Filter media files based on active tab
  const filteredMedia = useMemo(
    () => initialMedia.filter((item) => item.category?.slug === selectedTab),
    [initialMedia, selectedTab]
  );

  // Build Coverflow slides strictly scoped to the currently active category tab
  const gallerySlides: CoverflowSlide[] = useMemo(() => {
    return filteredMedia.map((item) => {
      const [mediaUrl, userCoverUrl] = item.url.split("||");
      const parsedMedia = parseEmbedUrl(mediaUrl);
      const isExternal = parsedMedia.isExternal;
      const isVideo =
        item.category?.slug === "video-editing" ||
        parsedMedia.type === "youtube" ||
        parsedMedia.type === "vimeo" ||
        parsedMedia.type === "instagram" ||
        parsedMedia.type === "tiktok";
      const isVerticalVideo =
        isExternal && (parsedMedia.type === "instagram" || parsedMedia.type === "tiktok");

      const thumbSrc = isExternal
        ? userCoverUrl || parsedMedia.thumbnailUrl || ""
        : userCoverUrl || (!isVideo ? mediaUrl : "");

      return {
        src: mediaUrl,
        thumbSrc,
        title: item.title,
        subtitle: item.description || undefined,
        badge: item.category?.name || "Creative Media",
        isVideo,
        isExternalVideo: isExternal,
        embedUrl: parsedMedia.embedUrl || undefined,
        isVerticalVideo,
      };
    });
  }, [filteredMedia]);

  return (
    <section id="gallery" className="pt-16 pb-24 border-t border-zinc-200/80 dark:border-white/5 relative bg-transparent overflow-hidden">
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[400px] h-[400px] bg-rose-500/[0.04] dark:bg-rose-500/[0.03] rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <SectionHeader
          eyebrow="Creative Gallery"
          title="Creative Media Showcase"
          description="A curated showcase of photography, cinematography, and graphic designs expressing visual stories."
          accent="rose"
        />

        {/* Tab Filter Pills */}
        <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3 w-full mb-12">
          {tabs.map((tab) => {
            const isSelected = selectedTab === tab.slug;
            return (
              <button
                key={tab.slug}
                onClick={() => {
                  setSelectedTab(tab.slug);
                  setActiveIndex(null);
                }}
                className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase transition-colors duration-300 flex items-center gap-2 cursor-pointer outline-none border ${
                  isSelected 
                    ? "border-transparent" 
                    : "border-zinc-200 dark:border-white/5 bg-white/60 dark:bg-transparent"
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeGalleryTabIndicator"
                    className="absolute inset-0 bg-zinc-900 dark:bg-white rounded-full z-0 shadow-sm"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className={`relative z-10 ${
                  isSelected 
                    ? "text-white dark:text-black font-bold" 
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}>
                  {tab.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Visual Flex/Grid Layout */}
        {filteredMedia.length === 0 ? (
          <div className="py-16 text-center glass-card rounded-3xl">
            <p className="text-zinc-500 text-sm font-light">No media found in this category yet.</p>
          </div>
        ) : (
          <>
            {/* Desktop Flex Accordion Layout */}
            <div className="hidden md:flex flex-col gap-4 w-full">
              {getRows(filteredMedia).map((row, rowIndex) => {
                const flexWeights = getFlexWeights(row.length);
                return (
                  <div
                    key={`row-${rowIndex}`}
                    className="flex flex-row gap-4 w-full h-[250px] md:h-[300px] items-stretch"
                  >
                    {row.map((item, index) => {
                      const [mediaUrl, userCoverUrl] = item.url.split("||");
                      const parsedMedia = parseEmbedUrl(mediaUrl);
                      const isExternalMedia = parsedMedia.isExternal;
                      
                      const isVideo = item.category?.slug === "video-editing" || parsedMedia.type === "youtube" || parsedMedia.type === "vimeo" || parsedMedia.type === "instagram" || parsedMedia.type === "tiktok";
                      const isDirectVideo = isVideo && !isExternalMedia;
                      const coverImageSrc = isExternalMedia
                        ? (userCoverUrl || parsedMedia.thumbnailUrl || "/uploads/default-media.jpg")
                        : (userCoverUrl || mediaUrl);

                      const isHovered = hoveredId === item.id;
                      const isAnyHoveredInRow = row.some((r) => r.id === hoveredId);

                      // Calculate active flex weight
                      let flexValue = flexWeights[index];
                      if (hoveredId !== null) {
                        if (isHovered) {
                          flexValue = row.length === 4 ? 2.2 : row.length === 3 ? 2.0 : 1.5;
                        } else if (isAnyHoveredInRow) {
                          flexValue = row.length === 4 ? 0.6 : row.length === 3 ? 0.5 : 0.5;
                        }
                      }

                      return (
                        <div
                          key={item.id}
                          style={{
                            flex: flexValue,
                            transition: "flex 0.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease, box-shadow 0.3s ease"
                          }}
                          onMouseEnter={() => setHoveredId(item.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onClick={() => setActiveIndex(rowIndex * 4 + index)}
                          className="group relative rounded-2xl overflow-hidden cursor-pointer border border-white/5 bg-zinc-950 hover:border-white/15 hover:shadow-xl hover:shadow-violet-950/10"
                        >
                          {isDirectVideo ? (
                            <VideoCard video={{ ...item, url: mediaUrl }} />
                          ) : (
                            <div className="w-full h-full relative">
                              <Image
                                src={coverImageSrc}
                                alt={item.title}
                                fill
                                sizes="(max-width: 1024px) 33vw, 25vw"
                                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                              />
                              {isVideo && (
                                <div className="absolute top-4 right-4 p-2 rounded-full bg-black/60 border border-white/10 text-white z-20 transition-transform duration-300 group-hover:scale-110">
                                  <Play className="w-4 h-4 fill-white text-white" />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Vignette Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent opacity-65 group-hover:opacity-85 transition-opacity duration-500" />

                          {/* Text Content Overlay */}
                          <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col justify-end pointer-events-none z-10">
                            <span className="text-[9px] font-semibold tracking-widest uppercase text-rose-400">
                              {item.category?.name || "Creative Media"}
                            </span>
                            <h3 className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5 transition-all duration-300">
                              {item.title}
                              <ZoomIn className="w-3.5 h-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-shrink-0" />
                            </h3>
                            {item.description && (
                              <p className="text-zinc-300 text-[11px] mt-1.5 font-light leading-relaxed max-h-0 overflow-hidden group-hover:max-h-16 opacity-0 group-hover:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Mobile Grid Layout (2 columns) */}
            <div className="grid grid-cols-2 gap-3 md:hidden">
              {filteredMedia.map((item, idx) => {
                const [mediaUrl, userCoverUrl] = item.url.split("||");
                const parsedMedia = parseEmbedUrl(mediaUrl);
                const isExternalMedia = parsedMedia.isExternal;
                
                const isVideo = item.category?.slug === "video-editing" || parsedMedia.type === "youtube" || parsedMedia.type === "vimeo" || parsedMedia.type === "instagram" || parsedMedia.type === "tiktok";
                const isDirectVideo = isVideo && !isExternalMedia;
                const coverImageSrc = isExternalMedia
                  ? (userCoverUrl || parsedMedia.thumbnailUrl || "/uploads/default-video.jpg")
                  : (userCoverUrl || mediaUrl);

                return (
                  <div
                    key={item.id}
                    onClick={() => setActiveIndex(idx)}
                    className="group relative rounded-xl overflow-hidden border border-white/5 bg-zinc-950 aspect-[4/3] cursor-pointer"
                  >
                    {isDirectVideo ? (
                      <VideoCard video={{ ...item, url: mediaUrl }} />
                    ) : (
                      <div className="w-full h-full relative">
                        <Image
                          src={coverImageSrc}
                          alt={item.title}
                          fill
                          sizes="50vw"
                          className="object-cover"
                        />
                        {isVideo && (
                          <div className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 border border-white/10 text-white z-20">
                            <Play className="w-3.5 h-3.5 fill-white text-white" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Vignette Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3" />

                    {/* Caption Overlay */}
                    <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end pointer-events-none z-10">
                      <span className="text-[8px] font-semibold tracking-wider uppercase text-rose-400">
                        {item.category?.name || "Creative"}
                      </span>
                      <h3 className="text-xs font-bold text-white mt-0.5 truncate">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Coverflow Stage Lightbox per active category */}
      <CoverflowLightbox
        slides={gallerySlides}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
        onClose={() => setActiveIndex(null)}
        accent="rose"
      />
    </section>
  );
}
