"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Bold, Italic, Heading, List, Quote, Image as ImageIcon, Video, Link as LinkIcon,
  Camera, UploadCloud, Loader2, Eye, Columns2, PenLine, Maximize2, Minimize2, X
} from "lucide-react";
import { parseEmbedUrl } from "@/lib/embedParser";

export interface PromptField {
  name: string;
  label: string;
  placeholder: string;
  required?: boolean;
}

interface RichArticleEditorProps {
  label: string;
  value: string;
  onChange: React.Dispatch<React.SetStateAction<string>>;
  placeholder?: string;
  isUploading?: boolean;
  onUploadImages: (files: File[], insertAtCaret: (snippet: string) => void) => Promise<void>;
  onOpenGallery: (insertAtCaret: (snippet: string) => void) => void;
  onOpenPrompt: (
    title: string,
    fields: PromptField[],
    onSubmit: (values: Record<string, string>) => void
  ) => void;
}

export function renderAdminMarkdownPreview(text: string) {
  if (!text.trim()) {
    return (
      <div className="py-14 text-center text-zinc-400 dark:text-zinc-500 text-xs italic">
        Belum ada konten artikel. Mulai menulis di panel editor atau drag &amp; drop gambar ke area tulis.
      </div>
    );
  }

  const lines = text.split("\n");
  const listItems: React.ReactNode[] = [];
  const elements: React.ReactNode[] = [];

  const pushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc pl-5 my-2 space-y-1 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
          {[...listItems]}
        </ul>
      );
      listItems.length = 0;
    }
  };

  const parseInlinePreview = (lineText: string) => {
    const regex = /(\*\*.*?\*\*|\*[^*\n]+?\*|\[.*?\]\(.*?\))/g;
    const matches = lineText.split(regex);
    return matches.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return <strong key={i} className="font-bold text-zinc-950 dark:text-white">{part.slice(2, -2)}</strong>;
      } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return <em key={i} className="italic text-zinc-800 dark:text-zinc-200">{part.slice(1, -1)}</em>;
      } else if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
        const labelEnd = part.indexOf("]");
        const urlStart = part.indexOf("(") + 1;
        const label = part.substring(1, labelEnd);
        const url = part.substring(urlStart, part.length - 1);
        return (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-violet-600 dark:text-violet-400 underline font-medium inline-flex items-center gap-0.5">
            {label} ↗
          </a>
        );
      }
      return part;
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("### ")) {
      pushList();
      elements.push(<h3 key={i} className="text-sm sm:text-base font-bold mt-4 mb-2 text-zinc-950 dark:text-white">{parseInlinePreview(line.substring(4))}</h3>);
    } else if (line.startsWith("## ")) {
      pushList();
      elements.push(<h2 key={i} className="text-base sm:text-lg font-bold mt-5 mb-2 text-zinc-950 dark:text-white border-b border-zinc-200 dark:border-white/10 pb-1">{parseInlinePreview(line.substring(3))}</h2>);
    } else if (line.startsWith("# ")) {
      pushList();
      elements.push(<h1 key={i} className="text-lg sm:text-xl font-extrabold mt-6 mb-3 text-zinc-950 dark:text-white">{parseInlinePreview(line.substring(2))}</h1>);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(<li key={i}>{parseInlinePreview(line.substring(2))}</li>);
    } else if (line.startsWith("> ")) {
      pushList();
      elements.push(<blockquote key={i} className="border-l-2 border-violet-500 pl-3 italic text-zinc-600 dark:text-zinc-400 my-2 text-xs sm:text-sm">{parseInlinePreview(line.substring(2))}</blockquote>);
    } else if (line.startsWith("![") && line.includes("](") && line.endsWith(")")) {
      pushList();
      const alt = line.substring(2, line.indexOf("]"));
      const url = line.substring(line.indexOf("(") + 1, line.length - 1);
      const embedInfo = parseEmbedUrl(url);

      if (embedInfo.isExternal && embedInfo.embedUrl) {
        const isVertical = embedInfo.type === "instagram" || embedInfo.type === "tiktok";
        elements.push(
          <div key={i} className={`my-3 rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 ${isVertical ? "aspect-[9/16] max-w-[220px] mx-auto" : "aspect-video max-w-md mx-auto"} w-full bg-black/5`}>
            <iframe src={embedInfo.embedUrl} title={alt} className="w-full h-full border-none" allowFullScreen />
          </div>
        );
      } else if (embedInfo.type === "direct") {
        elements.push(
          <div key={i} className="my-3 rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 aspect-video max-w-md mx-auto w-full bg-black/5">
            <video src={url} controls className="w-full h-full object-contain" />
          </div>
        );
      } else {
        elements.push(
          <div key={i} className="my-3 rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={alt} className="max-h-64 mx-auto object-contain rounded-lg" />
          </div>
        );
      }
    } else if (line === "") {
      pushList();
    } else {
      pushList();
      elements.push(<p key={i} className="text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed mb-2 font-normal">{parseInlinePreview(line)}</p>);
    }
  }
  pushList();
  return elements;
}

