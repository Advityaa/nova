import "server-only";
import sanitizeHtml from "sanitize-html";

// Only the formatting the admin toolbar can produce survives a save.
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "em", "h4", "ul", "ol", "li"],
  allowedAttributes: {},
  transformTags: {
    b: "strong",
    i: "em",
    h1: "h4",
    h2: "h4",
    h3: "h4",
    h5: "h4",
    h6: "h4",
    div: "p",
  },
  exclusiveFilter: (frame) =>
    (frame.tag === "p" || frame.tag === "h4" || frame.tag === "li") && !frame.text.trim(),
};

/** Cleans editor HTML for storage. Returns null when nothing meaningful is left. */
export function sanitizeDescription(html: string | null | undefined): string | null {
  if (!html) return null;
  const clean = sanitizeHtml(html.slice(0, 50_000), OPTIONS).trim();
  return clean.replace(/<[^>]+>/g, "").trim() ? clean : null;
}

/** Plain-text version (kept in `description` for search/SEO and old views). */
export function htmlToText(html: string | null): string | null {
  if (!html) return null;
  const text = sanitizeHtml(
    html
      .replace(/<li>/g, "• ")
      .replace(/<\/(p|h4|ul|ol)>/g, "\n\n")
      .replace(/<\/li>|<br\s*\/?>/g, "\n"),
    { allowedTags: [], allowedAttributes: {} }
  )
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text || null;
}
