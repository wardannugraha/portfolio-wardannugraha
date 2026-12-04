import { parseEmbedUrl } from "@/lib/embedParser";

export interface ArticleGalleryImage {
  src: string;
  alt: string;
  isFeatured?: boolean;
}

/**
 * Extracts all clickable images from a detail page in exact display order:
 * 1. Featured cover image (if present)
 * 2. Inline article markdown images (`![alt](url)`), skipping external video/Figma embeds and direct videos.
 */
export function extractArticleGalleryImages(
  featuredImage: string | null | undefined,
  featuredTitle: string,
  markdownContent: string | null | undefined
): ArticleGalleryImage[] {
  const images: ArticleGalleryImage[] = [];

  if (featuredImage && featuredImage.trim()) {
    images.push({
      src: featuredImage.trim(),
      alt: featuredTitle,
      isFeatured: true,
    });
  }

  if (!markdownContent) return images;

  const lines = markdownContent.split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("![") && line.includes("](") && line.endsWith(")")) {
      const alt = line.substring(2, line.indexOf("]"));
      const url = line.substring(line.indexOf("(") + 1, line.length - 1).trim();
      if (!url) continue;

      const embedInfo = parseEmbedUrl(url);
      if (embedInfo.isExternal || embedInfo.type === "direct") {
        continue;
      }

      images.push({
        src: url,
        alt: alt || "Article Image",
      });
    }
  }

  return images;
}