export default function RichArticleEditor({
  label,
  value,
  onChange,
  placeholder = "Tulis artikel, cerita proyek, atau detail markdown di sini...",
  isUploading = false,
  onUploadImages,
  onOpenGallery,
  onOpenPrompt,
}: RichArticleEditorProps) {
  const [viewMode, setViewMode] = useState<"write" | "split" | "preview">("write");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [mounted, setMounted] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const selectionRef = useRef<{ start: number; end: number }>({
    start: value.length,
    end: value.length,
  });
  const dragCounterRef = useRef(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Intercept Escape key in capture phase so Focus Mode closes without dismissing parent modal
  useEffect(() => {
    if (!isExpanded) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector('[data-modal-layer="submodal"]')) {
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsExpanded(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isExpanded]);

  const syncSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart,
      end: el.selectionEnd,
    };
  };

  /**
   * Inserts text at the remembered cursor position and updates selectionRef synchronously
   * so sequential multi-image uploads append in order without overwriting one another.
   */
  const insertAtCursor = (insertedText: string) => {
    const el = textareaRef.current;
    const rawStart = el && document.activeElement === el ? el.selectionStart : selectionRef.current.start;
    const rawEnd = el && document.activeElement === el ? el.selectionEnd : selectionRef.current.end;

    onChange((prev) => {
      const safeStart = Math.max(0, Math.min(rawStart, prev.length));
      const safeEnd = Math.max(safeStart, Math.min(rawEnd, prev.length));
      const before = prev.substring(0, safeStart);
      const after = prev.substring(safeEnd);
      return before + insertedText + after;
    });

    const nextPos = Math.max(0, rawStart) + insertedText.length;
    selectionRef.current = { start: nextPos, end: nextPos };

    setTimeout(() => {
      const target = textareaRef.current;
      if (target) {
        target.focus();
        const clamped = Math.min(nextPos, target.value.length);
        target.setSelectionRange(clamped, clamped);
      }
    }, 40);
  };

  const wrapSelection = (prefix: string, suffix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = value.substring(start, end);
      selectionRef.current = { start, end };
      if (selected) {
        insertAtCursor(`${prefix}${selected}${suffix}`);
        return;
      }
    }
    insertAtCursor(`${prefix}${fallbackText}${suffix}`);
  };

  const handleImageFiles = async (fileList: FileList | File[]) => {
    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;
    if (viewMode === "preview") {
      setViewMode("write");
    }
    await onUploadImages(imageFiles, insertAtCursor);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const pastedImages: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }

    if (pastedImages.length > 0) {
      e.preventDefault();
      syncSelection();
      await onUploadImages(pastedImages, insertAtCursor);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDraggingOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleImageFiles(e.dataTransfer.files);
    }
  };

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  const editorContent = (
    <div
      className={`flex flex-col border rounded-2xl overflow-hidden transition-all duration-200 ${
        isExpanded
          ? "h-full bg-white dark:bg-[#0c0c0c] border-zinc-200 dark:border-white/10 shadow-2xl"
          : isDraggingOver
          ? "border-violet-500 ring-2 ring-violet-500/20 bg-violet-500/[0.03]"
          : "border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.02]"
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Top Bar: Label, View Modes, Media Actions, Focus Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-zinc-100/90 dark:bg-white/[0.04] border-b border-zinc-200 dark:border-white/10 flex-shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            {label}
          </label>
          <div className="inline-flex items-center bg-zinc-200/80 dark:bg-white/10 rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("write")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                viewMode === "write"
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <PenLine className="w-3 h-3" />
              <span>Write</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`hidden md:flex px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all items-center gap-1 cursor-pointer ${
                viewMode === "split"
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
              title="Tulis & Live Preview berdampingan"
            >
              <Columns2 className="w-3 h-3" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                viewMode === "preview"
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
              isUploading
                ? "bg-violet-500/20 text-violet-600 dark:text-violet-300 border-violet-500/30 cursor-wait"
                : "bg-violet-600 hover:bg-violet-700 text-white border-violet-500/50 shadow-sm"
            }`}
            title="Upload satu atau beberapa gambar sekaligus ke posisi kursor"
          >
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UploadCloud className="w-3.5 h-3.5" />
            )}
            <span>{isUploading ? "Mengunggah..." : "Upload Gambar"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={isUploading}
              onChange={async (e) => {
                const input = e.target;
                if (input.files && input.files.length > 0) {
                  await handleImageFiles(input.files);
                }
                input.value = "";
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              onOpenGallery((url: string) => insertAtCursor(`\n![Image](${url})\n`));
            }}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-white/5 hover:bg-zinc-200/70 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Sisipkan gambar dari Galeri Media yang sudah diunggah"
          >
            <Camera className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            <span>Pilih Galeri</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isExpanded
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border-transparent"
                : "bg-white dark:bg-white/5 hover:bg-zinc-200/70 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/10"
            }`}
            title={isExpanded ? "Keluar dari Focus Mode (Esc)" : "Perluas editor menjadi layar penuh (Focus Mode)"}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isExpanded ? "Selesai" : "Focus"}</span>
          </button>

          {isExpanded && (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="p-1.5 rounded-lg bg-zinc-200/70 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
              title="Tutup Focus Mode"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Formatting Toolbar (shown in Write & Split mode) */}
      {viewMode !== "preview" && (
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-zinc-50 dark:bg-white/[0.02] border-b border-zinc-200 dark:border-white/10 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              onOpenPrompt(
                "Insert Image Link",
                [
                  { name: "url", label: "Image URL *", placeholder: "https://example.com/image.jpg", required: true },
                  { name: "alt", label: "Description (Alt Text) - Optional", placeholder: "e.g. Preview screenshot" },
                ],
                (values) => {
                  const altText = values.alt || "Image";
                  insertAtCursor(`\n![${altText}](${values.url})\n`);
                }
              );
            }}
            className="px-2.5 py-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer"
            title="Sisipkan URL Gambar"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Image URL</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenPrompt(
                "Insert Video or Figma Embed",
                [
                  { name: "url", label: "Embed URL (YouTube, Vimeo, Figma, IG, TikTok) *", placeholder: "https://youtube.com/watch?v=...", required: true },
                  { name: "title", label: "Media Title - Optional", placeholder: "e.g. Demo Video" },
                ],
                (values) => {
                  const mediaTitle = values.title || "Embed Media";
                  insertAtCursor(`\n![${mediaTitle}](${values.url})\n`);
                }
              );
            }}
            className="px-2.5 py-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer"
            title="Sisipkan Embed Video / Figma"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Embed</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenPrompt(
                "Insert Text Link",
                [
                  { name: "url", label: "Link URL *", placeholder: "https://example.com", required: true },
                  { name: "text", label: "Link Text *", placeholder: "e.g. Visit Website", required: true },
                ],
                (values) => {
                  insertAtCursor(`[${values.text}](${values.url})`);
                }
              );
            }}
            className="px-2.5 py-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer"
            title="Sisipkan Tautan Teks"
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Link</span>
          </button>

          <div className="w-px h-4 bg-zinc-300 dark:bg-white/10 mx-1" />

          <button
            type="button"
            onClick={() => wrapSelection("**", "**", "Bold Text")}
            className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center justify-center font-bold cursor-pointer"
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => wrapSelection("*", "*", "Italic Text")}
            className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center justify-center italic cursor-pointer"
            title="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => insertAtCursor(`\n## `)}
            className="px-2 py-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center gap-0.5 text-[11px] font-bold cursor-pointer"
            title="Heading 2"
          >
            <Heading className="w-3.5 h-3.5" />
            <span>2</span>
          </button>

          <button
            type="button"
            onClick={() => insertAtCursor(`\n### `)}
            className="px-2 py-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center gap-0.5 text-[11px] font-bold cursor-pointer"
            title="Heading 3"
          >
            <Heading className="w-3.5 h-3.5" />
            <span>3</span>
          </button>

          <button
            type="button"
            onClick={() => insertAtCursor(`\n- `)}
            className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
            title="Bullet List"
          >
            <List className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => insertAtCursor(`\n> `)}
            className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/10 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
            title="Quote"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Editor Body + Drag-Drop Overlay */}
      <div className={`relative flex-1 min-h-0 flex ${isExpanded ? "h-full" : ""}`}>
        {isDraggingOver && (
          <div className="absolute inset-0 z-20 bg-violet-600/15 dark:bg-violet-500/20 backdrop-blur-[2px] border-2 border-dashed border-violet-500 rounded-b-xl flex flex-col items-center justify-center gap-2 pointer-events-none">
            <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-violet-800 dark:text-violet-200">
              Lepaskan gambar di sini untuk upload &amp; sisip ke artikel
            </p>
            <p className="text-xs text-violet-700/80 dark:text-violet-300/80">
              Mendukung multi-gambar sekaligus (otomatis dikompresi WebP)
            </p>
          </div>
        )}

        {viewMode === "write" && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              syncSelection();
            }}
            onSelect={syncSelection}
            onKeyUp={syncSelection}
            onClick={syncSelection}
            onBlur={syncSelection}
            onPaste={handlePaste}
            placeholder={placeholder}
            className={`w-full px-5 py-4 bg-white dark:bg-[#090909] outline-none text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm leading-relaxed font-mono transition-colors ${
              isExpanded
                ? "h-full resize-none overflow-y-auto"
                : "min-h-[300px] max-h-[520px] resize-y"
            }`}
          />
        )}

        {viewMode === "split" && (
          <div className={`w-full grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-white/10 ${isExpanded ? "h-full" : "h-[380px]"}`}>
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                syncSelection();
              }}
              onSelect={syncSelection}
              onKeyUp={syncSelection}
              onClick={syncSelection}
              onBlur={syncSelection}
              onPaste={handlePaste}
              placeholder={placeholder}
              className="w-full h-full px-5 py-4 bg-white dark:bg-[#090909] outline-none text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm leading-relaxed font-mono resize-none overflow-y-auto"
            />
            <div className="w-full h-full overflow-y-auto px-5 py-4 bg-zinc-50/70 dark:bg-white/[0.02]">
              {renderAdminMarkdownPreview(value)}
            </div>
          </div>
        )}

        {viewMode === "preview" && (
          <div className={`w-full overflow-y-auto px-6 py-5 bg-zinc-50/70 dark:bg-white/[0.02] ${isExpanded ? "h-full" : "min-h-[300px] max-h-[480px]"}`}>
            {renderAdminMarkdownPreview(value)}
          </div>
        )}
      </div>

      {/* Helpful Footer Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-zinc-100/80 dark:bg-white/[0.03] border-t border-zinc-200 dark:border-white/10 text-[11px] text-zinc-500 dark:text-zinc-400 flex-shrink-0">
        <span className="flex items-center gap-1.5">
          <UploadCloud className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />
          <span>
            Tips: <strong>Drag &amp; drop</strong> gambar ke kotak tulis, atau tekan{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 font-mono text-[10px]">
              Ctrl+V
            </kbd>{" "}
            untuk paste screenshot langsung.
          </span>
        </span>
        <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
          {wordCount} kata · {value.length} karakter
        </span>
      </div>
    </div>
  );

  if (isExpanded && mounted) {
    return (
      <>
        <div className="rounded-2xl border border-dashed border-violet-500/40 bg-violet-500/5 p-6 text-center text-xs text-zinc-600 dark:text-zinc-300">
          Sedang mengedit artikel di <strong>Focus Mode (Layar Penuh)</strong>...{" "}
          <button
            type="button"
            onClick={() => setIsExpanded(false)}
            className="text-violet-600 dark:text-violet-400 font-semibold underline cursor-pointer ml-1"
          >
            Kembalikan ke modal
          </button>
        </div>
        {createPortal(
          <div className="fixed inset-0 z-[9200] flex items-center justify-center p-3 sm:p-6">
            <div
              className="fixed inset-0 bg-zinc-950/60 dark:bg-black/85 backdrop-blur-md"
              onClick={() => setIsExpanded(false)}
            />
            <div className="relative z-10 w-full max-w-[1400px] h-[90vh] flex flex-col">
              {editorContent}
            </div>
          </div>,
          document.body
        )}
      </>
    );
  }

  return editorContent;
}
